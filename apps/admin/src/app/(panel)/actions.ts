"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Result } from "@hearse/core/components/ActionForm";
import { createUser, Email, Phone, Register, taken } from "@hearse/core/lib/accounts";
import { requireOwner, requireStaff } from "@hearse/core/lib/auth";
import { adjustPrice, cancelBooking, confirmBooking, moveBooking, recordPayment, Refused } from "@hearse/core/lib/bookings";
import { db } from "@hearse/core/lib/db";
import { dayList, isDate, today, toPesewas } from "@hearse/core/lib/format";
import { inBounds, TRIP_MODES, type Spot, type TripMode } from "@hearse/core/lib/places";
import { paystackOn } from "@hearse/core/lib/paystack";
import { getSettings } from "@hearse/core/lib/settings";
import { SECTIONS, standard, WORDS, type Content, type SectionKey, type WordKey } from "@hearse/core/lib/wording";
import { toE164 } from "@hearse/core/lib/phone";
import { deleteFile, maxRequestBytes, saveUpload } from "@hearse/core/lib/storage";
import { revokeAllForUser } from "@hearse/core/lib/tokens";

const g = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
async function attempt(ok: string, run: () => Promise<unknown>): Promise<Result> {
  try { await run(); } catch (e) { if (e instanceof Refused) return { error: e.message }; throw e; }
  revalidatePath("/", "layout");
  return { ok };
}

// ── Bookings ──
export async function confirm(id: string, _: Result) { await requireStaff(); return attempt("Confirmed.", () => confirmBooking(id)); }
export async function cancel(id: string, _: Result) { await requireStaff(); return attempt("Cancelled.", () => cancelBooking(id)); }
export async function complete(id: string, _: Result) {
  await requireStaff();
  return attempt("Completed.", () => db.booking.updateMany({ where: { id, status: "CONFIRMED" }, data: { status: "COMPLETED" } }));
}
export async function addPayment(id: string, _: Result, fd: FormData): Promise<Result> {
  const me = await requireStaff();
  const amount = toPesewas(fd.get("amount")), method = g(fd, "method");
  if (!amount || amount < 0) return { error: "Enter the amount received, such as 500 or 1,250.50." };
  if (!["CASH", "MOMO", "BANK"].includes(method)) return { error: "Choose how it was paid." };
  return attempt("Payment recorded.", () => recordPayment(id, amount, method, me.id, g(fd, "note").slice(0, 200) || null));
}
export async function adjust(id: string, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const amount = toPesewas(fd.get("amount")), label = g(fd, "label").slice(0, 100);
  if (!amount || !label) return { error: "Say what it is for, and enter an amount such as 200 or -50." };
  return attempt("Price updated.", () => adjustPrice(id, label, amount));
}
export async function setDriver(id: string, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const raw = g(fd, "driverPhone"), driverPhone = toE164(raw);
  if (raw && !driverPhone) return { error: "Check the driver's phone number." };
  return attempt("Saved.", () => db.booking.update({ where: { id }, data: { driverName: g(fd, "driverName").slice(0, 100) || null, driverPhone, staffNotes: g(fd, "staffNotes").slice(0, 2000) || null } }));
}
export async function move(id: string, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const date = g(fd, "date"), days = Number(g(fd, "days")), time = g(fd, "time"), hearseId = g(fd, "hearseId") || null;
  if (!isDate(date) || date < today()) return { error: "Choose a date from today onwards." };
  if (!Number.isInteger(days) || days < 1 || days > 60 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "Check the time and number of days." };
  return attempt("Moved.", () => moveBooking(id, { hearseId, date, days, time }));
}

// ── Hearses and services ──
const money = (what: string) => z.string().transform((v, ctx) => { const n = toPesewas(v); return n !== null && n >= 0 ? n : (ctx.addIssue({ code: "custom", message: `Check ${what}.` }), z.NEVER); });
const slugOf = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";
const HearseForm = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(80),
  type: z.enum(["Saloon", "SUV", "Van", "Limousine", "Coach"]),
  description: z.string().trim().min(2, "Add a short description.").max(1000),
  features: z.string().transform((v) => v.split("\n").map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 12)),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  mourners: z.coerce.number().int().min(0).max(80),
  dayRate: money("the price a day"), perKm: money("the price per extra km"),
  includedKm: z.coerce.number().int().min(0).max(5000),
});

/** Saves the photos in turn; stops at the first one it can't take */
async function photos(files: FormDataEntryValue[], save: (key: string) => Promise<unknown>) {
  const real = files.filter((f): f is File => f instanceof File && f.size > 0);
  if (real.reduce((n, f) => n + f.size, 0) > maxRequestBytes()) return "Those photos are too large together. Add fewer at a time.";
  for (const f of real) {
    const r = await saveUpload("catalog", f);
    if ("error" in r) return r.error;
    await save(r.key);
  }
  return null;
}

export async function saveHearse(id: string | null, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const p = HearseForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const data = { ...p.data, published: fd.get("published") === "on" };
  let h;
  try { h = id ? await db.hearse.update({ where: { id }, data }) : await db.hearse.create({ data: { ...data, slug: slugOf(data.name) } }); }
  catch (e) { if (taken(e)) return { error: "Another hearse has that name." }; throw e; }
  const n = await db.hearseImage.count({ where: { hearseId: h.id } });
  let sort = n;
  const bad = await photos(fd.getAll("photos"), (key) => db.hearseImage.create({ data: { hearseId: h.id, key, sort: sort++ } }));
  revalidatePath("/", "layout");
  if (!id) redirect(`/hearses/${h.id}`);
  return bad ? { error: `Details saved, but not every photo. ${bad}` } : { ok: "Saved." };
}
export async function removePhoto(id: string, _: Result): Promise<Result> {
  await requireStaff();
  const i = await db.hearseImage.delete({ where: { id } }).catch(() => null);
  if (i) await deleteFile(i.key);
  revalidatePath("/", "layout");
  return { ok: "Removed." };
}
export async function blockDays(hearseId: string, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const date = g(fd, "date"), days = Number(g(fd, "days"));
  if (!isDate(date) || date < today() || !Number.isInteger(days) || days < 1 || days > 60) return { error: "Choose a date from today, and up to 60 days." };
  const r = await db.hearseDay.createMany({ data: dayList(date, days).map((d) => ({ hearseId, date: d, reason: g(fd, "reason").slice(0, 100) || "Blocked" })), skipDuplicates: true });
  revalidatePath("/", "layout");
  return r.count === days ? { ok: "Blocked." } : { error: `${days - r.count} of those days were already taken. The other ${r.count} are now blocked.` };
}
export async function unblock(id: string, _: Result): Promise<Result> {
  await requireStaff();
  await db.hearseDay.deleteMany({ where: { id, bookingId: null } });
  revalidatePath("/", "layout");
  return null;
}

const ServiceForm = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(80), category: z.string().trim().min(2, "Enter a group.").max(40),
  description: z.string().trim().min(2, "Add a short description.").max(500), price: money("the price"),
  unit: z.string().trim().min(1, "Say what one unit is.").max(40), maxQty: z.coerce.number().int().min(1).max(5000),
});
export async function saveService(id: string | null, _: Result, fd: FormData): Promise<Result> {
  await requireStaff();
  const p = ServiceForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const data = { ...p.data, published: fd.get("published") === "on" };
  let s;
  try { s = id ? await db.service.update({ where: { id }, data }) : await db.service.create({ data: { ...data, slug: slugOf(data.name) } }); }
  catch (e) { if (taken(e)) return { error: "Another service has that name." }; throw e; }
  const old = s.imageKey, serviceId = s.id;
  const bad = await photos(fd.getAll("photo").slice(0, 1), async (imageKey) => { await db.service.update({ where: { id: serviceId }, data: { imageKey } }); if (old) await deleteFile(old); });
  revalidatePath("/", "layout");
  if (!id) redirect("/services");
  return bad ? { error: `Details saved, but not the photo. ${bad}` } : { ok: "Saved." };
}

export async function handleEnquiry(id: string, _: Result): Promise<Result> {
  await requireStaff();
  await db.enquiry.update({ where: { id }, data: { handled: true } });
  revalidatePath("/", "layout");
  return null;
}

// ── Owners only ──
const optionalPhone = z.union([z.literal("").transform(() => null), Phone]);
const SettingsForm = z.object({
  name: z.string().trim().min(2, "Enter the business name.").max(80), tagline: z.string().trim().max(120),
  phone: optionalPhone, whatsapp: optionalPhone, email: Email, address: z.string().trim().max(300).transform((v) => v || null),
});
export async function saveSettings(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const p = SettingsForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const s = await db.settings.upsert({ where: { id: "site" }, create: p.data, update: p.data });
  const f = fd.get("logo");
  let bad = "";
  if (f instanceof File && f.size) {
    const r = await saveUpload("branding", f);
    if ("error" in r) bad = r.error;
    else { await db.settings.update({ where: { id: "site" }, data: { logoKey: r.key } }); if (s.logoKey) await deleteFile(s.logoKey); }
  }
  revalidatePath("/", "layout");
  return bad ? { error: `Details saved, but not the logo. ${bad}` } : { ok: "Saved." };
}
const spotOf = (v: string): Spot | null => {
  try {
    const p = z.object({ name: z.string().trim().min(2).max(160), lat: z.number(), lng: z.number() }).refine(inBounds).safeParse(JSON.parse(v));
    return p.success ? p.data : null;
  } catch { return null; }
};
const whole = (what: string, min: number, max: number) => z.coerce.number({ error: `Check ${what}.` }).int(`${what} must be a whole number.`).min(min, `${what} can't be less than ${min}.`).max(max, `${what} can't be more than ${max}.`);
const RulesForm = z.object({
  depositPct: whole("Deposit", 1, 100), tripMode: z.enum(Object.keys(TRIP_MODES) as [TripMode, ...TripMode[]]),
  minKm: whole("Shortest distance", 0, 500), roundKm: whole("Rounding", 1, 50),
  maxDays: whole("Longest booking", 1, 60), minNoticeDays: whole("Notice", 0, 60), maxAheadDays: whole("How far ahead", 1, 1095),
  holdMinutes: whole("Hold with online payment", 15, 1440), holdHours: whole("Hold without online payment", 1, 336),
}).refine((r) => r.minNoticeDays < r.maxAheadDays, "The notice must be shorter than how far ahead families can book.");
async function saveContent(change: Partial<Content>) {
  const old = ((await getSettings()).content ?? {}) as Content;
  return JSON.parse(JSON.stringify({ ...old, ...change })); // drops anything undefined
}
export async function saveRules(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const p = RulesForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const base = spotOf(g(fd, "base")), from = spotOf(g(fd, "from")), to = spotOf(g(fd, "to")), time = g(fd, "time");
  if (p.data.tripMode === "FROM_BASE" && !base) return { error: "Choose where the hearse is kept, so journeys can be counted from there." };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "Check the usual pickup time." };
  await db.settings.update({ where: { id: "site" }, data: {
    ...p.data, baseName: base?.name ?? null, baseLat: base?.lat ?? null, baseLng: base?.lng ?? null,
    content: await saveContent({ time, start: from && to ? { from, to } : undefined }),
  } });
  revalidatePath("/", "layout");
  return { ok: "Saved. New bookings use these rules. Bookings already made keep their price." };
}
export async function saveWords(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const one = (await db.hearse.count({ where: { published: true } })) === 1, std = standard({ one, online: paystackOn() });
  // only what differs is kept, so the standard words can still follow the number of hearses
  const words: Content["words"] = {};
  for (const k of Object.keys(WORDS) as WordKey[]) { const v = g(fd, k).slice(0, 600); if (v && v !== std.words[k]) words[k] = v; }
  const as = fd.getAll("a").map(String);
  const pairs = fd.getAll("q").map((q, i) => [String(q).trim().slice(0, 200), (as[i] ?? "").trim().slice(0, 1500)] as [string, string]).filter(([q, a]) => q || a).slice(0, 20);
  if (pairs.some(([q, a]) => !q || !a)) return { error: "Each question needs an answer." };
  const faqs = JSON.stringify(pairs) === JSON.stringify(std.faqs) ? undefined : pairs;
  const off = (Object.keys(SECTIONS) as SectionKey[]).filter((k) => fd.get(`show-${k}`) !== "on");
  await db.settings.update({ where: { id: "site" }, data: { content: await saveContent({ words, faqs, off }) } });
  revalidatePath("/", "layout");
  return { ok: "Saved. The home page now shows these words." };
}
export async function savePlace(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const at = spotOf(g(fd, "at")), name = g(fd, "name").slice(0, 100) || at?.name || "";
  if (!at) return { error: "Find the place first, or pick it on the map." };
  try { await db.place.create({ data: { name, lat: at.lat, lng: at.lng, kind: fd.get("kind") === "TOWN" ? "TOWN" : "POPULAR" } }); }
  catch (e) { if (taken(e)) return { error: "A place with that name is already on the list." }; throw e; }
  revalidatePath("/", "layout");
  return { ok: `${name} added.` };
}
export async function removePlace(id: string, _: Result): Promise<Result> {
  await requireOwner();
  await db.place.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
  return null;
}
export async function addStaff(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const p = Register.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const r = await createUser(p.data, fd.get("owner") === "on" ? "OWNER" : "STAFF");
  if (!r.user) return { error: "An account with that phone number or email already exists." };
  revalidatePath("/staff");
  return { ok: `${r.user.name} can now sign in with their phone number.` };
}
export async function toggleStaff(id: string, _: Result): Promise<Result> {
  const me = await requireOwner();
  if (id === me.id) return { error: "You can't switch off your own account." };
  const u = await db.user.findFirst({ where: { id, role: { not: "CUSTOMER" } } });
  if (!u) return { error: "Not found." };
  await db.user.update({ where: { id }, data: { isActive: !u.isActive } });
  if (u.isActive) await revokeAllForUser(id, "switched off");
  revalidatePath("/staff");
  return null;
}

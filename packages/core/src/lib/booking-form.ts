import "server-only";
import { z } from "zod";
import { Email } from "./accounts";
import { createBooking, Refused, takenDays } from "./bookings";
import { db } from "./db";
import { isDate } from "./format";
import { toE164 } from "./phone";
import { inBounds } from "./places";
import { tooMany } from "./rate";
import { getSettings } from "./settings";
import type { Content } from "./wording";

const text = (what: string, max: number) => z.string().trim().min(2, `Please fill in ${what}.`).max(max);
const place = (what: string) => z.string().transform((v, ctx) => {
  let raw; try { raw = JSON.parse(v); } catch { raw = null; }
  const p = z.object({ name: z.string().trim().min(2).max(160), lat: z.number(), lng: z.number() }).refine(inBounds).safeParse(raw);
  return p.success ? p.data : (ctx.addIssue({ code: "custom", message: `Choose ${what} from the list, or pick it on the map.` }), z.NEVER);
});
const detail = z.string().trim().max(200).default("");
const Form = z.object({
  hearseId: z.string().default("").transform((v) => v || null),
  date: z.string().refine(isDate, "Choose a date."),
  days: z.coerce.number().int().min(1).max(60),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pickup time."),
  pickup: place("where we collect from"), dest: place("the final place"), pickupDetail: detail, destDetail: detail,
  km: z.coerce.number().int().min(0).optional(),
  deceasedName: text("the name of the deceased", 120), contactName: text("your name", 120),
  phone: z.string().transform((v, ctx) => toE164(v) ?? (ctx.addIssue({ code: "custom", message: "Enter a phone number we can call, such as 024 123 4567." }), z.NEVER)),
  email: Email,
  notes: z.string().trim().max(1000).default("").transform((v) => v || null),
});

/** Reads the booking form and makes the booking. Prices and distance are worked out again here, never taken from the form. */
export async function submitBooking(fd: FormData, userId: string, staff = false) {
  const p = Form.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const services = [...fd].filter(([k]) => k.startsWith("service:")).map(([k, v]) => ({ id: k.slice(8), qty: Math.floor(Number(v)) || 0 }));
  if (await tooMany("book", staff ? 60 : 8, 60, userId)) return { error: staff ? "Many bookings were made in the last hour. Please wait a while." : "You have made many bookings in the last hour. Please call us instead." };
  try { return { booking: await createBooking({ ...p.data, services }, userId, staff) }; }
  catch (e) { if (e instanceof Refused) return { error: e.message }; throw e; }
}

/** What can be chosen on the booking form */
export async function bookingChoices() {
  const [settings, hearses, services, taken] = await Promise.all([
    getSettings(),
    db.hearse.findMany({ where: { published: true }, orderBy: { dayRate: "asc" }, select: { id: true, slug: true, name: true, dayRate: true, includedKm: true, perKm: true } }),
    db.service.findMany({ where: { published: true }, orderBy: { name: "asc" }, select: { id: true, slug: true, name: true, price: true, unit: true, maxQty: true } }),
    takenDays(),
  ]);
  return { settings, hearses, services, taken, time: (settings.content as Content | null)?.time ?? "08:00" };
}

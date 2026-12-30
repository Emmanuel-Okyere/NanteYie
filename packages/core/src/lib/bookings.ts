import "server-only";
import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { addDays, dayList, today } from "./format";
import { tripFor } from "./maps";
import type { Spot } from "./places";
import { depositFor, quote } from "./quote";
import { getSettings } from "./settings";
import { initialize, paystackOn, verify } from "./paystack";
import { appUrl } from "./mail";
import { tell } from "./notify";

type Tx = Prisma.TransactionClient;
const UNPAID = ["PENDING_PAYMENT", "REQUESTED"];
/** Paying online takes minutes; a request waits for staff */
const holdFor = (s: { holdMinutes: number; holdHours: number }, online = paystackOn()) => new Date(Date.now() + (online ? s.holdMinutes * 60_000 : s.holdHours * 3600_000));

export class Refused extends Error {}
const TAKEN = "That hearse has just been taken for those dates. Please choose another date.";

/** Unpaid bookings past their time let go of their dates */
async function releaseExpired(tx: Tx) {
  const stale = { status: { in: UNPAID }, holdUntil: { lt: new Date() } };
  await tx.booking.updateMany({ where: stale, data: { status: "EXPIRED" } });
  await tx.hearseDay.deleteMany({ where: { booking: { status: "EXPIRED" } } });
}

/** Takes every day for the booking, or none. The unique (hearse, date) pair settles any race. */
async function takeDays(tx: Tx, b: { id: string; hearseId: string | null; date: string; days: number }) {
  if (!b.hearseId) return true;
  const dates = dayList(b.date, b.days);
  await tx.hearseDay.createMany({ data: dates.map((date) => ({ hearseId: b.hearseId!, date, bookingId: b.id })), skipDuplicates: true });
  const mine = await tx.hearseDay.count({ where: { bookingId: b.id, hearseId: b.hearseId, date: { in: dates } } });
  if (mine === dates.length) return true;
  await tx.hearseDay.deleteMany({ where: { bookingId: b.id } });
  return false;
}

export async function takenDays(hearseIds?: string[]) {
  const rows = await db.hearseDay.findMany({
    where: {
      date: { gte: today() },
      ...(hearseIds ? { hearseId: { in: hearseIds } } : {}),
      NOT: { booking: { status: { in: UNPAID }, holdUntil: { lt: new Date() } } },
    },
    select: { hearseId: true, date: true },
    orderBy: { date: "asc" },
  });
  const out: Record<string, string[]> = {};
  for (const r of rows) (out[r.hearseId] ??= []).push(r.date);
  return out;
}

export type NewBooking = {
  hearseId: string | null; date: string; days: number; time: string;
  pickup: Spot; pickupDetail: string; dest: Spot; destDetail: string;
  /** The distance the family was shown, when they were shown one */
  km?: number;
  deceasedName: string; contactName: string; phone: string; email: string | null; notes: string | null;
  services: { id: string; qty: number }[];
};

export async function createBooking(input: NewBooking, userId: string, staff = false) {
  const settings = await getSettings();
  if (input.date < today()) throw new Refused("Choose a date from today onwards.");
  if (!staff && input.date < addDays(today(), settings.minNoticeDays)) throw new Refused(`We need at least ${settings.minNoticeDays} days' notice. Please call us if it is urgent.`);
  if (input.date > addDays(today(), settings.maxAheadDays)) throw new Refused(`We take bookings up to ${settings.maxAheadDays} days ahead.`);
  if (input.days > settings.maxDays) throw new Refused(`The longest booking is ${settings.maxDays} days. Please call us for more.`);
  const hearse = input.hearseId ? await db.hearse.findFirst({ where: { id: input.hearseId, published: true } }) : null;
  if (input.hearseId && !hearse) throw new Refused("That hearse is no longer available. Please choose another.");
  const wanted = input.services.filter((s) => s.qty > 0);
  const found = await db.service.findMany({ where: { id: { in: wanted.map((s) => s.id) }, published: true } });
  const services = wanted.map((w) => {
    const s = found.find((f) => f.id === w.id);
    if (!s) throw new Refused("One of the services is no longer offered. Please check your choices.");
    if (w.qty > s.maxQty) throw new Refused(`We can provide at most ${s.maxQty} of ${s.name}.`);
    return { name: s.name, price: s.price, qty: w.qty };
  });
  if (!hearse && !services.length) throw new Refused("Choose a hearse or at least one service.");

  const trip = hearse ? await tripFor(settings, input.pickup, input.dest) : { km: 0, estimated: false };
  const km = trip.km, online = paystackOn() && !staff; // staff take payment themselves and record it
  // never charge for a distance the family didn't see
  if (hearse && input.km !== undefined && input.km !== km) throw new Refused(`The road distance is now ${km} km, so the price has been updated. Please check it and send again.`);
  const q = quote({ hearse, days: input.days, km, services, depositPct: settings.depositPct });
  const { services: _s, hearseId: _h, km: _k, pickup, dest, ...details } = input;

  const booking = await db.$transaction(async (tx) => {
    await releaseExpired(tx);
    const b = await tx.booking.create({
      data: {
        ...details, km, kmEstimated: trip.estimated,
        pickupTown: pickup.name, pickupLat: pickup.lat, pickupLng: pickup.lng, destTown: dest.name, destLat: dest.lat, destLng: dest.lng,
        total: q.total, deposit: q.deposit, hearseId: hearse?.id ?? null,
        ref: newRef(), userId,
        status: online ? "PENDING_PAYMENT" : "REQUESTED",
        holdUntil: holdFor(settings, online),
        items: { create: q.lines.map((l, sort) => ({ ...l, sort })) },
      },
    });
    if (!(await takeDays(tx, b))) throw new Refused(TAKEN);
    return b;
  });
  await tell(booking.id, "received");
  return booking;
}

/** No 0/O or 1/I: it gets read out over the phone */
function newRef() {
  const abc = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return `HB-${Array.from(crypto.randomBytes(6), (n) => abc[n % 32]).join("")}`;
}

export const paidOf = (payments: { status: string; amount: number }[]) =>
  payments.filter((p) => p.status === "SUCCESS").reduce((n, p) => n + p.amount, 0);

/** What to ask for now: the rest of the deposit first, then the balance */
export function dueNow(b: { total: number; deposit: number; payments: { status: string; amount: number }[] }) {
  const paid = paidOf(b.payments);
  return paid < b.deposit ? { amount: b.deposit - paid, what: "deposit" as const } : { amount: Math.max(0, b.total - paid), what: "balance" as const };
}

/** Opens a Paystack payment and returns the page to send the customer to */
export async function startPayment(ref: string) {
  const b = await db.booking.findUnique({ where: { ref }, include: { payments: true, user: true } });
  if (!b || !paystackOn()) throw new Refused("Online payment isn't available for this booking.");
  if (b.status === "CANCELLED") throw new Refused("This booking was cancelled.");
  const due = dueNow(b);
  if (due.amount <= 0) throw new Refused("Nothing is left to pay.");
  if ([...UNPAID, "EXPIRED"].includes(b.status)) {
    if (b.date < today()) throw new Refused("The date of this booking has passed. Please make a new one.");
    const hold = holdFor(await getSettings());
    await db.$transaction(async (tx) => {
      await releaseExpired(tx);
      if (!(await takeDays(tx, b))) throw new Refused(TAKEN);
      // a request staff are looking at keeps its longer hold
      const holdUntil = b.holdUntil && b.holdUntil > hold ? b.holdUntil : hold;
      await tx.booking.update({ where: { id: b.id }, data: { holdUntil, status: b.status === "REQUESTED" ? "REQUESTED" : "PENDING_PAYMENT" } });
    });
  }
  const email = b.email || b.user.email || (await getSettings()).email;
  if (!email) throw new Refused("Online payment needs an email address. Please call us to pay another way.");
  const reference = `${b.ref}-${crypto.randomBytes(5).toString("hex")}`;
  await db.payment.create({ data: { bookingId: b.id, reference, method: "PAYSTACK", amount: due.amount } });
  try {
    const r = await initialize({ email, amount: due.amount, reference, callback_url: appUrl(`/booking/${b.ref}/paid`), metadata: { booking: b.ref } });
    return r.authorization_url;
  } catch (e) {
    console.error("[paystack] could not start a payment:", e instanceof Error ? e.message : e);
    throw new Refused("We couldn't open the payment page. Your booking is saved, so please try again in a moment.");
  }
}

/** Asks Paystack whether a payment went through, and records it once however many times this runs */
export async function settlePaystack(reference: string) {
  const p = await db.payment.findUnique({ where: { reference } });
  if (!p || p.method !== "PAYSTACK") return false;
  if (p.status === "SUCCESS") return true;
  const r = await verify(reference);
  if (r.status !== "success" || r.currency !== "GHS" || r.reference !== reference) return false;
  const fresh = await db.$transaction(async (tx) => {
    const done = await tx.payment.updateMany({ where: { reference, status: "PENDING" }, data: { status: "SUCCESS", amount: r.amount, paidAt: new Date() } });
    if (done.count) await afterMoney(tx, p.bookingId);
    return done.count > 0;
  });
  if (fresh) await tell(p.bookingId, "paid");
  return true;
}

/** Cash, mobile money or bank transfer taken by staff */
export async function recordPayment(bookingId: string, amount: number, method: string, staffId: string, note: string | null) {
  await db.$transaction(async (tx) => {
    await tx.payment.create({
      data: { bookingId, amount, method, note, staffId, status: "SUCCESS", paidAt: new Date(), reference: `M-${crypto.randomBytes(8).toString("hex")}` },
    });
    await afterMoney(tx, bookingId);
  });
  await tell(bookingId, "paid");
}

/** Once the deposit is in, the booking is confirmed, unless its date went to someone else meanwhile */
async function afterMoney(tx: Tx, bookingId: string) {
  await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${bookingId} FOR UPDATE`;
  await releaseExpiredExcept(tx, bookingId);
  const b = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { payments: true } });
  if (b.status === "CANCELLED") {
    await tx.booking.update({ where: { id: b.id }, data: { attention: "Money came in after this booking was cancelled. Refund it or reopen the booking." } });
  } else if ([...UNPAID, "EXPIRED"].includes(b.status) && paidOf(b.payments) >= b.deposit) {
    await confirmIn(tx, b);
  }
}

async function releaseExpiredExcept(tx: Tx, id: string) {
  const stale = { id: { not: id }, status: { in: UNPAID }, holdUntil: { lt: new Date() } };
  await tx.booking.updateMany({ where: stale, data: { status: "EXPIRED" } });
  await tx.hearseDay.deleteMany({ where: { booking: { status: "EXPIRED", id: { not: id } } } });
}

async function confirmIn(tx: Tx, b: { id: string; hearseId: string | null; date: string; days: number }) {
  const ok = await takeDays(tx, b);
  await tx.booking.update({
    where: { id: b.id },
    data: ok
      ? { status: "CONFIRMED", holdUntil: null, attention: null }
      : { status: "REQUESTED", holdUntil: null, attention: "Paid, but the hearse was taken for this date before the money arrived. Move the booking or refund it." },
  });
  return ok;
}

/** Staff confirm without waiting for money */
export async function confirmBooking(id: string) {
  await db.$transaction(async (tx) => {
    await releaseExpiredExcept(tx, id);
    const b = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (![...UNPAID, "EXPIRED", "CANCELLED"].includes(b.status)) throw new Refused("This booking is already confirmed.");
    if (!(await confirmIn(tx, b))) throw new Refused("The hearse is taken on those dates. Move the booking first.");
  });
  await tell(id, "confirmed");
}

export async function cancelBooking(id: string) {
  const done = await db.$transaction(async (tx) => {
    const r = await tx.booking.updateMany({ where: { id, status: { notIn: ["CANCELLED", "COMPLETED"] } }, data: { status: "CANCELLED", holdUntil: null, attention: null } });
    if (r.count) await tx.hearseDay.deleteMany({ where: { bookingId: id } });
    return r.count;
  });
  if (!done) throw new Refused("This booking can't be cancelled.");
  await tell(id, "cancelled");
}

export async function moveBooking(id: string, to: { hearseId: string | null; date: string; days: number; time: string }) {
  await db.$transaction(async (tx) => {
    await releaseExpiredExcept(tx, id);
    const b = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (["CANCELLED", "COMPLETED"].includes(b.status)) throw new Refused("This booking is closed.");
    await tx.hearseDay.deleteMany({ where: { bookingId: id } });
    // rolls back, old days included, when the new ones aren't free
    if (!(await takeDays(tx, { id, ...to }))) throw new Refused("The hearse is taken on those dates.");
    await tx.booking.update({
      where: { id },
      data: { ...to, attention: null, ...(b.status === "EXPIRED" ? { status: "REQUESTED", holdUntil: null } : {}) },
    });
  });
  await tell(id, "moved");
}

/** An extra charge, or a discount when negative */
export async function adjustPrice(id: string, label: string, amount: number) {
  const { depositPct } = await getSettings();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id} FOR UPDATE`;
    const b = await tx.booking.findUniqueOrThrow({ where: { id }, include: { items: true } });
    const total = b.items.reduce((n, i) => n + i.amount, 0) + amount;
    if (total < 0) throw new Refused("That discount is more than the whole price.");
    await tx.bookingItem.create({ data: { bookingId: id, label, unitPrice: amount, amount, sort: 100 + b.items.length } });
    await tx.booking.update({ where: { id }, data: { total, deposit: depositFor(total, depositPct) } });
  });
}

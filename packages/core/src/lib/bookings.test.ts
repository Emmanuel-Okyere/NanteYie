/** Runs against the database in .env, so it refuses anything but this computer's */
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { db } from "./db";
import * as B from "./bookings";
import { tripFor } from "./maps";
import { issueTokens, isSessionActive, rotateRefreshToken } from "./tokens";
import { addDays, today } from "./format";

assert.match(new URL(process.env.DATABASE_URL!).hostname, /^(localhost|127\.0\.0\.1)$/, "local database only");

const answers = new Map<string, { status: string; amount: number; currency: string }>();
const paystack = http.createServer((q, r) => {
  let raw = "";
  q.on("data", (d) => (raw += d)).on("end", () => {
    const ref = decodeURIComponent(q.url!.split("/").pop()!);
    const data = q.method === "POST" ? { authorization_url: `https://pay.test/${JSON.parse(raw).reference}` } : { reference: ref, ...answers.get(ref) };
    r.setHeader("content-type", "application/json").end(JSON.stringify({ status: true, data }));
  });
});
// odd coordinates, so nothing here touches a real saved route
const PICKUP = { name: "TEST A", lat: 5.55551, lng: -0.21111 }, DEST = { name: "TEST B", lat: 6.66661, lng: -1.61111 }, BASE = { lat: 5.77771, lng: -0.31111 };
let roadUp = true, asked = 0;
const roads = http.createServer((q, r) => {
  asked++;
  const n = q.url!.split("?")[0]!.split(";").length;
  r.statusCode = roadUp ? 200 : 503;
  r.setHeader("content-type", "application/json").end(JSON.stringify({ code: "Ok", routes: [{ distance: n * 100_400, geometry: { coordinates: [[-0.2, 5.5], [-1.6, 6.6]] } }], waypoints: [{ distance: 1 }] }));
});
const forget = () => db.route.deleteMany({ where: { key: { contains: "-0.2111,5.5555" } } });
let hearseId = "", userId = "", serviceId = "", day = 300;
const next = () => addDays(today(), day++);
const input = (date: string, over = {}): B.NewBooking => ({
  hearseId, date, days: 1, time: "08:00", pickup: PICKUP, pickupDetail: "x", dest: DEST, destDetail: "y",
  deceasedName: "TEST", contactName: "TEST", phone: "+233241234567", email: "t@example.com", notes: null, services: [], ...over,
});
const get = (id: string) => db.booking.findUniqueOrThrow({ where: { id }, include: { payments: true, hearseDays: true } });
const pay = async (ref: string, over = {}) => {
  const reference = (await B.startPayment(ref)).split("/").pop()!;
  const p = await db.payment.findUniqueOrThrow({ where: { reference } });
  answers.set(reference, { status: "success", amount: p.amount, currency: "GHS", ...over });
  return reference;
};

before(async () => {
  await new Promise<void>((r) => paystack.listen(0, "127.0.0.1", r));
  process.env.PAYSTACK_API_URL = `http://127.0.0.1:${(paystack.address() as AddressInfo).port}`;
  await new Promise<void>((r) => roads.listen(0, "127.0.0.1", r));
  process.env.ROUTING_URL = `http://127.0.0.1:${(roads.address() as AddressInfo).port}`;
  process.env.PAYSTACK_SECRET_KEY = "sk_test_x";
  for (const k of ["SMTP_HOST", "GIANTSMS_SENDER_ID"]) delete process.env[k];
  const tag = `test-${Date.now()}`;
  userId = (await db.user.create({ data: { name: "TEST", phone: tag, passwordHash: "x" } })).id;
  hearseId = (await db.hearse.create({ data: { slug: tag, name: tag, type: "Van", description: "", dayRate: 100_000, includedKm: 50, perKm: 500, published: true } })).id;
  serviceId = (await db.service.create({ data: { slug: tag, name: tag, category: "x", description: "", price: 1000, unit: "x", maxQty: 2 } })).id;
});
after(async () => {
  const mine = { booking: { userId } };
  await db.payment.deleteMany({ where: mine });
  await db.booking.deleteMany({ where: { userId } });
  await db.service.delete({ where: { id: serviceId } });
  await db.hearse.delete({ where: { id: hearseId } });
  await db.user.delete({ where: { id: userId } });
  await db.message.deleteMany({ where: { to: { in: ["+233241234567", "t@example.com"] } } });
  await forget();
  paystack.close(); roads.close();
  await db.$disconnect();
});

test("ten families racing for one hearse and date: exactly one gets it", async () => {
  const date = next();
  const r = await Promise.allSettled(Array.from({ length: 10 }, () => B.createBooking(input(date), userId)));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  for (const x of r) if (x.status === "rejected") assert.ok(x.reason instanceof B.Refused, String(x.reason));
});
test("a journey of several days blocks each day", async () => {
  const date = next(); next(); next();
  await B.createBooking(input(date, { days: 3 }), userId);
  await assert.rejects(B.createBooking(input(addDays(date, 2)), userId), B.Refused);
});
test("a paid deposit confirms once, however often Paystack tells us", async () => {
  const b = await B.createBooking(input(next()), userId);
  const reference = await pay(b.ref);
  await Promise.all(Array.from({ length: 5 }, () => B.settlePaystack(reference)));
  const x = await get(b.id);
  assert.equal(x.status, "CONFIRMED");
  assert.equal(B.paidOf(x.payments), b.deposit);
  assert.deepEqual(B.dueNow(x), { amount: b.total - b.deposit, what: "balance" });
});
test("failed, wrong-currency and short payments don't confirm", async () => {
  const b = await B.createBooking(input(next()), userId);
  assert.equal(await B.settlePaystack(await pay(b.ref, { status: "failed" })), false);
  assert.equal(await B.settlePaystack(await pay(b.ref, { currency: "NGN" })), false);
  await B.settlePaystack(await pay(b.ref, { amount: 100 }));
  assert.equal((await get(b.id)).status, "PENDING_PAYMENT");
});
test("late money for a date someone else took is flagged, not confirmed", async () => {
  const date = next(), a = await B.createBooking(input(date), userId), reference = await pay(a.ref);
  await db.booking.update({ where: { id: a.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
  const b = await B.createBooking(input(date), userId);
  await B.settlePaystack(reference);
  const x = await get(a.id);
  assert.equal(x.status, "REQUESTED");
  assert.match(x.attention!, /taken/);
  assert.equal((await get(b.id)).hearseDays.length, 1);
});
test("an expired booking can be paid for while its date is still free", async () => {
  const b = await B.createBooking(input(next()), userId);
  await db.booking.update({ where: { id: b.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
  await B.settlePaystack(await pay(b.ref));
  assert.equal((await get(b.id)).status, "CONFIRMED");
});
test("cancelling frees the date, and money after it is flagged", async () => {
  const date = next(), a = await B.createBooking(input(date), userId), reference = await pay(a.ref);
  await B.cancelBooking(a.id);
  await B.settlePaystack(reference);
  assert.match((await get(a.id)).attention!, /cancelled/);
  await B.createBooking(input(date), userId);
});
test("moving onto a taken date changes nothing", async () => {
  const d1 = next(), d2 = next(), a = await B.createBooking(input(d1), userId);
  await B.createBooking(input(d2), userId);
  await assert.rejects(B.moveBooking(a.id, { hearseId, date: d2, days: 1, time: "08:00" }), B.Refused);
  const x = await get(a.id);
  assert.equal(x.date, d1);
  assert.deepEqual(x.hearseDays.map((h) => h.date), [d1]);
});
test("hidden services and past dates are refused", async () => {
  await assert.rejects(B.createBooking(input(next(), { services: [{ id: serviceId, qty: 1 }] }), userId), B.Refused);
  await assert.rejects(B.createBooking(input(addDays(today(), -1)), userId), B.Refused);
});
test("a stolen refresh token, reused later, ends the session", async () => {
  const one = await issueTokens(userId);
  const two = await rotateRefreshToken(one.refreshToken);
  assert.ok(two?.refreshToken);
  await db.refreshToken.updateMany({ where: { familyId: one.sessionId, revokedAt: { not: null } }, data: { revokedAt: new Date(Date.now() - 60_000) } });
  assert.equal(await rotateRefreshToken(one.refreshToken), null);
  assert.equal(await isSessionActive(one.sessionId), false);
});

const rules = { tripMode: "ONE_WAY", minKm: 15, roundKm: 1, baseLat: BASE.lat, baseLng: BASE.lng };
test("the road distance is charged, remembered, and follows how the owner counts journeys", async () => {
  await forget(); asked = 0;
  assert.equal((await tripFor(rules, PICKUP, DEST)).km, 201);
  assert.equal((await tripFor(rules, PICKUP, DEST)).km, 201);
  assert.equal(asked, 1, "the second look comes from memory");
  assert.equal((await tripFor({ ...rules, tripMode: "RETURN" }, PICKUP, DEST)).km, 301);
  assert.equal((await tripFor({ ...rules, tripMode: "FROM_BASE" }, PICKUP, DEST)).km, 402);
  assert.equal((await tripFor({ ...rules, tripMode: "FROM_BASE", baseLat: null }, PICKUP, DEST)).km, 201, "no base set yet");
  await forget();
});
test("with the map service down, the distance is an estimate and is not remembered", async () => {
  await forget(); roadUp = false;
  const t = await tripFor(rules, PICKUP, DEST);
  roadUp = true;
  assert.ok(t.estimated && t.km > 200 && t.km < 300, JSON.stringify(t.km));
  assert.equal((await tripFor(rules, PICKUP, DEST)).estimated, false);
});
test("a family is never charged for a distance they were not shown", async () => {
  await assert.rejects(B.createBooking(input(next(), { km: 20 }), userId), /road distance is now/);
  const b = await get((await B.createBooking(input(next(), { km: 201 }), userId)).id);
  assert.equal(b.km, 201);
  assert.equal(b.total, 100_000 + (201 - 50) * 500);
  assert.equal(b.pickupLat, PICKUP.lat);
});
test("a booking staff make is held for hours, not sent to Paystack", async () => {
  const b = await get((await B.createBooking(input(next()), userId, true)).id);
  assert.equal(b.status, "REQUESTED");
  assert.ok(b.holdUntil!.getTime() > Date.now() + 3 * 3600_000);
  assert.equal((await get((await B.createBooking(input(next()), userId)).id)).status, "PENDING_PAYMENT");
});
test("a session made for one app can't be renewed in the other", async () => {
  const t = await issueTokens(userId);
  await db.refreshToken.updateMany({ where: { familyId: t.sessionId }, data: { app: "admin" } });
  assert.equal(await rotateRefreshToken(t.refreshToken), null);
  await db.refreshToken.updateMany({ where: { familyId: t.sessionId }, data: { app: "web" } });
  assert.ok(await rotateRefreshToken(t.refreshToken));
});

import test from "node:test";
import assert from "node:assert/strict";
import { depositFor, quote } from "./quote";
import { chargedKm, inBounds, lineKm, shortName } from "./places";
import { isDate, toPesewas } from "./format";

const hearse = { name: "H", dayRate: 100_000, includedKm: 50, perKm: 500 };
test("within the included distance only the day rate is charged", () => {
  assert.equal(quote({ hearse, days: 1, km: 50, services: [], depositPct: 30 }).total, 100_000);
});
test("extra km, several days and services add up", () => {
  const q = quote({ hearse, days: 2, km: 250, services: [{ name: "S", price: 20_000, qty: 3 }], depositPct: 30 });
  assert.equal(q.total, 200_000 + 150 * 500 + 60_000);
  assert.equal(q.total, q.lines.reduce((n, l) => n + l.amount, 0));
});
test("deposit rounds up to a whole cedi and never passes the total", () => {
  assert.equal(depositFor(100_010, 30), 30_100);
  assert.equal(depositFor(50, 100), 50);
});
test("charged distance follows the owner's minimum and rounding", () => {
  assert.equal(chargedKm(3.2, { minKm: 15, roundKm: 1 }), 15);
  assert.equal(chargedKm(253.8, { minKm: 15, roundKm: 1 }), 254);
  assert.equal(chargedKm(253.8, { minKm: 15, roundKm: 5 }), 255);
  assert.equal(chargedKm(253.8, { minKm: 0, roundKm: 10 }), 250);
});
test("places are measured and named", () => {
  const accra = { lat: 5.56, lng: -0.2 }, kumasi = { lat: 6.69, lng: -1.62 };
  assert.ok(Math.abs(lineKm(accra, kumasi) - 201) < 3, String(lineKm(accra, kumasi)));
  assert.ok(inBounds(accra) && !inBounds({ lat: 51.5, lng: -0.1 }));
  assert.equal(shortName("Korle Bu Teaching Hospital, Accra"), "Korle Bu Teaching Hospital");
});
test("amounts and dates are read strictly", () => {
  assert.equal(toPesewas("1,250.50"), 125050);
  assert.equal(toPesewas("12abc"), null);
  assert.equal(isDate("2027-02-30"), false);
});

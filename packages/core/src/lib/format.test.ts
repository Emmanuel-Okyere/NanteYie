import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestFree } from "./format";

test("nearest free dates are close, never taken, never past, and fit the whole journey", () => {
  const near = (taken: string[], date: string, days = 1, first = "2027-01-01") => nearestFree(taken, date, days, first, "2027-12-31");
  assert.deepEqual(near(["2027-01-16"], "2027-01-16"), ["2027-01-14", "2027-01-15", "2027-01-17"]);
  assert.deepEqual(near(["2027-01-16", "2027-01-15", "2027-01-17"], "2027-01-16"), ["2027-01-13", "2027-01-14", "2027-01-18"]);
  // a two-day journey can't start the day before a taken day
  assert.deepEqual(near(["2027-01-16"], "2027-01-16", 2), ["2027-01-14", "2027-01-17", "2027-01-18"]);
  assert.deepEqual(near(["2027-01-01"], "2027-01-01"), ["2027-01-02", "2027-01-03", "2027-01-04"]);
});

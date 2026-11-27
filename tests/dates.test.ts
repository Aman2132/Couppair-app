import { test } from "node:test";
import assert from "node:assert/strict";
import { validDate, localDate } from "../src/domain/dates.ts";
test("rejects impossible calendar dates and invalid times", () => {
  assert.equal(validDate("2026-02-31"), false);
  assert.equal(validDate("2026-13-01"), false);
  assert.equal(validDate("2026-12-05 24:00", true), false);
  assert.equal(validDate("2026-12-05 17:90", true), false);
  assert.equal(validDate("2026-12-05 17:30"), false);
});
test("accepts leap years and optional plan times", () => {
  assert.equal(validDate("2028-02-29"), true);
  assert.equal(validDate("2026-12-05 17:30", true), true);
  assert.equal(localDate(new Date(2026, 0, 2)), "2026-01-02");
});

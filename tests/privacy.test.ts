import { test } from "node:test";
import assert from "node:assert/strict";
import { notificationsAllowed } from "../src/domain/privacy.ts";
const prefs = { enabled: true, quiet: true, from: "22:00", to: "08:00" };
const at = (h: number, m = 0) => new Date(2026, 10, 27, h, m);
test("overnight quiet hours silence both sides of midnight, including start", () => {
  assert.equal(notificationsAllowed(prefs, at(22)), false);
  assert.equal(notificationsAllowed(prefs, at(1)), false);
  assert.equal(notificationsAllowed(prefs, at(7, 59)), false);
  assert.equal(notificationsAllowed(prefs, at(8)), true);
});
test("daytime quiet hours and disabled banners", () => {
  assert.equal(
    notificationsAllowed({ ...prefs, from: "09:00", to: "17:00" }, at(12)),
    false,
  );
  assert.equal(
    notificationsAllowed({ ...prefs, from: "09:00", to: "17:00" }, at(18)),
    true,
  );
  assert.equal(
    notificationsAllowed({ ...prefs, enabled: false, quiet: false }, at(12)),
    false,
  );
});
test("equal start and end means quiet all day; quiet toggle restores delivery", () => {
  assert.equal(
    notificationsAllowed({ ...prefs, from: "08:00", to: "08:00" }, at(12)),
    false,
  );
  assert.equal(notificationsAllowed({ ...prefs, quiet: false }, at(23)), true);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDaysYmd,
  computeQuizMatch,
  coupleCameraTarget,
  daysBetweenDates,
  daysUntilUnlock,
  doodleStrokeToSvgPath,
  dragonStage,
  dragonUnlocks,
  isTimeCapsuleLocked,
  midpointBetween,
  nestTimeOfDay,
  nextAnniversaryInfo,
  pickRouletteDate,
  promptForDate,
  quizRoundQuestions,
  randomizeDragonDesign,
} from "../src/domain/couples.ts";
import type { Place } from "../src/domain/models.ts";

test("daily prompt is deterministic per date and changes with offset", () => {
  const first = promptForDate("2026-12-02", 0);
  const same = promptForDate("2026-12-02", 0);
  const next = promptForDate("2026-12-02", 1);
  assert.equal(first, same);
  assert.notEqual(first, next);
  assert.ok(first.length > 10);
});

test("anniversary calculations return days together and upcoming milestone", () => {
  assert.equal(daysBetweenDates("2026-06-14", "2026-12-02"), 171);
  const info = nextAnniversaryInfo("2026-06-14", "2026-12-02");
  assert.equal(info.daysTogether, 171);
  assert.equal(info.nextMilestoneLabel, "200 days");
  assert.equal(info.daysUntilMilestone, 29);

  const beforeYear = nextAnniversaryInfo("2025-12-10", "2026-12-02");
  assert.equal(beforeYear.nextMilestoneLabel, "1 yr anniversary");
  assert.equal(beforeYear.daysUntilMilestone, 8);
});

test("dragon evolution stages advance across XP thresholds", () => {
  assert.equal(dragonStage(0).stage, "Hatchling");
  assert.equal(dragonStage(49).level, 1);
  assert.equal(dragonStage(50).stage, "Sprout");
  assert.equal(dragonStage(150).stage, "Cloudwing");
  assert.equal(dragonStage(350).stage, "Sky Guardian");
  assert.equal(dragonStage(350).nextXp, null);
  assert.equal(dragonStage(350).progress, 1);
});

test("time capsule lock stays sealed until unlockDate arrives", () => {
  assert.equal(isTimeCapsuleLocked(undefined, "2026-12-02"), false);
  assert.equal(isTimeCapsuleLocked("2026-12-10", "2026-12-02"), true);
  assert.equal(daysUntilUnlock("2026-12-10", "2026-12-02"), 8);
  assert.equal(isTimeCapsuleLocked("2026-12-02", "2026-12-02"), false);
  assert.equal(addDaysYmd("2026-12-02", 7), "2026-12-09");
});

test("midpoint, date roulette, and SVG doodle path helpers work accurately", () => {
  const mid = midpointBetween(
    { latitude: 27.7, longitude: 85.3 },
    { latitude: 27.74, longitude: 85.34 },
  );
  assert.ok(Math.abs(mid.latitude - 27.72) < 1e-6);
  assert.ok(Math.abs(mid.longitude - 85.32) < 1e-6);

  const places: Place[] = [
    { id: "1", title: "Tea House", note: "Cozy", date: "", status: "idea" },
    {
      id: "2",
      title: "Already Visited",
      note: "Done",
      date: "",
      status: "visited",
    },
  ];
  const pick = pickRouletteDate(places, 0);
  assert.equal(pick.title, "Tea House");
  assert.equal(pick.placeId, "1");

  const fallback = pickRouletteDate([], 1);
  assert.ok(fallback.title.length > 0);

  assert.equal(doodleStrokeToSvgPath([]), "");
  assert.equal(
    doodleStrokeToSvgPath([
      [10, 20],
      [30, 40],
    ]),
    "M 10.0 20.0 L 30.0 40.0",
  );
});

test("coupleCameraTarget zooms to user alone, frames nearby partner at max fit zoom, and ignores far-away partner", () => {
  const user = { latitude: 27.6734, longitude: 85.325 };

  const solo = coupleCameraTarget(user, null);
  assert.equal(solo.mode, "user");
  assert.deepEqual(solo.centerCoordinate, [user.longitude, user.latitude]);
  assert.equal(solo.zoomLevel, 16.3);
  assert.equal(solo.pitch, 58);

  const nearby = coupleCameraTarget(user, {
    latitude: user.latitude + 0.012,
    longitude: user.longitude + 0.014,
  });
  assert.equal(nearby.mode, "couple");
  assert.ok(
    Math.abs(nearby.centerCoordinate[1] - (user.latitude + 0.006)) < 1e-6,
  );
  assert.ok(
    Math.abs(nearby.centerCoordinate[0] - (user.longitude + 0.007)) < 1e-6,
  );
  assert.ok(nearby.zoomLevel < 16.3 && nearby.zoomLevel > 12.0);

  const veryClose = coupleCameraTarget(user, {
    latitude: user.latitude + 0.0002,
    longitude: user.longitude + 0.0002,
  });
  assert.equal(veryClose.mode, "couple");
  assert.equal(veryClose.zoomLevel, 16.3);
  assert.equal(veryClose.pitch, 58);

  const acrossCity = coupleCameraTarget(user, {
    latitude: user.latitude + 0.12,
    longitude: user.longitude + 0.12,
  });
  assert.equal(acrossCity.mode, "couple");
  assert.ok(acrossCity.zoomLevel < 12.5);
  assert.equal(acrossCity.pitch, 0);

  const tooFar = coupleCameraTarget(user, {
    latitude: user.latitude + 1.5,
    longitude: user.longitude + 1.5,
  });
  assert.equal(tooFar.mode, "user");
  assert.deepEqual(tooFar.centerCoordinate, [user.longitude, user.latitude]);
  assert.equal(tooFar.zoomLevel, 16.3);
  assert.equal(tooFar.pitch, 58);
});

test("nestTimeOfDay, dragonUnlocks, Couple Sync quiz, and randomizer work as expected", () => {
  assert.equal(nestTimeOfDay(8).id, "morning");
  assert.equal(nestTimeOfDay(14).id, "afternoon");
  assert.equal(nestTimeOfDay(19).id, "evening");
  assert.equal(nestTimeOfDay(23).id, "night");

  const locked = dragonUnlocks(10, 1, 1);
  assert.equal(locked.bowtie, false);
  assert.equal(locked.halo, false);
  assert.equal(locked.wizard, false);
  assert.equal(locked.pearlescent, false);

  const unlocked = dragonUnlocks(160, 4, 3);
  assert.equal(unlocked.bowtie, true);
  assert.equal(unlocked.halo, true);
  assert.equal(unlocked.wizard, true);
  assert.equal(unlocked.pearlescent, true);

  assert.equal(quizRoundQuestions(0).length, 3);
  const fullSync = computeQuizMatch([0, 1, 0], [0, 1, 0]);
  assert.equal(fullSync.matches, 3);
  assert.equal(fullSync.percent, 100);
  const partial = computeQuizMatch([0, 1, 0], [0, 0, 1]);
  assert.equal(partial.matches, 1);
  assert.equal(partial.percent, 33);

  const rolled = randomizeDragonDesign("Nova", locked, 42);
  assert.equal(rolled.name, "Nova");
  assert.notEqual(rolled.finish, "pearlescent");
  assert.ok(!["bowtie", "halo", "wizard"].includes(rolled.accessory));
});

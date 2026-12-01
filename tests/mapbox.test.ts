import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAPBOX_3D_PITCH,
  MAPBOX_LOCATE_ZOOM,
  MAPBOX_MIN_3D_ZOOM,
  MAPBOX_SPOT_ZOOM,
  isPublicMapboxToken,
  snapMapStyleConfig,
} from "../src/config/mapbox.ts";
import { describeMapStartupError } from "../src/services/mapStartup.ts";

test("Mapbox accepts a pasted public token and never accepts secret or missing credentials", () => {
  assert.equal(
    isPublicMapboxToken("  pk.example_public_token_for_test_only  "),
    true,
  );
  for (const value of [
    undefined,
    "",
    "pk.",
    "sk.example_secret_token_for_test_only",
    "pk.example public token invalid",
    "https://example.com/token",
  ]) {
    assert.equal(isPublicMapboxToken(value), false, String(value));
  }
});

test("a stale Metro module requires a server restart rather than an APK update", () => {
  const failure = describeMapStartupError(
    new Error('Requiring unknown module "1925". Try restarting Metro.'),
  );
  assert.equal(failure.kind, "metro-restart");
  assert.match(failure.hint, /npm start -- --clear/);
  assert.doesNotMatch(failure.message, /installed app needs an update/);
});

test("only missing native code asks for an updated APK; other startup errors stay distinct", () => {
  assert.equal(
    describeMapStartupError(
      new Error("@rnmapbox/maps native code not available."),
    ).kind,
    "native-update",
  );
  assert.equal(
    describeMapStartupError(new Error("Map SDK initialization failed")).kind,
    "startup",
  );
  assert.equal(
    describeMapStartupError(
      new Error("Token rejected: sk.example_secret_value"),
    ).detail,
    "Token rejected: [redacted token]",
  );
});

test("Snap Map style enables 3D extruded buildings, facades, landmarks, trees and tilted street camera", () => {
  const day = snapMapStyleConfig(false);
  const night = snapMapStyleConfig(true);
  assert.equal(day.show3dObjects, true);
  assert.equal(day.show3dBuildings, true);
  assert.equal(day.show3dFacades, true);
  assert.equal(day.show3dLandmarks, true);
  assert.equal(day.show3dTrees, true);
  assert.equal(day.lightPreset, "day");
  assert.equal(night.lightPreset, "night");
  assert.notEqual(day.colorBuildings, night.colorBuildings);
  assert.ok(MAPBOX_3D_PITCH >= 50 && MAPBOX_3D_PITCH <= 65);
  assert.ok(MAPBOX_LOCATE_ZOOM >= MAPBOX_MIN_3D_ZOOM);
  assert.ok(MAPBOX_SPOT_ZOOM >= MAPBOX_LOCATE_ZOOM);
});

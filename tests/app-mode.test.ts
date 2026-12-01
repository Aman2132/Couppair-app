import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  normalizeSimulationState,
  type AppState,
} from "../src/domain/models.ts";

test("initialState defaults to test mode with guest account", () => {
  const s = initialState();
  assert.equal(s.mode, "test");
  assert.deepEqual(s.account, {
    signedIn: false,
    email: "",
    provider: "guest",
  });
});

test("normalizeSimulationState preserves production mode and account", () => {
  const prod: AppState = {
    ...initialState(),
    mode: "production",
    account: {
      signedIn: true,
      email: "maya@example.com",
      provider: "email",
    },
  };
  const normalized = normalizeSimulationState(prod);
  assert.equal(normalized.mode, "production");
  assert.deepEqual(normalized.account, {
    signedIn: true,
    email: "maya@example.com",
    provider: "email",
  });
});

test("normalizeSimulationState safely migrates legacy state missing mode and account", () => {
  const legacy = initialState();
  delete legacy.mode;
  delete legacy.account;
  delete legacy.simulation;
  const normalized = normalizeSimulationState(legacy);
  assert.equal(normalized.mode, "test");
  assert.deepEqual(normalized.account, {
    signedIn: false,
    email: "",
    provider: "guest",
  });
  assert.equal(normalized.simulation?.enabled, true);
  assert.equal(normalized.simulation?.activeDevice, "girl");
});


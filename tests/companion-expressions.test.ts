import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Object3D } from "three";
import {
  COMPANION_EXPRESSIONS,
  captureCompanionFrames,
  expressionGroupName,
} from "../src/components/three/companionExpressions.ts";

function buildScene() {
  const scene = new Object3D();
  const nodes = new Map<string, Group>();
  for (const face of COMPANION_EXPRESSIONS) {
    const group = new Group();
    group.name = expressionGroupName(face);
    group.visible = face === "wink";
    scene.add(group);
    nodes.set(face, group);
  }
  return { scene, nodes };
}

test("captures neutral, happy, wink, and surprised frames in order and restores visibility", async () => {
  const { scene, nodes } = buildScene();
  const seen: string[] = [];
  const uris = await captureCompanionFrames(
    scene,
    () => {
      const active = COMPANION_EXPRESSIONS.filter(
        (face) => nodes.get(face)?.visible,
      );
      assert.equal(active.length, 1);
      seen.push(active[0]);
      return `file:///cache/frame-${active[0]}.png`;
    },
    true,
    () => false,
    () => {},
  );
  assert.deepEqual(seen, [...COMPANION_EXPRESSIONS]);
  assert.equal(uris.length, 4);
  for (const face of COMPANION_EXPRESSIONS) {
    assert.equal(nodes.get(face)?.visible, face === "wink");
  }
});

test("disposes temporary snapshots and restores visibility when cancelled mid-capture", async () => {
  const { scene, nodes } = buildScene();
  const disposed: string[] = [];
  let count = 0;
  await assert.rejects(
    () =>
      captureCompanionFrames(
        scene,
        () => {
          count += 1;
          return `file:///cache/frame-${count}.png`;
        },
        true,
        () => count >= 2,
        (uri) => disposed.push(uri),
      ),
    /Capture cancelled/,
  );
  assert.deepEqual(disposed, [
    "file:///cache/frame-1.png",
    "file:///cache/frame-2.png",
  ]);
  assert.equal(nodes.get("wink")?.visible, true);
  assert.equal(nodes.get("neutral")?.visible, false);
});

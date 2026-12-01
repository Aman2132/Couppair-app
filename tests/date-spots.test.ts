import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nearbyDateSpots,
  clearDateSpotCache,
} from "../src/services/dateSpots.ts";
import {
  dateSpotQuery,
  parseDateSpots,
  distanceMeters,
  formatDistance,
  validMapPoint,
  mergeDateSpots,
} from "../src/domain/dateSpots.ts";
import { nearbyLandmarks } from "../src/domain/dateLandmarks.ts";
const origin = { latitude: 27.71, longitude: 85.32 };
test("curated landmarks stay within the searched area and merge without duplicate pins", () => {
  const landmarks = nearbyLandmarks(origin);
  assert.ok(landmarks.some((s) => s.name === "Garden of Dreams"));
  assert.ok(
    landmarks.every(
      (s) =>
        s.distance <= 5000 &&
        s.sourceURL?.startsWith("https://en.wikipedia.org/"),
    ),
  );
  assert.deepEqual(nearbyLandmarks({ latitude: 51.5, longitude: -0.1 }), []);
  assert.deepEqual(nearbyLandmarks({ latitude: NaN, longitude: 0 }), []);
  const duplicate = { ...landmarks[0], id: "node/123", sourceURL: undefined };
  const merged = mergeDateSpots(landmarks, [duplicate]);
  assert.equal(merged.length, landmarks.length);
  assert.ok(merged.find((s) => s.name === duplicate.name)?.sourceURL);
});
test("queries round the search area and reject invalid/injected coordinates", () => {
  const query = dateSpotQuery({
    latitude: 27.710123456,
    longitude: 85.32098765,
  });
  assert.match(query, /5000,27\.710,85\.321/);
  assert.doesNotMatch(query, /710123456/);
  assert.match(query, /park\|garden/);
  assert.throws(() => dateSpotQuery({ latitude: NaN, longitude: 85 }));
  assert.throws(() => dateSpotQuery({ latitude: 91, longitude: 0 }));
  assert.equal(validMapPoint({ latitude: 0, longitude: 181 }), false);
});
test("real POIs support polygons, prioritize linked landmarks, deduplicate and exclude invalid or distant entries", () => {
  const elements = [
    {
      type: "node",
      id: 1,
      lat: 27.7101,
      lon: 85.32,
      tags: { name: "Nearby Cafe", amenity: "cafe" },
    },
    {
      type: "way",
      id: 2,
      center: { lat: 27.7102, lon: 85.3201 },
      tags: { name: "Nearby Cafe", amenity: "cafe" },
    },
    {
      type: "way",
      id: 3,
      center: { lat: 27.72, lon: 85.32 },
      tags: { name: "Garden", leisure: "garden", wikidata: "Q123" },
    },
    {
      type: "node",
      id: 4,
      lat: 40,
      lon: 85,
      tags: { name: "Too far", amenity: "restaurant" },
    },
    {
      type: "node",
      id: 5,
      lat: 27.71,
      lon: 85.32,
      tags: { name: "Private garden", leisure: "garden", access: "private" },
    },
    {
      type: "node",
      id: 6,
      tags: { name: "No coordinates", tourism: "viewpoint" },
    },
    {
      type: "node",
      id: 7,
      lat: 27.71,
      lon: 85.32,
      tags: { name: "Shop", shop: "mall" },
    },
    {
      type: "node",
      id: 8,
      lat: 27.71,
      lon: 85.32,
      tags: { name: 42, amenity: "cafe" },
    },
    null,
  ];
  const spots = parseDateSpots({ elements }, origin);
  assert.deepEqual(
    spots.map((s) => s.name),
    ["Garden", "Nearby Cafe"],
  );
  assert.equal(spots[0].category, "outdoors");
  assert.equal(spots[0].notable, true);
  assert.equal(spots[1].notable, false);
  assert.ok(spots[0].distance > 1000 && spots[0].distance < 1200);
});
test("empty results remain empty and malformed responses fail without inventing suggestions", () => {
  assert.deepEqual(parseDateSpots({ elements: [] }, origin), []);
  assert.throws(() => parseDateSpots({ error: "bad response" }, origin));
  assert.equal(distanceMeters(origin, origin), 0);
  assert.equal(formatDistance(1250), "1.3 km");
  assert.equal(formatDistance(120), "120 m");
});

test("nearby lookup caches repeats, throttles new areas and never turns failed/aborted searches into results", async (context) => {
  let clock = 100000;
  let calls = 0;
  let status = 200;
  context.mock.method(Date, "now", () => clock);
  context.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(
      JSON.stringify({
        elements: [
          {
            type: "node",
            id: 11,
            lat: origin.latitude,
            lon: origin.longitude,
            tags: { name: "Test cafe", amenity: "cafe" },
          },
        ],
      }),
      { status },
    );
  });
  clearDateSpotCache();
  const signal = new AbortController().signal;
  const first = await nearbyDateSpots(origin, signal);
  assert.equal(first.length, 1);
  await nearbyDateSpots(origin, signal);
  assert.equal(calls, 1);
  await assert.rejects(
    nearbyDateSpots({ latitude: 27.72, longitude: 85.32 }, signal),
    /moment/,
  );
  clock += 11000;
  status = 429;
  await assert.rejects(
    nearbyDateSpots({ latitude: 27.72, longitude: 85.32 }, signal),
    /busy/,
  );
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(nearbyDateSpots(origin, aborted.signal), /cancelled/);
  assert.equal(calls, 2);
  clearDateSpotCache();
});

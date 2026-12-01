import {
  DATE_SEARCH_RADIUS,
  distanceMeters,
  validMapPoint,
  type DateSpot,
  type MapPoint,
} from "./dateSpots.ts";

// Small, explicitly curated Kathmandu Valley directory, verified 2026-12-01.
// Names/coordinates are geographic facts; source links are retained with each entry.
// This is a fallback for these landmarks, not a global popularity ranking.
const landmarks: Omit<DateSpot, "distance" | "notable">[] = [
  {
    id: "landmark/patan-durbar-square",
    name: "Patan Durbar Square",
    latitude: 27.6734,
    longitude: 85.325,
    category: "sights",
    address: "Patan, Lalitpur",
    sourceURL: "https://en.wikipedia.org/wiki/Patan_Durbar_Square",
  },
  {
    id: "landmark/central-zoo",
    name: "Central Zoo",
    latitude: 27.6731849,
    longitude: 85.3109334,
    category: "sights",
    address: "Jawalakhel, Lalitpur",
    sourceURL: "https://en.wikipedia.org/wiki/Central_Zoo",
  },
  {
    id: "landmark/garden-of-dreams",
    name: "Garden of Dreams",
    latitude: 27.71417,
    longitude: 85.31472,
    category: "outdoors",
    address: "Tridevi Sadak, Kathmandu",
    sourceURL: "https://en.wikipedia.org/wiki/Garden_of_Dreams",
  },
];

export function nearbyLandmarks(point: MapPoint): DateSpot[] {
  if (!validMapPoint(point)) return [];
  return landmarks
    .map((spot) => ({
      ...spot,
      distance: distanceMeters(point, spot),
      notable: true,
    }))
    .filter((spot) => spot.distance <= DATE_SEARCH_RADIUS)
    .sort((a, b) => a.distance - b.distance);
}

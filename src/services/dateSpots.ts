import {
  dateSpotQuery,
  parseDateSpots,
  type DateSpot,
  type MapPoint,
} from "../domain/dateSpots.ts";
const cache = new Map<string, { at: number; spots: DateSpot[] }>();
const TTL = 5 * 60 * 1000;
const ENDPOINT = "https://overpass-api.de/api/interpreter";
let lastNetworkRequest = 0;
export function clearDateSpotCache() {
  cache.clear();
}
export async function nearbyDateSpots(
  point: MapPoint,
  signal: AbortSignal,
): Promise<DateSpot[]> {
  if (signal.aborted) throw new Error("Search cancelled.");
  const query = dateSpotQuery(point);
  const cached = cache.get(query);
  if (cached && Date.now() - cached.at < TTL) return cached.spots;
  if (Date.now() - lastNetworkRequest < 10000)
    throw new Error("Give nearby search a moment before trying another area.");
  lastNetworkRequest = Date.now();
  const response = await fetch(ENDPOINT, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "couppair/1.0 (nearby date-place discovery)",
    },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!response.ok)
    throw new Error(
      [429, 503, 504].includes(response.status)
        ? "Nearby search is busy. Please try again in a little while."
        : "Nearby places could not load. Check your connection and try again.",
    );
  const data: unknown = await response.json();
  if (data && typeof data === "object" && "remark" in data)
    throw new Error(
      "Nearby search timed out. Try another area or try again shortly.",
    );
  const spots = parseDateSpots(data, point);
  if (signal.aborted) throw new Error("Search cancelled.");
  if (cache.size >= 8) cache.delete(cache.keys().next().value!);
  cache.set(query, { at: Date.now(), spots });
  return spots;
}

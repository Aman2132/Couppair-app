export type MapPoint = { latitude: number; longitude: number };
export type DateCategory =
  "all" | "cafe" | "food" | "outdoors" | "sights" | "movies";
export interface DateSpot extends MapPoint {
  id: string;
  name: string;
  category: Exclude<DateCategory, "all">;
  address: string;
  distance: number;
  notable: boolean;
  sourceURL?: string;
}
export const DATE_CATEGORIES = [
  { id: "all", label: "All spots", icon: "heart" },
  { id: "cafe", label: "Cafés", icon: "coffee" },
  { id: "food", label: "Food", icon: "sun" },
  { id: "outdoors", label: "Outdoors", icon: "feather" },
  { id: "sights", label: "Sights", icon: "camera" },
  { id: "movies", label: "Movies", icon: "film" },
] as const;
export const DATE_SEARCH_RADIUS = 5000;
export function mergeDateSpots(...groups: DateSpot[][]): DateSpot[] {
  const result: DateSpot[] = [];
  for (const spot of groups.flat()) {
    if (
      !result.some(
        (other) =>
          other.id === spot.id ||
          (other.name.toLocaleLowerCase() === spot.name.toLocaleLowerCase() &&
            distanceMeters(other, spot) < 150),
      )
    )
      result.push(spot);
  }
  return result.sort(
    (a, b) => Number(b.notable) - Number(a.notable) || a.distance - b.distance,
  );
}
export function validMapPoint(point: MapPoint): boolean {
  return (
    Number.isFinite(point.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}
export function distanceMeters(a: MapPoint, b: MapPoint): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function formatDistance(meters: number): string {
  return meters < 1000
    ? `${Math.round(meters / 10) * 10} m`
    : `${(meters / 1000).toFixed(1)} km`;
}
export function dateSpotQuery(point: MapPoint): string {
  if (!validMapPoint(point)) throw new Error("Choose a valid map area.");
  const area = `(around:${DATE_SEARCH_RADIUS},${point.latitude.toFixed(3)},${point.longitude.toFixed(3)})`;
  return `[out:json][timeout:18];(
    nwr${area}["amenity"~"^(cafe|restaurant|cinema)$"]["name"];
    nwr${area}["leisure"~"^(park|garden)$"]["name"];
    nwr${area}["tourism"~"^(attraction|museum|viewpoint|gallery)$"]["name"];
  );out center tags 300;`;
}
type OsmElement = {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
};
export function parseDateSpots(data: unknown, origin: MapPoint): DateSpot[] {
  if (
    !data ||
    typeof data !== "object" ||
    !("elements" in data) ||
    !Array.isArray(data.elements)
  )
    throw new Error("Nearby places could not be read. Try again shortly.");
  const seen = new Set<string>();
  const spots: DateSpot[] = [];
  for (const item of data.elements as OsmElement[]) {
    if (
      !item ||
      !item.tags ||
      !item.id ||
      !["node", "way", "relation"].includes(item.type ?? "")
    )
      continue;
    const tags = item.tags;
    const rawName = tags["name:en"] || tags.name;
    if (typeof rawName !== "string") continue;
    const name = rawName.trim();
    const point = {
      latitude: item.lat ?? item.center?.lat ?? NaN,
      longitude: item.lon ?? item.center?.lon ?? NaN,
    };
    if (!name || !validMapPoint(point)) continue;
    const category =
      tags.amenity === "cafe"
        ? "cafe"
        : tags.amenity === "restaurant"
          ? "food"
          : tags.amenity === "cinema"
            ? "movies"
            : ["park", "garden"].includes(tags.leisure)
              ? "outdoors"
              : ["attraction", "museum", "viewpoint", "gallery"].includes(
                    tags.tourism,
                  )
                ? "sights"
                : null;
    if (!category || tags.disused === "yes" || tags.access === "private")
      continue;
    const distance = distanceMeters(origin, point);
    if (distance > DATE_SEARCH_RADIUS + 200) continue;
    const duplicate = spots.some(
      (s) =>
        s.name.toLocaleLowerCase() === name.toLocaleLowerCase() &&
        distanceMeters(s, point) < 100,
    );
    const id = `${item.type}/${item.id}`;
    if (seen.has(id) || duplicate) continue;
    seen.add(id);
    spots.push({
      ...point,
      id,
      name: name.slice(0, 100),
      category,
      distance,
      address: [tags["addr:street"], tags["addr:suburb"], tags["addr:city"]]
        .filter(Boolean)
        .join(", "),
      notable: Boolean(tags.wikidata || tags.wikipedia),
    });
  }
  return spots.sort(
    (a, b) => Number(b.notable) - Number(a.notable) || a.distance - b.distance,
  );
}

import type { DateCategory } from "../domain/dateSpots.ts";

export function isPublicMapboxToken(token: string | undefined): boolean {
  const value = token?.trim() ?? "";
  return value.startsWith("pk.") && value.length > 20 && !/\s/.test(value);
}

// Expo only inlines statically named EXPO_PUBLIC environment variable references.
const value = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
export const MAPBOX_ACCESS_TOKEN = isPublicMapboxToken(value) ? value! : "";
export const MAPBOX_STYLE_URL = "mapbox://styles/mapbox/standard";

export const MAPBOX_3D_PITCH = 58;
export const MAPBOX_LOCATE_ZOOM = 16.3;
export const MAPBOX_SPOT_ZOOM = 16.8;
export const MAPBOX_MIN_3D_ZOOM = 15.2;

export const MAPBOX_INITIAL_CAMERA = {
  centerCoordinate: [85.3206, 27.6915] as [number, number],
  zoomLevel: 2.2,
  pitch: 0,
  heading: 0,
};

export function snapMapStyleConfig(dark: boolean) {
  return {
    theme: "default" as const,
    lightPreset: (dark ? "night" : "day") as "night" | "day",
    colorLand: dark ? "#141C28" : "#EEF2F7",
    colorGreenspaces: dark ? "#18382D" : "#B4E6B0",
    colorWater: dark ? "#102B40" : "#78CBE8",
    colorRoads: dark ? "#253247" : "#FFFFFF",
    colorMotorways: dark ? "#4A5D7E" : "#FFDA7B",
    colorBuildings: dark ? "#26344B" : "#E2E8F0",
    showPointOfInterestLabels: true,
    showTransitLabels: false,
    showPedestrianRoads: true,
    show3dObjects: true,
    show3dBuildings: true,
    show3dFacades: true,
    show3dLandmarks: true,
    show3dTrees: true,
  };
}

export const SNAP_CATEGORY_COLORS: Record<
  DateCategory,
  { accent: string; soft: string; darkSoft: string }
> = {
  all: { accent: "#FF4D6D", soft: "#FFE8ED", darkSoft: "#3F1E28" },
  cafe: { accent: "#E07A5F", soft: "#FDECE7", darkSoft: "#3B2621" },
  food: { accent: "#F59E0B", soft: "#FEF3C7", darkSoft: "#3B2E16" },
  outdoors: { accent: "#10B981", soft: "#DDFBEE", darkSoft: "#15372C" },
  sights: { accent: "#3B82F6", soft: "#E0EEFF", darkSoft: "#1B2E4B" },
  movies: { accent: "#8B5CF6", soft: "#EDE9FE", darkSoft: "#2C2247" },
};

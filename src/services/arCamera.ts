import type { ComponentType } from "react";
import { PermissionsAndroid, Platform, type ViewProps } from "react-native";
import { requireNativeView, requireOptionalNativeModule } from "expo";

export type ArFilterId =
  | "none"
  | "dragon"
  | "dog"
  | "horror"
  | "bg_twintowers"
  | "bg_starlight"
  | "bg_sakura"
  | "hearts"
  | "crown"
  | "shades";

export type ArColorTone = "normal" | "warm" | "rose" | "vintage" | "noir";

export interface ArFilterOption {
  id: ArFilterId;
  label: string;
  emoji: string;
  category: "none" | "face" | "background";
}

export const AR_FILTERS: readonly ArFilterOption[] = [
  { id: "none", label: "Natural", emoji: "✨", category: "none" },
  { id: "dragon", label: "Dragon", emoji: "🐉", category: "face" },
  { id: "dog", label: "Puppy", emoji: "🐶", category: "face" },
  { id: "horror", label: "Horror", emoji: "👻", category: "face" },
  {
    id: "bg_twintowers",
    label: "Twin Towers",
    emoji: "🏙️",
    category: "background",
  },
  {
    id: "bg_starlight",
    label: "Starlight",
    emoji: "🌌",
    category: "background",
  },
  { id: "bg_sakura", label: "Sakura", emoji: "🌸", category: "background" },
  { id: "hearts", label: "Hearts", emoji: "💗", category: "face" },
  { id: "crown", label: "Crown", emoji: "💐", category: "face" },
  { id: "shades", label: "Shades", emoji: "🕶️", category: "face" },
];

export const AR_COLOR_TONES: readonly {
  id: ArColorTone;
  label: string;
}[] = [
  { id: "normal", label: "Normal" },
  { id: "warm", label: "Golden" },
  { id: "rose", label: "Rose" },
  { id: "vintage", label: "Film" },
  { id: "noir", label: "Noir" },
];

export interface ArCameraViewProps extends ViewProps {
  facing: "front" | "back";
  filterId: ArFilterId;
  colorTone: ArColorTone;
  hornColor: string;
  bodyColor: string;
  flashEnabled: boolean;
}

interface ArCameraNativeModule {
  capturePhotoAsync(): Promise<{ uri: string }>;
}

const nativeModule =
  Platform.OS === "android"
    ? requireOptionalNativeModule<ArCameraNativeModule>("ArCamera")
    : null;

let NativeView: ComponentType<ArCameraViewProps> | null = null;
if (Platform.OS === "android" && nativeModule) {
  try {
    NativeView = requireNativeView<ArCameraViewProps>("ArCamera");
  } catch {
    NativeView = null;
  }
}

export const arCameraAvailable = nativeModule !== null && NativeView !== null;
export const ArCameraNativeView = NativeView;

export async function hasArCameraPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
}

export async function requestArCameraPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const already = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.CAMERA,
  );
  if (already) return true;
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.CAMERA,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function captureArPhoto(): Promise<string> {
  if (!nativeModule) {
    throw new Error(
      "Rebuild the Android app (npm run android) to use the live AR camera.",
    );
  }
  const res = await nativeModule.capturePhotoAsync();
  return res.uri;
}

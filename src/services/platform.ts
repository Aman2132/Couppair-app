import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform, Share } from "react-native";
import { AppState, uid } from "../domain/models";
export interface MapProvider {
  configured: boolean;
  description: string;
}
export const mapProvider: MapProvider = {
  configured: false,
  description:
    "Saved places are ready. A map provider has not been connected yet.",
};
export interface PairingService {
  createCode(): string;
  mode: "local-demo";
}
export const pairingService: PairingService = {
  mode: "local-demo",
  createCode: () =>
    "CP-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
};
export async function currentLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted)
    throw new Error(
      "Location access is off. Enable location for couppair in your device settings, then try again.",
    );
  const result = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    latitude: result.coords.latitude,
    longitude: result.coords.longitude,
    at: new Date().toISOString(),
  };
}
export async function pickLocalPhoto(): Promise<string | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8,
  });
  if (result.canceled) return;
  if (Platform.OS === "web") {
    const blob = await (await fetch(result.assets[0].uri)).blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  const file = new File(Paths.document, `memory-${uid()}.jpg`);
  new File(result.assets[0].uri).copy(file);
  return file.uri;
}
export async function deleteLocalPhoto(uri?: string) {
  if (Platform.OS === "web") return;
  if (uri?.startsWith(Paths.document.uri)) {
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}
export async function exportData(state: AppState) {
  const json = JSON.stringify(state, null, 2);
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "couppair-export.json";
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  if (await Sharing.isAvailableAsync()) {
    const file = new File(Paths.cache, "couppair-export.json");
    file.write(json);
    try {
      await Sharing.shareAsync(file.uri, { mimeType: "application/json" });
    } finally {
      if (file.exists) file.delete();
    }
  } else await Share.share({ message: json });
}

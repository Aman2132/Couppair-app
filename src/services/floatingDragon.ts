import { Platform, PermissionsAndroid } from "react-native";
import { requireOptionalNativeModule } from "expo";
export interface FloatingStatus {
  available: boolean;
  overlayAllowed: boolean;
  notificationsAllowed: boolean;
  running: boolean;
  error?: string;
}
interface FloatingModule {
  getStatusAsync(): Promise<FloatingStatus>;
  openPermissionAsync(): Promise<void>;
  startAsync(uri: string, name: string, reducedMotion: boolean): Promise<void>;
  stopAsync(): Promise<void>;
}
// Optional lookup keeps Expo Go, web and iOS fully usable without this module.
const native =
  Platform.OS === "android"
    ? requireOptionalNativeModule<FloatingModule>("FloatingDragon")
    : null;
export const floatingDragonAvailable = native !== null;
export async function floatingStatus(): Promise<FloatingStatus> {
  return native
    ? native.getStatusAsync()
    : {
        available: false,
        overlayAllowed: false,
        notificationsAllowed: false,
        running: false,
      };
}
export async function openFloatingPermission() {
  if (!native)
    throw new Error(
      "Install the Android development build to enable the floating companion.",
    );
  await native.openPermissionAsync();
}
export async function allowFloatingNotifications() {
  if (!native) return false;
  if (Number(Platform.Version) >= 33) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return permission === PermissionsAndroid.RESULTS.GRANTED;
  }
  return (await floatingStatus()).notificationsAllowed;
}
export async function startFloatingDragon(
  uri: string,
  name: string,
  reducedMotion: boolean,
) {
  if (!native)
    throw new Error("This feature needs an Android development build.");
  await native.startAsync(uri, name, reducedMotion);
}
export async function stopFloatingDragon() {
  await native?.stopAsync();
}

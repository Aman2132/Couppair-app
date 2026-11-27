import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "../domain/models";
export interface StateRepository {
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
  clear(): Promise<void>;
}
const KEY = "couppair.local.v1";
export const localRepository: StateRepository = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (
      value.version !== 1 ||
      !value.profile ||
      !value.preferences ||
      !Array.isArray(value.places) ||
      !Array.isArray(value.memories)
    )
      throw new Error("This saved nest could not be read.");
    return value as AppState;
  },
  save: (state) => AsyncStorage.setItem(KEY, JSON.stringify(state)),
  clear: () => AsyncStorage.removeItem(KEY),
};

export const APP_NAME = "couppair";
export type Mood =
  | "Happy"
  | "Calm"
  | "Tired"
  | "Stressed"
  | "Missing you"
  | "Need space"
  | "Excited"
  | "Sad"
  | "Custom";
export const MOODS: Mood[] = [
  "Happy",
  "Calm",
  "Tired",
  "Stressed",
  "Missing you",
  "Need space",
  "Excited",
  "Sad",
  "Custom",
];
export const SUPPORT = [
  "Just listen",
  "Cheer me up",
  "Distract me",
  "Give me a little space",
  "Plan something together",
];
export interface DragonDesign {
  name: string;
  body: string;
  accent: string;
  eyes: "bright" | "sleepy";
  horns: "little" | "curved";
  wings: "petal" | "bat";
  tail: "heart" | "leaf";
  belly: "plain" | "stars";
  accessory:
    "scarf" | "flower" | "crown" | "glasses" | "bag" | "stars" | "none";
}
export interface MoodEntry {
  mood: Mood;
  custom?: string;
  note: string;
  support: string;
  updatedAt: string;
}
export interface Profile {
  name: string;
  dragon: DragonDesign;
  mood: MoodEntry;
}
export interface Pairing {
  status: "new" | "waiting" | "paired";
  code: string;
  selfAccepted: boolean;
  partnerAccepted: boolean;
}
export type PlaceStatus = "idea" | "planned" | "visited" | "favorite";
export interface Place {
  id: string;
  title: string;
  note: string;
  date: string;
  status: PlaceStatus;
  sample?: boolean;
}
export interface Memory {
  id: string;
  title: string;
  date: string;
  placeId?: string;
  note: string;
  sticker: string;
  photo?: string;
  sample?: boolean;
}
export interface NotificationPreferences {
  enabled: boolean;
  quiet: boolean;
  from: string;
  to: string;
}
export interface AppState {
  version: 1;
  onboarded: boolean;
  profile: Profile;
  partner: Profile;
  pairing: Pairing;
  places: Place[];
  memories: Memory[];
  preferences: {
    mapLocationConsent?: boolean;
    reducedMotion: boolean;
    dark: boolean;
    notifications: NotificationPreferences;
  };
  location: {
    status: "off" | "active" | "paused";
    expiresAt: number | null;
    point?: { latitude: number; longitude: number; at: string };
  };
}
export const defaultDragon: DragonDesign = {
  name: "Clover",
  body: "#A4BC94",
  accent: "#E8D9A2",
  eyes: "bright",
  horns: "little",
  wings: "petal",
  tail: "heart",
  belly: "stars",
  accessory: "scarf",
};
export function initialState(): AppState {
  return {
    version: 1,
    onboarded: false,
    profile: {
      name: "",
      dragon: { ...defaultDragon },
      mood: {
        mood: "Calm",
        note: "",
        support: "",
        updatedAt: new Date().toISOString(),
      },
    },
    partner: {
      name: "River",
      dragon: {
        ...defaultDragon,
        name: "Peaches",
        body: "#DCA294",
        accent: "#F7D9A5",
        accessory: "flower",
      },
      mood: {
        mood: "Happy",
        note: "A slow morning and a good cup of coffee.",
        support: "Plan something together",
        updatedAt: new Date().toISOString(),
      },
    },
    pairing: {
      status: "new",
      code: "",
      selfAccepted: false,
      partnerAccepted: false,
    },
    places: [
      {
        id: "sample-1",
        title: "A little café, a long conversation",
        note: "Window seat. Two coffees. Nowhere to rush.",
        date: "",
        status: "idea",
        sample: true,
      },
      {
        id: "sample-2",
        title: "Sunset at the botanical garden",
        note: "Bring a blanket and something sweet.",
        date: "",
        status: "favorite",
        sample: true,
      },
    ],
    memories: [
      {
        id: "sample-memory",
        title: "The afternoon we took the long way",
        date: "2026-11-20",
        note: "No big plans. Just us, getting a little lost and finding a new favorite corner.",
        sticker: "Little love",
        sample: true,
      },
    ],
    preferences: {
      mapLocationConsent: false,
      reducedMotion: false,
      dark: false,
      notifications: {
        enabled: true,
        quiet: false,
        from: "22:00",
        to: "08:00",
      },
    },
    location: { status: "off", expiresAt: null },
  };
}
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

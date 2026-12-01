export const APP_NAME = "couppair";
export type PersonaRole = "girl" | "boy";
export type AppMode = "test" | "production";
export interface AccountInfo {
  signedIn: boolean;
  email: string;
  provider: "email" | "guest";
}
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
export const MOOD_META: Record<
  Mood,
  { emoji: string; color: string; soft: string; darkSoft: string }
> = {
  Happy: {
    emoji: "☀️",
    color: "#F59E0B",
    soft: "#FEF3C7",
    darkSoft: "#3B2E16",
  },
  Calm: {
    emoji: "🌿",
    color: "#10B981",
    soft: "#DDFBEE",
    darkSoft: "#15372C",
  },
  Tired: {
    emoji: "🌙",
    color: "#6366F1",
    soft: "#E0E7FF",
    darkSoft: "#23264A",
  },
  Stressed: {
    emoji: "🌧️",
    color: "#F97316",
    soft: "#FFEDD5",
    darkSoft: "#3D2618",
  },
  "Missing you": {
    emoji: "💗",
    color: "#FF4D6D",
    soft: "#FFE8ED",
    darkSoft: "#3F1E28",
  },
  "Need space": {
    emoji: "🫧",
    color: "#0EA5E9",
    soft: "#E0F2FE",
    darkSoft: "#162E44",
  },
  Excited: {
    emoji: "✨",
    color: "#8B5CF6",
    soft: "#EDE9FE",
    darkSoft: "#2C2247",
  },
  Sad: {
    emoji: "🫂",
    color: "#3B82F6",
    soft: "#DBEAFE",
    darkSoft: "#1B2E4B",
  },
  Custom: {
    emoji: "💫",
    color: "#EC4899",
    soft: "#FCE7F3",
    darkSoft: "#3B1D33",
  },
};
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
    | "scarf"
    | "flower"
    | "crown"
    | "glasses"
    | "bag"
    | "stars"
    | "none";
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
  role?: PersonaRole;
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
  addedBy?: PersonaRole;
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
  addedBy?: PersonaRole;
  sample?: boolean;
}
export interface SharedMoment {
  id: string;
  from: PersonaRole;
  fromName: string;
  dragonName: string;
  label: string;
  sentAt: string;
  seen: boolean;
}
export interface SimulationState {
  enabled: boolean;
  activeDevice: PersonaRole;
  moments: SharedMoment[];
}
export interface NotificationPreferences {
  enabled: boolean;
  quiet: boolean;
  from: string;
  to: string;
}
export interface AppState {
  version: 1;
  mode?: AppMode;
  account?: AccountInfo;
  onboarded: boolean;
  profile: Profile;
  partner: Profile;
  pairing: Pairing;
  places: Place[];
  memories: Memory[];
  simulation?: SimulationState;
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
  body: "#8FB996",
  accent: "#F3DFB2",
  eyes: "bright",
  horns: "little",
  wings: "petal",
  tail: "heart",
  belly: "stars",
  accessory: "scarf",
};
export const defaultPartnerDragon: DragonDesign = {
  name: "Peaches",
  body: "#E8998D",
  accent: "#FBE0B4",
  eyes: "bright",
  horns: "curved",
  wings: "petal",
  tail: "heart",
  belly: "stars",
  accessory: "flower",
};
export function initialState(): AppState {
  return {
    version: 1,
    mode: "test",
    account: {
      signedIn: false,
      email: "",
      provider: "guest",
    },
    onboarded: false,
    profile: {
      name: "",
      role: "girl",
      dragon: { ...defaultPartnerDragon, name: "Clover", body: "#8FB996", accessory: "scarf" },
      mood: {
        mood: "Calm",
        note: "",
        support: "",
        updatedAt: new Date().toISOString(),
      },
    },
    partner: {
      name: "Leo",
      role: "boy",
      dragon: {
        ...defaultPartnerDragon,
        name: "Atlas",
        body: "#7FAEDB",
        accent: "#F7D9A5",
        horns: "curved",
        accessory: "glasses",
      },
      mood: {
        mood: "Happy",
        note: "Saved us a window table and iced lattes for later.",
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
    simulation: {
      enabled: true,
      activeDevice: "girl",
      moments: [],
    },
    places: [
      {
        id: "sample-1",
        title: "Corner café & window seats",
        note: "Two iced matchas, warm pastries, nowhere to rush.",
        date: "",
        status: "idea",
        addedBy: "girl",
        sample: true,
      },
      {
        id: "sample-2",
        title: "Golden hour at the botanical garden",
        note: "Bring a picnic blanket and something sweet.",
        date: "2026-12-06 17:00",
        status: "planned",
        addedBy: "boy",
        sample: true,
      },
      {
        id: "sample-3",
        title: "Late-night rooftop stargazing",
        note: "Hot cocoa in a thermos and our favorite playlist.",
        date: "",
        status: "favorite",
        addedBy: "girl",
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
        addedBy: "girl",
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
export function normalizeSimulationState(state: AppState): AppState {
  const activeDevice: PersonaRole = state.simulation?.activeDevice ?? "girl";
  const otherDevice: PersonaRole = activeDevice === "girl" ? "boy" : "girl";
  return {
    ...state,
    mode: state.mode ?? "test",
    account: state.account ?? {
      signedIn: false,
      email: "",
      provider: "guest",
    },
    profile: {
      ...state.profile,
      role: state.profile.role ?? activeDevice,
    },
    partner: {
      ...state.partner,
      name: state.partner.name || (otherDevice === "boy" ? "Leo" : "Maya"),
      role: state.partner.role ?? otherDevice,
    },
    simulation: {
      enabled: state.simulation?.enabled ?? true,
      activeDevice,
      moments: state.simulation?.moments ?? [],
    },
  };
}
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

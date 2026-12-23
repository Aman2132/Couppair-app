import type { DragonDesign, NestThemeId, Place } from "./models.ts";
import { distanceMeters } from "./dateSpots.ts";

export const DAILY_PROMPTS: readonly string[] = [
  "What's a tiny moment with me this week that made you smile?",
  "If we could teleport to any café in the world right now, where are we sitting?",
  "What's one cozy ritual you never want us to outgrow?",
  "What song instantly reminds you of us?",
  "If our dragons could plan our Saturday from morning to night, what would they pick?",
  "What's a trip we still have to take together someday?",
  "What small thing do I do that always makes you feel loved?",
  "What's your favorite inside joke that only the two of us understand?",
  "Rainy Sunday at home: what are we cooking, watching, or doing?",
  "What's a goal you're excited for us to cheer each other on for this month?",
  "Which photo or memory of us deserves to be framed?",
  "If we had an unplanned free evening tonight, what's your dream move?",
  "What's a hobby or skill you'd love for us to try side-by-side?",
  "What was your favorite first impression of me?",
  "Describe our ideal lazy morning in three words.",
  "What's something new you noticed and appreciated about me lately?",
  "Where did we have the best food together so far?",
  "What kind of surprise always melts your heart?",
  "If we wrote a postcard to ourselves one year from today, what's line one?",
  "What's a movie or show you want to rewatch curled up together?",
  "What scent, season, or weather feels the most like 'us'?",
  "When did you laugh the hardest with me?",
  "What's one place in our city we still haven't explored together?",
  "What does a perfect 10/10 date night look like to you right now?",
];

export function promptForDate(dateYmd: string, offset = 0): string {
  let hash = 0;
  for (let i = 0; i < dateYmd.length; i++) {
    hash = (hash * 31 + dateYmd.charCodeAt(i)) >>> 0;
  }
  const index =
    (((hash + offset) % DAILY_PROMPTS.length) + DAILY_PROMPTS.length) %
    DAILY_PROMPTS.length;
  return DAILY_PROMPTS[index];
}

function parseUtcMidnight(ymd: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return NaN;
  const [, y, m, d] = match;
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}

export function daysBetweenDates(fromYmd: string, toYmd: string): number {
  const a = parseUtcMidnight(fromYmd);
  const b = parseUtcMidnight(toYmd);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function addDaysYmd(ymd: string, days: number): string {
  const ms = parseUtcMidnight(ymd);
  if (Number.isNaN(ms)) return ymd;
  const next = new Date(ms + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

export function nextAnniversaryInfo(
  anniversaryYmd: string,
  todayYmd: string,
): {
  daysTogether: number;
  nextMilestoneLabel: string;
  daysUntilMilestone: number;
} {
  const rawDays = daysBetweenDates(anniversaryYmd, todayYmd);
  const daysTogether = Math.max(0, rawDays);

  // Next 100-day milestone (or 100 days if day 0..99)
  const nextHundred = Math.max(100, (Math.floor(daysTogether / 100) + 1) * 100);
  const daysToHundred = nextHundred - daysTogether;

  // Next yearly anniversary
  const annMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anniversaryYmd);
  const todayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayYmd);
  let daysToYear = 365;
  let nextYearLabel = "1 year anniversary";

  if (annMatch && todayMatch) {
    const annYear = Number(annMatch[1]);
    const annMonth = Number(annMatch[2]);
    const annDay = Number(annMatch[3]);
    const curYear = Number(todayMatch[1]);

    const formatAnn = (yr: number) =>
      `${yr}-${String(annMonth).padStart(2, "0")}-${String(annDay).padStart(2, "0")}`;

    let targetYear = Math.max(curYear, annYear + 1);
    if (curYear > annYear) {
      const thisYearDiff = daysBetweenDates(todayYmd, formatAnn(curYear));
      targetYear = thisYearDiff > 0 ? curYear : curYear + 1;
    }
    const diff = daysBetweenDates(todayYmd, formatAnn(targetYear));
    if (diff > 0) {
      daysToYear = diff;
      const yearCount = Math.max(1, targetYear - annYear);
      nextYearLabel = `${yearCount} yr anniversary`;
    }
  }

  if (daysToYear <= daysToHundred) {
    return {
      daysTogether,
      nextMilestoneLabel: nextYearLabel,
      daysUntilMilestone: daysToYear,
    };
  }
  return {
    daysTogether,
    nextMilestoneLabel: `${nextHundred} days`,
    daysUntilMilestone: daysToHundred,
  };
}

export type DragonStageName =
  "Hatchling" | "Sprout" | "Cloudwing" | "Sky Guardian";

export const DRAGON_STAGES: readonly {
  level: 1 | 2 | 3 | 4;
  stage: DragonStageName;
  minXp: number;
  emoji: string;
  scale: number;
}[] = [
  { level: 1, stage: "Hatchling", minXp: 0, emoji: "🥚", scale: 0.94 },
  { level: 2, stage: "Sprout", minXp: 50, emoji: "🌱", scale: 0.98 },
  { level: 3, stage: "Cloudwing", minXp: 150, emoji: "🪽", scale: 1.02 },
  { level: 4, stage: "Sky Guardian", minXp: 300, emoji: "✨", scale: 1.06 },
];

export function dragonStage(xp: number): {
  stage: DragonStageName;
  level: 1 | 2 | 3 | 4;
  emoji: string;
  nextXp: number | null;
  progress: number;
  scale: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = DRAGON_STAGES[0];
  let next: (typeof DRAGON_STAGES)[number] | null = DRAGON_STAGES[1];

  for (let i = 0; i < DRAGON_STAGES.length; i++) {
    if (safeXp >= DRAGON_STAGES[i].minXp) {
      current = DRAGON_STAGES[i];
      next = DRAGON_STAGES[i + 1] ?? null;
    }
  }

  const progress = next
    ? Math.min(
        1,
        Math.max(
          0,
          (safeXp - current.minXp) / Math.max(1, next.minXp - current.minXp),
        ),
      )
    : 1;

  return {
    stage: current.stage,
    level: current.level,
    emoji: current.emoji,
    nextXp: next ? next.minXp : null,
    progress,
    scale: current.scale,
  };
}

export const NEST_THEMES: Record<
  NestThemeId,
  {
    label: string;
    emoji: string;
    lightColors: readonly [string, string];
    darkColors: readonly [string, string];
    accents: string;
  }
> = {
  cozy: {
    label: "Cozy",
    emoji: "🏡",
    lightColors: ["#FFF0F4", "#EDF6FF"],
    darkColors: ["#29172A", "#142238"],
    accents: "🕯️ ✨",
  },
  starlight: {
    label: "Starlight",
    emoji: "🌌",
    lightColors: ["#EEF2FF", "#F5F3FF"],
    darkColors: ["#111936", "#231942"],
    accents: "🌙 ⭐",
  },
  sakura: {
    label: "Sakura",
    emoji: "🌸",
    lightColors: ["#FFE9F0", "#FFF5F7"],
    darkColors: ["#3A1828", "#24192C"],
    accents: "🌸 🎀",
  },
  campfire: {
    label: "Campfire",
    emoji: "🔥",
    lightColors: ["#FFF3E4", "#FFEAD5"],
    darkColors: ["#351D17", "#231A26"],
    accents: "🪵 🔥",
  },
  botanical: {
    label: "Botanical",
    emoji: "🌿",
    lightColors: ["#E8F8F0", "#EEF6FF"],
    darkColors: ["#112B24", "#152538"],
    accents: "🪴 🍃",
  },
};

export function isTimeCapsuleLocked(
  unlockDate: string | undefined,
  todayYmd: string,
): boolean {
  if (!unlockDate) return false;
  return daysBetweenDates(todayYmd, unlockDate) > 0;
}

export function daysUntilUnlock(unlockDate: string, todayYmd: string): number {
  return Math.max(0, daysBetweenDates(todayYmd, unlockDate));
}

export function midpointBetween(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): { latitude: number; longitude: number } {
  return {
    latitude: (a.latitude + b.latitude) / 2,
    longitude: (a.longitude + b.longitude) / 2,
  };
}

export const COUPLE_FRAME_MAX_DISTANCE_M = 50_000;

export interface CoupleCameraTarget {
  mode: "user" | "couple";
  centerCoordinate: [number, number];
  zoomLevel: number;
  pitch: number;
  heading: number;
  distanceMeters: number;
}

function mercatorY(lat: number): number {
  const clamped = Math.max(-85, Math.min(85, lat));
  const sin = Math.sin((clamped * Math.PI) / 180);
  return Math.log((1 + sin) / (1 - sin)) / 2;
}

export function coupleCameraTarget(
  user: { latitude: number; longitude: number },
  partner: { latitude: number; longitude: number } | null | undefined,
  options?: {
    maxZoom?: number;
    minZoom?: number;
    maxDistanceMeters?: number;
    viewportWidth?: number;
    viewportHeight?: number;
    defaultPitch?: number;
    min3DZoom?: number;
  },
): CoupleCameraTarget {
  const maxZoom = options?.maxZoom ?? 16.3;
  const minZoom = options?.minZoom ?? 8.5;
  const maxDistance = options?.maxDistanceMeters ?? COUPLE_FRAME_MAX_DISTANCE_M;
  const viewportWidth = options?.viewportWidth ?? 390;
  const viewportHeight = options?.viewportHeight ?? 480;
  const defaultPitch = options?.defaultPitch ?? 58;
  const min3DZoom = options?.min3DZoom ?? 15.2;

  if (!partner) {
    return {
      mode: "user",
      centerCoordinate: [user.longitude, user.latitude],
      zoomLevel: maxZoom,
      pitch: defaultPitch,
      heading: -16,
      distanceMeters: 0,
    };
  }

  const dist = distanceMeters(user, partner);
  if (!Number.isFinite(dist) || dist > maxDistance) {
    return {
      mode: "user",
      centerCoordinate: [user.longitude, user.latitude],
      zoomLevel: maxZoom,
      pitch: defaultPitch,
      heading: -16,
      distanceMeters: Number.isFinite(dist) ? dist : 0,
    };
  }

  const mid = midpointBetween(user, partner);
  const lngDelta = Math.abs(user.longitude - partner.longitude);
  const lngFraction = Math.min(lngDelta, 360 - lngDelta) / 360;
  const latFraction =
    Math.abs(mercatorY(user.latitude) - mercatorY(partner.latitude)) / Math.PI;

  // Mapbox v11 uses 512dp world tile size at zoom 0; reserve margin for markers & floating controls.
  const usableW = Math.max(150, viewportWidth - 130);
  const usableH = Math.max(160, viewportHeight - 130);
  const zoomLng =
    lngFraction > 1e-9 ? Math.log2(usableW / (512 * lngFraction)) : maxZoom;
  const zoomLat =
    latFraction > 1e-9 ? Math.log2(usableH / (512 * latFraction)) : maxZoom;
  const rawZoom = Math.min(zoomLng, zoomLat);

  const pitch = rawZoom >= min3DZoom ? defaultPitch : rawZoom >= 13 ? 40 : 0;
  const heading = rawZoom >= min3DZoom ? -12 : 0;
  const margin = pitch >= 45 ? 0.35 : pitch > 0 ? 0.25 : 0.15;
  const zoomLevel = Number(
    Math.max(minZoom, Math.min(maxZoom, rawZoom - margin)).toFixed(2),
  );

  return {
    mode: "couple",
    centerCoordinate: [mid.longitude, mid.latitude],
    zoomLevel,
    pitch,
    heading,
    distanceMeters: dist,
  };
}

export const COZY_FALLBACK_DATES: readonly {
  title: string;
  note: string;
}[] = [
  {
    title: "Bakery crawl & iced lattes",
    note: "Share two pastries and rate the coziest corner table.",
  },
  {
    title: "Golden-hour picnic walk",
    note: "Pack fruit, playlists, and stay until the sky turns pink.",
  },
  {
    title: "Bookstore treasure hunt",
    note: "Pick a surprise book under $15 for each other.",
  },
  {
    title: "Midnight ramen & stargazing",
    note: "Warm bowls followed by a quiet walk under streetlights.",
  },
];

export function pickRouletteDate(
  places: Place[],
  seed = Date.now(),
): { title: string; note: string; placeId?: string } {
  const candidates = places.filter(
    (p) => p.status === "idea" || p.status === "favorite",
  );
  if (candidates.length > 0) {
    const idx = Math.abs(Math.floor(seed)) % candidates.length;
    const chosen = candidates[idx];
    return {
      title: chosen.title,
      note: chosen.note || "Picked by Date Night Roulette!",
      placeId: chosen.id,
    };
  }
  const idx = Math.abs(Math.floor(seed)) % COZY_FALLBACK_DATES.length;
  return COZY_FALLBACK_DATES[idx];
}

export function doodleStrokeToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${(y + 0.1).toFixed(1)}`;
  }
  return points
    .map(
      ([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join(" ");
}

export type NestTimeOfDay = "morning" | "afternoon" | "evening" | "night";

export function nestTimeOfDay(hour: number): {
  id: NestTimeOfDay;
  label: string;
  emoji: string;
  keyColor: string;
  ambientIntensity: number;
} {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 6 && h < 12) {
    return {
      id: "morning",
      label: "Morning Sun",
      emoji: "🌤️",
      keyColor: "#FFF5E0",
      ambientIntensity: 0.9,
    };
  }
  if (h >= 12 && h < 17) {
    return {
      id: "afternoon",
      label: "Daylight",
      emoji: "☀️",
      keyColor: "#FFFDF7",
      ambientIntensity: 0.85,
    };
  }
  if (h >= 17 && h < 21) {
    return {
      id: "evening",
      label: "Golden Hour",
      emoji: "🌅",
      keyColor: "#FFD7BA",
      ambientIntensity: 0.8,
    };
  }
  return {
    id: "night",
    label: "Starry Night",
    emoji: "🌙",
    keyColor: "#CFE2FF",
    ambientIntensity: 0.72,
  };
}

export interface DragonUnlockInfo {
  bowtie: boolean;
  halo: boolean;
  wizard: boolean;
  pearlescent: boolean;
  requirements: {
    bowtie: string;
    halo: string;
    wizard: string;
    pearlescent: string;
  };
}

export function dragonUnlocks(
  xp: number,
  streak: number,
  memoriesCount: number,
): DragonUnlockInfo {
  return {
    bowtie: xp >= 30 || memoriesCount >= 2,
    halo: xp >= 50,
    wizard: xp >= 150,
    pearlescent: streak >= 3,
    requirements: {
      bowtie: "Unlock at 30 XP or 2 memories",
      halo: "Unlock at Lv.2 Sprout (50 XP)",
      wizard: "Unlock at Lv.3 Cloudwing (150 XP)",
      pearlescent: "Unlock with a 3-day care streak",
    },
  };
}

export interface QuizPair {
  prompt: string;
  left: string;
  right: string;
}

export const COUPLE_QUIZ_ROUNDS: readonly (readonly [
  QuizPair,
  QuizPair,
  QuizPair,
])[] = [
  [
    {
      prompt: "Morning drink?",
      left: "☕ Iced Coffee",
      right: "🍵 Matcha Latte",
    },
    {
      prompt: "Dream getaway?",
      left: "🏔️ Cozy Cabin",
      right: "🏖️ Sunset Beach",
    },
    { prompt: "Night vibe?", left: "🎬 Movie Couch", right: "🌃 Late Walk" },
  ],
  [
    {
      prompt: "Sunday breakfast?",
      left: "🥞 Pancakes",
      right: "🥐 Croissants",
    },
    {
      prompt: "Rainy day?",
      left: "🧩 Board Games",
      right: "📚 Bookstore Trip",
    },
    { prompt: "Sweet treat?", left: "🍦 Gelato", right: "🍫 Warm Brownie" },
  ],
  [
    { prompt: "Date pace?", left: "✨ Spontaneous", right: "📅 Planned Out" },
    { prompt: "Music mood?", left: "🎧 Chill Lo-Fi", right: "🎤 Sing-Along" },
    { prompt: "Cozy pet?", left: "🐉 Tiny Dragon", right: "🐱 Sleepy Cat" },
  ],
  [
    {
      prompt: "Dinner pick?",
      left: "🍜 Hot Ramen",
      right: "🍕 Woodfire Pizza",
    },
    { prompt: "Season?", left: "🌸 Spring Bloom", right: "🍂 Crisp Autumn" },
    { prompt: "Surprise?", left: "💌 Love Note", right: "🎁 Mystery Date" },
  ],
];

export function quizRoundQuestions(round: number) {
  const idx =
    ((Math.floor(round) % COUPLE_QUIZ_ROUNDS.length) +
      COUPLE_QUIZ_ROUNDS.length) %
    COUPLE_QUIZ_ROUNDS.length;
  return COUPLE_QUIZ_ROUNDS[idx];
}

export function computeQuizMatch(
  a: readonly (0 | 1)[],
  b: readonly (0 | 1)[],
): { matches: number; total: number; percent: number; badge: string } {
  const total = Math.min(a.length, b.length);
  if (total === 0) {
    return { matches: 0, total: 0, percent: 0, badge: "Play to see!" };
  }
  let matches = 0;
  for (let i = 0; i < total; i++) {
    if (a[i] === b[i]) matches += 1;
  }
  const percent = Math.round((matches / total) * 100);
  const badge =
    percent === 100
      ? "Twin Flames 💞"
      : percent >= 67
        ? "In Sync ✨"
        : "Cute Contrast 🌈";
  return { matches, total, percent, badge };
}

const RANDOM_BODY_TONES = [
  "#8FB996",
  "#E8998D",
  "#7FAEDB",
  "#B497D6",
  "#E6B86A",
  "#DF8BA7",
  "#68B8B2",
] as const;

const RANDOM_ACCENT_TONES = [
  "#F3DFB2",
  "#FBE0B4",
  "#FFD6E0",
  "#D8F3DC",
  "#DBEAFE",
  "#EDE9FE",
] as const;

const RANDOM_EYE_TONES = [
  "#293B30",
  "#2563EB",
  "#7C3AED",
  "#D97706",
  "#E11D48",
  "#0D9488",
] as const;

export function randomizeDragonDesign(
  currentName: string,
  unlocks: DragonUnlockInfo,
  seed = Date.now(),
): DragonDesign {
  const pick = <T>(arr: readonly T[], salt: number): T =>
    arr[Math.abs(Math.floor(seed + salt * 37)) % arr.length];

  const eyes = ["bright", "sleepy", "sparkle", "happy"] as const;
  const horns = ["little", "curved", "antler", "crystal"] as const;
  const wings = ["petal", "bat", "feathered", "fairy"] as const;
  const tails = ["heart", "leaf", "star", "fluffy"] as const;
  const bellies = ["plain", "stars", "hearts", "stripes"] as const;
  const spines = ["classic", "rounded", "crystal", "none"] as const;
  const builds = ["chubby", "balanced", "tall"] as const;
  const finishes = unlocks.pearlescent
    ? (["matte", "glossy", "pearlescent"] as const)
    : (["matte", "glossy"] as const);
  const accessories = [
    "scarf",
    "flower",
    "crown",
    "glasses",
    "bag",
    "stars",
    "beanie",
    "headphones",
    "shades",
    ...(unlocks.bowtie ? (["bowtie"] as const) : []),
    ...(unlocks.halo ? (["halo"] as const) : []),
    ...(unlocks.wizard ? (["wizard"] as const) : []),
  ] as const;

  return {
    name: currentName,
    body: pick(RANDOM_BODY_TONES, 1),
    accent: pick(RANDOM_ACCENT_TONES, 2),
    wingColor: pick(RANDOM_ACCENT_TONES, 3),
    hornColor: pick(RANDOM_ACCENT_TONES, 4),
    eyeColor: pick(RANDOM_EYE_TONES, 5),
    blushColor: "#E696A2",
    finish: pick(finishes, 6),
    spines: pick(spines, 7),
    build: pick(builds, 8),
    eyes: pick(eyes, 9),
    horns: pick(horns, 10),
    wings: pick(wings, 11),
    tail: pick(tails, 12),
    belly: pick(bellies, 13),
    accessory: pick(accessories, 14),
  };
}

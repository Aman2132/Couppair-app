import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AppMode,
  AppState,
  CareLogEntry,
  DoodleStroke,
  MOOD_META,
  PersonaRole,
  initialState,
  normalizeSimulationState,
  uid,
} from "../domain/models";
import { localDate } from "../domain/dates";
import { dragonStage, nextAnniversaryInfo } from "../domain/couples";
import { localRepository } from "../services/storage";
import {
  sendFloatingReaction,
  stopFloatingDragon,
  syncCoupleWidget,
} from "../services/floatingDragon";
import { notificationsAllowed } from "../domain/privacy";

type Update = (fn: (previous: AppState) => AppState) => void;
type CareAction = CareLogEntry["action"];

function applyCare(
  normalized: AppState,
  action: CareAction,
  xpGain: number,
): AppState {
  const today = localDate();
  const active = normalized.simulation!.activeDevice;
  const byName =
    normalized.profile.name || (active === "girl" ? "Maya" : "Leo");
  const prevCare = normalized.petCare ?? {
    xp: 0,
    streak: 0,
    lastCareDate: "",
    careLog: [],
  };
  const sameDay = prevCare.lastCareDate === today;
  const entry: CareLogEntry = {
    id: uid(),
    by: active,
    byName,
    action,
    at: new Date().toISOString(),
  };
  return {
    ...normalized,
    petCare: {
      xp: prevCare.xp + xpGain,
      streak: sameDay ? Math.max(1, prevCare.streak) : prevCare.streak + 1,
      lastCareDate: today,
      lastFedBy: action === "feed" ? active : prevCare.lastFedBy,
      careLog: [entry, ...prevCare.careLog].slice(0, 12),
    },
  };
}

const Context = createContext<{
  state: AppState;
  isProduction: boolean;
  setAppMode: (mode: AppMode) => void;
  update: Update;
  switchDevice: (target?: PersonaRole) => void;
  sendMoment: (label: string) => void;
  markMomentsSeen: () => void;
  careForDragons: (action: CareAction, xpGain?: number) => void;
  submitDailyAnswer: (text: string) => void;
  nextDailyPrompt: () => void;
  saveDoodle: (strokes: DoodleStroke[], caption: string) => void;
  createScratchCard: (title: string, hint: string, when: string) => void;
  revealScratchCard: () => void;
  submitQuizAnswers: (picks: (0 | 1)[]) => void;
  nextQuizRound: () => void;
  ready: boolean;
  error: string;
  retry: () => void;
  reset: () => Promise<void>;
  toast: string;
  notify: (message: string) => void;
} | null>(null);

export function NestProvider({ children }: React.PropsWithChildren) {
  const [state, setState] = useState<AppState>(() =>
    normalizeSimulationState(initialState()),
  );
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [attempt, setAttempt] = useState(0);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let live = true;
    localRepository
      .load()
      .then((saved) => {
        if (live) {
          if (saved) setState(normalizeSimulationState(saved));
          setReady(true);
        }
      })
      .catch(() => {
        if (live)
          setError(
            "Your nest could not be loaded. Retry, or erase local data to start fresh.",
          );
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!ready) return;
    writes.current = writes.current
      .catch(() => {})
      .then(() => localRepository.save(state))
      .catch(() =>
        setError(
          "Changes could not be saved. Free some device storage and retry.",
        ),
      );
  }, [state, ready]);

  useEffect(() => {
    if (!ready || !state.onboarded) return;
    const today = localDate();
    const { daysTogether } = nextAnniversaryInfo(
      state.anniversaryDate ?? "2026-06-14",
      today,
    );
    const stage = dragonStage(state.petCare?.xp ?? 0);
    const myMeta = MOOD_META[state.profile.mood.mood] ?? MOOD_META.Calm;
    const partnerMeta = MOOD_META[state.partner.mood.mood] ?? MOOD_META.Happy;
    const latestMoment = state.simulation?.moments?.[0];
    const latestNote =
      state.doodle?.caption?.trim() ||
      (latestMoment
        ? `${latestMoment.fromName}: ${latestMoment.label}`
        : state.partner.mood.note || "Cozy together in your private nest");

    void syncCoupleWidget({
      myName: state.profile.name || "You",
      partnerName: state.partner.name || "Partner",
      myDragon: state.profile.dragon.name,
      partnerDragon: state.partner.dragon.name,
      myMood: `${myMeta.emoji} ${state.profile.mood.custom || state.profile.mood.mood}`,
      partnerMood: `${partnerMeta.emoji} ${state.partner.mood.custom || state.partner.mood.mood}`,
      daysTogether,
      stageLabel: `${stage.emoji} ${stage.stage} · Lv.${stage.level}`,
      latestNote,
    });
  }, [ready, state]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const switchDevice = (target?: PersonaRole) => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const current = normalized.simulation!.activeDevice;
      const nextRole: PersonaRole =
        target ?? (current === "girl" ? "boy" : "girl");
      if (nextRole === current) return normalized;

      const defaultNextName = nextRole === "girl" ? "Maya" : "Leo";
      const nextProfile = {
        ...normalized.partner,
        role: nextRole,
        name: normalized.partner.name || defaultNextName,
      };
      const nextPartner = {
        ...normalized.profile,
        role: current,
        name: normalized.profile.name || (current === "girl" ? "Maya" : "Leo"),
      };
      const nextPairing = {
        ...normalized.pairing,
        selfAccepted: normalized.pairing.partnerAccepted,
        partnerAccepted: normalized.pairing.selfAccepted,
      };

      const label = nextRole === "girl" ? "Girl's Device" : "Boy's Device";
      setToast(`Switched to ${nextProfile.name} (${label})`);

      return {
        ...normalized,
        profile: nextProfile,
        partner: nextPartner,
        pairing: nextPairing,
        simulation: {
          ...normalized.simulation!,
          activeDevice: nextRole,
        },
      };
    });
  };

  const sendMoment = (label: string) => {
    const active = state.simulation?.activeDevice ?? "girl";
    const fromName = state.profile.name || (active === "girl" ? "Maya" : "Leo");
    void sendFloatingReaction(`${fromName}: ${label}`, "happy");

    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const from = normalized.simulation!.activeDevice;
      const name =
        normalized.profile.name || (from === "girl" ? "Maya" : "Leo");
      const moment = {
        id: uid(),
        from,
        fromName: name,
        dragonName: normalized.profile.dragon.name,
        label,
        sentAt: new Date().toISOString(),
        seen: false,
      };
      if (notificationsAllowed(normalized.preferences.notifications)) {
        const isProd = (normalized.mode ?? "test") === "production";
        setToast(
          isProd
            ? `${normalized.profile.dragon.name} sent "${label}" to ${normalized.partner.name}.`
            : `${normalized.profile.dragon.name} delivered "${label}" to ${normalized.partner.name}'s phone! Switch devices to see it.`,
        );
      }
      return {
        ...normalized,
        simulation: {
          ...normalized.simulation!,
          moments: [moment, ...normalized.simulation!.moments].slice(0, 12),
        },
      };
    });
  };

  const markMomentsSeen = () => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const active = normalized.simulation!.activeDevice;
      return {
        ...normalized,
        simulation: {
          ...normalized.simulation!,
          moments: normalized.simulation!.moments.map((m) =>
            m.from !== active ? { ...m, seen: true } : m,
          ),
        },
      };
    });
  };

  const careForDragons = (action: CareAction, xpGain = 10) => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const next = applyCare(normalized, action, xpGain);
      if (action === "feed" || action === "pet") {
        setToast(
          action === "feed"
            ? `Fed berry treats to your dragons! (+${xpGain} XP)`
            : `Gave your dragons cozy pets! (+${xpGain} XP)`,
        );
      }
      return next;
    });
  };

  const submitDailyAnswer = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const active = normalized.simulation!.activeDevice;
      const today = localDate();
      const basePrompt =
        normalized.dailyPrompt && normalized.dailyPrompt.date === today
          ? normalized.dailyPrompt
          : { date: today, promptOffset: 0, answers: {}, savedToMemory: false };
      const withCare = applyCare(normalized, "spark", 15);
      return {
        ...withCare,
        dailyPrompt: {
          ...basePrompt,
          answers: {
            ...basePrompt.answers,
            [active]: {
              text: trimmed,
              answeredAt: new Date().toISOString(),
            },
          },
        },
      };
    });
    setToast("Daily Spark answered! (+15 XP)");
  };

  const nextDailyPrompt = () => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const today = localDate();
      const prevOffset = normalized.dailyPrompt?.promptOffset ?? 0;
      return {
        ...normalized,
        dailyPrompt: {
          date: today,
          promptOffset: prevOffset + 1,
          answers: {},
          savedToMemory: false,
        },
      };
    });
  };

  const saveDoodle = (strokes: DoodleStroke[], caption: string) => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const active = normalized.simulation!.activeDevice;
      const byName =
        normalized.profile.name || (active === "girl" ? "Maya" : "Leo");
      const withCare = applyCare(normalized, "doodle", 10);
      return {
        ...withCare,
        doodle: {
          strokes,
          caption: caption.trim(),
          by: active,
          byName,
          updatedAt: new Date().toISOString(),
        },
      };
    });
    setToast("Sticky doodle pinned to your nest! (+10 XP)");
  };

  const createScratchCard = (title: string, hint: string, when: string) => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const active = normalized.simulation!.activeDevice;
      const fromName =
        normalized.profile.name || (active === "girl" ? "Maya" : "Leo");
      return {
        ...normalized,
        scratchCard: {
          id: uid(),
          title: title.trim(),
          hint: hint.trim() || "Scratch to reveal tonight's surprise!",
          when: when.trim(),
          from: active,
          fromName,
          revealed: false,
          createdAt: new Date().toISOString(),
        },
      };
    });
    setToast("Surprise scratch card sealed!");
  };

  const revealScratchCard = () => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      if (!normalized.scratchCard || normalized.scratchCard.revealed) {
        return normalized;
      }
      const withCare = applyCare(normalized, "date", 15);
      return {
        ...withCare,
        scratchCard: {
          ...normalized.scratchCard,
          revealed: true,
        },
      };
    });
    setToast("Surprise date revealed! (+15 XP)");
  };

  const submitQuizAnswers = (picks: (0 | 1)[]) => {
    let awarded = false;
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const active = normalized.simulation!.activeDevice;
      const other: PersonaRole = active === "girl" ? "boy" : "girl";
      const prevQuiz = normalized.coupleQuiz ?? { round: 0, answers: {} };
      const nextAnswers = { ...prevQuiz.answers, [active]: picks };
      const bothDone = Boolean(nextAnswers[active] && nextAnswers[other]);
      const shouldReward =
        bothDone && prevQuiz.rewardedRound !== prevQuiz.round;
      const base = shouldReward
        ? applyCare(normalized, "quiz", 20)
        : normalized;
      if (shouldReward) awarded = true;
      return {
        ...base,
        coupleQuiz: {
          ...prevQuiz,
          answers: nextAnswers,
          rewardedRound: shouldReward ? prevQuiz.round : prevQuiz.rewardedRound,
        },
      };
    });
    setToast(
      awarded ? "Couple Sync complete! (+20 XP)" : "Your picks are locked in!",
    );
  };

  const nextQuizRound = () => {
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const prevRound = normalized.coupleQuiz?.round ?? 0;
      return {
        ...normalized,
        coupleQuiz: {
          round: prevRound + 1,
          answers: {},
        },
      };
    });
  };

  const isProduction = (state.mode ?? "test") === "production";

  const setAppMode = (mode: AppMode) => {
    setState((prev) => ({
      ...normalizeSimulationState(prev),
      mode,
    }));
    setToast(
      mode === "production"
        ? "Production Mode active — simulation tools hidden."
        : "Test Mode active — dual-device simulation enabled.",
    );
  };

  const reset = async () => {
    await stopFloatingDragon();
    await writes.current;
    await localRepository.clear();
    setState(normalizeSimulationState(initialState()));
    setError("");
    setReady(true);
  };

  return (
    <Context.Provider
      value={{
        state,
        isProduction,
        setAppMode,
        update: setState,
        switchDevice,
        sendMoment,
        markMomentsSeen,
        careForDragons,
        submitDailyAnswer,
        nextDailyPrompt,
        saveDoodle,
        createScratchCard,
        revealScratchCard,
        submitQuizAnswers,
        nextQuizRound,
        ready,
        error,
        retry: () => {
          setError("");
          if (ready) {
            setState((s) => ({ ...s }));
            setError("");
          } else setAttempt((a) => a + 1);
        },
        reset,
        toast,
        notify: setToast,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useNest() {
  const value = useContext(Context);
  if (!value) throw new Error("NestProvider is missing");
  return value;
}

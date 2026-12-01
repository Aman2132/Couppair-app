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
  PersonaRole,
  initialState,
  normalizeSimulationState,
  uid,
} from "../domain/models";
import { localRepository } from "../services/storage";
import { stopFloatingDragon } from "../services/floatingDragon";
import { notificationsAllowed } from "../domain/privacy";

type Update = (fn: (previous: AppState) => AppState) => void;

const Context = createContext<{
  state: AppState;
  isProduction: boolean;
  setAppMode: (mode: AppMode) => void;
  update: Update;
  switchDevice: (target?: PersonaRole) => void;
  sendMoment: (label: string) => void;
  markMomentsSeen: () => void;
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
        name:
          normalized.profile.name || (current === "girl" ? "Maya" : "Leo"),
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
    setState((prev) => {
      const normalized = normalizeSimulationState(prev);
      const from = normalized.simulation!.activeDevice;
      const fromName =
        normalized.profile.name || (from === "girl" ? "Maya" : "Leo");
      const moment = {
        id: uid(),
        from,
        fromName,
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

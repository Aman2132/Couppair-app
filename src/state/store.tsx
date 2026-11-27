import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, initialState } from "../domain/models";
import { localRepository } from "../services/storage";
import { stopFloatingDragon } from "../services/floatingDragon";
type Update = (fn: (previous: AppState) => AppState) => void;
const Context = createContext<{
  state: AppState;
  update: Update;
  ready: boolean;
  error: string;
  retry: () => void;
  reset: () => Promise<void>;
  toast: string;
  notify: (message: string) => void;
} | null>(null);
export function NestProvider({ children }: React.PropsWithChildren) {
  const [state, setState] = useState(initialState);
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
          if (saved) setState(saved);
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
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  const reset = async () => {
    await stopFloatingDragon();
    await writes.current;
    await localRepository.clear();
    setState(initialState());
    setError("");
    setReady(true);
  };
  return (
    <Context.Provider
      value={{
        state,
        update: setState,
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

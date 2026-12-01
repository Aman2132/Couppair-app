import { useCallback, useEffect, useRef, useState } from "react";
import { currentLocation } from "../../services/platform";
import type { MapPoint } from "../../domain/dateSpots";
export function useMapLocation(
  startNearMe: boolean,
  active: boolean,
  onLocated: (point: MapPoint) => void,
) {
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const started = useRef(false);
  const locating = useRef(false);
  const locate = useCallback(async () => {
    if (locating.current) return;
    locating.current = true;
    setBusy(true);
    setError("");
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        currentLocation(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () =>
              reject(
                new Error(
                  "Your location took too long. Check that device location is on, then try again.",
                ),
              ),
            20000,
          );
        }),
      ]);
      if (mounted.current) {
        const next = { latitude: result.latitude, longitude: result.longitude };
        setPoint(next);
        onLocated(next);
      }
    } catch (e) {
      if (mounted.current)
        setError(
          e instanceof Error
            ? e.message
            : "Your location is unavailable. You can still browse the map.",
        );
    } finally {
      if (timeout) clearTimeout(timeout);
      locating.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [onLocated]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (startNearMe && active && !started.current) {
      started.current = true;
      void locate();
    }
  }, [startNearMe, active, locate]);
  return { point, busy, error, locate };
}

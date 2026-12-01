import { useCallback, useEffect, useRef, useState } from "react";
import { nearbyDateSpots } from "../../services/dateSpots";
import {
  mergeDateSpots,
  type DateSpot,
  type MapPoint,
} from "../../domain/dateSpots";
import { nearbyLandmarks } from "../../domain/dateLandmarks";
export function useDateDiscovery() {
  const [spots, setSpots] = useState<DateSpot[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const lastSearch = useRef(0);
  const search = useCallback(async (point: MapPoint) => {
    if (Date.now() - lastSearch.current < 10000) {
      setError("Give nearby search a moment before trying again.");
      return;
    }
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    lastSearch.current = Date.now();
    setBusy(true);
    setError("");
    const landmarks = nearbyLandmarks(point);
    setSpots(landmarks);
    setSearched(true);
    const timeout = setTimeout(() => request.abort(), 25000);
    try {
      const results = await nearbyDateSpots(point, request.signal);
      if (controller.current === request && !request.signal.aborted)
        setSpots(mergeDateSpots(landmarks, results));
    } catch (e) {
      if (controller.current === request)
        setError(
          request.signal.aborted
            ? "Nearby search took too long. Please try again."
            : e instanceof Error
              ? e.message
              : "Nearby places could not load.",
        );
    } finally {
      clearTimeout(timeout);
      if (controller.current === request) {
        controller.current = null;
        setBusy(false);
      }
    }
  }, []);
  useEffect(
    () => () => {
      const request = controller.current;
      controller.current = null;
      request?.abort();
    },
    [],
  );
  return { spots, busy, error, searched, search };
}

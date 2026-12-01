import { useEffect, useState } from "react";
import { MAPBOX_ACCESS_TOKEN } from "../../config/mapbox";
import { describeMapStartupError } from "../../services/mapStartup";
export type MapboxSDK = typeof import("@rnmapbox/maps").default;
export function useMapboxSDK() {
  const [sdk, setSDK] = useState<MapboxSDK | null>(null);
  const [error, setError] = useState<ReturnType<
    typeof describeMapStartupError
  > | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    async function initialize() {
      try {
        // A guarded static require avoids the deferred module failure in dev clients.
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const mapbox = require("@rnmapbox/maps").default as MapboxSDK;
        await mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
        mapbox.setTelemetryEnabled(false);
        if (live) setSDK(mapbox);
      } catch (e) {
        const failure = describeMapStartupError(e);
        console.warn("[couppair maps] Startup failed:", failure.detail);
        if (live) setError(failure);
      }
    }
    void initialize();
    return () => {
      live = false;
    };
  }, [attempt]);
  return {
    sdk,
    error,
    retry: () => {
      setSDK(null);
      setError(null);
      setAttempt((n) => n + 1);
    },
  };
}

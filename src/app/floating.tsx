import React, { useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, AppState, Linking, Platform } from "react-native";
import { File } from "expo-file-system";
import { Button, Card, Copy, Eyebrow, Screen, Title } from "../components/ui";
import { Dragon } from "../components/Dragon";
import type { CaptureRequest } from "../components/three/capture";
import { COMPANION_EXPRESSIONS } from "../components/three/companionExpressions";
import { closeEditor } from "../services/navigation";
import {
  allowFloatingNotifications,
  floatingStatus,
  openFloatingPermission,
  startFloatingDragon,
  stopFloatingDragon,
  type FloatingStatus,
} from "../services/floatingDragon";
import { useNest } from "../state/store";

export default function FloatingCompanion() {
  const { state } = useNest();
  const [status, setStatus] = useState<FloatingStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [capture, setCapture] = useState<CaptureRequest>();
  const [face, setFace] = useState(0);
  const refresh = useCallback(() => {
    void floatingStatus()
      .then(setStatus)
      .catch(() =>
        setError(
          "Could not read the companion status. Please reopen this screen.",
        ),
      );
  }, []);
  useEffect(() => {
    refresh();
    const listener = AppState.addEventListener("change", (v) => {
      if (v === "active") refresh();
    });
    const timer = setInterval(refresh, 1500);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [refresh]);
  useEffect(() => {
    if (!capture) return;
    const timer = setTimeout(() => {
      setCapture(undefined);
      setBusy(false);
      setError(
        "The 3D preview was not ready. Wait for your dragon to appear, then try again.",
      );
    }, 20000);
    return () => clearTimeout(timer);
  }, [capture]);

  const start = () => {
    setBusy(true);
    setError("");
    setCapture({
      id: Date.now(),
      emotions: true,
      fail: (e) => {
        setError(e.message);
        setCapture(undefined);
        setBusy(false);
      },
      complete: (uri, emotionUris = []) => {
        setCapture(undefined);
        void (async () => {
          const motion =
            state.preferences.reducedMotion ||
            (await AccessibilityInfo.isReduceMotionEnabled());
          await startFloatingDragon(
            uri,
            state.profile.dragon.name,
            motion,
            emotionUris,
          );
        })()
          .catch((e) =>
            setError(
              e instanceof Error
                ? e.message
                : "The floating dragon could not start.",
            ),
          )
          .finally(() => {
            for (const captured of [uri, ...emotionUris]) {
              if (Platform.OS === "android" && captured.startsWith("file:")) {
                try {
                  const file = new File(captured);
                  if (file.exists) file.delete();
                } catch {
                  /* Best-effort temporary capture cleanup. */
                }
              }
            }
            setBusy(false);
            refresh();
          });
      },
    });
  };

  return (
    <Screen>
      <Button
        secondary
        title="Back to settings"
        onPress={() => closeEditor("/settings")}
      />
      <Eyebrow>TAKE A LITTLE COZY WITH YOU</Eyebrow>
      <Title>Your floating companion.</Title>
      <Dragon
        design={state.profile.dragon}
        mood={state.profile.mood.mood}
        size={260}
        visibleOn="/floating"
        capture={capture}
        glossy
        expression={COMPANION_EXPRESSIONS[face]}
      />
      <Button
        secondary
        title="Try another face"
        disabled={busy}
        onPress={() => setFace((v) => (v + 1) % COMPANION_EXPRESSIONS.length)}
      />
      <Copy muted>Expression: {COMPANION_EXPRESSIONS[face]}</Copy>
      <Card>
        <Copy>
          Your little dragon can float over other Android apps. Drag to move it;
          release to snap to the nearest side. While dragging, drop it on the
          bottom × to remove it. Tap to see happy, winking and surprised faces.
          Tap the companion notification to reopen couppair, or choose Stop
          dragon there to stop it.
        </Copy>
        <Copy muted>
          The bubble uses a snapshot rendered from your 3D design, with gentle
          movement. It is not an interactive 3D scene outside the app. It does
          not read your screen, messages, or location.
        </Copy>
        <Copy muted>
          It stops when your phone locks or the screen turns off. It does not
          restart itself.
        </Copy>
      </Card>
      {!status?.available ? (
        <Card>
          <Title small>Android development build required</Title>
          <Copy>
            {Platform.OS === "android"
              ? "Expo Go does not include this custom overlay module. Install a newly built couppair Android app to use it."
              : "Floating above other apps is available in the custom Android app. This device can preview the 3D dragon here."}
          </Copy>
          <Copy muted>
            Build instructions are in the project README. The overlay is
            currently off.
          </Copy>
        </Card>
      ) : (
        <Card>
          <Title small>
            {status.running
              ? "Your dragon is floating"
              : "Floating companion is off"}
          </Title>
          <Copy>
            Display over other apps:{" "}
            {status.overlayAllowed ? "allowed" : "not allowed"}
          </Copy>
          <Copy>
            Stop notification:{" "}
            {status.notificationsAllowed ? "allowed" : "not allowed"}
          </Copy>
          {!status.overlayAllowed ? (
            <Button
              secondary
              title="Allow display over other apps"
              onPress={() => {
                setError("");
                void openFloatingPermission().catch((e) => setError(e.message));
              }}
            />
          ) : null}
          {!status.notificationsAllowed ? (
            <>
              <Button
                secondary
                title="Allow companion notifications"
                onPress={() => {
                  void allowFloatingNotifications()
                    .then((granted) => {
                      if (!granted)
                        setError(
                          "Allow notifications in Android settings so the companion has a visible Stop action.",
                        );
                      refresh();
                    })
                    .catch(() =>
                      setError(
                        "Could not request notification permission. Open Android settings.",
                      ),
                    );
                }}
              />
              <Button
                secondary
                title="Open app notification settings"
                onPress={() => void Linking.openSettings()}
              />
            </>
          ) : null}
          <Button
            title={
              busy
                ? "Preparing your dragon…"
                : status.running
                  ? "Update floating dragon"
                  : "Start floating dragon"
            }
            disabled={
              busy || !status.overlayAllowed || !status.notificationsAllowed
            }
            onPress={start}
          />
          <Button
            secondary
            title="Stop floating dragon"
            disabled={busy || !status.running}
            onPress={() => {
              setBusy(true);
              void stopFloatingDragon()
                .catch(() =>
                  setError(
                    "Could not stop the companion. Choose Stop dragon in the companion notification.",
                  ),
                )
                .finally(() => {
                  setBusy(false);
                  refresh();
                });
            }}
          />
        </Card>
      )}
      {error || status?.error ? (
        <Card>
          <Copy>{error || status?.error}</Copy>
          <Button secondary title="Refresh status" onPress={refresh} />
        </Card>
      ) : null}
    </Screen>
  );
}

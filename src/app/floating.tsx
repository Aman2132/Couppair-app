import React, { useCallback, useEffect, useState } from "react";
import {
  AccessibilityInfo,
  AppState,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { File } from "expo-file-system";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  GradientCard,
  HeaderBar,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../components/ui";
import { Dragon } from "../components/Dragon";
import type { CaptureRequest } from "../components/three/capture";
import { COMPANION_EXPRESSIONS } from "../components/three/companionExpressions";
import { closeEditor } from "../services/navigation";
import {
  allowFloatingNotifications,
  floatingStatus,
  openFloatingPermission,
  sendFloatingReaction,
  startFloatingDragon,
  stopFloatingDragon,
  type FloatingStatus,
} from "../services/floatingDragon";
import { useNest } from "../state/store";

export default function FloatingCompanion() {
  const { state } = useNest();
  const c = useColors();
  const [status, setStatus] = useState<FloatingStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [capture, setCapture] = useState<CaptureRequest>();
  const [face, setFace] = useState(0);
  const [who, setWho] = useState<"mine" | "partner">("mine");
  const targetProfile = who === "mine" ? state.profile : state.partner;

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
            targetProfile.dragon.name,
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
      <HeaderBar
        title="Settings"
        onBack={() => closeEditor("/settings")}
        right={
          <Badge
            icon="layers"
            label={status?.running ? "ACTIVE BUBBLE" : "ANDROID OVERLAY"}
            color={status?.running ? c.emerald : c.accent}
          />
        }
      />

      <GradientCard
        colors={c.isDark ? ["#1C243D", "#2B1933"] : ["#EEF6FF", "#FFF0F5"]}
        style={{ alignItems: "center", paddingVertical: 20, gap: 12 }}
      >
        <Eyebrow color={c.accent}>TAKE A LITTLE COZY WITH YOU</Eyebrow>
        <Title>Your floating companion.</Title>
        <View
          style={[
            styles.whoTrack,
            { backgroundColor: c.isDark ? "#0F172A" : "rgba(255,255,255,0.8)" },
          ]}
        >
          {(
            [
              { id: "mine", label: `My Dragon (${state.profile.dragon.name})` },
              {
                id: "partner",
                label: `${state.partner.name}'s (${state.partner.dragon.name})`,
              },
            ] as const
          ).map((item) => {
            const active = who === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setWho(item.id)}
                style={[
                  styles.whoBtn,
                  active && { backgroundColor: c.card, elevation: 2 },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.whoText,
                    { color: active ? c.accent : c.muted },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Dragon
          design={targetProfile.dragon}
          mood={targetProfile.mood.mood}
          size={235}
          visibleOn="/floating"
          capture={capture}
          glossy
          expression={COMPANION_EXPRESSIONS[face]}
        />
        <Chips
          items={COMPANION_EXPRESSIONS}
          selected={COMPANION_EXPRESSIONS[face]}
          onSelect={(expr) =>
            setFace(Math.max(0, COMPANION_EXPRESSIONS.indexOf(expr)))
          }
        />
      </GradientCard>

      <Card>
        <Row>
          <IconCircle icon="info" color={c.accent} bg={c.accentSoft} />
          <View style={{ flex: 1 }}>
            <Title small>How the bubble works</Title>
            <Copy muted style={{ fontSize: 12 }}>
              Snap-to-edge overlay · Zero screen reading
            </Copy>
          </View>
        </Row>
        <Copy muted>
          Drag {targetProfile.dragon.name} anywhere above other Android apps;
          release to snap to the nearest edge, tap to cycle expressions, or drop
          onto the bottom × target to dismiss. When your partner sends a moment,
          the bubble reacts live!
        </Copy>
      </Card>

      {!status?.available ? (
        <Card>
          <Title small>Android development build required</Title>
          <Copy muted>
            {Platform.OS === "android"
              ? "Expo Go does not include this custom overlay module. Use the custom Android build to launch the bubble."
              : "Floating above other apps is an Android-exclusive feature. You can preview expressions above."}
          </Copy>
        </Card>
      ) : (
        <Card style={{ gap: 13 }}>
          <Title small>
            {status.running
              ? `${targetProfile.dragon.name} is floating!`
              : "Ready to launch"}
          </Title>

          <Row>
            <Copy>Display over other apps</Copy>
            <Badge
              label={status.overlayAllowed ? "Allowed" : "Required"}
              color={status.overlayAllowed ? c.emerald : c.amber}
              bg={
                status.overlayAllowed
                  ? c.isDark
                    ? "#15372C"
                    : "#DDFBEE"
                  : c.isDark
                    ? "#3B2E16"
                    : "#FEF3C7"
              }
            />
          </Row>

          <Row>
            <Copy>Companion stop notification</Copy>
            <Badge
              label={status.notificationsAllowed ? "Allowed" : "Required"}
              color={status.notificationsAllowed ? c.emerald : c.amber}
              bg={
                status.notificationsAllowed
                  ? c.isDark
                    ? "#15372C"
                    : "#DDFBEE"
                  : c.isDark
                    ? "#3B2E16"
                    : "#FEF3C7"
              }
            />
          </Row>

          {!status.overlayAllowed ? (
            <Button
              secondary
              icon="unlock"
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
                icon="bell"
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
            accent
            icon="play"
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
          {status.running ? (
            <Button
              secondary
              icon="heart"
              title="Test live hug bubble"
              onPress={() => {
                void sendFloatingReaction(
                  `${state.partner.name} sent a Warm hug 💞`,
                  "happy",
                ).then((ok) => {
                  if (!ok)
                    setError(
                      "Rebuild the Android app to enable live bubble reactions.",
                    );
                });
              }}
            />
          ) : null}
          <Button
            secondary
            icon="square"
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
          <Copy style={{ color: c.danger }}>{error || status?.error}</Copy>
          <Button secondary title="Refresh status" onPress={refresh} />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  whoTrack: {
    width: "100%",
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    gap: 4,
  },
  whoBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  whoText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
});

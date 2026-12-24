import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  AR_COLOR_TONES,
  AR_FILTERS,
  ArCameraNativeView,
  arCameraAvailable,
  captureArPhoto,
  hasArCameraPermission,
  requestArCameraPermission,
  type ArColorTone,
  type ArFilterId,
} from "../services/arCamera";
import { Button, Card, Copy, SANS_MEDIUM, Title } from "../components/ui";
import { closeEditor } from "../services/navigation";
import { deleteLocalPhoto } from "../services/platform";
import { useNest } from "../state/store";

export default function ArCameraScreen() {
  const { state, notify } = useNest();
  const [permission, setPermission] = useState<
    "checking" | "granted" | "denied"
  >(arCameraAvailable ? "checking" : "denied");
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [filterId, setFilterId] = useState<ArFilterId>("dragon");
  const [toneIndex, setToneIndex] = useState(0);
  const [flash, setFlash] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);

  const activeFilter =
    AR_FILTERS.find((f) => f.id === filterId) ?? AR_FILTERS[0];
  const colorTone: ArColorTone = AR_COLOR_TONES[toneIndex].id;

  useEffect(() => {
    if (!arCameraAvailable) return;
    let live = true;
    void requestArCameraPermission().then((ok) => {
      if (live) setPermission(ok ? "granted" : "denied");
    });
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void hasArCameraPermission().then((ok) => {
          if (live && ok) setPermission("granted");
        });
      }
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, []);

  const snap = () => {
    if (capturing) return;
    setCapturing(true);
    void captureArPhoto()
      .then((uri) => {
        setCapturedUri(uri);
      })
      .catch((e) => {
        notify(e instanceof Error ? e.message : "Could not capture AR photo.");
      })
      .finally(() => setCapturing(false));
  };

  if (capturedUri) {
    return (
      <SafeAreaView style={styles.root}>
        <Image source={{ uri: capturedUri }} style={styles.previewImage} />
        <View style={styles.previewTop}>
          <View style={styles.modePill}>
            <Text style={styles.modePillText}>
              {activeFilter.emoji} {activeFilter.label}
            </Text>
          </View>
        </View>
        <View style={styles.previewActions}>
          <View style={{ flex: 1 }}>
            <Button
              secondary
              icon="rotate-ccw"
              title="Retake"
              onPress={() => {
                const old = capturedUri;
                setCapturedUri(null);
                void deleteLocalPhoto(old);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              accent
              icon="heart"
              title="Save to Memories"
              onPress={() => {
                const uri = capturedUri;
                setCapturedUri(null);
                router.replace({
                  pathname: "/memory",
                  params: {
                    photoUri: uri,
                    suggestedTitle:
                      activeFilter.id === "none"
                        ? "Cozy snapshot"
                        : `${activeFilter.label} moment`,
                  },
                });
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      {/* Live Camera or Graceful Fallback */}
      {arCameraAvailable && permission === "granted" && ArCameraNativeView ? (
        <ArCameraNativeView
          style={StyleSheet.absoluteFill}
          facing={facing}
          filterId={filterId}
          colorTone={colorTone}
          hornColor={
            state.profile.dragon.hornColor || state.profile.dragon.accent
          }
          bodyColor={state.profile.dragon.body}
          flashEnabled={flash}
        />
      ) : (
        <View style={styles.fallbackWrap}>
          <Card style={{ gap: 12, width: "100%", maxWidth: 420 }}>
            <Title small>
              {!arCameraAvailable
                ? "Android development build required"
                : permission === "checking"
                  ? "Preparing live AR camera…"
                  : "Camera permission needed"}
            </Title>
            <Copy muted>
              {!arCameraAvailable
                ? Platform.OS === "android"
                  ? "Rebuild your Android dev client (npm run android) to enable native CameraX + ML Kit AR filters (Dragon, Dog Face, Horror, Twin Towers, and more)."
                  : "Live CameraX AR filters run on the Android native build."
                : permission === "checking"
                  ? "Requesting camera access for live AR filters."
                  : "Allow camera access so couppair can track faces and apply live AR filters."}
            </Copy>
            {arCameraAvailable && permission === "denied" ? (
              <>
                <Button
                  accent
                  icon="camera"
                  title="Allow camera"
                  onPress={() => {
                    void requestArCameraPermission().then((ok) => {
                      setPermission(ok ? "granted" : "denied");
                      if (!ok) {
                        notify(
                          "Camera permission is blocked. Tap 'Open device settings' to enable Camera.",
                        );
                      }
                    });
                  }}
                />
                <Button
                  secondary
                  title="Open device settings"
                  onPress={() => void Linking.openSettings()}
                />
              </>
            ) : null}
            <Button
              secondary
              icon="image"
              title="Pick from gallery instead"
              onPress={() => router.replace("/memory")}
            />
          </Card>
        </View>
      )}

      {/* Top Controls Overlay */}
      <View style={styles.topOverlay} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close AR camera"
          onPress={() => closeEditor("/memories")}
          style={styles.circleBtn}
        >
          <Feather name="x" size={20} color="#FFFFFF" />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cycle color tone"
          onPress={() => setToneIndex((i) => (i + 1) % AR_COLOR_TONES.length)}
          style={styles.tonePill}
        >
          <Feather name="sun" size={14} color="#FDE68A" />
          <Text style={styles.toneText}>{AR_COLOR_TONES[toneIndex].label}</Text>
        </Pressable>

        <View style={styles.topRightRow}>
          {facing === "back" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle camera flash"
              onPress={() => setFlash((v) => !v)}
              style={[
                styles.circleBtn,
                flash && { backgroundColor: "#F59E0B" },
              ]}
            >
              <Feather name="zap" size={18} color="#FFFFFF" />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flip camera"
            onPress={() => {
              setFacing((f) => (f === "front" ? "back" : "front"));
              setFlash(false);
            }}
            style={styles.circleBtn}
          >
            <Feather name="refresh-cw" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Bottom Filter Carousel & Shutter (only when live camera is active) */}
      {arCameraAvailable && permission === "granted" ? (
        <View style={styles.bottomDock} pointerEvents="box-none">
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>
              {activeFilter.category === "background"
                ? "BG REPLACE"
                : activeFilter.category === "face"
                  ? "LIVE FACE AR"
                  : "NO FILTER"}{" "}
              · {activeFilter.label.toUpperCase()}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {AR_FILTERS.map((item) => {
              const active = item.id === filterId;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`AR filter ${item.label}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilterId(item.id)}
                  style={styles.filterItem}
                >
                  <View
                    style={[
                      styles.filterBubble,
                      active && styles.filterBubbleActive,
                    ]}
                  >
                    <Text style={{ fontSize: 24 }}>{item.emoji}</Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.filterLabel, active && { color: "#FDE68A" }]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.shutterRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Capture AR photo"
              disabled={capturing}
              onPress={snap}
              style={({ pressed }) => [
                styles.shutterOuter,
                {
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <View style={styles.shutterInner}>
                {capturing ? (
                  <ActivityIndicator color="#0F172A" size="small" />
                ) : null}
              </View>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#060913",
  },
  fallbackWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  topOverlay: {
    position: "absolute",
    top: 44,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topRightRow: {
    flexDirection: "row",
    gap: 10,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  tonePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  toneText: {
    fontFamily: SANS_MEDIUM,
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  bottomDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 20,
    alignItems: "center",
    gap: 12,
  },
  filterBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
  },
  filterBadgeText: {
    fontFamily: SANS_MEDIUM,
    color: "#F8FAFC",
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  carousel: {
    paddingHorizontal: 16,
    gap: 12,
  },
  filterItem: {
    alignItems: "center",
    gap: 4,
    width: 66,
  },
  filterBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  filterBubbleActive: {
    borderColor: "#FF4D6D",
    borderWidth: 3,
    backgroundColor: "rgba(255, 77, 109, 0.28)",
  },
  filterLabel: {
    fontFamily: SANS_MEDIUM,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  shutterRow: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 2,
  },
  shutterOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: {
    flex: 1,
    width: "100%",
    resizeMode: "cover",
  },
  previewTop: {
    position: "absolute",
    top: 48,
    alignSelf: "center",
  },
  modePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
  },
  modePillText: {
    fontFamily: SANS_MEDIUM,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  previewActions: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    backgroundColor: "#0F172A",
  },
});

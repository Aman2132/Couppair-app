import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  useWindowDimensions,
  View,
} from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import type { Camera } from "@rnmapbox/maps";
import {
  MAPBOX_3D_PITCH,
  MAPBOX_ACCESS_TOKEN,
  MAPBOX_INITIAL_CAMERA,
  MAPBOX_LOCATE_ZOOM,
  MAPBOX_MIN_3D_ZOOM,
  MAPBOX_SPOT_ZOOM,
  MAPBOX_STYLE_URL,
  SNAP_CATEGORY_COLORS,
  snapMapStyleConfig,
} from "../../config/mapbox";
import {
  DATE_CATEGORIES,
  distanceMeters,
  formatDistance,
  type DateCategory,
  type DateSpot,
  type MapPoint,
  validMapPoint,
} from "../../domain/dateSpots";
import { localDate } from "../../domain/dates";
import {
  coupleCameraTarget,
  isTimeCapsuleLocked,
  midpointBetween,
} from "../../domain/couples";
import { useNest } from "../../state/store";
import { clearDateSpotCache } from "../../services/dateSpots";
import {
  Button,
  Card,
  Copy,
  Screen,
  SimulationBar,
  Title,
  useColors,
} from "../ui";
import { MapNotice } from "./MapNotice";
import { useMapboxSDK } from "./useMapboxSDK";
import { useMapLocation } from "./useMapLocation";
import { useDateDiscovery } from "./useDateDiscovery";
import { DateSpotSheet } from "./DateSpotSheet";

const SANS = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: undefined,
});

const SANS_MEDIUM = Platform.select({
  ios: "System",
  android: "sans-serif-medium",
  default: undefined,
});

type CameraCommand = {
  centerCoordinate?: [number, number];
  zoomLevel?: number;
  pitch?: number;
  heading?: number;
  seq: number;
};

function GlassCircleButton({
  label,
  icon,
  onPress,
  busy = false,
  active = false,
  badge,
  dark,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  onPress: () => void;
  busy?: boolean;
  active?: boolean;
  badge?: string;
  dark: boolean;
}) {
  const bg = active
    ? "#0EA5E9"
    : dark
      ? "rgba(18, 25, 36, 0.9)"
      : "rgba(255, 255, 255, 0.93)";
  const fg = active ? "#FFFFFF" : dark ? "#F8FAFC" : "#0F172A";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      style={[
        styles.glassCircle,
        {
          backgroundColor: bg,
          borderColor: dark ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.08)",
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <Feather name={icon} size={19} color={fg} />
      )}
      {badge ? (
        <View style={styles.badgeBubble}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function resolvePartnerPoint(
  userPoint: MapPoint,
  saved: { latitude: number; longitude: number } | undefined,
): MapPoint {
  if (
    saved &&
    validMapPoint({ latitude: saved.latitude, longitude: saved.longitude })
  ) {
    return { latitude: saved.latitude, longitude: saved.longitude };
  }
  return {
    latitude: Math.max(-85, Math.min(85, userPoint.latitude + 0.012)),
    longitude: Math.max(-179, Math.min(179, userPoint.longitude + 0.014)),
  };
}

function DiscoveryMap({
  startNearMe,
  focused,
  onPrivacy,
}: {
  startNearMe: boolean;
  focused: boolean;
  onPrivacy: () => void;
}) {
  const { sdk, error, retry } = useMapboxSDK();
  const { state } = useNest();
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const topOffset = Math.max(insets.top, 10) + 6;
  const dark = state.preferences.dark;
  const reducedMotion = state.preferences.reducedMotion;

  const cameraRef = useRef<Camera | null>(null);
  const seqRef = useRef(0);
  const [mapReady, setMapReady] = useState(false);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(
    null,
  );
  const [zoom, setZoom] = useState<number>(MAPBOX_INITIAL_CAMERA.zoomLevel);
  const [is3D, setIs3D] = useState(true);
  const [heading, setHeading] = useState(0);

  const discovery = useDateDiscovery();
  const { search } = discovery;
  const [center, setCenter] = useState<MapPoint | null>(null);
  const [searchedCenter, setSearchedCenter] = useState<MapPoint | null>(null);
  const [category, setCategory] = useState<DateCategory>("all");
  const [selectedID, setSelectedID] = useState<string | null>(null);
  const [sheetHeight, setSheetHeight] = useState(190);
  const [mapError, setMapError] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  const [partnerVisible, setPartnerVisible] = useState(
    Boolean(state.partnerMapPreview?.enabled),
  );

  const moveCamera = useCallback((next: Omit<CameraCommand, "seq">) => {
    seqRef.current += 1;
    setCameraCommand({ ...next, seq: seqRef.current });
  }, []);

  useEffect(() => {
    if (!mapReady || !cameraCommand || !cameraRef.current) return;
    cameraRef.current.setCamera({
      ...(cameraCommand.centerCoordinate
        ? { centerCoordinate: cameraCommand.centerCoordinate }
        : {}),
      ...(typeof cameraCommand.zoomLevel === "number"
        ? { zoomLevel: cameraCommand.zoomLevel }
        : {}),
      ...(typeof cameraCommand.pitch === "number"
        ? { pitch: cameraCommand.pitch }
        : {}),
      ...(typeof cameraCommand.heading === "number"
        ? { heading: cameraCommand.heading }
        : {}),
      animationMode: reducedMotion ? "none" : "flyTo",
      animationDuration: reducedMotion ? 0 : 850,
    });
  }, [mapReady, cameraCommand, reducedMotion]);

  const frameUserOrCouple = useCallback(
    (userPoint: MapPoint, partner: MapPoint | null) => {
      const target = coupleCameraTarget(userPoint, partner, {
        maxZoom: MAPBOX_LOCATE_ZOOM,
        defaultPitch: MAPBOX_3D_PITCH,
        min3DZoom: MAPBOX_MIN_3D_ZOOM,
        viewportWidth: winWidth,
        viewportHeight: Math.max(
          220,
          winHeight - (topOffset + 120) - sheetHeight,
        ),
      });
      setIs3D(target.pitch >= 25);
      moveCamera({
        centerCoordinate: target.centerCoordinate,
        zoomLevel: target.zoomLevel,
        pitch: target.pitch,
        heading: target.heading,
      });
      return target;
    },
    [moveCamera, sheetHeight, topOffset, winHeight, winWidth],
  );

  const onLocated = useCallback(
    (next: MapPoint) => {
      const activePartner = partnerVisible
        ? resolvePartnerPoint(next, state.partnerMapPreview)
        : null;
      const target = frameUserOrCouple(next, activePartner);
      const searchCenter =
        target.mode === "couple"
          ? {
              latitude: target.centerCoordinate[1],
              longitude: target.centerCoordinate[0],
            }
          : next;
      setCenter(searchCenter);
      setSearchedCenter(searchCenter);
      setSelectedID(null);
      void search(searchCenter);
    },
    [frameUserOrCouple, partnerVisible, search, state.partnerMapPreview],
  );

  const {
    point,
    busy: locating,
    error: locationError,
    locate,
  } = useMapLocation(startNearMe, focused, onLocated);

  const visible = useMemo(
    () =>
      discovery.spots
        .filter((s) => category === "all" || s.category === category)
        .slice(0, 20),
    [discovery.spots, category],
  );
  const savedPins = useMemo(
    () =>
      state.places.filter(
        (p): p is typeof p & { latitude: number; longitude: number } =>
          typeof p.latitude === "number" &&
          typeof p.longitude === "number" &&
          validMapPoint({ latitude: p.latitude, longitude: p.longitude }),
      ),
    [state.places],
  );
  const today = localDate();
  const memoryPins = useMemo(
    () =>
      state.memories
        .filter((m) => !isTimeCapsuleLocked(m.unlockDate, today))
        .map((m) => {
          const linked = m.placeId
            ? state.places.find((p) => p.id === m.placeId)
            : undefined;
          const lat = m.latitude ?? linked?.latitude;
          const lng = m.longitude ?? linked?.longitude;
          if (
            typeof lat !== "number" ||
            typeof lng !== "number" ||
            !validMapPoint({ latitude: lat, longitude: lng })
          ) {
            return null;
          }
          return { ...m, latitude: lat, longitude: lng };
        })
        .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    [state.memories, state.places, today],
  );
  const partnerPoint = useMemo<MapPoint | null>(() => {
    if (!partnerVisible || !point) return null;
    return resolvePartnerPoint(point, state.partnerMapPreview);
  }, [partnerVisible, point, state.partnerMapPreview]);

  function meetHalfway() {
    if (!point || !partnerPoint) return;
    const mid = midpointBetween(point, partnerPoint);
    setIs3D(true);
    setCenter(mid);
    setSearchedCenter(mid);
    setSelectedID(null);
    moveCamera({
      centerCoordinate: [mid.longitude, mid.latitude],
      zoomLevel: 15.8,
      pitch: 56,
      heading: -12,
    });
    void discovery.search(mid);
  }
  const selected = visible.find((s) => s.id === selectedID);
  const showAreaSearch =
    center && (!searchedCenter || distanceMeters(center, searchedCenter) > 600);
  const styleConfig = useMemo(() => snapMapStyleConfig(dark), [dark]);

  function searchArea() {
    if (!center) return;
    setSearchedCenter(center);
    setSelectedID(null);
    void discovery.search(center);
  }

  function selectSpot(spot: DateSpot) {
    setSelectedID(spot.id);
    setIs3D(true);
    moveCamera({
      centerCoordinate: [spot.longitude, spot.latitude],
      zoomLevel: MAPBOX_SPOT_ZOOM,
      pitch: 60,
      heading: 12,
    });
  }

  function toggle3D() {
    const next3D = !is3D;
    setIs3D(next3D);
    const targetCoord: [number, number] | undefined = center
      ? [center.longitude, center.latitude]
      : point
        ? [point.longitude, point.latitude]
        : [85.325, 27.6734];
    moveCamera({
      centerCoordinate: targetCoord,
      zoomLevel: next3D
        ? Math.max(zoom, MAPBOX_LOCATE_ZOOM)
        : Math.max(zoom, 14.5),
      pitch: next3D ? MAPBOX_3D_PITCH : 0,
      heading: next3D ? -16 : 0,
    });
  }

  function enter3DBuildingsView() {
    const target: [number, number] = point
      ? [point.longitude, point.latitude]
      : center && zoom > 6
        ? [center.longitude, center.latitude]
        : [85.325, 27.6734];
    setIs3D(true);
    moveCamera({
      centerCoordinate: target,
      zoomLevel: MAPBOX_LOCATE_ZOOM,
      pitch: MAPBOX_3D_PITCH,
      heading: -16,
    });
    const mapPoint = { latitude: target[1], longitude: target[0] };
    setCenter(mapPoint);
    if (!searchedCenter || distanceMeters(mapPoint, searchedCenter) > 600) {
      setSearchedCenter(mapPoint);
      void discovery.search(mapPoint);
    }
  }

  function stepZoom(delta: number) {
    const nextZoom = Math.max(2, Math.min(19, zoom + delta));
    moveCamera({
      zoomLevel: nextZoom,
      pitch:
        nextZoom >= MAPBOX_MIN_3D_ZOOM && is3D
          ? MAPBOX_3D_PITCH
          : nextZoom < 13
            ? 0
            : undefined,
    });
  }

  if (error)
    return (
      <Screen>
        <Card>
          <MapNotice message={error.message} />
          {__DEV__ ? <Copy muted>{error.hint}</Copy> : null}
          <Button title="Retry map" onPress={retry} />
        </Card>
      </Screen>
    );
  if (!sdk)
    return (
      <Screen>
        <MapNotice message="Loading 3D world…" />
      </Screen>
    );

  const { MapView, Camera: MapCamera, StyleImport, MarkerView } = sdk;
  const dockSurface = dark
    ? "rgba(18, 25, 36, 0.9)"
    : "rgba(255, 255, 255, 0.93)";
  const dockText = dark ? "#F8FAFC" : "#0F172A";
  const dockBorder = dark ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.08)";

  return (
    <View
      style={[styles.root, { backgroundColor: dark ? "#141C28" : "#EEF2F7" }]}
    >
      <MapView
        key={mapAttempt}
        style={styles.map}
        styleURL={MAPBOX_STYLE_URL}
        projection="globe"
        surfaceView={false}
        pitchEnabled
        rotateEnabled
        zoomEnabled
        scrollEnabled
        maxPitch={72}
        logoEnabled
        attributionEnabled
        compassEnabled={false}
        scaleBarEnabled={false}
        logoPosition={{ left: 16, bottom: sheetHeight + 16 }}
        attributionPosition={{ left: 104, bottom: sheetHeight + 16 }}
        onDidFinishLoadingStyle={() => {
          setMapError(false);
          setMapReady(true);
        }}
        onDidFinishLoadingMap={() => {
          setMapError(false);
          setMapReady(true);
        }}
        onMapLoadingError={(payload) => {
          if (!payload?.type || payload.type === "style") setMapError(true);
        }}
        onMapIdle={(event) => {
          const [longitude, latitude] = event.properties.center;
          const next = { longitude, latitude };
          if (validMapPoint(next)) setCenter(next);
          if (Number.isFinite(event.properties.zoom))
            setZoom(event.properties.zoom);
          if (Number.isFinite(event.properties.pitch))
            setIs3D(event.properties.pitch >= 25);
          if (Number.isFinite(event.properties.heading))
            setHeading(event.properties.heading);
        }}
      >
        <MapCamera
          ref={cameraRef}
          defaultSettings={
            cameraCommand?.centerCoordinate
              ? {
                  centerCoordinate: cameraCommand.centerCoordinate,
                  zoomLevel: cameraCommand.zoomLevel ?? MAPBOX_LOCATE_ZOOM,
                  pitch: cameraCommand.pitch ?? MAPBOX_3D_PITCH,
                  heading: cameraCommand.heading ?? -16,
                }
              : MAPBOX_INITIAL_CAMERA
          }
          padding={{
            paddingTop: topOffset + 96,
            paddingBottom: sheetHeight + 24,
            paddingLeft: 24,
            paddingRight: 64,
          }}
        />
        <StyleImport id="basemap" existing config={styleConfig} />

        {point ? (
          <MarkerView
            coordinate={[point.longitude, point.latitude]}
            anchor={{ x: 0.5, y: 0.82 }}
            allowOverlap
          >
            <View
              accessibilityLabel="Your location"
              style={styles.avatarContainer}
            >
              <View style={styles.avatarPulseRing} />
              <View style={styles.avatarBadge}>
                <Image
                  source={require("../../../assets/couppair-dragon-icon.png")}
                  style={styles.avatarImage}
                />
              </View>
              <View style={styles.avatarPointer} />
              <View
                style={[
                  styles.youPill,
                  {
                    backgroundColor: dark ? "#0F172A" : "#FFFFFF",
                  },
                ]}
              >
                <View style={styles.onlineDot} />
                <Text
                  style={[
                    styles.youPillText,
                    { color: dark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {state.profile.name || "You"}
                </Text>
              </View>
            </View>
          </MarkerView>
        ) : null}

        {visible.map((spot) => {
          const catMeta = DATE_CATEGORIES.find((x) => x.id === spot.category)!;
          const palette = SNAP_CATEGORY_COLORS[spot.category];
          const chosen = selected?.id === spot.id;
          return (
            <MarkerView
              key={spot.id}
              coordinate={[spot.longitude, spot.latitude]}
              anchor={{ x: 0.5, y: 1 }}
              allowOverlap={chosen}
              isSelected={chosen}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Show ${spot.name} on map`}
                onPress={() => selectSpot(spot)}
                style={styles.hotspotWrap}
              >
                <View
                  style={[
                    styles.hotspotPin,
                    {
                      width: chosen ? 46 : 36,
                      height: chosen ? 46 : 36,
                      borderRadius: chosen ? 23 : 18,
                      backgroundColor: palette.accent,
                      borderWidth: chosen ? 3 : 2.5,
                      transform: [{ scale: chosen ? 1.06 : 1 }],
                    },
                  ]}
                >
                  <Feather
                    name={catMeta.icon}
                    size={chosen ? 20 : 16}
                    color="#FFFFFF"
                  />
                </View>
                <View
                  style={[
                    styles.hotspotPointer,
                    { borderTopColor: palette.accent },
                  ]}
                />
                <View
                  style={[
                    styles.hotspotLabelPill,
                    {
                      backgroundColor: chosen
                        ? palette.accent
                        : dark
                          ? "rgba(15, 23, 42, 0.9)"
                          : "rgba(255, 255, 255, 0.95)",
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.hotspotLabelText,
                      {
                        color: chosen
                          ? "#FFFFFF"
                          : dark
                            ? "#F8FAFC"
                            : "#0F172A",
                      },
                    ]}
                  >
                    {spot.name}
                  </Text>
                </View>
              </Pressable>
            </MarkerView>
          );
        })}

        {/* Saved Place Heart Pins */}
        {savedPins.map((place) => (
          <MarkerView
            key={`saved-${place.id}`}
            coordinate={[place.longitude, place.latitude]}
            anchor={{ x: 0.5, y: 1 }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Saved place ${place.title}`}
              onPress={() =>
                router.push({ pathname: "/place", params: { id: place.id } })
              }
              style={styles.hotspotWrap}
            >
              <View style={styles.savedHeartPin}>
                <Feather name="heart" size={14} color="#FFFFFF" />
              </View>
              <View
                style={[
                  styles.hotspotLabelPill,
                  {
                    backgroundColor: dark
                      ? "rgba(15, 23, 42, 0.92)"
                      : "rgba(255, 255, 255, 0.96)",
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.hotspotLabelText,
                    { color: dark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  ♥ {place.title}
                </Text>
              </View>
            </Pressable>
          </MarkerView>
        ))}

        {/* Unlocked Memory Polaroid Pins */}
        {memoryPins.map((mem) => (
          <MarkerView
            key={`mem-${mem.id}`}
            coordinate={[mem.longitude, mem.latitude]}
            anchor={{ x: 0.5, y: 1 }}
            allowOverlap
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Memory ${mem.title}`}
              onPress={() =>
                router.push({ pathname: "/memory", params: { id: mem.id } })
              }
              style={styles.polaroidPin}
            >
              {mem.photo ? (
                <Image
                  source={{ uri: mem.photo }}
                  style={styles.polaroidImage}
                />
              ) : (
                <View style={styles.polaroidEmpty}>
                  <Text style={{ fontSize: 15 }}>📸</Text>
                </View>
              )}
              <Text numberOfLines={1} style={styles.polaroidCaption}>
                {mem.title}
              </Text>
            </Pressable>
          </MarkerView>
        ))}

        {/* Opt-In Partner Dragon Preview Pin */}
        {partnerPoint && point ? (
          <MarkerView
            coordinate={[partnerPoint.longitude, partnerPoint.latitude]}
            anchor={{ x: 0.5, y: 0.82 }}
            allowOverlap
          >
            <View
              accessibilityLabel={`${state.partner.name} preview location`}
              style={styles.avatarContainer}
            >
              <View style={styles.partnerBadge}>
                <Image
                  source={require("../../../assets/couppair-dragon-icon.png")}
                  style={styles.avatarImage}
                />
              </View>
              <View
                style={[
                  styles.youPill,
                  { backgroundColor: dark ? "#0F172A" : "#FFFFFF" },
                ]}
              >
                <Text
                  style={[
                    styles.youPillText,
                    { color: dark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {state.partner.name} ·{" "}
                  {formatDistance(distanceMeters(point, partnerPoint))}
                </Text>
              </View>
            </View>
          </MarkerView>
        ) : null}
      </MapView>

      {/* Snap Map Top Floating Overlay */}
      <View
        pointerEvents="box-none"
        style={[styles.topOverlay, { top: topOffset }]}
      >
        <SimulationBar compact />
        <View style={styles.topHeaderRow}>
          <GlassCircleButton
            label="Map privacy and location"
            icon="shield"
            active={startNearMe}
            onPress={onPrivacy}
            dark={dark}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to 3D buildings view"
            onPress={enter3DBuildingsView}
            style={[
              styles.snapHeaderPill,
              {
                backgroundColor: dockSurface,
                borderColor: dockBorder,
              },
            ]}
          >
            <View style={styles.modeBadge}>
              <Text style={styles.modeBadgeText}>
                {is3D && zoom >= MAPBOX_MIN_3D_ZOOM ? "3D" : "MAP"}
              </Text>
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text
                numberOfLines={1}
                style={[styles.snapTitle, { color: dockText }]}
              >
                Our World
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.snapSubtitle,
                  { color: dark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {zoom >= MAPBOX_MIN_3D_ZOOM
                  ? is3D
                    ? "3D buildings · Tilt & explore"
                    : "2D top view · Tap 3D to tilt"
                  : "Tap for 3D street buildings"}
              </Text>
            </View>
          </Pressable>

          <View style={styles.topRightSpacer}>
            <GlassCircleButton
              label="Saved date ideas"
              icon="bookmark"
              badge={
                state.places.length > 0
                  ? String(state.places.length)
                  : undefined
              }
              onPress={() => router.push("/saved-places")}
              dark={dark}
            />
          </View>
        </View>

        {/* Snap Map Category Filter Capsules */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryBar}
        >
          {DATE_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const palette = SNAP_CATEGORY_COLORS[cat.id];
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                accessibilityLabel={cat.label}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setCategory(cat.id);
                  setSelectedID(null);
                }}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: active ? palette.accent : dockSurface,
                    borderColor: active ? palette.accent : dockBorder,
                  },
                ]}
              >
                <Feather
                  name={cat.icon}
                  size={13}
                  color={active ? "#FFFFFF" : palette.accent}
                />
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: active ? "#FFFFFF" : dockText },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Floating Status / Search Toasts */}
        {locating ? (
          <View
            style={[
              styles.floatingToast,
              { backgroundColor: dockSurface, borderColor: dockBorder },
            ]}
          >
            <ActivityIndicator size="small" color="#0EA5E9" />
            <Text style={[styles.toastText, { color: dockText }]}>
              Flying to your 3D neighborhood…
            </Text>
          </View>
        ) : null}

        {locationError ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: dockSurface, borderColor: dockBorder },
            ]}
          >
            <Text style={styles.errorBannerText}>{locationError}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Location settings"
              onPress={() => {
                void Linking.openSettings().catch(() => {});
              }}
              style={styles.smallDarkPill}
            >
              <Text style={styles.smallDarkPillText}>Settings</Text>
            </Pressable>
          </View>
        ) : null}

        {mapError ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: dockSurface, borderColor: dockBorder },
            ]}
          >
            <Text style={[styles.toastText, { color: dockText }]}>
              Map connection interrupted.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reload map"
              onPress={() => {
                setMapError(false);
                setMapReady(false);
                setMapAttempt((n) => n + 1);
              }}
              style={styles.smallDarkPill}
            >
              <Text style={styles.smallDarkPillText}>Reload</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.pillRowCenter} pointerEvents="box-none">
          {zoom < MAPBOX_MIN_3D_ZOOM && !locating ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="3D Street View"
              onPress={enter3DBuildingsView}
              style={[
                styles.floatingActionPill,
                { backgroundColor: "#0F172A" },
              ]}
            >
              <Feather name="layers" size={13} color="#38BDF8" />
              <Text style={styles.floatingActionTextLight}>
                Zoom to 3D buildings
              </Text>
            </Pressable>
          ) : null}
          {showAreaSearch && !discovery.busy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search this area"
              onPress={searchArea}
              style={[
                styles.floatingActionPill,
                {
                  backgroundColor: dockSurface,
                  borderColor: dockBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <Feather name="refresh-cw" size={12} color="#3B82F6" />
              <Text style={[styles.floatingActionText, { color: dockText }]}>
                Search this area
              </Text>
            </Pressable>
          ) : null}
          {point ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                partnerVisible ? "Hide partner pin" : "Show partner preview pin"
              }
              onPress={() => {
                const nextVisible = !partnerVisible;
                setPartnerVisible(nextVisible);
                if (point) {
                  const nextPartner = nextVisible
                    ? resolvePartnerPoint(point, state.partnerMapPreview)
                    : null;
                  frameUserOrCouple(point, nextPartner);
                }
              }}
              style={[
                styles.floatingActionPill,
                {
                  backgroundColor: partnerVisible ? "#FF4D6D" : dockSurface,
                  borderColor: partnerVisible ? "#FF4D6D" : dockBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <Feather
                name="users"
                size={12}
                color={partnerVisible ? "#FFFFFF" : "#FF4D6D"}
              />
              <Text
                style={[
                  styles.floatingActionText,
                  { color: partnerVisible ? "#FFFFFF" : dockText },
                ]}
              >
                {partnerVisible ? `${state.partner.name} On` : "Partner"}
              </Text>
            </Pressable>
          ) : null}
          {partnerPoint && point ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Meet Halfway"
              onPress={meetHalfway}
              style={[
                styles.floatingActionPill,
                { backgroundColor: "#10B981" },
              ]}
            >
              <Feather name="git-merge" size={12} color="#FFFFFF" />
              <Text style={styles.floatingActionTextLight}>Meet Halfway</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Snap Map Right-Side Vertical Floating Controls */}
      <View style={[styles.rightDockWrap, { bottom: sheetHeight + 22 }]}>
        <View
          style={[
            styles.verticalCapsule,
            { backgroundColor: dockSurface, borderColor: dockBorder },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              is3D ? "Switch to 2D overhead map" : "Switch to 3D buildings view"
            }
            onPress={toggle3D}
            style={[styles.capsuleSlot, is3D ? styles.capsuleSlotActive : null]}
          >
            <Text
              style={[
                styles.pitchToggleLabel,
                { color: is3D ? "#FFFFFF" : dockText },
              ]}
            >
              {is3D ? "3D" : "2D"}
            </Text>
          </Pressable>
          <View
            style={[styles.capsuleDivider, { backgroundColor: dockBorder }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom in to 3D buildings"
            onPress={() => stepZoom(1.2)}
            style={styles.capsuleSlot}
          >
            <Feather name="plus" size={18} color={dockText} />
          </Pressable>
          <View
            style={[styles.capsuleDivider, { backgroundColor: dockBorder }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            onPress={() => stepZoom(-1.2)}
            style={styles.capsuleSlot}
          >
            <Feather name="minus" size={18} color={dockText} />
          </Pressable>
          {Math.abs(heading) > 4 ? (
            <>
              <View
                style={[styles.capsuleDivider, { backgroundColor: dockBorder }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset map north"
                onPress={() => moveCamera({ heading: 0 })}
                style={styles.capsuleSlot}
              >
                <Feather name="compass" size={17} color="#EF4444" />
              </Pressable>
            </>
          ) : null}
        </View>

        <GlassCircleButton
          label="Center on my location"
          icon="navigation"
          busy={locating}
          active={Boolean(point)}
          onPress={() => {
            if (startNearMe) void locate();
            else onPrivacy();
          }}
          dark={dark}
        />
      </View>

      <DateSpotSheet
        spots={visible}
        selected={selected}
        onSelect={selectSpot}
        onClearSelection={() => setSelectedID(null)}
        busy={discovery.busy}
        error={discovery.error}
        searched={discovery.searched}
        onSearch={searchArea}
        onHeight={setSheetHeight}
      />
    </View>
  );
}

export function ExploreMap() {
  const { state, update } = useNest();
  const c = useColors();
  const pathname = usePathname();
  const [active, setActive] = useState(AppState.currentState === "active");
  const [opened, setOpened] = useState(false);
  const [nearMe, setNearMe] = useState(
    Boolean(state.preferences.mapLocationConsent),
  );
  const [privacy, setPrivacy] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      setActive(s === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => () => clearDateSpotCache(), []);

  function start(useLocation: boolean) {
    clearDateSpotCache();
    update((s) => ({
      ...s,
      preferences: { ...s.preferences, mapLocationConsent: useLocation },
    }));
    setNearMe(useLocation);
    setPrivacy(false);
    setOpened(true);
  }

  if (!MAPBOX_ACCESS_TOKEN)
    return (
      <Screen>
        <MapNotice message="The 3D map isn't connected yet. Your saved date ideas are ready anytime." />
        <Button
          title="Saved date ideas"
          onPress={() => router.push("/saved-places")}
        />
      </Screen>
    );

  if (privacy || (!opened && !state.preferences.mapLocationConsent))
    return (
      <Screen>
        <View
          style={[
            styles.consentHero,
            {
              backgroundColor: state.preferences.dark ? "#162032" : "#EAF4FB",
              borderColor: c.line,
            },
          ]}
        >
          <View style={styles.consentBadgeRow}>
            <View style={styles.modeBadge}>
              <Text style={styles.modeBadgeText}>3D MAP</Text>
            </View>
            <Text
              style={[
                styles.consentEyebrow,
                { color: state.preferences.dark ? "#93C5FD" : "#0284C7" },
              ]}
            >
              SNAP-STYLE NEIGHBORHOOD VIEW
            </Text>
          </View>
          <Title>Explore your world in 3D.</Title>
          <Copy muted>
            Fly over extruded 3D buildings, trees, landmarks, cafés, and cozy
            date spots around you—with your dragon right on the map.
          </Copy>
        </View>
        <Card>
          <Copy>
            With your permission, couppair reads your location once when the map
            opens to fly into your 3D street view.
          </Copy>
          <Copy muted>
            Mapbox renders the 3D map, and nearby discovery sends an approximate
            5 km area to OpenStreetMap’s Overpass service. Nothing is shared
            with a partner and no background tracking runs.
          </Copy>
          <Copy muted>
            You can change this anytime with the shield button. Browsing without
            GPS still lets you explore 3D buildings anywhere.
          </Copy>
          <Button
            title="Use my location & find date spots"
            onPress={() => start(true)}
          />
          <Button
            secondary
            title="Browse without my location"
            onPress={() => start(false)}
          />
          <Button
            secondary
            title="Saved date ideas"
            onPress={() => router.push("/saved-places")}
          />
        </Card>
      </Screen>
    );

  return (
    <DiscoveryMap
      key={nearMe ? "gps" : "browse"}
      startNearMe={nearMe}
      focused={pathname === "/map" && active}
      onPrivacy={() => setPrivacy(true)}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  topOverlay: {
    position: "absolute",
    left: 12,
    right: 12,
    gap: 9,
  },
  topHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  topRightSpacer: {
    marginRight: 2,
  },
  glassCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
  },
  badgeBubble: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#FF4D6D",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  snapHeaderPill: {
    flex: 1,
    maxWidth: 240,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
  },
  modeBadge: {
    backgroundColor: "#0EA5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  modeBadgeText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  snapTitle: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  snapSubtitle: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 10,
    marginTop: 1,
  },
  categoryBar: {
    gap: 7,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  categoryPillText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 12,
    fontWeight: "700",
  },
  floatingToast: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 5,
  },
  toastText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 12,
    fontWeight: "600",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    elevation: 5,
  },
  errorBannerText: {
    fontFamily: SANS,
    fontStyle: "normal",
    color: "#EF4444",
    fontSize: 12,
    flex: 1,
  },
  smallDarkPill: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  smallDarkPillText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  pillRowCenter: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  floatingActionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    elevation: 5,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  floatingActionText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 12,
    fontWeight: "700",
  },
  floatingActionTextLight: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  rightDockWrap: {
    position: "absolute",
    right: 12,
    alignItems: "center",
    gap: 10,
  },
  verticalCapsule: {
    width: 44,
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
  },
  capsuleSlot: {
    width: 44,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  capsuleSlotActive: {
    backgroundColor: "#0EA5E9",
  },
  capsuleDivider: {
    height: 1,
    width: "100%",
  },
  pitchToggleLabel: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 12,
    fontWeight: "800",
  },
  avatarContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  avatarPulseRing: {
    position: "absolute",
    top: 2,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(14, 165, 233, 0.22)",
    borderWidth: 1.5,
    borderColor: "rgba(14, 165, 233, 0.45)",
  },
  avatarBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#0EA5E9",
    elevation: 6,
    overflow: "hidden",
  },
  avatarImage: {
    width: 76,
    height: 76,
    position: "absolute",
    left: -15,
    top: -14,
  },
  avatarPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#0EA5E9",
    marginTop: -1,
  },
  youPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    elevation: 4,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
  },
  youPillText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 11,
    fontWeight: "700",
  },
  hotspotWrap: {
    alignItems: "center",
    maxWidth: 138,
    padding: 3,
  },
  hotspotPin: {
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
  },
  hotspotPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    marginTop: -1,
  },
  hotspotLabelPill: {
    marginTop: 2,
    maxWidth: 130,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    elevation: 3,
  },
  hotspotLabelText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 10.5,
    fontWeight: "700",
  },
  consentHero: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    gap: 10,
  },
  consentBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  consentEyebrow: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  savedHeartPin: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FF4D6D",
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  polaroidPin: {
    width: 48,
    padding: 3,
    paddingBottom: 5,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(15,23,42,0.12)",
    alignItems: "center",
    elevation: 6,
    gap: 2,
  },
  polaroidImage: {
    width: 40,
    height: 34,
    borderRadius: 5,
  },
  polaroidEmpty: {
    width: 40,
    height: 34,
    borderRadius: 5,
    backgroundColor: "#FFE8ED",
    alignItems: "center",
    justifyContent: "center",
  },
  polaroidCaption: {
    fontFamily: SANS_MEDIUM,
    fontSize: 8.5,
    fontWeight: "700",
    color: "#0F172A",
    maxWidth: 42,
  },
  partnerBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#FF4D6D",
    elevation: 6,
    overflow: "hidden",
  },
});

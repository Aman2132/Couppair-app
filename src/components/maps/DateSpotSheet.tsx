import React, { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useNest } from "../../state/store";
import { SNAP_CATEGORY_COLORS } from "../../config/mapbox";
import {
  DATE_CATEGORIES,
  formatDistance,
  type DateSpot,
} from "../../domain/dateSpots";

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

export function DateSpotSheet({
  spots,
  selected,
  onSelect,
  onClearSelection,
  busy,
  error,
  searched,
  onSearch,
  onHeight,
}: {
  spots: DateSpot[];
  selected: DateSpot | undefined;
  onSelect: (spot: DateSpot) => void;
  onClearSelection: () => void;
  busy: boolean;
  error: string;
  searched: boolean;
  onSearch: () => void;
  onHeight: (height: number) => void;
}) {
  const dark = useNest().state.preferences.dark;
  const [collapsed, setCollapsed] = useState(false);
  const [linkError, setLinkError] = useState("");

  const surface = dark ? "rgba(18, 25, 36, 0.94)" : "rgba(255, 255, 255, 0.95)";
  const cardBg = dark ? "#1E293B" : "#F4F6FA";
  const textPrimary = dark ? "#F8FAFC" : "#0F172A";
  const textMuted = dark ? "#94A3B8" : "#64748B";
  const hairline = dark
    ? "rgba(148, 163, 184, 0.18)"
    : "rgba(15, 23, 42, 0.08)";

  const isExpanded = !collapsed || Boolean(selected);

  return (
    <View
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
      style={[
        styles.container,
        {
          backgroundColor: surface,
          borderColor: hairline,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isExpanded
            ? "Minimize nearby places tray"
            : "Expand nearby places tray"
        }
        onPress={() => {
          if (selected) onClearSelection();
          else setCollapsed((prev) => !prev);
        }}
        style={styles.headerTap}
      >
        <View
          style={[
            styles.grabber,
            {
              backgroundColor: dark
                ? "rgba(255,255,255,0.24)"
                : "rgba(15,23,42,0.16)",
            },
          ]}
        />
        <View style={styles.headerRow}>
          <View style={styles.headerTitleGroup}>
            <View style={styles.liveDot} />
            <Text style={[styles.headerTitle, { color: textPrimary }]}>
              {selected ? selected.name : "Places Nearby"}
            </Text>
          </View>
          <View style={styles.headerRight}>
            {busy ? (
              <ActivityIndicator size="small" color="#3B82F6" />
            ) : (
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: dark
                      ? "rgba(59, 130, 246, 0.2)"
                      : "#EFF6FF",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    { color: dark ? "#93C5FD" : "#2563EB" },
                  ]}
                >
                  {spots.length} · 5 km
                </Text>
              </View>
            )}
            <View style={[styles.chevronCircle, { backgroundColor: cardBg }]}>
              <Feather
                name={
                  selected ? "x" : isExpanded ? "chevron-down" : "chevron-up"
                }
                size={15}
                color={textMuted}
              />
            </View>
          </View>
        </View>
      </Pressable>

      {!isExpanded ? null : busy && spots.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={[styles.bodyText, { color: textMuted }]}>
            Scanning 3D neighborhood for cafés, parks & date spots…
          </Text>
        </View>
      ) : error && spots.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={[styles.bodyText, { color: "#EF4444" }]}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try nearby search again"
            onPress={onSearch}
            style={[styles.primaryPill, { backgroundColor: "#0F172A" }]}
          >
            <Feather name="refresh-cw" size={14} color="#FFFFFF" />
            <Text style={styles.primaryPillText}>Try nearby search again</Text>
          </Pressable>
        </View>
      ) : spots.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={[styles.bodyText, { color: textMuted }]}>
            {searched
              ? "No spots in this filter right here. Pan the 3D map or switch categories."
              : "Move around the 3D map or tap your location, then scan this area."}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search this area"
            onPress={onSearch}
            style={[
              styles.primaryPill,
              { backgroundColor: dark ? "#3B82F6" : "#0F172A" },
            ]}
          >
            <Feather name="compass" size={14} color="#FFFFFF" />
            <Text style={styles.primaryPillText}>Search this area</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {spots.map((spot) => {
              const category = DATE_CATEGORIES.find(
                (cat) => cat.id === spot.category,
              )!;
              const palette = SNAP_CATEGORY_COLORS[spot.category];
              const chosen = selected?.id === spot.id;
              return (
                <Pressable
                  key={spot.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${spot.name}`}
                  accessibilityState={{ selected: chosen }}
                  onPress={() => {
                    setLinkError("");
                    setCollapsed(false);
                    onSelect(spot);
                  }}
                  style={[
                    styles.spotCard,
                    {
                      backgroundColor: chosen
                        ? dark
                          ? palette.darkSoft
                          : palette.soft
                        : cardBg,
                      borderColor: chosen ? palette.accent : hairline,
                      borderWidth: chosen ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.spotCardTop}>
                    <View
                      style={[
                        styles.categoryBadge,
                        { backgroundColor: palette.accent },
                      ]}
                    >
                      <Feather name={category.icon} size={13} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.distanceLabel, { color: textMuted }]}>
                      {formatDistance(spot.distance)}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.spotTitle, { color: textPrimary }]}
                  >
                    {spot.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.spotMeta,
                      { color: spot.notable ? palette.accent : textMuted },
                    ]}
                  >
                    {spot.notable
                      ? spot.sourceURL
                        ? "★ Featured landmark"
                        : "★ Notable place"
                      : category.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {selected ? (
            <View style={[styles.spotlightBox, { borderTopColor: hairline }]}>
              {selected.address ? (
                <View style={styles.addressRow}>
                  <Feather name="map-pin" size={13} color={textMuted} />
                  <Text
                    numberOfLines={1}
                    style={[styles.addressText, { color: textMuted }]}
                  >
                    {selected.address}
                  </Text>
                </View>
              ) : null}
              <View style={styles.actionRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save date idea"
                  onPress={() =>
                    router.push({
                      pathname: "/place",
                      params: {
                        suggestedTitle: selected.name,
                        suggestedNote: `${selected.address || DATE_CATEGORIES.find((x) => x.id === selected.category)?.label}. ${selected.sourceURL ? `Source: ${selected.sourceURL}` : "Place data © OpenStreetMap contributors."}`,
                        suggestedLat: String(selected.latitude),
                        suggestedLng: String(selected.longitude),
                        suggestedCategory: selected.category,
                      },
                    })
                  }
                  style={[
                    styles.actionBtn,
                    {
                      backgroundColor:
                        SNAP_CATEGORY_COLORS[selected.category].accent,
                    },
                  ]}
                >
                  <Feather name="bookmark" size={15} color="#FFFFFF" />
                  <Text style={styles.actionBtnPrimaryText}>
                    Save date idea
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Directions"
                  onPress={() => {
                    void Linking.openURL(
                      `https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`,
                    ).catch(() =>
                      setLinkError(
                        "Could not open directions. Please try again.",
                      ),
                    );
                  }}
                  style={[
                    styles.actionBtn,
                    {
                      backgroundColor: cardBg,
                      borderWidth: 1,
                      borderColor: hairline,
                    },
                  ]}
                >
                  <Feather name="navigation" size={15} color={textPrimary} />
                  <Text
                    style={[
                      styles.actionBtnSecondaryText,
                      { color: textPrimary },
                    ]}
                  >
                    Directions
                  </Text>
                </Pressable>
              </View>
              {linkError ? (
                <Text style={[styles.bodyText, { color: "#EF4444" }]}>
                  {linkError}
                </Text>
              ) : null}
              {selected.sourceURL ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => {
                    void Linking.openURL(selected.sourceURL!).catch(() =>
                      setLinkError("Could not open the place source."),
                    );
                  }}
                >
                  <Text style={styles.wikiLink}>
                    About this landmark · Wikipedia ↗
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {spots.length > 0 && error ? (
            <Pressable
              accessibilityRole="button"
              onPress={onSearch}
              style={styles.retryInline}
            >
              <Feather name="wifi-off" size={12} color={textMuted} />
              <Text style={[styles.footnote, { color: textMuted }]}>
                Live search paused · Showing landmarks. Tap to retry.
              </Text>
            </Pressable>
          ) : null}
          <Text style={[styles.attribution, { color: textMuted }]}>
            Places © OpenStreetMap contributors · Landmarks link to sources
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 8,
    left: 10,
    right: 10,
    borderRadius: 26,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 9,
    borderWidth: 1,
    elevation: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
  },
  headerTap: {
    paddingHorizontal: 16,
    gap: 7,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 999,
    alignSelf: "center",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  headerTitle: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 11,
    fontWeight: "700",
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stateBox: {
    paddingHorizontal: 16,
    gap: 10,
  },
  bodyText: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 13,
    lineHeight: 19,
  },
  primaryPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  primaryPillText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  carousel: {
    paddingHorizontal: 14,
    gap: 9,
  },
  spotCard: {
    width: 168,
    padding: 11,
    borderRadius: 18,
    gap: 5,
  },
  spotCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  distanceLabel: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 11,
    fontWeight: "600",
  },
  spotTitle: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
  },
  spotMeta: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 11,
    fontWeight: "600",
  },
  spotlightBox: {
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addressText: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 12,
    flex: 1,
  },
  actionRow: {
    flexDirection: "row",
    gap: 9,
  },
  actionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
  },
  actionBtnPrimaryText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  actionBtnSecondaryText: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    fontSize: 13,
    fontWeight: "700",
  },
  wikiLink: {
    fontFamily: SANS_MEDIUM,
    fontStyle: "normal",
    color: "#3B82F6",
    fontSize: 12,
    fontWeight: "600",
  },
  retryInline: {
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footnote: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 11,
  },
  attribution: {
    fontFamily: SANS,
    fontStyle: "normal",
    fontSize: 10,
    paddingHorizontal: 16,
  },
});

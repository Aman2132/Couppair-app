import React, { useMemo, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Empty,
  Eyebrow,
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { Dragon } from "../../components/Dragon";
import { useNest } from "../../state/store";

const STICKER_EMOJI: Record<string, string> = {
  "Little love": "💗",
  "Warm hug": "🤗",
  "Tiny adventure": "🧭",
  "Pure magic": "✨",
};

export default function Memories() {
  const { state, isProduction } = useNest();
  const c = useColors();
  const [stickerFilter, setStickerFilter] = useState("All");
  const activeRole = state.simulation?.activeDevice ?? "girl";

  const sorted = useMemo(
    () =>
      [...state.memories]
        .filter((m) => stickerFilter === "All" || m.sticker === stickerFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.memories, stickerFilter],
  );

  const photosCount = state.memories.filter((m) => Boolean(m.photo)).length;
  const placesLinked = state.memories.filter((m) => Boolean(m.placeId)).length;

  return (
    <Screen>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>COUPLE SCRAPBOOK</Eyebrow>
          <Title>{"Our story,\none moment at a time."}</Title>
        </View>
        <IconCircle icon="book-open" color={c.accent} bg={c.accentSoft} />
      </Row>

      <Copy muted>
        {isProduction
          ? "Snapshots, inside jokes, and favorite evenings—kept privately for two."
          : "Snapshots, inside jokes, and favorite evenings—shared between both phones."}
      </Copy>

      {/* Stats Summary Strip */}
      <View style={styles.statsRow}>
        {[
          { label: "Moments", value: String(state.memories.length), icon: "heart" as const },
          { label: "Photos", value: String(photosCount), icon: "camera" as const },
          { label: "Places", value: String(placesLinked), icon: "map-pin" as const },
        ].map((stat) => (
          <View
            key={stat.label}
            style={[
              styles.statCard,
              { backgroundColor: c.card, borderColor: c.line },
            ]}
          >
            <Feather name={stat.icon} size={14} color={c.accent} />
            <Text style={[styles.statValue, { color: c.text }]}>
              {stat.value}
            </Text>
            <Text style={[styles.statLabel, { color: c.muted }]}>
              {stat.label}
            </Text>
          </View>
        ))}
      </View>

      <Button
        accent
        title="+  Keep a memory"
        onPress={() => router.push("/memory")}
      />

      <Chips
        items={[
          "All",
          "Little love",
          "Warm hug",
          "Tiny adventure",
          "Pure magic",
        ]}
        selected={stickerFilter}
        onSelect={setStickerFilter}
      />

      {!sorted.length ? (
        <Empty
          title="Your first page is waiting"
          text="A date night, an ordinary Tuesday, or a little thing that made you smile. Keep it here."
        />
      ) : (
        sorted.map((m) => {
          const linkedPlace = m.placeId
            ? state.places.find((p) => p.id === m.placeId)
            : undefined;
          const authorName =
            m.addedBy === activeRole
              ? state.profile.name || "You"
              : m.addedBy
                ? state.partner.name
                : undefined;

          return (
            <Card key={m.id} style={{ padding: 14, gap: 12 }}>
              <View style={styles.mediaFrame}>
                {m.photo ? (
                  <Image
                    source={{ uri: m.photo }}
                    accessibilityLabel={`Photo for ${m.title}`}
                    style={styles.photo}
                  />
                ) : (
                  <GradientCard
                    colors={
                      c.isDark
                        ? ["#2A1B2E", "#16243B"]
                        : ["#FFF0F3", "#EAF4FF"]
                    }
                    style={styles.dragonBanner}
                  >
                    <Dragon
                      design={state.profile.dragon}
                      size={130}
                      visibleOn="/memories"
                    />
                  </GradientCard>
                )}

                <View
                  style={[
                    styles.floatingSticker,
                    {
                      backgroundColor: c.isDark
                        ? "rgba(15,23,42,0.88)"
                        : "rgba(255,255,255,0.94)",
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12 }}>
                    {STICKER_EMOJI[m.sticker] || "💗"}
                  </Text>
                  <Text style={[styles.stickerText, { color: c.text }]}>
                    {m.sticker}
                  </Text>
                </View>
              </View>

              <View style={{ paddingHorizontal: 4, gap: 8 }}>
                <Row>
                  <Badge
                    icon="calendar"
                    label={m.date}
                    color={c.accent}
                    bg={c.accentSoft}
                  />
                  {authorName ? (
                    <Text style={[styles.authorTag, { color: c.muted }]}>
                      Kept by {authorName}
                    </Text>
                  ) : null}
                </Row>

                <Title small>{m.title}</Title>

                {linkedPlace ? (
                  <View
                    style={[
                      styles.placePill,
                      {
                        backgroundColor: c.isDark ? "#0F172A" : "#F1F5F9",
                      },
                    ]}
                  >
                    <Feather name="map-pin" size={12} color={c.partnerAccent} />
                    <Text style={[styles.placeText, { color: c.text }]}>
                      {linkedPlace.title}
                    </Text>
                  </View>
                ) : null}

                {m.note ? <Copy>{m.note}</Copy> : null}

                <Button
                  secondary
                  icon="edit-2"
                  title="Open & edit memory"
                  onPress={() =>
                    router.push({ pathname: "/memory", params: { id: m.id } })
                  }
                />
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    gap: 3,
  },
  statValue: {
    fontFamily: SANS_MEDIUM,
    fontSize: 18,
    fontWeight: "800",
  },
  statLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "600",
  },
  mediaFrame: {
    position: "relative",
  },
  photo: {
    height: 215,
    width: "100%",
    borderRadius: 18,
  },
  dragonBanner: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    paddingVertical: 10,
    borderWidth: 0,
  },
  floatingSticker: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    elevation: 4,
  },
  stickerText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  authorTag: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "600",
  },
  placePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  placeText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "600",
  },
});

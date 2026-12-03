import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  Copy,
  Eyebrow,
  Field,
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Title,
  useColors,
} from "../ui";
import { useNest } from "../../state/store";
import { COZY_FALLBACK_DATES, pickRouletteDate } from "../../domain/couples";
import { uid } from "../../domain/models";

const FOIL_TILES = Array.from({ length: 12 }, (_, i) => i);

export function DatePlayCard() {
  const {
    state,
    update,
    careForDragons,
    createScratchCard,
    revealScratchCard,
    notify,
  } = useNest();
  const c = useColors();

  const [tab, setTab] = useState<"roulette" | "scratch">("roulette");
  const [spinning, setSpinning] = useState(false);
  const [spinLabel, setSpinLabel] = useState("");
  const [picked, setPicked] = useState<{
    title: string;
    note: string;
    placeId?: string;
  } | null>(null);

  const [scratchState, setScratchState] = useState<{
    cardId: string;
    tiles: number[];
  }>({ cardId: "", tiles: [] });
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newHint, setNewHint] = useState("");
  const [newWhen, setNewWhen] = useState("");

  const spinTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const scratchArea = useRef({ width: 280, height: 126 });

  useEffect(() => {
    return () => {
      if (spinTimer.current) clearInterval(spinTimer.current);
    };
  }, []);

  const scratchCard = state.scratchCard;
  const scratched =
    scratchCard && scratchState.cardId === scratchCard.id
      ? scratchState.tiles
      : [];

  const markScratched = (idx: number) => {
    if (!scratchCard || scratchCard.revealed) return;
    setScratchState((prev) => {
      const currentTiles = prev.cardId === scratchCard.id ? prev.tiles : [];
      if (currentTiles.includes(idx)) return prev;
      const nextTiles = [...currentTiles, idx];
      if (nextTiles.length >= 7) {
        revealScratchCard();
      }
      return { cardId: scratchCard.id, tiles: nextTiles };
    });
  };

  const spinWheel = () => {
    if (spinning) return;
    const finalPick = pickRouletteDate(state.places, Date.now());
    if (state.preferences.reducedMotion) {
      setPicked(finalPick);
      return;
    }
    const pool = [
      ...state.places
        .filter((p) => p.status === "idea" || p.status === "favorite")
        .map((p) => p.title),
      ...COZY_FALLBACK_DATES.map((d) => d.title),
    ];
    setSpinning(true);
    let step = 0;
    spinTimer.current = setInterval(() => {
      step += 1;
      setSpinLabel(pool[step % pool.length]);
      if (step >= 7) {
        if (spinTimer.current) clearInterval(spinTimer.current);
        spinTimer.current = null;
        setSpinning(false);
        setSpinLabel("");
        setPicked(finalPick);
      }
    }, 85);
  };

  const planDate = (title: string, note: string, placeId?: string) => {
    const active = state.simulation?.activeDevice ?? "girl";
    update((s) => {
      const existing = placeId
        ? s.places.find((p) => p.id === placeId)
        : undefined;
      return {
        ...s,
        places: existing
          ? s.places.map((p) =>
              p.id === existing.id ? { ...p, status: "planned" } : p,
            )
          : [
              ...s.places,
              {
                id: uid(),
                title,
                note,
                date: "",
                status: "planned",
                addedBy: active,
              },
            ],
      };
    });
    careForDragons("date", 10);
    notify(`"${title}" added to your Planned Dates!`);
  };

  return (
    <Card style={{ gap: 13 }}>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>DATE PLAYGROUND</Eyebrow>
          <Title small>Date Roulette & Scratch</Title>
        </View>
        <IconCircle
          icon="gift"
          color={c.amber}
          bg={c.isDark ? "#3B2E16" : "#FEF3C7"}
        />
      </Row>

      <View
        style={[
          styles.track,
          { backgroundColor: c.isDark ? "#0F172A" : "#E2E8F0" },
        ]}
      >
        {(
          [
            { id: "roulette", label: "🎡 Date Roulette" },
            { id: "scratch", label: "🪄 Scratch Surprise" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(item.id)}
              style={[
                styles.trackBtn,
                active && { backgroundColor: c.card, elevation: 2 },
              ]}
            >
              <Text
                style={[
                  styles.trackText,
                  { color: active ? c.accent : c.muted },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "roulette" ? (
        <View style={{ gap: 11 }}>
          <GradientCard
            colors={c.isDark ? ["#2B1F2E", "#18243A"] : ["#FFF5F7", "#F0F9FF"]}
            style={{ padding: 15, gap: 6, alignItems: "center" }}
          >
            <Text style={{ fontSize: 24 }}>{spinning ? "🎲" : "🎡"}</Text>
            <Text style={[styles.spotlightTitle, { color: c.text }]}>
              {spinning
                ? spinLabel
                : picked
                  ? picked.title
                  : "Can't decide tonight?"}
            </Text>
            <Copy muted style={{ textAlign: "center", fontSize: 12.5 }}>
              {spinning
                ? "Picking a date from your ideas…"
                : picked
                  ? picked.note
                  : "Spin to pick from your saved ideas & cozy date classics."}
            </Copy>
          </GradientCard>

          <Button
            accent
            icon="shuffle"
            title={
              spinning
                ? "Spinning…"
                : picked
                  ? "Spin again"
                  : "Spin the Date Wheel"
            }
            disabled={spinning}
            onPress={spinWheel}
          />

          {picked && !spinning ? (
            <Button
              secondary
              icon="calendar"
              title="Plan this date (+10 XP)"
              onPress={() =>
                planDate(picked.title, picked.note, picked.placeId)
              }
            />
          ) : null}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {scratchCard ? (
            <View
              style={[
                styles.scratchCardBox,
                {
                  backgroundColor: c.isDark ? "#0F172A" : "#FFFBEB",
                  borderColor: scratchCard.revealed ? c.emerald : c.amber,
                },
              ]}
            >
              <Row>
                <Badge
                  icon={scratchCard.revealed ? "unlock" : "gift"}
                  label={
                    scratchCard.revealed
                      ? "SURPRISE REVEALED"
                      : `FROM ${scratchCard.fromName.toUpperCase()}`
                  }
                  color={scratchCard.revealed ? c.emerald : c.amber}
                  bg={
                    scratchCard.revealed
                      ? c.isDark
                        ? "#15372C"
                        : "#DDFBEE"
                      : c.isDark
                        ? "#3B2E16"
                        : "#FEF3C7"
                  }
                />
                {!scratchCard.revealed ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Scratch all"
                    onPress={revealScratchCard}
                  >
                    <Text style={[styles.scratchAllLink, { color: c.accent }]}>
                      Scratch all
                    </Text>
                  </Pressable>
                ) : null}
              </Row>

              <Copy muted style={{ fontSize: 12.5 }}>
                Hint: {scratchCard.hint}
              </Copy>

              {scratchCard.revealed ? (
                <View style={{ gap: 8, paddingTop: 2 }}>
                  <Text style={[styles.revealedTitle, { color: c.text }]}>
                    🎉 {scratchCard.title}
                  </Text>
                  {scratchCard.when ? (
                    <Copy muted style={{ fontSize: 12.5 }}>
                      📅 {scratchCard.when}
                    </Copy>
                  ) : null}
                  <Button
                    accent
                    icon="calendar"
                    title="Add to Planned Dates"
                    onPress={() =>
                      planDate(
                        scratchCard.title,
                        `Surprise from ${scratchCard.fromName}: ${scratchCard.hint}`,
                      )
                    }
                  />
                </View>
              ) : (
                <View
                  onLayout={(e) => {
                    scratchArea.current = {
                      width: e.nativeEvent.layout.width,
                      height: e.nativeEvent.layout.height,
                    };
                  }}
                  onMoveShouldSetResponder={() => true}
                  onResponderMove={(evt) => {
                    const { width, height } = scratchArea.current;
                    if (width <= 0 || height <= 0) return;
                    const col = Math.max(
                      0,
                      Math.min(
                        3,
                        Math.floor((evt.nativeEvent.locationX / width) * 4),
                      ),
                    );
                    const row = Math.max(
                      0,
                      Math.min(
                        2,
                        Math.floor((evt.nativeEvent.locationY / height) * 3),
                      ),
                    );
                    markScratched(row * 4 + col);
                  }}
                  style={styles.foilGrid}
                >
                  {FOIL_TILES.map((idx) => {
                    const cleared = scratched.includes(idx);
                    return (
                      <Pressable
                        key={idx}
                        accessibilityRole="button"
                        accessibilityLabel={`Scratch tile ${idx + 1}`}
                        onPress={() => markScratched(idx)}
                        style={[
                          styles.foilTile,
                          {
                            backgroundColor: cleared
                              ? "transparent"
                              : c.isDark
                                ? "#334155"
                                : "#FDE68A",
                            borderColor: cleared
                              ? "rgba(245,158,11,0.22)"
                              : "#F59E0B",
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 13 }}>
                          {cleared ? "♡" : "✨"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          ) : null}

          {composerOpen ? (
            <View style={{ gap: 10 }}>
              <Field
                label="Secret date title"
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="Midnight gelato & walk"
                maxLength={70}
              />
              <Field
                label="Teaser hint"
                value={newHint}
                onChangeText={setNewHint}
                placeholder="Wear comfy sneakers"
                maxLength={90}
              />
              <Field
                label="When (optional)"
                value={newWhen}
                onChangeText={setNewWhen}
                placeholder="Saturday · 20:00"
                maxLength={35}
              />
              <Row style={{ gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Button
                    accent
                    title="Seal surprise"
                    onPress={() => {
                      if (!newTitle.trim()) {
                        notify("Give your surprise date a title.");
                        return;
                      }
                      createScratchCard(newTitle, newHint, newWhen);
                      setNewTitle("");
                      setNewHint("");
                      setNewWhen("");
                      setComposerOpen(false);
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    secondary
                    title="Cancel"
                    onPress={() => setComposerOpen(false)}
                  />
                </View>
              </Row>
            </View>
          ) : (
            <Button
              secondary
              icon="plus"
              title="Hide a surprise date"
              onPress={() => setComposerOpen(true)}
            />
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    gap: 4,
  },
  trackBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  trackText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
  spotlightTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 16.5,
    fontWeight: "800",
    textAlign: "center",
  },
  scratchCardBox: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    gap: 10,
  },
  scratchAllLink: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
  revealedTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 17,
    fontWeight: "800",
  },
  foilGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  foilTile: {
    width: "23%",
    flexGrow: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

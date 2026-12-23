import React, { type ComponentRef, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { Dragon } from "../../components/Dragon";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  Field,
  IconCircle,
  Row,
  SANS_MEDIUM,
  SimulationBar,
  Title,
  useColors,
} from "../../components/ui";
import {
  defaultDragon,
  DragonDesign,
  type NestThemeId,
} from "../../domain/models";
import {
  DRAGON_STAGES,
  NEST_THEMES,
  dragonStage,
  dragonUnlocks,
  nestTimeOfDay,
  randomizeDragonDesign,
} from "../../domain/couples";
import { useNest } from "../../state/store";

const BODY_PALETTE = [
  "#8FB996",
  "#E8998D",
  "#7FAEDB",
  "#B497D6",
  "#E6B86A",
  "#DF8BA7",
  "#68B8B2",
  "#F4A261",
  "#94A3B8",
  "#E8D9A2",
];

const ACCENT_PALETTE = [
  "#F3DFB2",
  "#FBE0B4",
  "#FFD6E0",
  "#D8F3DC",
  "#DBEAFE",
  "#EDE9FE",
  "#FFE5D9",
  "#FFFFFF",
];

const EYE_PALETTE = [
  "#293B30",
  "#2563EB",
  "#7C3AED",
  "#D97706",
  "#E11D48",
  "#0D9488",
];

const BLUSH_PALETTE = ["#E696A2", "#D89A90", "#FB7185", "#C4B5FD", "none"];

const HORN_PALETTE = [
  "match",
  "#F3DFB2",
  "#E9BC62",
  "#FFF7EB",
  "#FDA4AF",
  "#C4B5FD",
  "#475569",
];

const STUDIO_TABS = [
  { id: "colors", label: "Colors", icon: "droplet" },
  { id: "body", label: "Body", icon: "sliders" },
  { id: "wear", label: "Wear", icon: "gift" },
  { id: "nest", label: "Nest", icon: "home" },
  { id: "care", label: "Care", icon: "heart" },
] as const;

type StudioTab = (typeof STUDIO_TABS)[number]["id"];

const ACCESSORY_ITEMS: readonly {
  id: DragonDesign["accessory"];
  emoji: string;
}[] = [
  { id: "scarf", emoji: "🧣" },
  { id: "flower", emoji: "🌸" },
  { id: "crown", emoji: "👑" },
  { id: "glasses", emoji: "👓" },
  { id: "bag", emoji: "👜" },
  { id: "stars", emoji: "✨" },
  { id: "beanie", emoji: "🧶" },
  { id: "headphones", emoji: "🎧" },
  { id: "shades", emoji: "🕶️" },
  { id: "bowtie", emoji: "🎀" },
  { id: "halo", emoji: "😇" },
  { id: "wizard", emoji: "🧙" },
  { id: "none", emoji: "🌿" },
];

export default function Dragons() {
  const { state } = useNest();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  return <DragonsStudio key={activeRole} />;
}

function DragonsStudio() {
  const { state, isProduction, update, switchDevice, careForDragons, notify } =
    useNest();
  const c = useColors();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";

  const [owner, setOwner] = useState<"mine" | "partner">("mine");
  const [tab, setTab] = useState<StudioTab>("colors");
  const [draft, setDraft] = useState<DragonDesign>({
    ...state.profile.dragon,
  });
  const [reactSeq, setReactSeq] = useState(0);
  const [dragGhost, setDragGhost] = useState<{
    id: DragonDesign["accessory"];
    emoji: string;
    x: number;
    y: number;
  } | null>(null);
  const [dropHover, setDropHover] = useState(false);

  const stageRef = useRef<ComponentRef<typeof View>>(null);
  const stageBounds = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const wearDragOrigin = useRef<{ x: number; y: number } | null>(null);

  const measureStage = () => {
    stageRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        stageBounds.current = { x, y, width, height };
      }
    });
  };

  const isInsideStage = (px: number, py: number) => {
    const b = stageBounds.current;
    if (!b) return false;
    return (
      px >= b.x && px <= b.x + b.width && py >= b.y && py <= b.y + b.height
    );
  };

  const edit = <K extends keyof DragonDesign>(
    key: K,
    value: DragonDesign[K],
  ) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setReactSeq((n) => n + 1);
  };

  const design = owner === "mine" ? draft : state.partner.dragon;
  const petCare = state.petCare ?? {
    xp: 0,
    streak: 0,
    lastCareDate: "",
    careLog: [],
  };
  const stage = dragonStage(petCare.xp);
  const unlocks = dragonUnlocks(
    petCare.xp,
    petCare.streak,
    state.memories.length,
  );
  const nestThemeId: NestThemeId = state.nestTheme ?? "cozy";
  const nestTheme = NEST_THEMES[nestThemeId];
  const stageColors: readonly [string, string] = c.isDark
    ? nestTheme.darkColors
    : nestTheme.lightColors;
  const tod = nestTimeOfDay(new Date().getHours());

  const hasUnsavedChanges =
    JSON.stringify(draft) !== JSON.stringify(state.profile.dragon);

  const isAccessoryLocked = (id: DragonDesign["accessory"]): string | null => {
    if (id === "bowtie" && !unlocks.bowtie) return unlocks.requirements.bowtie;
    if (id === "halo" && !unlocks.halo) return unlocks.requirements.halo;
    if (id === "wizard" && !unlocks.wizard) return unlocks.requirements.wizard;
    return null;
  };

  const equipAccessory = (id: DragonDesign["accessory"], dropped = false) => {
    const lockMsg = isAccessoryLocked(id);
    if (lockMsg) {
      notify(lockMsg);
      return;
    }
    edit("accessory", id);
    if (dropped) {
      notify(
        id === "none"
          ? `Cleared accessory on ${draft.name || "your dragon"}!`
          : `Equipped ${id} on ${draft.name || "your dragon"}!`,
      );
    }
  };

  const saveDragon = () => {
    if (!draft.name.trim()) {
      notify("Your dragon needs a little name.");
      return;
    }
    update((s) => ({
      ...s,
      profile: {
        ...s.profile,
        dragon: { ...draft, name: draft.name.trim() },
      },
    }));
    setReactSeq((n) => n + 1);
    notify(
      isProduction
        ? `${draft.name.trim()} is saved. Looking lovely.`
        : `${draft.name.trim()} is saved and visible on ${state.partner.name}'s phone too!`,
    );
  };

  const showSim = !isProduction && state.simulation?.enabled !== false;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.root, { backgroundColor: c.bg }]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.studioShell}>
          {showSim ? (
            <View style={styles.simWrap}>
              <SimulationBar compact />
            </View>
          ) : null}

          {/* Compact Top Owner + Save/Randomize Bar */}
          <View style={styles.topBar}>
            <View
              style={[
                styles.segmentTrack,
                { backgroundColor: c.isDark ? "#151F32" : "#E2E8F0" },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: owner === "mine" }}
                onPress={() => setOwner("mine")}
                style={[
                  styles.segmentBtn,
                  owner === "mine" && {
                    backgroundColor: c.card,
                    elevation: 2,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.segmentText,
                    { color: owner === "mine" ? c.accent : c.muted },
                  ]}
                >
                  {isProduction
                    ? `Mine (${draft.name || "Dragon"})`
                    : `${activeRole === "girl" ? "♀" : "♂"} ${draft.name || "Mine"}`}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: owner === "partner" }}
                onPress={() => setOwner("partner")}
                style={[
                  styles.segmentBtn,
                  owner === "partner" && {
                    backgroundColor: c.card,
                    elevation: 2,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.segmentText,
                    { color: owner === "partner" ? c.partnerAccent : c.muted },
                  ]}
                >
                  {isProduction
                    ? state.partner.dragon.name
                    : `${partnerRole === "girl" ? "♀" : "♂"} ${state.partner.dragon.name}`}
                </Text>
              </Pressable>
            </View>

            {owner === "mine" ? (
              <View style={styles.topActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Surprise me (Randomize)"
                  onPress={() => {
                    setDraft(
                      randomizeDragonDesign(draft.name || "Clover", unlocks),
                    );
                    setReactSeq((n) => n + 1);
                    notify("Rolled a fresh 3D dragon look!");
                  }}
                  style={[
                    styles.iconActionBtn,
                    { backgroundColor: c.card, borderColor: c.line },
                  ]}
                >
                  <Feather name="shuffle" size={16} color={c.text} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save my dragon"
                  onPress={saveDragon}
                  style={[
                    styles.savePillBtn,
                    {
                      backgroundColor: hasUnsavedChanges ? c.accent : c.card,
                      borderColor: hasUnsavedChanges ? c.accent : c.line,
                    },
                  ]}
                >
                  <Feather
                    name="check"
                    size={15}
                    color={hasUnsavedChanges ? "#FFFFFF" : c.emerald}
                  />
                  <Text
                    style={[
                      styles.savePillText,
                      { color: hasUnsavedChanges ? "#FFFFFF" : c.text },
                    ]}
                  >
                    {hasUnsavedChanges ? "Save" : "Saved"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {/* Pinned Live 3D Stage */}
          <View
            ref={stageRef}
            onLayout={measureStage}
            style={styles.stageOuter}
          >
            <LinearGradient
              colors={stageColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.stageCard,
                {
                  borderColor: dropHover ? c.accent : c.line,
                  borderWidth: dropHover ? 2.5 : 1,
                },
              ]}
            >
              <View style={styles.stageTopRow}>
                <Badge
                  icon="box"
                  label={`${stage.emoji} ${stage.stage.toUpperCase()}`}
                  color={owner === "mine" ? c.accent : c.partnerAccent}
                  bg={
                    c.isDark ? "rgba(15,23,42,0.72)" : "rgba(255,255,255,0.9)"
                  }
                />
                <View
                  style={[
                    styles.colorPreviewPair,
                    {
                      backgroundColor: c.isDark
                        ? "rgba(15,23,42,0.72)"
                        : "rgba(255,255,255,0.9)",
                    },
                  ]}
                >
                  <View
                    style={[styles.miniDot, { backgroundColor: design.body }]}
                  />
                  <View
                    style={[styles.miniDot, { backgroundColor: design.accent }]}
                  />
                  <Text style={[styles.traitSummary, { color: c.text }]}>
                    {design.accessory === "none" ? "natural" : design.accessory}
                  </Text>
                </View>
              </View>

              <Dragon
                design={design}
                size={195}
                interactive
                zoomable
                compactControls
                continuousAnimation
                visibleOn="/dragons"
                stageScale={stage.scale}
                aura={stage.level >= 4}
                reactSeq={reactSeq}
                timeOfDay={tod.id}
                onTapDragon={() => setReactSeq((n) => n + 1)}
                mood={
                  owner === "mine"
                    ? state.profile.mood.mood
                    : state.partner.mood.mood
                }
                reducedMotion={state.preferences.reducedMotion}
              />

              {dropHover ? (
                <View
                  pointerEvents="none"
                  style={[styles.dropBanner, { backgroundColor: c.accent }]}
                >
                  <Text style={styles.dropBannerText}>
                    Drop onto {design.name} ✨
                  </Text>
                </View>
              ) : (
                <Text style={[styles.stageHint, { color: c.muted }]}>
                  Drag to spin · Pinch or +/− to zoom · Tap to bounce
                </Text>
              )}
            </LinearGradient>
          </View>

          {owner !== "mine" ? (
            <ScrollView
              style={styles.controlsScroll}
              contentContainerStyle={styles.controlsContent}
              showsVerticalScrollIndicator={false}
            >
              <Card style={{ gap: 12 }}>
                <Row>
                  <IconCircle
                    icon="smartphone"
                    color={c.partnerAccent}
                    bg={c.partnerSoft}
                  />
                  <View style={{ flex: 1 }}>
                    <Title small>{state.partner.name}&apos;s Companion</Title>
                    <Copy muted style={{ fontSize: 12 }}>
                      {isProduction
                        ? `${state.partner.name} customizes ${state.partner.dragon.name} from their own phone.`
                        : "Spin and zoom to inspect your partner's 3D dragon, or switch phones to customize it."}
                    </Copy>
                  </View>
                </Row>
                {!isProduction ? (
                  <Button
                    accent
                    icon="repeat"
                    title={`Switch to ${state.partner.name}'s Phone to customize`}
                    onPress={() => switchDevice(partnerRole)}
                  />
                ) : null}
              </Card>
            </ScrollView>
          ) : (
            <>
              {/* 5-Tab Studio Dock */}
              <View
                style={[
                  styles.tabTrack,
                  { backgroundColor: c.card, borderColor: c.line },
                ]}
              >
                {STUDIO_TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.label} studio tab`}
                      accessibilityState={{ selected: active }}
                      onPress={() => setTab(t.id)}
                      style={[
                        styles.tabBtn,
                        active && { backgroundColor: c.accentSoft },
                      ]}
                    >
                      <Feather
                        name={t.icon}
                        size={14}
                        color={active ? c.accent : c.muted}
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          { color: active ? c.accent : c.muted },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Tab Controls Scroll Area */}
              <ScrollView
                style={styles.controlsScroll}
                contentContainerStyle={styles.controlsContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {tab === "colors" ? (
                  <>
                    <Card>
                      <Field
                        label="Dragon name"
                        value={draft.name}
                        onChangeText={(v) => edit("name", v)}
                        maxLength={30}
                        placeholder="Give your dragon a name"
                      />
                    </Card>

                    {(
                      [
                        {
                          key: "body",
                          title: "Scale color",
                          sub: "Primary 3D body shade",
                          swatches: BODY_PALETTE,
                        },
                        {
                          key: "accent",
                          title: "Belly & wing tint",
                          sub: "Secondary highlight tone",
                          swatches: ACCENT_PALETTE,
                        },
                      ] as const
                    ).map(({ key, title, sub, swatches }) => (
                      <Card key={key} style={{ gap: 10 }}>
                        <View style={{ gap: 2 }}>
                          <Text
                            style={[styles.sectionTitle, { color: c.text }]}
                          >
                            {title}
                          </Text>
                          <Copy muted style={{ fontSize: 12 }}>
                            {sub}
                          </Copy>
                        </View>
                        <View style={styles.swatchRow}>
                          {swatches.map((color) => {
                            const chosen = draft[key] === color;
                            return (
                              <Pressable
                                key={color}
                                accessibilityRole="button"
                                accessibilityLabel={`${key} ${color}`}
                                accessibilityState={{ selected: chosen }}
                                onPress={() => edit(key, color)}
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor: color,
                                    borderColor: chosen
                                      ? c.text
                                      : "rgba(15,23,42,0.12)",
                                    borderWidth: chosen ? 3 : 1,
                                  },
                                ]}
                              >
                                {chosen ? (
                                  <Feather
                                    name="check"
                                    size={16}
                                    color="#0F172A"
                                  />
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                      </Card>
                    ))}

                    <Card style={{ gap: 12 }}>
                      <Text style={[styles.sectionTitle, { color: c.text }]}>
                        Detailed Colors
                      </Text>

                      <View style={{ gap: 6 }}>
                        <Eyebrow>WING MEMBRANE</Eyebrow>
                        <View style={styles.swatchRow}>
                          {["match", ...ACCENT_PALETTE].map((color) => {
                            const chosen =
                              color === "match"
                                ? !draft.wingColor
                                : draft.wingColor === color;
                            return (
                              <Pressable
                                key={`wing-${color}`}
                                accessibilityRole="button"
                                accessibilityLabel={`wing ${color}`}
                                onPress={() =>
                                  edit(
                                    "wingColor",
                                    color === "match" ? undefined : color,
                                  )
                                }
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor:
                                      color === "match" ? draft.accent : color,
                                    borderColor: chosen
                                      ? c.text
                                      : "rgba(15,23,42,0.12)",
                                    borderWidth: chosen ? 3 : 1,
                                  },
                                ]}
                              >
                                {chosen ? (
                                  <Feather
                                    name="check"
                                    size={14}
                                    color="#0F172A"
                                  />
                                ) : color === "match" ? (
                                  <Text
                                    style={{
                                      fontSize: 9,
                                      fontWeight: "700",
                                      color: "#0F172A",
                                    }}
                                  >
                                    AUTO
                                  </Text>
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>

                      <View style={{ gap: 6 }}>
                        <Eyebrow>HORN TINT</Eyebrow>
                        <View style={styles.swatchRow}>
                          {HORN_PALETTE.map((color) => {
                            const chosen =
                              color === "match"
                                ? !draft.hornColor
                                : draft.hornColor === color;
                            return (
                              <Pressable
                                key={`horn-${color}`}
                                accessibilityRole="button"
                                accessibilityLabel={`horn ${color}`}
                                onPress={() =>
                                  edit(
                                    "hornColor",
                                    color === "match" ? undefined : color,
                                  )
                                }
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor:
                                      color === "match" ? draft.accent : color,
                                    borderColor: chosen
                                      ? c.text
                                      : "rgba(15,23,42,0.12)",
                                    borderWidth: chosen ? 3 : 1,
                                  },
                                ]}
                              >
                                {chosen ? (
                                  <Feather
                                    name="check"
                                    size={14}
                                    color={
                                      color === "#475569"
                                        ? "#FFFFFF"
                                        : "#0F172A"
                                    }
                                  />
                                ) : color === "match" ? (
                                  <Text
                                    style={{
                                      fontSize: 9,
                                      fontWeight: "700",
                                      color: "#0F172A",
                                    }}
                                  >
                                    AUTO
                                  </Text>
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>

                      <View style={{ gap: 6 }}>
                        <Eyebrow>EYE IRIS COLOR</Eyebrow>
                        <View style={styles.swatchRow}>
                          {EYE_PALETTE.map((color) => {
                            const chosen =
                              (draft.eyeColor ?? "#293B30") === color;
                            return (
                              <Pressable
                                key={`eye-${color}`}
                                accessibilityRole="button"
                                accessibilityLabel={`eye ${color}`}
                                onPress={() => edit("eyeColor", color)}
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor: color,
                                    borderColor: chosen
                                      ? c.text
                                      : "rgba(15,23,42,0.12)",
                                    borderWidth: chosen ? 3 : 1,
                                  },
                                ]}
                              >
                                {chosen ? (
                                  <Feather
                                    name="check"
                                    size={14}
                                    color="#FFFFFF"
                                  />
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>

                      <View style={{ gap: 6 }}>
                        <Eyebrow>CHEEK BLUSH</Eyebrow>
                        <View style={styles.swatchRow}>
                          {BLUSH_PALETTE.map((color) => {
                            const chosen =
                              (draft.blushColor ?? "#E696A2") === color;
                            return (
                              <Pressable
                                key={`blush-${color}`}
                                accessibilityRole="button"
                                accessibilityLabel={`blush ${color}`}
                                onPress={() => edit("blushColor", color)}
                                style={[
                                  styles.swatch,
                                  {
                                    backgroundColor:
                                      color === "none" ? c.card : color,
                                    borderColor: chosen
                                      ? c.text
                                      : "rgba(15,23,42,0.18)",
                                    borderWidth: chosen ? 3 : 1,
                                  },
                                ]}
                              >
                                {chosen ? (
                                  <Feather
                                    name="check"
                                    size={14}
                                    color={
                                      color === "none" ? c.text : "#0F172A"
                                    }
                                  />
                                ) : color === "none" ? (
                                  <Feather
                                    name="slash"
                                    size={13}
                                    color={c.muted}
                                  />
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    </Card>

                    <Row style={{ gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Button
                          secondary
                          title="Reset to Clover"
                          onPress={() => {
                            setDraft({ ...defaultDragon });
                            setReactSeq((n) => n + 1);
                          }}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Button
                          secondary
                          title="Undo changes"
                          onPress={() => {
                            setDraft({ ...state.profile.dragon });
                            setReactSeq((n) => n + 1);
                          }}
                        />
                      </View>
                    </Row>
                  </>
                ) : null}

                {tab === "body" ? (
                  <Card style={{ gap: 14 }}>
                    <View style={{ gap: 6 }}>
                      <Eyebrow>SURFACE FINISH</Eyebrow>
                      <Chips
                        items={["matte", "glossy", "pearlescent"] as const}
                        selected={draft.finish ?? "matte"}
                        onSelect={(v) => {
                          if (v === "pearlescent" && !unlocks.pearlescent) {
                            notify(unlocks.requirements.pearlescent);
                            return;
                          }
                          edit("finish", v);
                        }}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>BODY BUILD</Eyebrow>
                      <Chips
                        items={["chubby", "balanced", "tall"] as const}
                        selected={draft.build ?? "balanced"}
                        onSelect={(v) => edit("build", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>EYES</Eyebrow>
                      <Chips
                        items={
                          ["bright", "sleepy", "sparkle", "happy"] as const
                        }
                        selected={draft.eyes}
                        onSelect={(v) => edit("eyes", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>HORNS</Eyebrow>
                      <Chips
                        items={
                          ["little", "curved", "antler", "crystal"] as const
                        }
                        selected={draft.horns}
                        onSelect={(v) => edit("horns", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>WINGS</Eyebrow>
                      <Chips
                        items={["petal", "bat", "feathered", "fairy"] as const}
                        selected={draft.wings}
                        onSelect={(v) => edit("wings", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>TAIL</Eyebrow>
                      <Chips
                        items={["heart", "leaf", "star", "fluffy"] as const}
                        selected={draft.tail}
                        onSelect={(v) => edit("tail", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>BELLY PATTERN</Eyebrow>
                      <Chips
                        items={["plain", "stars", "hearts", "stripes"] as const}
                        selected={draft.belly}
                        onSelect={(v) => edit("belly", v)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Eyebrow>BACK SPINES</Eyebrow>
                      <Chips
                        items={
                          ["classic", "rounded", "crystal", "none"] as const
                        }
                        selected={draft.spines ?? "classic"}
                        onSelect={(v) => edit("spines", v)}
                      />
                    </View>
                  </Card>
                ) : null}

                {tab === "wear" ? (
                  <Card style={{ gap: 12 }}>
                    <Row>
                      <IconCircle
                        icon="gift"
                        size={32}
                        color={c.accent}
                        bg={c.accentSoft}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sectionTitle, { color: c.text }]}>
                          Accessories
                        </Text>
                        <Copy muted style={{ fontSize: 12 }}>
                          Tap an item or drag it up onto{" "}
                          {draft.name || "your dragon"}
                        </Copy>
                      </View>
                    </Row>

                    <View style={styles.wearGrid}>
                      {ACCESSORY_ITEMS.map((item) => {
                        const selected = draft.accessory === item.id;
                        const lockMsg = isAccessoryLocked(item.id);
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityLabel={item.id}
                            accessibilityState={{ selected }}
                            onPress={() => equipAccessory(item.id)}
                            onMoveShouldSetResponder={(evt) => {
                              const origin = wearDragOrigin.current;
                              if (!origin) {
                                wearDragOrigin.current = {
                                  x: evt.nativeEvent.pageX,
                                  y: evt.nativeEvent.pageY,
                                };
                                return false;
                              }
                              const dx = evt.nativeEvent.pageX - origin.x;
                              const dy = evt.nativeEvent.pageY - origin.y;
                              return dy < -14 && Math.abs(dy) > Math.abs(dx);
                            }}
                            onResponderGrant={(evt) => {
                              measureStage();
                              wearDragOrigin.current = {
                                x: evt.nativeEvent.pageX,
                                y: evt.nativeEvent.pageY,
                              };
                            }}
                            onResponderMove={(evt) => {
                              const px = evt.nativeEvent.pageX;
                              const py = evt.nativeEvent.pageY;
                              setDragGhost({
                                id: item.id,
                                emoji: item.emoji,
                                x: px,
                                y: py,
                              });
                              setDropHover(isInsideStage(px, py));
                            }}
                            onResponderRelease={(evt) => {
                              const px = evt.nativeEvent.pageX;
                              const py = evt.nativeEvent.pageY;
                              if (dragGhost && isInsideStage(px, py)) {
                                equipAccessory(item.id, true);
                              }
                              wearDragOrigin.current = null;
                              setDragGhost(null);
                              setDropHover(false);
                            }}
                            onResponderTerminate={() => {
                              wearDragOrigin.current = null;
                              setDragGhost(null);
                              setDropHover(false);
                            }}
                            style={[
                              styles.wearTile,
                              {
                                backgroundColor: selected
                                  ? c.accentSoft
                                  : c.isDark
                                    ? "#0F172A"
                                    : "#F8FAFC",
                                borderColor: selected ? c.accent : c.line,
                                borderWidth: selected ? 2 : 1,
                                opacity: lockMsg ? 0.72 : 1,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: 22 }}>{item.emoji}</Text>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.wearLabel,
                                { color: selected ? c.accent : c.text },
                              ]}
                            >
                              {item.id}
                            </Text>
                            {lockMsg ? (
                              <Text
                                style={[styles.wearLock, { color: c.muted }]}
                              >
                                🔒
                              </Text>
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  </Card>
                ) : null}

                {tab === "nest" ? (
                  <Card style={{ gap: 12 }}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.sectionTitle, { color: c.text }]}>
                        Cozy Nest Room Decor
                      </Text>
                      <Copy muted style={{ fontSize: 12 }}>
                        Sets the backdrop for both your Studio & Home Nest
                      </Copy>
                    </View>
                    <View style={styles.nestGrid}>
                      {(
                        Object.entries(NEST_THEMES) as [
                          NestThemeId,
                          (typeof NEST_THEMES)[NestThemeId],
                        ][]
                      ).map(([id, theme]) => {
                        const selected = nestThemeId === id;
                        return (
                          <Pressable
                            key={id}
                            accessibilityRole="button"
                            accessibilityLabel={id}
                            accessibilityState={{ selected }}
                            onPress={() => {
                              update((s) => ({ ...s, nestTheme: id }));
                              setReactSeq((n) => n + 1);
                              notify(
                                `Nest decor set to ${theme.label} ${theme.emoji}`,
                              );
                            }}
                            style={[
                              styles.nestCard,
                              {
                                borderColor: selected ? c.accent : c.line,
                                borderWidth: selected ? 2.5 : 1,
                              },
                            ]}
                          >
                            <LinearGradient
                              colors={
                                c.isDark ? theme.darkColors : theme.lightColors
                              }
                              style={styles.nestSwatch}
                            >
                              <Text style={{ fontSize: 20 }}>
                                {theme.emoji}
                              </Text>
                            </LinearGradient>
                            <Text style={[styles.nestLabel, { color: c.text }]}>
                              {theme.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </Card>
                ) : null}

                {tab === "care" ? (
                  <>
                    <Card style={{ gap: 12 }}>
                      <Row>
                        <Badge
                          icon="award"
                          label={`${stage.emoji} ${stage.stage.toUpperCase()} · LV.${stage.level}`}
                          color={c.accent}
                          bg={c.accentSoft}
                        />
                        <Badge
                          icon="zap"
                          label={`${petCare.streak} DAY STREAK`}
                          color={c.amber}
                          bg={c.isDark ? "#3B2E16" : "#FEF3C7"}
                        />
                      </Row>

                      <View style={{ gap: 6 }}>
                        <Row>
                          <Text
                            style={[styles.sectionTitle, { color: c.text }]}
                          >
                            Cozy Growth
                          </Text>
                          <Copy
                            muted
                            style={{ fontSize: 12, fontWeight: "700" }}
                          >
                            {stage.nextXp
                              ? `${petCare.xp} / ${stage.nextXp} XP`
                              : `${petCare.xp} XP · Max Stage!`}
                          </Copy>
                        </Row>
                        <View
                          style={[
                            styles.xpTrack,
                            {
                              backgroundColor: c.isDark ? "#0F172A" : "#E2E8F0",
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.xpFill,
                              {
                                width: `${Math.round(stage.progress * 100)}%`,
                                backgroundColor: c.accent,
                              },
                            ]}
                          />
                        </View>
                        <Copy muted style={{ fontSize: 11.5 }}>
                          {DRAGON_STAGES.map(
                            (s) => `${s.emoji} ${s.stage}`,
                          ).join(" → ")}
                        </Copy>
                      </View>

                      <Row style={{ gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Button
                            accent
                            icon="heart"
                            title="Feed Berry (+10)"
                            onPress={() => {
                              careForDragons("feed", 10);
                              setReactSeq((n) => n + 1);
                            }}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Button
                            secondary
                            icon="sun"
                            title="Pet (+5 XP)"
                            onPress={() => {
                              careForDragons("pet", 5);
                              setReactSeq((n) => n + 1);
                            }}
                          />
                        </View>
                      </Row>

                      {petCare.careLog.length > 0 ? (
                        <View style={{ gap: 4 }}>
                          <Eyebrow>RECENT CARE LOG</Eyebrow>
                          {petCare.careLog.slice(0, 3).map((item) => (
                            <Copy key={item.id} muted style={{ fontSize: 12 }}>
                              • {item.byName}{" "}
                              {item.action === "feed"
                                ? "fed berry treats 🍓"
                                : item.action === "pet"
                                  ? "gave cozy pets 🫧"
                                  : item.action === "spark"
                                    ? "answered Daily Spark ✨"
                                    : item.action === "doodle"
                                      ? "pinned a doodle 🎨"
                                      : item.action === "quiz"
                                        ? "played Couple Sync 💞"
                                        : "unlocked a surprise 🎁"}
                            </Copy>
                          ))}
                        </View>
                      ) : null}
                    </Card>

                    <Card style={{ gap: 10 }}>
                      <Text style={[styles.sectionTitle, { color: c.text }]}>
                        Milestone Unlocks
                      </Text>
                      <View style={styles.unlockGrid}>
                        {(
                          [
                            {
                              label: "🎀 Bowtie",
                              unlocked: unlocks.bowtie,
                              req: unlocks.requirements.bowtie,
                            },
                            {
                              label: "😇 Halo",
                              unlocked: unlocks.halo,
                              req: unlocks.requirements.halo,
                            },
                            {
                              label: "✨ Pearlescent",
                              unlocked: unlocks.pearlescent,
                              req: unlocks.requirements.pearlescent,
                            },
                            {
                              label: "🧙 Wizard Hat",
                              unlocked: unlocks.wizard,
                              req: unlocks.requirements.wizard,
                            },
                          ] as const
                        ).map((item) => (
                          <View
                            key={item.label}
                            style={[
                              styles.unlockPill,
                              {
                                backgroundColor: item.unlocked
                                  ? c.isDark
                                    ? "#15372C"
                                    : "#DDFBEE"
                                  : c.isDark
                                    ? "#0F172A"
                                    : "#F8FAFC",
                                borderColor: item.unlocked ? c.emerald : c.line,
                              },
                            ]}
                          >
                            <Text
                              style={[styles.unlockTitle, { color: c.text }]}
                            >
                              {item.label} {item.unlocked ? "✓" : "🔒"}
                            </Text>
                            <Text
                              style={[styles.unlockReq, { color: c.muted }]}
                            >
                              {item.unlocked ? "Unlocked" : item.req}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </Card>
                  </>
                ) : null}
              </ScrollView>
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      {dragGhost ? (
        <View
          pointerEvents="none"
          style={[
            styles.dragGhost,
            {
              left: dragGhost.x - 38,
              top: dragGhost.y - 68,
              backgroundColor: c.card,
              borderColor: dropHover ? c.accent : c.line,
            },
          ]}
        >
          <Text style={{ fontSize: 22 }}>{dragGhost.emoji}</Text>
          <Text style={[styles.dragGhostLabel, { color: c.text }]}>
            {dragGhost.id}
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  studioShell: {
    flex: 1,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingTop: 6,
    gap: 10,
  },
  simWrap: {
    marginBottom: 2,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  segmentTrack: {
    flex: 1,
    flexDirection: "row",
    padding: 3,
    borderRadius: 999,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  savePillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
  },
  savePillText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
  stageOuter: {
    width: "100%",
  },
  stageCard: {
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 4,
    position: "relative",
  },
  stageTopRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  colorPreviewPair: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  miniDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1,
    borderColor: "rgba(15,23,42,0.15)",
  },
  traitSummary: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 2,
  },
  stageHint: {
    fontFamily: SANS_MEDIUM,
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 2,
  },
  dropBanner: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 2,
  },
  dropBannerText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  tabTrack: {
    flexDirection: "row",
    borderRadius: 18,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 14,
  },
  tabLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  controlsScroll: {
    flex: 1,
  },
  controlsContent: {
    gap: 12,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 15.5,
    fontWeight: "800",
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  wearGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  wearTile: {
    width: "31%",
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    position: "relative",
  },
  wearLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  wearLock: {
    position: "absolute",
    top: 6,
    right: 8,
    fontSize: 10,
  },
  nestGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  nestCard: {
    width: "47%",
    flexGrow: 1,
    borderRadius: 18,
    padding: 8,
    alignItems: "center",
    gap: 6,
  },
  nestSwatch: {
    width: "100%",
    height: 54,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  nestLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "700",
  },
  xpTrack: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },
  xpFill: {
    height: "100%",
    borderRadius: 999,
  },
  unlockGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  unlockPill: {
    width: "48%",
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 2,
  },
  unlockTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
  unlockReq: {
    fontFamily: SANS_MEDIUM,
    fontSize: 10.5,
  },
  dragGhost: {
    position: "absolute",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    elevation: 10,
  },
  dragGhostLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
});

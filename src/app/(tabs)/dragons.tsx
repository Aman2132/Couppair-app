import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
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
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { defaultDragon, DragonDesign } from "../../domain/models";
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

export default function Dragons() {
  const { state } = useNest();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  return <DragonsStudio key={activeRole} />;
}

function DragonsStudio() {
  const { state, isProduction, update, switchDevice, notify } = useNest();
  const c = useColors();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";

  const [owner, setOwner] = useState<"mine" | "partner">("mine");
  const [draft, setDraft] = useState<DragonDesign>({
    ...state.profile.dragon,
  });

  const edit = <K extends keyof DragonDesign>(key: K, value: DragonDesign[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const design = owner === "mine" ? draft : state.partner.dragon;
  const stageColors: readonly [string, string] = c.isDark
    ? ["#1A243B", "#261A35"]
    : ["#EEF6FF", "#FFF0F5"];

  return (
    <Screen>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>3D COMPANION STUDIO</Eyebrow>
          <Title>Meet your dragon.</Title>
        </View>
        <IconCircle icon="feather" color={c.accent} bg={c.accentSoft} />
      </Row>

      <Copy muted>
        {isProduction
          ? "Sculpt colors, wings, horns, and accessories for your 3D companion."
          : "Sculpt colors, wings, horns, and accessories—changes sync instantly across both phones."}
      </Copy>

      {/* Segmented Owner Picker */}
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
            style={[
              styles.segmentText,
              { color: owner === "mine" ? c.accent : c.muted },
            ]}
          >
            {isProduction
              ? `My dragon (${draft.name})`
              : `${activeRole === "girl" ? "♀" : "♂"} My dragon (${draft.name})`}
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
            style={[
              styles.segmentText,
              { color: owner === "partner" ? c.partnerAccent : c.muted },
            ]}
          >
            {isProduction
              ? `${state.partner.name}'s (${state.partner.dragon.name})`
              : `${partnerRole === "girl" ? "♀" : "♂"} ${state.partner.name}'s (${state.partner.dragon.name})`}
          </Text>
        </Pressable>
      </View>

      {/* 3D Interactive Stage */}
      <GradientCard
        colors={stageColors}
        style={{ alignItems: "center", paddingVertical: 20, gap: 10 }}
      >
        <View style={styles.stageTopRow}>
          <Badge
            icon="box"
            label="3D INTERACTIVE"
            color={owner === "mine" ? c.accent : c.partnerAccent}
            bg={c.isDark ? "rgba(15,23,42,0.7)" : "rgba(255,255,255,0.9)"}
          />
          <View
            style={[
              styles.colorPreviewPair,
              {
                backgroundColor: c.isDark
                  ? "rgba(15,23,42,0.7)"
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
          size={240}
          interactive
          visibleOn="/dragons"
          mood={
            owner === "mine"
              ? state.profile.mood.mood
              : state.partner.mood.mood
          }
          reducedMotion={state.preferences.reducedMotion}
        />

        <View style={{ alignItems: "center", gap: 3 }}>
          <Title small>{design.name}</Title>
          <Copy muted style={{ fontSize: 12 }}>
            {design.wings} wings · {design.horns} horns · {design.tail} tail
          </Copy>
        </View>
      </GradientCard>

      {owner !== "mine" ? (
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
                  : "Each partner customizes their own dragon on their phone."}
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
      ) : (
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
            <Card key={key} style={{ gap: 12 }}>
              <View style={{ gap: 2 }}>
                <Text style={[styles.sectionTitle, { color: c.text }]}>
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
                          borderColor: chosen ? c.text : "rgba(15,23,42,0.12)",
                          borderWidth: chosen ? 3 : 1,
                        },
                      ]}
                    >
                      {chosen ? (
                        <Feather name="check" size={16} color="#0F172A" />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ))}

          <Card style={{ gap: 14 }}>
            <Row>
              <IconCircle icon="sliders" size={34} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: c.text }]}>
                  Traits & Accessories
                </Text>
                <Copy muted style={{ fontSize: 12 }}>
                  Mix and match your companion&apos;s silhouette
                </Copy>
              </View>
            </Row>

            <View style={{ gap: 6 }}>
              <Eyebrow>EYES</Eyebrow>
              <Chips
                items={["bright", "sleepy"] as const}
                selected={draft.eyes}
                onSelect={(v) => edit("eyes", v)}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Eyebrow>HORNS</Eyebrow>
              <Chips
                items={["little", "curved"] as const}
                selected={draft.horns}
                onSelect={(v) => edit("horns", v)}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Eyebrow>WINGS</Eyebrow>
              <Chips
                items={["petal", "bat"] as const}
                selected={draft.wings}
                onSelect={(v) => edit("wings", v)}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Eyebrow>TAIL</Eyebrow>
              <Chips
                items={["heart", "leaf"] as const}
                selected={draft.tail}
                onSelect={(v) => edit("tail", v)}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Eyebrow>BELLY PATTERN</Eyebrow>
              <Chips
                items={["plain", "stars"] as const}
                selected={draft.belly}
                onSelect={(v) => edit("belly", v)}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Eyebrow>FINISHING ACCESSORY</Eyebrow>
              <Chips
                items={
                  [
                    "scarf",
                    "flower",
                    "crown",
                    "glasses",
                    "bag",
                    "stars",
                    "none",
                  ] as const
                }
                selected={draft.accessory}
                onSelect={(v) => edit("accessory", v)}
              />
            </View>
          </Card>

          <Button
            accent
            icon="check"
            title="Save my dragon"
            onPress={() => {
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
              notify(
                isProduction
                  ? `${draft.name.trim()} is saved. Looking lovely.`
                  : `${draft.name.trim()} is saved and visible on ${state.partner.name}'s phone too!`,
              );
            }}
          />
          <Row style={{ gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button
                secondary
                title="Reset to Clover"
                onPress={() => setDraft({ ...defaultDragon })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                secondary
                title="Undo changes"
                onPress={() => setDraft({ ...state.profile.dragon })}
              />
            </View>
          </Row>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmentTrack: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
  },
  stageTopRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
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
  sectionTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 16,
    fontWeight: "800",
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  swatch: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },
});

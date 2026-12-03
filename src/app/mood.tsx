import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { closeEditor } from "../services/navigation";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  Field,
  GradientCard,
  HeaderBar,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../components/ui";
import { Dragon } from "../components/Dragon";
import { MOODS, MOOD_META, SUPPORT } from "../domain/models";
import { useNest } from "../state/store";

export default function MoodScreen() {
  const { state } = useNest();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  return <MoodEditor key={activeRole} />;
}

function MoodEditor() {
  const { state, isProduction, update, notify } = useNest();
  const c = useColors();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const [entry, setEntry] = useState(state.profile.mood);

  const currentMeta = MOOD_META[entry.mood] ?? MOOD_META.Calm;

  return (
    <Screen>
      <HeaderBar
        title="Back to nest"
        onBack={() => closeEditor("/")}
        right={
          <Badge
            icon="smile"
            label={
              isProduction
                ? "MY CHECK-IN"
                : `${activeRole === "girl" ? "♀" : "♂"} ${state.profile.name || "MY"} CHECK-IN`
            }
          />
        }
      />

      <GradientCard
        colors={
          c.isDark ? ["#241932", "#13243B"] : [currentMeta.soft, "#FFFFFF"]
        }
        style={{ alignItems: "center", paddingVertical: 18, gap: 8 }}
      >
        <Title>Room for every feeling.</Title>
        <Copy muted style={{ textAlign: "center" }}>
          {isProduction
            ? `Check in softly so ${state.partner.name} knows how your day feels.`
            : `Check in softly—${state.partner.name} will see your mood update right on their phone.`}
        </Copy>
        <Dragon
          design={state.profile.dragon}
          mood={entry.mood}
          size={155}
          visibleOn="/mood"
          animate
          reducedMotion={state.preferences.reducedMotion}
        />
        <View
          style={[
            styles.activeMoodPill,
            { backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF" },
          ]}
        >
          <Text style={{ fontSize: 16 }}>{currentMeta.emoji}</Text>
          <Text style={[styles.activeMoodText, { color: c.text }]}>
            {entry.mood === "Custom" && entry.custom
              ? entry.custom
              : entry.mood}
          </Text>
        </View>
      </GradientCard>

      <Card style={{ gap: 12 }}>
        <Eyebrow color={c.accent}>HOW DO YOU FEEL RIGHT NOW?</Eyebrow>
        <View style={styles.moodGrid}>
          {MOODS.map((mood) => {
            const meta = MOOD_META[mood];
            const selected = entry.mood === mood;
            return (
              <Pressable
                key={mood}
                accessibilityRole="button"
                accessibilityLabel={mood}
                accessibilityState={{ selected }}
                onPress={() => setEntry({ ...entry, mood, custom: "" })}
                style={[
                  styles.moodCard,
                  {
                    backgroundColor: selected
                      ? c.isDark
                        ? meta.darkSoft
                        : meta.soft
                      : c.isDark
                        ? "#0F172A"
                        : "#F8FAFC",
                    borderColor: selected ? meta.color : c.line,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: 18 }}>{meta.emoji}</Text>
                <Text style={[styles.moodLabel, { color: c.text }]}>
                  {mood}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {entry.mood === "Custom" ? (
          <Field
            label="Your feeling"
            value={entry.custom || ""}
            onChangeText={(custom) => setEntry({ ...entry, custom })}
            placeholder="e.g. Cozy & sleepy"
            maxLength={35}
          />
        ) : null}
      </Card>

      <Card>
        <Field
          label="A little note (optional)"
          multiline
          value={entry.note}
          onChangeText={(note) => setEntry({ ...entry, note })}
          placeholder="Whatever feels right to share with your partner."
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <Eyebrow color={c.accent}>WHAT WOULD FEEL SUPPORTIVE?</Eyebrow>
        <Copy muted style={{ fontSize: 12 }}>
          Let {state.partner.name} know how to show up for you today
        </Copy>
        <Chips
          items={SUPPORT}
          selected={entry.support}
          onSelect={(support) =>
            setEntry({
              ...entry,
              support: support === entry.support ? "" : support,
            })
          }
        />
      </Card>

      <Button
        accent
        icon="check"
        title="Save my check-in"
        onPress={() => {
          if (entry.mood === "Custom" && !entry.custom?.trim()) {
            notify("Give your feeling a name.");
            return;
          }
          update((s) => ({
            ...s,
            profile: {
              ...s.profile,
              mood: { ...entry, updatedAt: new Date().toISOString() },
            },
          }));
          notify(
            isProduction
              ? "Your check-in is saved."
              : `Check-in saved! Switch to ${state.partner.name}'s phone to see it live.`,
          );
          closeEditor("/");
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  activeMoodPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    elevation: 2,
  },
  activeMoodText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13.5,
    fontWeight: "700",
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  moodCard: {
    width: "31%",
    flexGrow: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 16,
    alignItems: "center",
    gap: 4,
  },
  moodLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
});

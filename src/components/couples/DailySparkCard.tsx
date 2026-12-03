import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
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
  SANS,
  SANS_MEDIUM,
  useColors,
} from "../ui";
import { useNest } from "../../state/store";
import { localDate } from "../../domain/dates";
import { promptForDate } from "../../domain/couples";
import { uid } from "../../domain/models";

export function DailySparkCard() {
  const {
    state,
    isProduction,
    submitDailyAnswer,
    nextDailyPrompt,
    update,
    notify,
  } = useNest();
  const c = useColors();
  const [draft, setDraft] = useState("");
  const today = localDate();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";

  const promptState =
    state.dailyPrompt && state.dailyPrompt.date === today
      ? state.dailyPrompt
      : { date: today, promptOffset: 0, answers: {}, savedToMemory: false };

  const question = promptForDate(today, promptState.promptOffset);
  const myAnswer = promptState.answers?.[activeRole];
  const partnerAnswer = promptState.answers?.[partnerRole];

  const saveAsMemory = () => {
    if (!myAnswer || promptState.savedToMemory) return;
    const myName = state.profile.name || "You";
    const lines = [
      `Q: ${question}`,
      `${myName}: ${myAnswer.text}`,
      partnerAnswer ? `${state.partner.name}: ${partnerAnswer.text}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    update((s) => ({
      ...s,
      memories: [
        {
          id: uid(),
          title: `Daily Spark · ${today}`,
          date: today,
          note: lines,
          sticker: "Little love",
          addedBy: activeRole,
        },
        ...s.memories,
      ],
      dailyPrompt: {
        ...promptState,
        savedToMemory: true,
      },
    }));
    notify("Daily Spark saved into your Memories scrapbook!");
  };

  return (
    <GradientCard
      colors={c.isDark ? ["#241B38", "#16243B"] : ["#FAF5FF", "#EFF6FF"]}
      style={{ gap: 13 }}
    >
      <Row>
        <Badge
          icon="message-square"
          label="DAILY SPARK · ANSWER TO REVEAL"
          color={c.violet}
          bg={c.isDark ? "rgba(167,139,250,0.18)" : "rgba(139,92,246,0.12)"}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next daily prompt"
          onPress={() => {
            setDraft("");
            nextDailyPrompt();
          }}
          style={[
            styles.refreshBtn,
            {
              backgroundColor: c.isDark ? "rgba(255,255,255,0.08)" : "#FFFFFF",
            },
          ]}
        >
          <Feather name="refresh-cw" size={13} color={c.violet} />
          <Text style={[styles.refreshText, { color: c.violet }]}>Shuffle</Text>
        </Pressable>
      </Row>

      <Text style={[styles.questionText, { color: c.text }]}>{question}</Text>

      {!myAnswer ? (
        <>
          {partnerAnswer ? (
            <View
              style={[
                styles.lockedBox,
                {
                  backgroundColor: c.isDark
                    ? "rgba(15,23,42,0.75)"
                    : "rgba(255,255,255,0.88)",
                  borderColor: c.partnerAccent,
                },
              ]}
            >
              <IconCircle
                icon="lock"
                size={32}
                color={c.partnerAccent}
                bg={c.partnerSoft}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.lockedTitle, { color: c.text }]}>
                  {state.partner.name} already answered!
                </Text>
                <Text style={[styles.lockedSub, { color: c.muted }]}>
                  Write your answer below to unlock {state.partner.name}&apos;s
                  reply.
                </Text>
              </View>
            </View>
          ) : null}

          <Field
            label="Your answer"
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholder="Write something honest, sweet, or funny…"
            maxLength={240}
          />
          <Button
            accent
            icon="unlock"
            title="Answer & Reveal (+15 XP)"
            disabled={!draft.trim()}
            onPress={() => {
              submitDailyAnswer(draft);
              setDraft("");
            }}
          />
        </>
      ) : (
        <View style={{ gap: 10 }}>
          <View
            style={[
              styles.answerCard,
              {
                backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF",
                borderColor: c.accent,
              },
            ]}
          >
            <Eyebrow color={c.accent}>{state.profile.name || "YOU"}</Eyebrow>
            <Text style={[styles.answerText, { color: c.text }]}>
              {myAnswer.text}
            </Text>
          </View>

          {partnerAnswer ? (
            <View
              style={[
                styles.answerCard,
                {
                  backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF",
                  borderColor: c.partnerAccent,
                },
              ]}
            >
              <Eyebrow color={c.partnerAccent}>{state.partner.name}</Eyebrow>
              <Text style={[styles.answerText, { color: c.text }]}>
                {partnerAnswer.text}
              </Text>
            </View>
          ) : (
            <Card style={{ padding: 13 }}>
              <Copy muted style={{ fontSize: 12.5 }}>
                {isProduction
                  ? `Unlocked on your side—waiting for ${state.partner.name} to answer today's spark.`
                  : `Waiting for ${state.partner.name} to reply—switch phones in the SIM bar to answer from their view!`}
              </Copy>
            </Card>
          )}

          <Button
            secondary
            icon={promptState.savedToMemory ? "check" : "book-open"}
            title={
              promptState.savedToMemory
                ? "Saved to Memories"
                : "Keep in Memories"
            }
            disabled={Boolean(promptState.savedToMemory)}
            onPress={saveAsMemory}
          />
        </View>
      )}
    </GradientCard>
  );
}

const styles = StyleSheet.create({
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  refreshText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  questionText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 17.5,
    lineHeight: 24,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  lockedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  lockedTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13,
    fontWeight: "700",
  },
  lockedSub: {
    fontFamily: SANS,
    fontSize: 12,
    marginTop: 1,
  },
  answerCard: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 4,
  },
  answerText: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 20,
  },
});

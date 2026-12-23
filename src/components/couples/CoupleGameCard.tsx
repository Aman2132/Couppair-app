import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  Copy,
  Eyebrow,
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Title,
  useColors,
} from "../ui";
import { useNest } from "../../state/store";
import { computeQuizMatch, quizRoundQuestions } from "../../domain/couples";

export function CoupleGameCard() {
  const { state, isProduction, submitQuizAnswers, nextQuizRound } = useNest();
  const c = useColors();

  const activeRole = state.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";
  const quiz = state.coupleQuiz ?? { round: 0, answers: {} };
  const questions = quizRoundQuestions(quiz.round);
  const mySaved = quiz.answers?.[activeRole];
  const partnerSaved = quiz.answers?.[partnerRole];

  const [draft, setDraft] = useState<{
    round: number;
    picks: (0 | 1 | undefined)[];
  }>({ round: quiz.round, picks: [undefined, undefined, undefined] });

  const currentPicks =
    draft.round === quiz.round
      ? draft.picks
      : [undefined, undefined, undefined];

  const choose = (qIndex: number, choice: 0 | 1) => {
    setDraft((prev) => {
      const base =
        prev.round === quiz.round
          ? [...prev.picks]
          : [undefined, undefined, undefined];
      base[qIndex] = choice;
      return { round: quiz.round, picks: base };
    });
  };

  const allPicked =
    currentPicks[0] !== undefined &&
    currentPicks[1] !== undefined &&
    currentPicks[2] !== undefined;

  const match =
    mySaved && partnerSaved ? computeQuizMatch(mySaved, partnerSaved) : null;

  return (
    <Card style={{ gap: 13 }}>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>PLAYFUL CO-OP</Eyebrow>
          <Title small>This or That · Couple Sync</Title>
        </View>
        <IconCircle
          icon="zap"
          color={c.violet}
          bg={c.isDark ? "#2C2247" : "#EDE9FE"}
        />
      </Row>

      {!mySaved ? (
        <View style={{ gap: 11 }}>
          <Copy muted style={{ fontSize: 12.5 }}>
            Pick your 3 favorites for Round {quiz.round + 1} to see how in-sync
            you and {state.partner.name} are!
          </Copy>

          {questions.map((q, idx) => {
            const selected = currentPicks[idx];
            return (
              <View key={q.prompt} style={{ gap: 6 }}>
                <Text style={[styles.promptLabel, { color: c.text }]}>
                  {q.prompt}
                </Text>
                <View style={styles.choiceRow}>
                  {([0, 1] as const).map((side) => {
                    const label = side === 0 ? q.left : q.right;
                    const chosen = selected === side;
                    return (
                      <Pressable
                        key={side}
                        accessibilityRole="button"
                        accessibilityLabel={`${q.prompt} ${label}`}
                        accessibilityState={{ selected: chosen }}
                        onPress={() => choose(idx, side)}
                        style={[
                          styles.choiceBtn,
                          {
                            backgroundColor: chosen
                              ? c.accentSoft
                              : c.isDark
                                ? "#0F172A"
                                : "#F8FAFC",
                            borderColor: chosen ? c.accent : c.line,
                            borderWidth: chosen ? 2 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.choiceText,
                            { color: chosen ? c.accent : c.text },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}

          <Button
            accent
            icon="check"
            title="Lock in picks (+20 XP when both play)"
            disabled={!allPicked}
            onPress={() => {
              if (!allPicked) return;
              submitQuizAnswers(currentPicks as (0 | 1)[]);
            }}
          />
        </View>
      ) : match ? (
        <View style={{ gap: 11 }}>
          <GradientCard
            colors={c.isDark ? ["#241B38", "#16243B"] : ["#FAF5FF", "#FFF0F5"]}
            style={{ padding: 14, gap: 6, alignItems: "center" }}
          >
            <Badge
              icon="heart"
              label={match.badge.toUpperCase()}
              color={c.accent}
              bg={c.isDark ? "rgba(255,255,255,0.1)" : "#FFFFFF"}
            />
            <Text style={[styles.scoreTitle, { color: c.text }]}>
              {match.matches}/{match.total} Matched · {match.percent}% Sync
            </Text>
          </GradientCard>

          {questions.map((q, idx) => {
            const mine = mySaved[idx] === 0 ? q.left : q.right;
            const theirs = partnerSaved?.[idx] === 0 ? q.left : q.right;
            const same = mySaved[idx] === partnerSaved?.[idx];
            return (
              <View
                key={q.prompt}
                style={[
                  styles.resultRow,
                  {
                    backgroundColor: c.isDark ? "#0F172A" : "#F8FAFC",
                    borderColor: same ? c.emerald : c.line,
                  },
                ]}
              >
                <Text style={[styles.resultPrompt, { color: c.muted }]}>
                  {q.prompt} {same ? "✓ Match" : ""}
                </Text>
                <Text style={[styles.resultPicks, { color: c.text }]}>
                  You: {mine} · {state.partner.name}: {theirs}
                </Text>
              </View>
            );
          })}

          <Button
            secondary
            icon="refresh-cw"
            title="Play next round"
            onPress={() => {
              setDraft({
                round: quiz.round + 1,
                picks: [undefined, undefined, undefined],
              });
              nextQuizRound();
            }}
          />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Copy muted style={{ fontSize: 13 }}>
            {isProduction
              ? `Your picks are locked in! Waiting for ${state.partner.name} to play Round ${quiz.round + 1}.`
              : `Your picks are locked in! Switch to ${state.partner.name}'s Phone in the SIM bar to compare answers (+20 XP).`}
          </Copy>
          <Button
            secondary
            icon="refresh-cw"
            title="Skip to next round"
            onPress={nextQuizRound}
          />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  promptLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13,
    fontWeight: "700",
  },
  choiceRow: {
    flexDirection: "row",
    gap: 8,
  },
  choiceBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  choiceText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "700",
    textAlign: "center",
  },
  scoreTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 18,
    fontWeight: "800",
  },
  resultRow: {
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  resultPrompt: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  resultPicks: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "600",
  },
});

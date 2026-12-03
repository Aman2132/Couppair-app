import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Svg, { Path } from "react-native-svg";
import {
  Badge,
  Button,
  Card,
  Copy,
  Eyebrow,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Title,
  useColors,
} from "../ui";
import { useNest } from "../../state/store";
import { doodleStrokeToSvgPath } from "../../domain/couples";

export function DoodleCard() {
  const { state } = useNest();
  const c = useColors();
  const doodle = state.doodle;

  return (
    <Card style={{ gap: 12 }}>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>SHARED STICKY BOARD</Eyebrow>
          <Title small>Sticky doodle note</Title>
        </View>
        <IconCircle icon="pen-tool" color={c.accent} bg={c.accentSoft} />
      </Row>

      {doodle ? (
        <View
          style={[
            styles.notePaper,
            {
              backgroundColor: c.isDark ? "#0F172A" : "#FFFDF5",
              borderColor: c.isDark ? c.line : "#FDE68A",
            },
          ]}
        >
          <Row>
            <Badge
              icon="heart"
              label={`BY ${doodle.byName.toUpperCase()}`}
              color={c.amber}
              bg={c.isDark ? "#3B2E16" : "#FEF3C7"}
            />
            <Text style={[styles.timeText, { color: c.muted }]}>
              {new Date(doodle.updatedAt).toLocaleDateString()}
            </Text>
          </Row>

          {doodle.strokes.length > 0 ? (
            <View style={styles.svgWrap}>
              <Svg viewBox="0 0 320 220" style={styles.svgPreview}>
                {doodle.strokes.map((stroke, idx) => (
                  <Path
                    key={idx}
                    d={doodleStrokeToSvgPath(stroke.points)}
                    stroke={stroke.color}
                    strokeWidth={stroke.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ))}
              </Svg>
            </View>
          ) : null}

          {doodle.caption ? (
            <Text style={[styles.captionText, { color: c.text }]}>
              “{doodle.caption}”
            </Text>
          ) : null}
        </View>
      ) : (
        <Copy muted>
          Leave a quick finger-drawn sketch or sticky love note that appears
          right on {state.partner.name}&apos;s Home screen.
        </Copy>
      )}

      <Button
        secondary
        icon="edit-3"
        title={doodle ? "Draw a new doodle" : "Draw a doodle"}
        onPress={() => router.push("/doodle")}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  notePaper: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 12,
    gap: 8,
  },
  timeText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
  },
  svgWrap: {
    width: "100%",
    aspectRatio: 320 / 220,
    maxHeight: 165,
    overflow: "hidden",
  },
  svgPreview: {
    width: "100%",
    height: "100%",
  },
  captionText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
});

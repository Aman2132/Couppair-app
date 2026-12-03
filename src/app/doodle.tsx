import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Feather } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Copy,
  Field,
  HeaderBar,
  Row,
  SANS_MEDIUM,
  SimulationBar,
  Title,
  useColors,
} from "../components/ui";
import { useNest } from "../state/store";
import { closeEditor } from "../services/navigation";
import { doodleStrokeToSvgPath } from "../domain/couples";
import type { DoodleStroke } from "../domain/models";

const CANVAS_W = 320;
const CANVAS_H = 220;

const INK_COLORS = [
  "#FF4D6D",
  "#0EA5E9",
  "#0F172A",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
] as const;

const WIDTHS = [3, 6, 10] as const;

export default function DoodleScreen() {
  const { state, isProduction, saveDoodle, notify } = useNest();
  const c = useColors();

  const [strokes, setStrokes] = useState<DoodleStroke[]>(
    state.doodle?.strokes ?? [],
  );
  const [liveStroke, setLiveStroke] = useState<DoodleStroke | null>(null);
  const [color, setColor] = useState<string>(INK_COLORS[0]);
  const [width, setWidth] = useState<number>(WIDTHS[1]);
  const [caption, setCaption] = useState(state.doodle?.caption ?? "");

  const sizeRef = useRef({ width: CANVAS_W, height: CANVAS_H });
  const currentRef = useRef<DoodleStroke | null>(null);

  const mapPoint = (lx: number, ly: number): [number, number] => {
    const w = Math.max(1, sizeRef.current.width);
    const h = Math.max(1, sizeRef.current.height);
    return [
      Math.max(0, Math.min(CANVAS_W, (lx / w) * CANVAS_W)),
      Math.max(0, Math.min(CANVAS_H, (ly / h) * CANVAS_H)),
    ];
  };

  const finishStroke = () => {
    const finished = currentRef.current;
    currentRef.current = null;
    setLiveStroke(null);
    if (finished && finished.points.length > 0) {
      setStrokes((prev) => [...prev, finished]);
    }
  };

  const showSim = !isProduction && state.simulation?.enabled !== false;

  return (
    <SafeAreaView
      edges={["top", "left", "right", "bottom"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {showSim ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <SimulationBar />
          </View>
        ) : null}

        <View style={styles.body}>
          <HeaderBar
            title="Back to nest"
            onBack={() => closeEditor("/")}
            right={<Badge icon="edit-3" label="STICKY DOODLE" />}
          />

          <View style={{ gap: 2 }}>
            <Title small>Draw a little love note.</Title>
            <Copy muted style={{ fontSize: 12.5 }}>
              Sketch with your finger and pin it to {state.partner.name}&apos;s
              Home screen.
            </Copy>
          </View>

          {/* Non-scrolling Touch Canvas */}
          <View
            onLayout={(e) => {
              sizeRef.current = {
                width: e.nativeEvent.layout.width,
                height: e.nativeEvent.layout.height,
              };
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(evt) => {
              const pt = mapPoint(
                evt.nativeEvent.locationX,
                evt.nativeEvent.locationY,
              );
              const next: DoodleStroke = {
                color,
                width,
                points: [pt],
              };
              currentRef.current = next;
              setLiveStroke(next);
            }}
            onResponderMove={(evt) => {
              if (!currentRef.current) return;
              const pt = mapPoint(
                evt.nativeEvent.locationX,
                evt.nativeEvent.locationY,
              );
              const updated: DoodleStroke = {
                ...currentRef.current,
                points: [...currentRef.current.points, pt],
              };
              currentRef.current = updated;
              setLiveStroke(updated);
            }}
            onResponderRelease={finishStroke}
            onResponderTerminate={finishStroke}
            style={[
              styles.canvasFrame,
              {
                backgroundColor: c.isDark ? "#151F32" : "#FFFDF7",
                borderColor: c.line,
              },
            ]}
          >
            <Svg
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              style={styles.svgCanvas}
            >
              {[...strokes, ...(liveStroke ? [liveStroke] : [])].map(
                (stroke, index) => (
                  <Path
                    key={index}
                    d={doodleStrokeToSvgPath(stroke.points)}
                    stroke={stroke.color}
                    strokeWidth={stroke.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ),
              )}
            </Svg>
            {strokes.length === 0 && !liveStroke ? (
              <View pointerEvents="none" style={styles.placeholderOverlay}>
                <Feather name="pen-tool" size={20} color={c.muted} />
                <Text style={[styles.placeholderText, { color: c.muted }]}>
                  Draw here with your finger
                </Text>
              </View>
            ) : null}
          </View>

          {/* Ink Palette & Brush Widths */}
          <Row>
            <View style={styles.toolRow}>
              {INK_COLORS.map((swatch) => {
                const selected = color === swatch;
                return (
                  <Pressable
                    key={swatch}
                    accessibilityRole="button"
                    accessibilityLabel={`Ink ${swatch}`}
                    accessibilityState={{ selected }}
                    onPress={() => setColor(swatch)}
                    style={[
                      styles.colorDot,
                      {
                        backgroundColor: swatch,
                        borderColor: selected ? c.text : "transparent",
                        borderWidth: selected ? 3 : 0,
                      },
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.toolRow}>
              {WIDTHS.map((w) => {
                const selected = width === w;
                return (
                  <Pressable
                    key={w}
                    accessibilityRole="button"
                    accessibilityLabel={`Brush size ${w}`}
                    accessibilityState={{ selected }}
                    onPress={() => setWidth(w)}
                    style={[
                      styles.sizeBtn,
                      {
                        backgroundColor: selected ? c.accentSoft : c.card,
                        borderColor: selected ? c.accent : c.line,
                      },
                    ]}
                  >
                    <View
                      style={{
                        width: w + 4,
                        height: w + 4,
                        borderRadius: (w + 4) / 2,
                        backgroundColor: color,
                      }}
                    />
                  </Pressable>
                );
              })}
            </View>
          </Row>

          <Row style={{ gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button
                secondary
                icon="corner-up-left"
                title="Undo"
                disabled={strokes.length === 0}
                onPress={() => setStrokes((prev) => prev.slice(0, -1))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                secondary
                icon="trash-2"
                title="Clear"
                disabled={strokes.length === 0}
                onPress={() => setStrokes([])}
              />
            </View>
          </Row>

          <Field
            label="Sticky note caption (optional)"
            value={caption}
            onChangeText={setCaption}
            placeholder="Thinking of you today ♥"
            maxLength={80}
          />

          <Button
            accent
            icon="check"
            title="Pin sticky note (+10 XP)"
            onPress={() => {
              if (strokes.length === 0 && !caption.trim()) {
                notify("Draw a doodle or add a short note first.");
                return;
              }
              saveDoodle(strokes, caption);
              closeEditor("/");
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 12,
  },
  canvasFrame: {
    width: "100%",
    aspectRatio: CANVAS_W / CANVAS_H,
    maxHeight: 250,
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: "hidden",
    position: "relative",
    elevation: 2,
  },
  svgCanvas: {
    width: "100%",
    height: "100%",
  },
  placeholderOverlay: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  placeholderText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13,
    fontWeight: "600",
  },
  toolRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  sizeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

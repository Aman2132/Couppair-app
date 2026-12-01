import React, { Component, useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  AppState,
  Pressable,
  Text,
  View,
} from "react-native";
import { usePathname } from "expo-router";
import type { DragonDesign, Mood } from "../domain/models";
import { Dragon as FlatDragon } from "./DragonFallback";
import { Canvas } from "./three/renderer";
import { DragonModel } from "./three/DragonModel";
import { CaptureDragon, type CaptureRequest } from "./three/capture";
import type { CompanionExpression } from "./three/companionExpressions";

class SceneBoundary extends Component<
  React.PropsWithChildren<{ fallback: React.ReactNode }>,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Dragon({
  design,
  size = 200,
  mood = "Happy",
  animate = false,
  reducedMotion = false,
  interactive = false,
  visibleOn = "/",
  capture,
  glossy = false,
  expression = "neutral",
}: {
  design: DragonDesign;
  size?: number;
  mood?: Mood;
  animate?: boolean;
  reducedMotion?: boolean;
  interactive?: boolean;
  visibleOn?: string;
  capture?: CaptureRequest;
  glossy?: boolean;
  expression?: CompanionExpression;
}) {
  const [yaw, setYaw] = useState(-0.32);
  const [systemReduced, setSystemReduced] = useState(true);
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [ready, setReady] = useState(false);
  const focused = usePathname() === visibleOn;
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduced);
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setSystemReduced,
    );
    const app = AppState.addEventListener("change", (value) =>
      setForeground(value === "active"),
    );
    return () => {
      motion.remove();
      app.remove();
    };
  }, []);
  const fallback = (
    <View style={{ alignItems: "center" }}>
      <FlatDragon design={design} size={size} mood={mood} reducedMotion />
      <Text style={{ fontSize: 10, color: "#805543", textAlign: "center" }}>
        3D unavailable - showing 2D fallback
      </Text>
    </View>
  );
  return (
    <View style={{ width: size, height: size + (interactive ? 48 : 0) }}>
      <View
        accessibilityRole="image"
        accessibilityLabel={`${design.name}, a 3D ${mood.toLowerCase()} dragon with ${design.accessory}`}
        testID="dragon-3d"
        style={{ width: size, height: size }}
      >
        {focused && foreground ? (
          <SceneBoundary fallback={fallback}>
            <Canvas
              frameloop="demand"
              dpr={[1, 1.5]}
              camera={{ position: [0, 1.65, 6.8], fov: 36, near: 0.1, far: 30 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "low-power",
              }}
              onCreated={({ gl, camera }) => {
                gl.setClearColor("#000000", 0);
                camera.lookAt(0, 1.45, 0);
                setReady(true);
              }}
            >
              <DragonModel
                design={design}
                mood={mood}
                yaw={yaw}
                glossy={glossy}
                expression={expression}
                animate={animate && !reducedMotion && !systemReduced}
              />
              <CaptureDragon request={capture} />
            </Canvas>
            {!ready ? (
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  inset: 0,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <ActivityIndicator
                  accessibilityLabel="Loading 3D dragon"
                  color="#47664F"
                />
              </View>
            ) : null}
          </SceneBoundary>
        ) : null}
      </View>
      {interactive ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingTop: 4,
          }}
        >
          {[
            {
              label: "Turn left",
              action: () => setYaw((v) => v - Math.PI / 4),
            },
            { label: "Front", action: () => setYaw(0) },
            {
              label: "Turn right",
              action: () => setYaw((v) => v + Math.PI / 4),
            },
          ].map(({ label, action }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`${label} - 3D dragon`}
              onPress={action}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 12,
                justifyContent: "center",
                backgroundColor: pressed ? "#BCCDAF" : "#F8F6EF",
                borderRadius: 13,
              })}
            >
              <Text
                style={{ fontSize: 11, fontWeight: "600", color: "#293F35" }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

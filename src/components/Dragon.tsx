import React, {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { usePathname } from "expo-router";
import { Feather } from "@expo/vector-icons";
import type { CoopEmote, DragonDesign, Mood } from "../domain/models";
import type { NestTimeOfDay } from "../domain/couples";
import { Dragon as FlatDragon } from "./DragonFallback";
import { Canvas } from "./three/renderer";
import { DragonModel, type DragonPoseHandle } from "./three/DragonModel";
import { CaptureDragon, type CaptureRequest } from "./three/capture";
import type { CompanionExpression } from "./three/companionExpressions";

const SANS_MEDIUM = Platform.select({
  ios: "System",
  android: "sans-serif-medium",
  default: undefined,
});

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
  stageScale = 1,
  aura = false,
  coopEmote = "idle",
  coopSide = "left",
  timeOfDay = "afternoon",
  continuousAnimation = false,
  zoomable = false,
  reactSeq = 0,
  onTapDragon,
  compactControls = false,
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
  stageScale?: number;
  aura?: boolean;
  coopEmote?: CoopEmote;
  coopSide?: "left" | "right";
  timeOfDay?: NestTimeOfDay;
  continuousAnimation?: boolean;
  zoomable?: boolean;
  reactSeq?: number;
  onTapDragon?: () => void;
  compactControls?: boolean;
}) {
  const [tapSeq, setTapSeq] = useState(0);
  const poseRef = useRef<DragonPoseHandle | null>(null);
  const registerPose = useCallback((handle: DragonPoseHandle | null) => {
    poseRef.current = handle;
  }, []);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    velYaw: number;
    zoom: number;
    baseZoom: number;
    pinchDist: number | null;
    moved: boolean;
  }>({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velYaw: 0,
    zoom: 1,
    baseZoom: 1,
    pinchDist: null,
    moved: false,
  });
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
      <Text style={{ fontSize: 10, color: "#64748B", textAlign: "center" }}>
        3D unavailable - showing 2D fallback
      </Text>
    </View>
  );
  const handleControl = (
    kind: "left" | "front" | "right" | "zoomOut" | "zoomIn",
  ) => {
    if (kind === "left") {
      poseRef.current?.stepYaw(-Math.PI / 4);
    } else if (kind === "right") {
      poseRef.current?.stepYaw(Math.PI / 4);
    } else if (kind === "front") {
      dragRef.current.zoom = 1;
      poseRef.current?.resetPose();
    } else if (kind === "zoomOut") {
      dragRef.current.zoom = Math.max(
        0.75,
        Number((dragRef.current.zoom - 0.18).toFixed(2)),
      );
      poseRef.current?.stepZoom(-0.18);
    } else {
      dragRef.current.zoom = Math.min(
        1.55,
        Number((dragRef.current.zoom + 0.18).toFixed(2)),
      );
      poseRef.current?.stepZoom(0.18);
    }
  };
  const controlHeight = interactive ? (compactControls ? 40 : 52) : 0;
  return (
    <View style={{ width: size, height: size + controlHeight }}>
      <View
        accessibilityRole="image"
        accessibilityLabel={`${design.name}, a 3D ${mood.toLowerCase()} dragon with ${design.accessory}`}
        testID="dragon-3d"
        onStartShouldSetResponder={() => interactive}
        onMoveShouldSetResponder={() => interactive}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(evt) => {
          if (!interactive) return;
          poseRef.current?.beginDrag();
          const touches = evt.nativeEvent.touches;
          let pinchDist: number | null = null;
          if (zoomable && touches && touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            pinchDist = Math.hypot(dx, dy);
          }
          const now = Date.now();
          dragRef.current = {
            ...dragRef.current,
            startX: evt.nativeEvent.pageX,
            startY: evt.nativeEvent.pageY,
            lastX: evt.nativeEvent.pageX,
            lastY: evt.nativeEvent.pageY,
            lastTime: now,
            velYaw: 0,
            baseZoom: dragRef.current.zoom,
            pinchDist,
            moved: false,
          };
        }}
        onResponderMove={(evt) => {
          if (!interactive) return;
          const touches = evt.nativeEvent.touches;
          if (zoomable && touches && touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            const dist = Math.hypot(dx, dy);
            if (!dragRef.current.pinchDist) {
              dragRef.current.pinchDist = dist;
              dragRef.current.baseZoom = dragRef.current.zoom;
            } else if (dist > 0) {
              const ratio = dist / dragRef.current.pinchDist;
              const nextZoom = Math.max(
                0.75,
                Math.min(1.55, dragRef.current.baseZoom * ratio),
              );
              dragRef.current.zoom = nextZoom;
              poseRef.current?.setZoom(nextZoom);
              dragRef.current.moved = true;
            }
            return;
          }
          const px = evt.nativeEvent.pageX;
          const py = evt.nativeEvent.pageY;
          if (
            !dragRef.current.moved &&
            (Math.abs(px - dragRef.current.startX) > 6 ||
              Math.abs(py - dragRef.current.startY) > 6)
          ) {
            dragRef.current.moved = true;
          }
          const incX = px - dragRef.current.lastX;
          const incY = py - dragRef.current.lastY;
          const now = Date.now();
          const dtSec = Math.max(
            0.008,
            (now - dragRef.current.lastTime) / 1000,
          );
          dragRef.current.lastX = px;
          dragRef.current.lastY = py;
          dragRef.current.lastTime = now;
          if (dragRef.current.moved) {
            const dYaw = incX * 0.013;
            const dPitch = incY * 0.0085;
            const instVel = dYaw / dtSec;
            dragRef.current.velYaw =
              dragRef.current.velYaw * 0.45 + instVel * 0.55;
            poseRef.current?.dragBy(dYaw, dPitch, dragRef.current.velYaw);
          }
        }}
        onResponderRelease={() => {
          if (!interactive) return;
          if (!dragRef.current.moved) {
            poseRef.current?.endDrag(0);
            setTapSeq((n) => n + 1);
            onTapDragon?.();
          } else {
            poseRef.current?.endDrag(dragRef.current.velYaw);
          }
          dragRef.current.pinchDist = null;
        }}
        onResponderTerminate={() => {
          poseRef.current?.endDrag(0);
          dragRef.current.pinchDist = null;
        }}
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
                yaw={-0.32}
                pitch={0.04}
                zoom={1}
                glossy={glossy}
                expression={expression}
                stageScale={stageScale}
                aura={aura}
                coopEmote={coopEmote}
                coopSide={coopSide}
                timeOfDay={timeOfDay}
                continuousAnimation={continuousAnimation}
                reactSeq={reactSeq + tapSeq}
                onRegisterPose={registerPose}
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
                  color="#FF4D6D"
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
            gap: compactControls ? 6 : 8,
            paddingTop: compactControls ? 2 : 6,
          }}
        >
          {(
            [
              {
                kind: "left",
                label: "Turn left",
                short: "",
                icon: "rotate-ccw",
              },
              {
                kind: "front",
                label: "Front",
                short: "Front",
                icon: "crosshair",
              },
              {
                kind: "right",
                label: "Turn right",
                short: "",
                icon: "rotate-cw",
              },
              ...(zoomable
                ? ([
                    {
                      kind: "zoomOut",
                      label: "Zoom out",
                      short: "",
                      icon: "zoom-out",
                    },
                    {
                      kind: "zoomIn",
                      label: "Zoom in",
                      short: "",
                      icon: "zoom-in",
                    },
                  ] as const)
                : []),
            ] as const
          ).map(({ kind, label, short, icon }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`${label} - 3D dragon`}
              onPress={() => handleControl(kind)}
              style={({ pressed }) => ({
                minHeight: compactControls ? 34 : 40,
                paddingHorizontal: compactControls ? (short ? 11 : 10) : 13,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                backgroundColor: pressed
                  ? "rgba(15, 23, 42, 0.9)"
                  : "rgba(15, 23, 42, 0.78)",
                borderRadius: 999,
              })}
            >
              <Feather name={icon} size={12} color="#FFFFFF" />
              {!compactControls || short ? (
                <Text
                  style={{
                    fontFamily: SANS_MEDIUM,
                    fontSize: 11.5,
                    fontWeight: "700",
                    color: "#FFFFFF",
                  }}
                >
                  {compactControls ? short : label}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

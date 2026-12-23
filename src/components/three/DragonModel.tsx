import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { CatmullRomCurve3, DoubleSide, Group, Shape, Vector3 } from "three";
import { useFrame, useThree } from "./renderer";
import type {
  CoopEmote,
  DragonDesign,
  DragonFinish,
  Mood,
} from "../../domain/models";
import type { NestTimeOfDay } from "../../domain/couples";
import {
  COMPANION_EXPRESSIONS,
  expressionGroupName,
  type CompanionExpression,
} from "./companionExpressions";
type Point = [number, number, number];
const CompanionFinish = createContext<DragonFinish>("matte");
function Surface({
  color,
  roughness = 0.75,
  metalness = 0,
  glossRoughness = 0.11,
  glossMetalness = 0.06,
  doubleSided = false,
}: {
  color: string;
  roughness?: number;
  metalness?: number;
  glossRoughness?: number;
  glossMetalness?: number;
  doubleSided?: boolean;
}) {
  const finish = useContext(CompanionFinish);
  const side = doubleSided ? DoubleSide : undefined;
  if (finish === "pearlescent") {
    return (
      <meshPhysicalMaterial
        color={color}
        side={side}
        roughness={0.18}
        metalness={0.28}
        clearcoat={1}
        clearcoatRoughness={0.08}
        iridescence={0.85}
        iridescenceIOR={1.4}
        reflectivity={1}
      />
    );
  }
  return finish === "glossy" ? (
    <meshPhysicalMaterial
      color={color}
      side={side}
      roughness={glossRoughness}
      metalness={glossMetalness}
      clearcoat={1}
      clearcoatRoughness={0.04}
      reflectivity={1}
      ior={1.65}
    />
  ) : (
    <meshStandardMaterial
      color={color}
      side={side}
      roughness={roughness}
      metalness={metalness}
    />
  );
}
function Ball({
  at,
  scale = [1, 1, 1],
  color,
  shiny = false,
}: {
  at: Point;
  scale?: Point;
  color: string;
  shiny?: boolean;
}) {
  return (
    <mesh position={at} scale={scale}>
      <sphereGeometry args={[1, 28, 20]} />
      <Surface
        color={color}
        roughness={shiny ? 0.19 : 0.75}
        metalness={shiny ? 0.08 : 0}
        glossRoughness={shiny ? 0.05 : 0.11}
        glossMetalness={shiny ? 0.1 : 0.06}
      />
    </mesh>
  );
}
function Stroke({
  points,
  color,
  radius = 0.025,
}: {
  points: Point[];
  color: string;
  radius?: number;
}) {
  const curve = useMemo(
    () => new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    [points],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, 20, radius, 7, false]} />
      <Surface color={color} roughness={0.7} glossRoughness={0.13} />
    </mesh>
  );
}
function Star({
  at,
  size = 0.13,
  color = "#F9DE94",
}: {
  at: Point;
  size?: number;
  color?: string;
}) {
  const shape = useMemo(() => {
    const s = new Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.46 : 1;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (!i) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }, []);
  return (
    <mesh position={at} scale={size}>
      <extrudeGeometry
        args={[
          shape,
          {
            depth: 0.25,
            bevelEnabled: true,
            bevelSize: 0.08,
            bevelThickness: 0.08,
            bevelSegments: 2,
            steps: 1,
          },
        ]}
      />
      <Surface
        color={color}
        roughness={0.4}
        glossRoughness={0.08}
        glossMetalness={0.18}
      />
    </mesh>
  );
}
function Heart({
  at,
  color,
  size = 0.24,
}: {
  at: Point;
  color: string;
  size?: number;
}) {
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, -0.75);
    s.bezierCurveTo(-1.6, 0.2, -0.65, 1.4, 0, 0.65);
    s.bezierCurveTo(0.65, 1.4, 1.6, 0.2, 0, -0.75);
    return s;
  }, []);
  return (
    <mesh position={at} scale={size}>
      <extrudeGeometry
        args={[
          shape,
          {
            depth: 0.35,
            bevelEnabled: true,
            bevelSegments: 3,
            bevelSize: 0.16,
            bevelThickness: 0.12,
            steps: 1,
          },
        ]}
      />
      <Surface color={color} roughness={0.65} glossRoughness={0.11} />
    </mesh>
  );
}
function Wing({ side, design: d }: { side: number; design: DragonDesign }) {
  const wingTint = d.wingColor || d.accent;
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, 0);
    if (d.wings === "petal") {
      s.bezierCurveTo(0.15, 0.5, 1, 1.7, 1.2, 1.35);
      s.bezierCurveTo(1.65, 0.65, 0.85, -0.15, 0, 0);
    } else if (d.wings === "feathered") {
      s.bezierCurveTo(0.2, 0.75, 0.9, 1.55, 1.35, 1.45);
      s.quadraticCurveTo(1.45, 1.05, 1.15, 0.9);
      s.quadraticCurveTo(1.38, 0.58, 1.02, 0.45);
      s.quadraticCurveTo(1.16, 0.15, 0.72, 0.08);
      s.quadraticCurveTo(0.35, -0.08, 0, 0);
    } else if (d.wings === "fairy") {
      s.bezierCurveTo(0.15, 0.7, 0.85, 1.7, 1.28, 1.4);
      s.bezierCurveTo(1.55, 1.1, 1.15, 0.55, 0.85, 0.48);
      s.bezierCurveTo(1.22, 0.25, 1.05, -0.32, 0.52, -0.25);
      s.quadraticCurveTo(0.22, -0.12, 0, 0);
    } else {
      s.lineTo(1.25, 1.5);
      s.quadraticCurveTo(1.05, 0.65, 1.4, 0.05);
      s.quadraticCurveTo(0.8, 0.45, 0.75, -0.2);
      s.quadraticCurveTo(0.3, 0.2, 0, 0);
    }
    return s;
  }, [d.wings]);
  return (
    <group
      position={[side * 0.56, 0.75, -0.32]}
      rotation={[0, side * -0.28, side * -0.15]}
      scale={[side, 1, 1]}
    >
      <mesh>
        <extrudeGeometry
          args={[
            shape,
            {
              depth: 0.1,
              bevelEnabled: true,
              bevelSegments: 3,
              bevelSize: 0.055,
              bevelThickness: 0.04,
              steps: 1,
            },
          ]}
        />
        <Surface
          color={d.body}
          doubleSided
          roughness={0.8}
          glossRoughness={0.13}
        />
      </mesh>
      <mesh position={[0.03, 0.04, 0.13]} scale={0.81}>
        <shapeGeometry args={[shape]} />
        <Surface
          color={wingTint}
          doubleSided
          roughness={0.85}
          glossRoughness={0.15}
        />
      </mesh>
      <Stroke
        points={[
          [0.1, 0.1, 0.16],
          [0.52, 0.65, 0.16],
          [1.12, 1.3, 0.16],
        ]}
        radius={0.025}
        color={d.body}
      />
    </group>
  );
}
function Accessories({ design: d }: { design: DragonDesign }) {
  const gold = "#E9BC62";
  return (
    <>
      {d.accessory === "scarf" && (
        <>
          <mesh
            position={[0, 1.33, 0.04]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 0.8, 1]}
          >
            <torusGeometry args={[0.55, 0.13, 12, 44]} />
            <Surface color="#BB705C" roughness={0.9} glossRoughness={0.18} />
          </mesh>
          <Ball
            at={[0.43, 0.95, 0.48]}
            scale={[0.14, 0.39, 0.08]}
            color="#BB705C"
          />
          <Ball
            at={[0.23, 1.02, 0.59]}
            scale={[0.12, 0.3, 0.07]}
            color="#C7826B"
          />
        </>
      )}
      {d.accessory === "crown" && (
        <group position={[0, 2.81, 0.08]}>
          <mesh>
            <cylinderGeometry args={[0.4, 0.38, 0.18, 32]} />
            <meshStandardMaterial
              color={gold}
              metalness={0.3}
              roughness={0.35}
            />
          </mesh>
          {[-1, 0, 1].map((i) => (
            <group key={i} position={[i * 0.27, 0.17, 0.19]}>
              <mesh>
                <coneGeometry args={[0.13, 0.34, 5]} />
                <meshStandardMaterial
                  color={gold}
                  metalness={0.25}
                  roughness={0.3}
                />
              </mesh>
              <Ball
                at={[0, 0.18, 0]}
                scale={[0.045, 0.045, 0.045]}
                color="#F0C7B6"
              />
            </group>
          ))}
        </group>
      )}
      {d.accessory === "flower" && (
        <group position={[0.68, 2.52, 0.43]} rotation={[0, 0.35, -0.35]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Ball
              key={i}
              at={[
                Math.cos((i * Math.PI * 2) / 5) * 0.18,
                Math.sin((i * Math.PI * 2) / 5) * 0.18,
                0,
              ]}
              scale={[0.13, 0.16, 0.07]}
              color="#F0B8B3"
            />
          ))}
          <Ball at={[0, 0, 0.075]} scale={[0.11, 0.11, 0.07]} color={gold} />
        </group>
      )}
      {d.accessory === "glasses" && (
        <>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.36, 2.13, 0.739]}
              rotation={[0, side * 0.1, 0]}
            >
              <torusGeometry args={[0.235, 0.025, 8, 32]} />
              <meshStandardMaterial color="#6B5140" roughness={0.45} />
            </mesh>
          ))}
          <Stroke
            points={[
              [-0.13, 2.16, 0.78],
              [0, 2.19, 0.8],
              [0.13, 2.16, 0.78],
            ]}
            color="#6B5140"
          />
        </>
      )}
      {d.accessory === "bag" && (
        <>
          <Stroke
            points={[
              [-0.45, 1.35, 0.4],
              [0, 0.95, 0.72],
              [0.57, 0.55, 0.4],
            ]}
            radius={0.045}
            color="#8F694A"
          />
          <Ball
            at={[0.65, 0.47, 0.49]}
            scale={[0.29, 0.31, 0.17]}
            color="#AD8059"
          />
          <Ball
            at={[0.65, 0.6, 0.63]}
            scale={[0.28, 0.13, 0.055]}
            color="#C09A70"
          />
          <Ball
            at={[0.65, 0.49, 0.67]}
            scale={[0.035, 0.035, 0.02]}
            color={gold}
          />
        </>
      )}
      {d.accessory === "stars" && (
        <>
          <Star at={[-1.26, 2.6, 0.1]} size={0.2} />
          <Star at={[1.3, 2.3, 0.15]} size={0.15} />
          <Star at={[1.05, 2.9, 0]} size={0.09} />
        </>
      )}
      {d.accessory === "beanie" && (
        <>
          <Ball
            at={[0, 2.66, -0.02]}
            scale={[0.74, 0.42, 0.56]}
            color="#E07A5F"
          />
          <mesh
            position={[0, 2.48, -0.01]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 0.78, 1]}
          >
            <torusGeometry args={[0.66, 0.11, 12, 36]} />
            <Surface color="#F8EFE2" roughness={0.85} glossRoughness={0.16} />
          </mesh>
          <Ball
            at={[0, 3.06, -0.03]}
            scale={[0.16, 0.16, 0.16]}
            color="#FFF7EB"
          />
        </>
      )}
      {d.accessory === "headphones" && (
        <>
          <Stroke
            points={[
              [-0.86, 2.08, 0.02],
              [-0.65, 2.86, 0.02],
              [0, 2.98, 0.02],
              [0.65, 2.86, 0.02],
              [0.86, 2.08, 0.02],
            ]}
            radius={0.075}
            color="#334155"
          />
          {[-1, 1].map((side) => (
            <group key={side}>
              <Ball
                at={[side * 0.87, 2.06, 0.03]}
                scale={[0.16, 0.28, 0.24]}
                color="#334155"
              />
              <Ball
                at={[side * 0.96, 2.06, 0.03]}
                scale={[0.07, 0.17, 0.14]}
                color="#FF4D6D"
                shiny
              />
            </group>
          ))}
        </>
      )}
      {d.accessory === "shades" && (
        <>
          {[-1, 1].map((side) => (
            <group key={side}>
              <Ball
                at={[side * 0.36, 2.15, 0.74]}
                scale={[0.25, 0.17, 0.04]}
                color="#111827"
                shiny
              />
              <mesh
                position={[side * 0.36, 2.15, 0.745]}
                rotation={[0, side * 0.08, 0]}
              >
                <torusGeometry args={[0.23, 0.026, 8, 28]} />
                <Surface
                  color="#0F172A"
                  roughness={0.25}
                  glossRoughness={0.08}
                />
              </mesh>
            </group>
          ))}
          <Stroke
            points={[
              [-0.14, 2.18, 0.78],
              [0, 2.2, 0.8],
              [0.14, 2.18, 0.78],
            ]}
            radius={0.028}
            color="#0F172A"
          />
        </>
      )}
      {d.accessory === "bowtie" && (
        <group position={[0, 1.33, 0.52]}>
          <mesh position={[-0.16, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.13, 0.28, 16]} />
            <Surface color="#E11D48" roughness={0.55} glossRoughness={0.12} />
          </mesh>
          <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.13, 0.28, 16]} />
            <Surface color="#E11D48" roughness={0.55} glossRoughness={0.12} />
          </mesh>
          <Ball
            at={[0, 0, 0.03]}
            scale={[0.075, 0.075, 0.065]}
            color="#FB7185"
          />
        </group>
      )}
      {d.accessory === "halo" && (
        <mesh position={[0, 3.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.52, 0.055, 14, 42]} />
          <Surface
            color="#FCD34D"
            roughness={0.22}
            metalness={0.45}
            glossRoughness={0.06}
            glossMetalness={0.35}
          />
        </mesh>
      )}
      {d.accessory === "wizard" && (
        <group position={[0, 2.78, 0.02]} rotation={[-0.08, 0, 0.06]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.9, 0.35]}>
            <torusGeometry args={[0.76, 0.14, 12, 36]} />
            <Surface color="#4C1D95" roughness={0.7} glossRoughness={0.14} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <coneGeometry args={[0.56, 0.95, 28]} />
            <Surface color="#5B21B6" roughness={0.68} glossRoughness={0.14} />
          </mesh>
          <Star at={[0, 0.34, 0.44]} size={0.1} color="#FDE047" />
        </group>
      )}
    </>
  );
}
function Face({
  expression = "neutral",
  sleepy,
  sad,
  mood,
  eyeStyle = "bright",
  eyeColor,
  blushColor,
}: {
  expression?: CompanionExpression;
  sleepy: boolean;
  sad: boolean;
  mood: Mood;
  eyeStyle?: DragonDesign["eyes"];
  eyeColor?: string;
  blushColor?: string;
}) {
  const happy =
    expression === "happy" ||
    (expression === "neutral" && eyeStyle === "happy");
  const winkMode = expression === "wink";
  const surprised = expression === "surprised";
  const sparkle = eyeStyle === "sparkle" && expression === "neutral";
  const irisColor = eyeColor || "#293B30";
  const customBlush = blushColor === "none" ? null : blushColor;
  return (
    <>
      {[-1, 1].map((side) => {
        const wink = winkMode && side === -1;
        const closed = happy || wink || (expression === "neutral" && sleepy);
        const rosy = happy || wink;
        const cheekTint = customBlush || (rosy ? "#E696A2" : "#D89A90");
        return (
          <group key={side}>
            {cheekTint ? (
              <Ball
                at={[side * 0.58, 1.97, 0.48]}
                scale={[rosy ? 0.175 : 0.14, rosy ? 0.095 : 0.085, 0.045]}
                color={cheekTint}
              />
            ) : null}
            {closed ? (
              <Stroke
                points={[
                  [side * 0.24, 2.15, 0.615],
                  [side * 0.36, happy || wink ? 2.275 : 2.11, 0.625],
                  [side * 0.48, 2.15, 0.56],
                ]}
                color="#34423A"
                radius={happy || wink ? 0.038 : 0.028}
              />
            ) : (
              <>
                <Ball
                  at={[side * 0.36, 2.17, 0.54]}
                  scale={[0.145, surprised ? 0.23 : 0.19, 0.09]}
                  color="#FFF9ED"
                />
                <Ball
                  at={[side * 0.36, 2.16, 0.617]}
                  scale={[
                    surprised ? 0.07 : 0.095,
                    surprised ? 0.1 : 0.135,
                    0.045,
                  ]}
                  color={irisColor}
                  shiny
                />
                <Ball
                  at={[side * 0.36 - 0.023, 2.21, 0.652]}
                  scale={[0.032, 0.042, 0.022]}
                  color="#FFFFFF"
                  shiny
                />
                {sparkle ? (
                  <Ball
                    at={[side * 0.36 + 0.03, 2.12, 0.654]}
                    scale={[0.022, 0.022, 0.018]}
                    color="#FFFFFF"
                    shiny
                  />
                ) : null}
              </>
            )}
            <Ball
              at={[side * 0.16, 1.97, 0.795]}
              scale={[0.033, 0.023, 0.014]}
              color="#597352"
            />
            {(surprised || mood === "Excited") && (
              <Stroke
                points={[
                  [side * 0.2, 2.46, 0.52],
                  [side * 0.3, surprised ? 2.59 : 2.5, 0.53],
                  [side * 0.4, 2.46, 0.49],
                ]}
                color="#597352"
                radius={0.025}
              />
            )}
          </group>
        );
      })}
      {surprised ? (
        <>
          <Ball
            at={[0, 1.72, 0.848]}
            scale={[0.115, 0.11, 0.035]}
            color="#34423A"
          />
          <Ball
            at={[0, 1.665, 0.878]}
            scale={[0.068, 0.032, 0.016]}
            color="#E696A2"
          />
        </>
      ) : (
        <Stroke
          points={[
            [
              happy ? -0.22 : winkMode ? -0.19 : -0.15,
              expression === "neutral" && sad
                ? 1.69
                : winkMode
                  ? 1.77
                  : happy
                    ? 1.76
                    : 1.73,
              0.815,
            ],
            [
              0,
              expression === "neutral"
                ? sad
                  ? 1.74
                  : 1.68
                : happy
                  ? 1.6
                  : 1.63,
              0.85,
            ],
            [
              happy ? 0.22 : 0.15,
              expression === "neutral" && sad ? 1.69 : happy ? 1.76 : 1.73,
              0.815,
            ],
          ]}
          color="#46553C"
          radius={expression === "neutral" ? 0.022 : 0.032}
        />
      )}
    </>
  );
}

export interface DragonPoseHandle {
  beginDrag: () => void;
  dragBy: (dYaw: number, dPitch: number, velocityYaw?: number) => void;
  endDrag: (releaseVelocityYaw?: number) => void;
  setZoom: (nextZoom: number) => void;
  stepYaw: (deltaYaw: number) => void;
  stepZoom: (deltaZoom: number) => void;
  resetPose: () => void;
}

export function DragonModel({
  design: d,
  mood,
  yaw,
  pitch = 0,
  zoom = 1,
  animate,
  continuousAnimation = false,
  reactSeq = 0,
  glossy = false,
  expression = "neutral",
  stageScale = 1,
  aura = false,
  coopEmote = "idle",
  coopSide = "left",
  timeOfDay = "afternoon",
  onRegisterPose,
}: {
  design: DragonDesign;
  mood: Mood;
  yaw: number;
  pitch?: number;
  zoom?: number;
  animate: boolean;
  continuousAnimation?: boolean;
  reactSeq?: number;
  glossy?: boolean;
  expression?: CompanionExpression;
  stageScale?: number;
  aura?: boolean;
  coopEmote?: CoopEmote;
  coopSide?: "left" | "right";
  timeOfDay?: NestTimeOfDay;
  onRegisterPose?: (handle: DragonPoseHandle | null) => void;
}) {
  const root = useRef<Group>(null);
  const leftWing = useRef<Group>(null);
  const rightWing = useRef<Group>(null);
  const elapsed = useRef(0);
  const reactElapsed = useRef(1);
  const targetYaw = useRef(yaw);
  const currentYaw = useRef(yaw);
  const targetPitch = useRef(pitch);
  const currentPitch = useRef(pitch);
  const targetZoom = useRef(zoom);
  const currentZoom = useRef(zoom);
  const velocityYaw = useRef(0);
  const dragging = useRef(false);
  const { invalidate } = useThree();
  const finish: DragonFinish = glossy ? "glossy" : (d.finish ?? "matte");
  const hornTint = d.hornColor || d.accent;
  const spineStyle = d.spines ?? "classic";
  const buildScale: Point =
    d.build === "chubby"
      ? [stageScale * 1.08, stageScale * 0.94, stageScale * 1.08]
      : d.build === "tall"
        ? [stageScale * 0.93, stageScale * 1.08, stageScale * 0.94]
        : [stageScale, stageScale, stageScale];
  const ambientLevel =
    timeOfDay === "night"
      ? 0.7
      : timeOfDay === "evening"
        ? 0.78
        : timeOfDay === "morning"
          ? 0.88
          : 0.82;
  const keyColor =
    timeOfDay === "night"
      ? "#DCEBFF"
      : timeOfDay === "evening"
        ? "#FFE1C6"
        : "#FFF4DE";

  useEffect(() => {
    elapsed.current = 0;
    invalidate();
  }, [
    animate,
    continuousAnimation,
    mood,
    d,
    glossy,
    expression,
    stageScale,
    aura,
    coopEmote,
    coopSide,
    timeOfDay,
    invalidate,
  ]);
  useEffect(() => {
    targetYaw.current = yaw;
    targetPitch.current = Math.max(-0.38, Math.min(0.45, pitch));
    targetZoom.current = Math.max(0.75, Math.min(1.55, zoom));
    invalidate();
  }, [yaw, pitch, zoom, invalidate]);
  useEffect(() => {
    if (!onRegisterPose) return;
    onRegisterPose({
      beginDrag: () => {
        dragging.current = true;
        velocityYaw.current = 0;
      },
      dragBy: (dYaw, dPitch, vel) => {
        targetYaw.current += dYaw;
        targetPitch.current = Math.max(
          -0.38,
          Math.min(0.45, targetPitch.current + dPitch),
        );
        if (typeof vel === "number" && Number.isFinite(vel)) {
          velocityYaw.current = vel;
        }
        invalidate();
      },
      endDrag: (releaseVel) => {
        dragging.current = false;
        if (typeof releaseVel === "number" && Number.isFinite(releaseVel)) {
          velocityYaw.current = Math.max(-8, Math.min(8, releaseVel));
        }
        invalidate();
      },
      setZoom: (next) => {
        targetZoom.current = Math.max(0.75, Math.min(1.55, next));
        invalidate();
      },
      stepYaw: (deltaYaw) => {
        velocityYaw.current = 0;
        targetYaw.current += deltaYaw;
        invalidate();
      },
      stepZoom: (deltaZoom) => {
        targetZoom.current = Math.max(
          0.75,
          Math.min(1.55, Number((targetZoom.current + deltaZoom).toFixed(2))),
        );
        invalidate();
      },
      resetPose: () => {
        velocityYaw.current = 0;
        targetYaw.current = 0;
        targetPitch.current = 0.04;
        targetZoom.current = 1;
        invalidate();
      },
    });
    return () => onRegisterPose(null);
  }, [onRegisterPose, invalidate]);
  useEffect(() => {
    if (reactSeq > 0) {
      reactElapsed.current = 0;
      invalidate();
    }
  }, [reactSeq, invalidate]);
  useFrame((_, delta) => {
    if (!root.current) return;
    const dt = Math.min(delta, 0.05);
    elapsed.current += dt;
    if (reactElapsed.current < 1) {
      reactElapsed.current = Math.min(1, reactElapsed.current + dt);
    }

    if (!dragging.current && Math.abs(velocityYaw.current) > 0.004) {
      targetYaw.current += velocityYaw.current * dt;
      velocityYaw.current *= Math.exp(-5.2 * dt);
    } else if (!dragging.current) {
      velocityYaw.current = 0;
    }

    const rotLerp = 1 - Math.exp(-(dragging.current ? 22 : 12) * dt);
    const zoomLerp = 1 - Math.exp(-12 * dt);
    currentYaw.current += (targetYaw.current - currentYaw.current) * rotLerp;
    currentPitch.current +=
      (targetPitch.current - currentPitch.current) * rotLerp;
    currentZoom.current +=
      (targetZoom.current - currentZoom.current) * zoomLerp;

    const hasEmote = coopEmote !== "idle";
    const reacting = reactElapsed.current < 0.55;
    const poseMoving =
      dragging.current ||
      Math.abs(velocityYaw.current) > 0.004 ||
      Math.abs(targetYaw.current - currentYaw.current) > 0.001 ||
      Math.abs(targetPitch.current - currentPitch.current) > 0.001 ||
      Math.abs(targetZoom.current - currentZoom.current) > 0.002;

    const baseMoving =
      (continuousAnimation && animate) ||
      (animate && elapsed.current < 5.8) ||
      (hasEmote && elapsed.current < 5.8);
    const moving = baseMoving || reacting || poseMoving;

    const t = elapsed.current;
    const dir = coopSide === "left" ? 1 : -1;
    const reactProgress = reacting ? reactElapsed.current / 0.55 : 0;
    const reactHop = reacting ? Math.sin(reactProgress * Math.PI) * 0.24 : 0;
    const reactSquash = reacting
      ? 1 + Math.sin(reactProgress * Math.PI * 2) * 0.07
      : 1;
    const reactWing = reacting
      ? Math.sin(reactProgress * Math.PI * 4) * 0.28
      : 0;

    root.current.rotation.x = currentPitch.current;
    const zScale = currentZoom.current;
    root.current.scale.set(
      buildScale[0] * zScale * (2 - reactSquash),
      buildScale[1] * zScale * reactSquash,
      buildScale[2] * zScale * (2 - reactSquash),
    );

    const activeYaw = currentYaw.current;

    if (coopEmote === "nuzzle" && baseMoving) {
      const nuzzle = Math.sin(t * 4.2);
      root.current.position.x = dir * 0.22 * Math.abs(nuzzle);
      root.current.position.y = Math.abs(nuzzle) * 0.07 + reactHop;
      root.current.rotation.y = activeYaw + dir * 0.34;
      root.current.rotation.z = -dir * 0.14 * Math.abs(nuzzle);
      if (leftWing.current)
        leftWing.current.rotation.y = nuzzle * 0.16 + reactWing;
      if (rightWing.current)
        rightWing.current.rotation.y = -nuzzle * 0.16 - reactWing;
    } else if (coopEmote === "highfive" && baseMoving) {
      const hop = Math.abs(Math.sin(t * 5.6));
      root.current.position.x = dir * 0.12 * hop;
      root.current.position.y = hop * 0.28 + reactHop;
      root.current.rotation.y = activeYaw + dir * 0.18;
      root.current.rotation.z = -dir * 0.1 * hop;
      if (leftWing.current)
        leftWing.current.rotation.y = Math.sin(t * 10) * 0.25 + reactWing;
      if (rightWing.current)
        rightWing.current.rotation.y = -Math.sin(t * 10) * 0.25 - reactWing;
    } else if (coopEmote === "dance" && baseMoving) {
      const beat = Math.sin(t * 6.4);
      root.current.position.x = beat * 0.12;
      root.current.position.y = Math.abs(beat) * 0.14 + reactHop;
      root.current.rotation.y = activeYaw + beat * 0.26;
      root.current.rotation.z = -beat * 0.12;
      if (leftWing.current)
        leftWing.current.rotation.y = beat * 0.22 + reactWing;
      if (rightWing.current)
        rightWing.current.rotation.y = -beat * 0.22 - reactWing;
    } else if (coopEmote === "nap" && baseMoving) {
      const breath = Math.sin(t * 1.4);
      root.current.position.x = 0;
      root.current.position.y = -0.06 + breath * 0.02 + reactHop;
      root.current.rotation.y = activeYaw;
      root.current.rotation.z = dir * 0.06;
      if (leftWing.current) leftWing.current.rotation.y = 0.02 + reactWing;
      if (rightWing.current) rightWing.current.rotation.y = -0.02 - reactWing;
    } else {
      const wave = baseMoving ? Math.sin(t * 2.3) : 0;
      const sway =
        continuousAnimation && baseMoving ? Math.sin(t * 1.15) * 0.06 : 0;
      root.current.position.x = 0;
      root.current.position.y = wave * 0.048 + reactHop;
      root.current.rotation.y = activeYaw + wave * 0.04 + sway;
      root.current.rotation.z =
        continuousAnimation && baseMoving ? Math.sin(t * 1.7) * 0.025 : 0;
      if (leftWing.current)
        leftWing.current.rotation.y = wave * 0.1 + reactWing;
      if (rightWing.current)
        rightWing.current.rotation.y = -wave * 0.1 - reactWing;
    }
    if (moving) invalidate();
  });
  const sleepy =
    coopEmote === "nap" ||
    d.eyes === "sleepy" ||
    ["Tired", "Sad", "Need space"].includes(mood);
  const sad = mood === "Sad" || mood === "Stressed";
  return (
    <CompanionFinish.Provider value={finish}>
      <ambientLight intensity={ambientLevel} />
      <hemisphereLight args={["#FFF6E6", "#627566", 1.8]} />
      <directionalLight position={[-3, 5, 6]} intensity={3} color={keyColor} />
      <directionalLight position={[4, 2, -4]} intensity={2.2} color="#D5E6F2" />
      {finish !== "matte" && (
        <>
          <directionalLight
            position={[1.8, 4.2, 5.5]}
            intensity={2.4}
            color="#FFFFFF"
          />
          <directionalLight
            position={[-2.4, 3, 5]}
            intensity={1.3}
            color="#FFFDF7"
          />
        </>
      )}
      <mesh
        position={[0, -0.13, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.18, 0.8, 1]}
      >
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial
          color="#53664A"
          transparent
          opacity={0.12}
          depthWrite={false}
        />
      </mesh>
      <group ref={root} scale={buildScale}>
        <group ref={leftWing}>
          <Wing side={-1} design={d} />
        </group>
        <group ref={rightWing}>
          <Wing side={1} design={d} />
        </group>
        <Stroke
          points={[
            [0.35, 0.35, -0.28],
            [0.95, 0.18, -0.55],
            [1.4, 0.35, -0.45],
            [1.55, 0.78, -0.28],
          ]}
          radius={0.19}
          color={d.body}
        />
        {d.tail === "heart" ? (
          <Heart at={[1.55, 0.88, -0.26]} color={d.accent} />
        ) : d.tail === "star" ? (
          <Star at={[1.56, 0.9, -0.25]} size={0.22} color={d.accent} />
        ) : d.tail === "fluffy" ? (
          <group position={[1.56, 0.88, -0.25]}>
            <Ball at={[0, 0, 0]} scale={[0.24, 0.24, 0.22]} color={d.accent} />
            <Ball
              at={[-0.14, 0.12, 0.04]}
              scale={[0.16, 0.16, 0.15]}
              color={d.accent}
            />
            <Ball
              at={[0.14, 0.1, -0.02]}
              scale={[0.15, 0.15, 0.14]}
              color={d.accent}
            />
          </group>
        ) : (
          <Ball
            at={[1.56, 0.88, -0.24]}
            scale={[0.17, 0.34, 0.095]}
            color={d.accent}
          />
        )}
        <Ball at={[0, 0.77, 0]} scale={[0.7, 0.85, 0.52]} color={d.body} />
        <Ball
          at={[0, 0.68, 0.39]}
          scale={[0.44, 0.58, 0.17]}
          color={d.accent}
        />
        {d.belly === "stars" && (
          <>
            <Star at={[0.02, 0.82, 0.56]} size={0.14} color="#FFF1CB" />
            <Star at={[-0.15, 0.5, 0.55]} size={0.075} color="#FFF1CB" />
            <Star at={[0.18, 0.38, 0.51]} size={0.055} color="#FFF1CB" />
          </>
        )}
        {d.belly === "hearts" && (
          <>
            <Heart at={[0, 0.82, 0.54]} size={0.14} color="#FDA4AF" />
            <Heart at={[-0.16, 0.52, 0.52]} size={0.08} color="#FDA4AF" />
            <Heart at={[0.16, 0.42, 0.5]} size={0.065} color="#FDA4AF" />
          </>
        )}
        {d.belly === "stripes" && (
          <>
            <Ball
              at={[0, 0.9, 0.48]}
              scale={[0.32, 0.045, 0.11]}
              color={d.body}
            />
            <Ball
              at={[0, 0.68, 0.51]}
              scale={[0.36, 0.045, 0.11]}
              color={d.body}
            />
            <Ball
              at={[0, 0.46, 0.49]}
              scale={[0.31, 0.045, 0.11]}
              color={d.body}
            />
          </>
        )}
        {[-1, 1].map((side) => (
          <group key={side}>
            <Ball
              at={[side * 0.46, 0.08, 0.28]}
              scale={[0.33, 0.2, 0.43]}
              color={d.body}
            />
            {[0, 1, 2].map((i) => (
              <Ball
                key={i}
                at={[side * 0.46 + (i - 1) * 0.105, 0.075, 0.66]}
                scale={[0.047, 0.045, 0.075]}
                color={d.accent}
              />
            ))}
            <group
              position={[side * 0.59, 0.85, 0.2]}
              rotation={[0, 0, side * 0.3]}
            >
              <Ball at={[0, 0, 0]} scale={[0.2, 0.39, 0.23]} color={d.body} />
            </group>
            <Ball
              at={[side * 0.73, 2.36, -0.05]}
              scale={[0.25, 0.35, 0.13]}
              color={d.body}
            />
            <Ball
              at={[side * 0.75, 2.37, 0.055]}
              scale={[0.14, 0.22, 0.05]}
              color={d.accent}
            />
            {d.horns === "little" ? (
              <mesh
                position={[side * 0.48, 2.75, -0.04]}
                rotation={[0, 0, -side * 0.2]}
              >
                <coneGeometry args={[0.15, 0.54, 24]} />
                <Surface
                  color={hornTint}
                  roughness={0.65}
                  glossRoughness={0.11}
                />
              </mesh>
            ) : d.horns === "crystal" ? (
              <mesh
                position={[side * 0.48, 2.82, -0.04]}
                rotation={[0, 0, -side * 0.2]}
                scale={[0.16, 0.36, 0.16]}
              >
                <octahedronGeometry args={[1, 0]} />
                <Surface
                  color={hornTint}
                  roughness={0.22}
                  metalness={0.2}
                  glossRoughness={0.05}
                />
              </mesh>
            ) : d.horns === "antler" ? (
              <>
                <Stroke
                  points={[
                    [side * 0.46, 2.6, -0.06],
                    [side * 0.65, 2.95, -0.12],
                    [side * 0.74, 3.24, -0.06],
                  ]}
                  radius={0.075}
                  color={hornTint}
                />
                <Stroke
                  points={[
                    [side * 0.63, 2.92, -0.1],
                    [side * 0.44, 3.12, 0.02],
                  ]}
                  radius={0.052}
                  color={hornTint}
                />
              </>
            ) : (
              <Stroke
                points={[
                  [side * 0.47, 2.6, -0.09],
                  [side * 0.67, 2.84, -0.16],
                  [side * 0.68, 3.08, -0.1],
                  [side * 0.54, 3.15, 0],
                ]}
                radius={0.105}
                color={hornTint}
              />
            )}
          </group>
        ))}
        <Ball at={[0, 2.03, 0]} scale={[0.83, 0.77, 0.62]} color={d.body} />
        <Ball at={[0, 1.83, 0.48]} scale={[0.6, 0.33, 0.35]} color={d.body} />
        <Ball
          at={[0, 1.71, 0.57]}
          scale={[0.44, 0.17, 0.25]}
          color={d.accent}
        />
        {glossy ? (
          COMPANION_EXPRESSIONS.map((face) => (
            <group
              key={face}
              name={expressionGroupName(face)}
              visible={expression === face}
            >
              <Face
                expression={face}
                sleepy={sleepy}
                sad={sad}
                mood={mood}
                eyeStyle={d.eyes}
                eyeColor={d.eyeColor}
                blushColor={d.blushColor}
              />
            </group>
          ))
        ) : (
          <Face
            sleepy={sleepy}
            sad={sad}
            mood={mood}
            eyeStyle={d.eyes}
            eyeColor={d.eyeColor}
            blushColor={d.blushColor}
          />
        )}
        {spineStyle !== "none" &&
          [0, 1, 2].map((i) =>
            spineStyle === "rounded" ? (
              <Ball
                key={i}
                at={[0, 1.2 - i * 0.36, -0.52]}
                scale={[0.13 - i * 0.015, 0.13 - i * 0.015, 0.13]}
                color={d.accent}
              />
            ) : spineStyle === "crystal" ? (
              <mesh
                key={i}
                position={[0, 1.2 - i * 0.36, -0.53]}
                rotation={[-0.4, 0, 0]}
                scale={[0.12 - i * 0.015, 0.2, 0.12]}
              >
                <octahedronGeometry args={[1, 0]} />
                <Surface
                  color={hornTint}
                  roughness={0.25}
                  metalness={0.18}
                  glossRoughness={0.06}
                />
              </mesh>
            ) : (
              <mesh
                key={i}
                position={[0, 1.2 - i * 0.36, -0.51]}
                rotation={[-0.4, 0, 0]}
              >
                <coneGeometry args={[0.14 - i * 0.02, 0.29, 12]} />
                <Surface
                  color={d.accent}
                  roughness={0.8}
                  glossRoughness={0.14}
                />
              </mesh>
            ),
          )}
        <Accessories design={d} />
        {aura ? (
          <>
            <Star at={[-1.25, 2.25, -0.1]} size={0.12} color="#FDE68A" />
            <Star at={[1.3, 2.1, -0.15]} size={0.11} color="#FDE68A" />
            <Star at={[0, 3.38, -0.1]} size={0.1} color="#FEF08A" />
          </>
        ) : null}
      </group>
    </CompanionFinish.Provider>
  );
}

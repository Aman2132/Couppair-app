import React, { useEffect } from "react";
import { AccessibilityInfo, Animated } from "react-native";
import Svg, { Path, Ellipse, Circle, G, Rect } from "react-native-svg";
import { DragonDesign, Mood } from "../domain/models";
export function Dragon({
  design: d,
  size = 200,
  mood = "Happy",
  animate = false,
  reducedMotion = false,
}: {
  design: DragonDesign;
  size?: number;
  mood?: Mood;
  animate?: boolean;
  reducedMotion?: boolean;
}) {
  const [bob] = React.useState(() => new Animated.Value(0));
  const [systemReduced, setSystemReduced] = React.useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduced);
    const event = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setSystemReduced,
    );
    return () => event.remove();
  }, []);
  useEffect(() => {
    if (!animate || reducedMotion || systemReduced) {
      bob.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -7,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 2 },
    );
    animation.start();
    return () => animation.stop();
  }, [animate, reducedMotion, systemReduced, bob, mood]);
  const sleepy =
    d.eyes === "sleepy" || ["Tired", "Sad", "Need space"].includes(mood);
  return (
    <Animated.View
      accessibilityRole="image"
      accessibilityLabel={`${d.name}, a ${mood.toLowerCase()} dragon with ${d.accessory}`}
      style={{ width: size, height: size, transform: [{ translateY: bob }] }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 240 240">
        <Ellipse
          cx="119"
          cy="216"
          rx="72"
          ry="9"
          fill="#334938"
          opacity=".09"
        />
        <Path
          d="M161 172 Q223 207 208 153 Q234 194 206 207 Q181 216 157 193"
          fill={d.body}
        />
        <Path
          d={
            d.tail === "heart"
              ? "M205 154 C185 141 194 128 205 140 C217 126 229 140 205 154"
              : "M205 157 Q187 125 219 129 Q222 147 205 157"
          }
          fill={d.accent}
        />
        <Path
          d={
            d.wings === "petal"
              ? "M77 151 Q9 108 35 73 Q81 76 89 136 M162 151 Q231 105 204 73 Q160 78 151 136"
              : "M79 152 L22 86 L27 151 L48 138 L65 168 M159 152 L217 86 L212 151 L191 138 L174 168"
          }
          fill={d.accent}
          stroke={d.body}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <Ellipse cx="119" cy="162" rx="56" ry="52" fill={d.body} />
        <Ellipse cx="119" cy="174" rx="32" ry="36" fill={d.accent} />
        {d.belly === "stars" && (
          <G fill="#FFF9E8" opacity=".8">
            <Path d="M117 156 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1Z" />
            <Circle cx="108" cy="190" r="3" />
            <Circle cx="132" cy="184" r="3" />
          </G>
        )}
        <Ellipse cx="79" cy="201" rx="22" ry="13" fill={d.body} />
        <Ellipse cx="158" cy="201" rx="22" ry="13" fill={d.body} />
        <Path
          d={
            d.horns === "little"
              ? "M75 76 L76 39 L96 64 M145 62 L165 39 L164 81"
              : "M78 82 Q42 38 79 28 Q64 53 101 66 M144 66 Q180 50 163 28 Q200 39 163 82"
          }
          fill={d.accent}
        />
        <Path
          d="M64 101 Q52 62 83 58 Q118 43 152 58 Q186 63 176 103 Q188 142 121 146 Q55 145 64 101"
          fill={d.body}
        />
        <Ellipse
          cx="121"
          cy="123"
          rx="40"
          ry="21"
          fill={d.accent}
          opacity=".55"
        />
        {sleepy ? (
          <G stroke="#354336" strokeWidth="4" strokeLinecap="round">
            <Path d="M83 94 q9 8 18 0 M141 94 q9 8 18 0" />
          </G>
        ) : (
          <G fill="#354336">
            <Ellipse cx="93" cy="95" rx="6" ry="9" />
            <Ellipse cx="150" cy="95" rx="6" ry="9" />
            <Circle cx="95" cy="92" r="2" fill="white" />
            <Circle cx="152" cy="92" r="2" fill="white" />
          </G>
        )}
        <Ellipse cx="77" cy="112" rx="10" ry="6" fill="#DE8D87" opacity=".5" />
        <Ellipse cx="164" cy="112" rx="10" ry="6" fill="#DE8D87" opacity=".5" />
        <Circle cx="111" cy="117" r="2" fill="#64745C" />
        <Circle cx="132" cy="117" r="2" fill="#64745C" />
        <Path
          d={
            mood === "Sad" || mood === "Stressed"
              ? "M111 133 q10 -8 20 0"
              : "M111 128 q10 10 20 0"
          }
          fill="none"
          stroke="#465841"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {d.accessory === "scarf" && (
          <G fill="#CC795F">
            <Path d="M74 141 Q120 159 166 141 L163 154 Q119 174 76 154Z" />
            <Path d="M143 155 L161 155 L166 184 L147 180Z" />
          </G>
        )}
        {d.accessory === "crown" && (
          <Path
            d="M95 57 L89 28 L108 39 L121 23 L134 39 L152 28 L147 57Z"
            fill="#E4BA57"
            stroke="#BB913F"
            strokeWidth="2"
          />
        )}
        {d.accessory === "flower" && (
          <G fill="#F4C6C0">
            <Circle cx="164" cy="65" r="10" />
            <Circle cx="176" cy="57" r="10" />
            <Circle cx="184" cy="70" r="10" />
            <Circle cx="173" cy="79" r="10" />
            <Circle cx="173" cy="68" r="7" fill="#E9C061" />
          </G>
        )}
        {d.accessory === "glasses" && (
          <G stroke="#6B594D" strokeWidth="3" fill="none">
            <Circle cx="93" cy="96" r="17" />
            <Circle cx="150" cy="96" r="17" />
            <Path d="M110 94 Q121 89 133 94" />
          </G>
        )}
        {d.accessory === "bag" && (
          <G>
            <Path d="M87 143 L153 192" stroke="#9F724D" strokeWidth="5" />
            <Rect
              x="140"
              y="175"
              width="31"
              height="26"
              rx="7"
              fill="#B68B60"
            />
          </G>
        )}
        {d.accessory === "stars" && (
          <G fill="#DBBA63">
            <Path d="M45 36 l4 11 12 2 -10 7 3 12 -9 -7 -10 7 3 -12 -10 -7 12 -2Z M197 38 l3 8 9 1 -7 6 2 9 -7 -5 -8 5 3 -9 -7 -6 9 -1Z" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}

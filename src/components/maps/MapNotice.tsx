import React from "react";
import { View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNest } from "../../state/store";
import { Copy, Title, useColors } from "../ui";

export function MapNotice({ message }: { message: string }) {
  const { state } = useNest();
  const c = useColors();
  return (
    <View
      style={{
        backgroundColor: state.preferences.dark ? "#162233" : "#EBF4FB",
        borderRadius: 26,
        borderWidth: 1,
        borderColor: c.line,
        alignItems: "center",
        padding: 26,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: "#0EA5E9",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name="layers" size={26} color="#FFFFFF" />
      </View>
      <Title small>3D Map & Places</Title>
      <Copy muted style={{ textAlign: "center" }}>
        {message}
      </Copy>
    </View>
  );
}

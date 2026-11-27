import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  ViewStyle,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNest } from "../state/store";
export const light = {
  bg: "#F8F6EF",
  card: "#FFFEFA",
  text: "#293F35",
  muted: "#727B70",
  line: "#E5E6DC",
  sage: "#E8EDDF",
  primary: "#47664F",
  peach: "#F4E2D8",
  danger: "#A74640",
};
const dark = {
  bg: "#1D2822",
  card: "#29372E",
  text: "#F5F2E7",
  muted: "#B8C2B4",
  line: "#405044",
  sage: "#354A3B",
  primary: "#ABC69A",
  peach: "#594139",
  danger: "#F1A39B",
};
export function useColors() {
  return useNest().state.preferences.dark ? dark : light;
}
export function Screen({ children }: React.PropsWithChildren) {
  const c = useColors();
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.screen}
        >
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Copy({
  children,
  muted = false,
  style,
}: React.PropsWithChildren<{ muted?: boolean; style?: any }>) {
  const c = useColors();
  return (
    <Text style={[styles.copy, { color: muted ? c.muted : c.text }, style]}>
      {children}
    </Text>
  );
}
export function Title({
  children,
  small = false,
}: React.PropsWithChildren<{ small?: boolean }>) {
  const c = useColors();
  return (
    <Text
      accessibilityRole="header"
      style={{
        fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
        fontSize: small ? 25 : 37,
        lineHeight: small ? 33 : 44,
        color: c.text,
      }}
    >
      {children}
    </Text>
  );
}
export function Eyebrow({ children }: React.PropsWithChildren) {
  const c = useColors();
  return (
    <Text
      style={{
        color: c.muted,
        fontSize: 10,
        letterSpacing: 2.5,
        fontWeight: "700",
      }}
    >
      {children}
    </Text>
  );
}
export function Card({
  children,
  style,
}: React.PropsWithChildren<{ style?: ViewStyle }>) {
  const c = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.card, borderColor: c.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: 49,
        paddingHorizontal: 18,
        paddingVertical: 13,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: danger ? c.danger : secondary ? c.sage : c.primary,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          color: danger ? "#FFF" : secondary ? c.text : c.bg,
          fontSize: 14,
          fontWeight: "600",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChangeText,
  multiline = false,
  placeholder = "",
  maxLength = 250,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  maxLength?: number;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 7 }}>
      <Copy style={{ fontSize: 12, fontWeight: "600" }}>{label}</Copy>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        multiline={multiline}
        maxLength={maxLength}
        style={{
          backgroundColor: c.card,
          color: c.text,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 14,
          padding: 14,
          minHeight: multiline ? 88 : 49,
          fontSize: 15,
          textAlignVertical: multiline ? "top" : "center",
        }}
      />
    </View>
  );
}
export function Chips<T extends string>({
  items,
  selected,
  onSelect,
}: {
  items: readonly T[];
  selected: string;
  onSelect: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityState={{ selected: item === selected }}
          onPress={() => onSelect(item)}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: 44,
            borderRadius: 14,
            backgroundColor: item === selected ? c.primary : c.card,
            borderWidth: 1,
            borderColor: c.line,
          }}
        >
          <Text
            style={{ color: item === selected ? c.bg : c.text, fontSize: 13 }}
          >
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Row({
  children,
  style,
}: React.PropsWithChildren<{ style?: ViewStyle }>) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <Card>
      <Title small>{title}</Title>
      <Copy muted>{text}</Copy>
    </Card>
  );
}
export const styles = StyleSheet.create({
  screen: { padding: 23, paddingBottom: 40, flexGrow: 1 },
  inner: { width: "100%", maxWidth: 600, alignSelf: "center", gap: 22 },
  card: { padding: 20, borderRadius: 24, borderWidth: 1, gap: 13 },
  copy: { fontSize: 14, lineHeight: 22 },
});

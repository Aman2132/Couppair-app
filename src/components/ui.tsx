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
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useNest } from "../state/store";
import { PersonaRole } from "../domain/models";

export const SANS = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: undefined,
});

export const SANS_MEDIUM = Platform.select({
  ios: "System",
  android: "sans-serif-medium",
  default: undefined,
});

export const light = {
  bg: "#F5F7FB",
  card: "#FFFFFF",
  surface: "#EEF2F8",
  text: "#0F172A",
  muted: "#64748B",
  line: "rgba(15, 23, 42, 0.08)",
  sage: "#EAF5F0",
  primary: "#0F172A",
  peach: "#FFF1EC",
  danger: "#EF4444",
  girl: "#FF4D6D",
  girlSoft: "#FFE8ED",
  boy: "#0EA5E9",
  boySoft: "#E0F2FE",
  emerald: "#10B981",
  amber: "#F59E0B",
  violet: "#8B5CF6",
  isDark: false,
};

const dark = {
  bg: "#0B1120",
  card: "#151F32",
  surface: "#1E293B",
  text: "#F8FAFC",
  muted: "#94A3B8",
  line: "rgba(148, 163, 184, 0.16)",
  sage: "#132A24",
  primary: "#F8FAFC",
  peach: "#2B1D22",
  danger: "#F87171",
  girl: "#FF5C7A",
  girlSoft: "#3B1926",
  boy: "#38BDF8",
  boySoft: "#132B43",
  emerald: "#34D399",
  amber: "#FBBF24",
  violet: "#A78BFA",
  isDark: true,
};

export function useColors() {
  const { state } = useNest();
  const base = state.preferences.dark ? dark : light;
  const role: PersonaRole = state.simulation?.activeDevice ?? "girl";
  const accent = role === "girl" ? base.girl : base.boy;
  const accentSoft = role === "girl" ? base.girlSoft : base.boySoft;
  const partnerAccent = role === "girl" ? base.boy : base.girl;
  const partnerSoft = role === "girl" ? base.boySoft : base.girlSoft;
  return {
    ...base,
    role,
    accent,
    accentSoft,
    partnerAccent,
    partnerSoft,
  };
}

export function SimulationBar({ compact = false }: { compact?: boolean }) {
  const { state, isProduction, switchDevice } = useNest();
  const c = useColors();
  if (isProduction || state.simulation?.enabled === false) return null;

  const active: PersonaRole = state.simulation?.activeDevice ?? "girl";
  const girlName =
    active === "girl"
      ? state.profile.name || "Girl"
      : state.partner.name || "Girl";
  const boyName =
    active === "boy"
      ? state.profile.name || "Boy"
      : state.partner.name || "Boy";

  const unreadForGirl = (state.simulation?.moments ?? []).filter(
    (m) => m.from === "boy" && !m.seen,
  ).length;
  const unreadForBoy = (state.simulation?.moments ?? []).filter(
    (m) => m.from === "girl" && !m.seen,
  ).length;

  return (
    <View
      style={[
        styles.simWrap,
        {
          backgroundColor: c.isDark
            ? "rgba(21, 31, 50, 0.96)"
            : "rgba(255, 255, 255, 0.96)",
          borderColor: c.line,
          paddingVertical: compact ? 5 : 6,
        },
      ]}
    >
      <View style={styles.simLeftLabel}>
        <View
          style={[
            styles.simLiveDot,
            { backgroundColor: active === "girl" ? c.girl : c.boy },
          ]}
        />
        <Text style={[styles.simTagText, { color: c.muted }]}>SIM</Text>
      </View>

      <View
        style={[
          styles.simTrack,
          { backgroundColor: c.isDark ? "#0F172A" : "#F1F5F9" },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch to Girl's device"
          accessibilityState={{ selected: active === "girl" }}
          onPress={() => switchDevice("girl")}
          style={[
            styles.simSegment,
            active === "girl" && {
              backgroundColor: c.girl,
              elevation: 3,
              shadowColor: c.girl,
              shadowOpacity: 0.3,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
            },
          ]}
        >
          <Feather
            name="smartphone"
            size={12}
            color={active === "girl" ? "#FFFFFF" : c.muted}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.simSegmentText,
              { color: active === "girl" ? "#FFFFFF" : c.text },
            ]}
          >
            ♀ {girlName}
          </Text>
          {unreadForGirl > 0 && active !== "girl" ? (
            <View style={[styles.simUnreadDot, { backgroundColor: c.girl }]}>
              <Text style={styles.simUnreadText}>{unreadForGirl}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch to Boy's device"
          accessibilityState={{ selected: active === "boy" }}
          onPress={() => switchDevice("boy")}
          style={[
            styles.simSegment,
            active === "boy" && {
              backgroundColor: c.boy,
              elevation: 3,
              shadowColor: c.boy,
              shadowOpacity: 0.3,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
            },
          ]}
        >
          <Feather
            name="smartphone"
            size={12}
            color={active === "boy" ? "#FFFFFF" : c.muted}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.simSegmentText,
              { color: active === "boy" ? "#FFFFFF" : c.text },
            ]}
          >
            ♂ {boyName}
          </Text>
          {unreadForBoy > 0 && active !== "boy" ? (
            <View style={[styles.simUnreadDot, { backgroundColor: c.boy }]}>
              <Text style={styles.simUnreadText}>{unreadForBoy}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

export function Screen({
  children,
  hideSimBar = false,
}: React.PropsWithChildren<{ hideSimBar?: boolean }>) {
  const { state, isProduction } = useNest();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const showSimBar =
    !hideSimBar && !isProduction && state.simulation?.enabled !== false;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {showSimBar ? (
          <View
            style={[
              styles.simHeaderPad,
              __DEV__ && Platform.OS === "android"
                ? { paddingRight: 64 }
                : null,
            ]}
          >
            <SimulationBar />
          </View>
        ) : null}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.screen,
            { paddingBottom: Math.max(36, insets.bottom + 28) },
          ]}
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
        fontFamily: SANS_MEDIUM,
        fontSize: small ? 20 : 30,
        lineHeight: small ? 26 : 36,
        fontWeight: "800",
        letterSpacing: small ? -0.4 : -0.8,
        color: c.text,
      }}
    >
      {children}
    </Text>
  );
}

export function Eyebrow({
  children,
  color,
}: React.PropsWithChildren<{ color?: string }>) {
  const c = useColors();
  return (
    <Text
      style={{
        fontFamily: SANS_MEDIUM,
        color: color || c.muted,
        fontSize: 10.5,
        letterSpacing: 1.4,
        fontWeight: "700",
        textTransform: "uppercase",
      }}
    >
      {children}
    </Text>
  );
}

export function Badge({
  label,
  icon,
  color,
  bg,
}: {
  label: string;
  icon?: React.ComponentProps<typeof Feather>["name"];
  color?: string;
  bg?: string;
}) {
  const c = useColors();
  const fg = color || c.accent;
  const pillBg = bg || c.accentSoft;
  return (
    <View style={[styles.badgePill, { backgroundColor: pillBg }]}>
      {icon ? <Feather name={icon} size={11} color={fg} /> : null}
      <Text style={[styles.badgeLabel, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function IconCircle({
  icon,
  color,
  bg,
  size = 40,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  color?: string;
  bg?: string;
  size?: number;
}) {
  const c = useColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg || c.accentSoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Feather name={icon} size={Math.round(size * 0.46)} color={color || c.accent} />
    </View>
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
        {
          backgroundColor: c.card,
          borderColor: c.line,
          shadowColor: "#0F172A",
          shadowOpacity: c.isDark ? 0.25 : 0.06,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function GradientCard({
  children,
  colors,
  style,
}: React.PropsWithChildren<{
  colors: readonly [string, string, ...string[]];
  style?: ViewStyle;
}>) {
  const c = useColors();
  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        {
          borderColor: c.line,
          shadowColor: "#0F172A",
          shadowOpacity: c.isDark ? 0.3 : 0.08,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}

export function HeaderBar({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <View style={styles.headerBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onBack}
        style={({ pressed }) => [
          styles.backPill,
          {
            backgroundColor: c.card,
            borderColor: c.line,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Feather name="arrow-left" size={16} color={c.text} />
        <Text style={[styles.backPillText, { color: c.text }]}>{title}</Text>
      </Pressable>
      {right}
    </View>
  );
}

export function Button({
  title,
  onPress,
  secondary = false,
  danger = false,
  accent = false,
  disabled = false,
  icon,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  accent?: boolean;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Feather>["name"];
}) {
  const c = useColors();
  const bg = danger
    ? c.danger
    : accent
      ? c.accent
      : secondary
        ? c.surface
        : c.isDark
          ? "#F8FAFC"
          : "#0F172A";
  const fg = danger
    ? "#FFFFFF"
    : accent
      ? "#FFFFFF"
      : secondary
        ? c.text
        : c.isDark
          ? "#0F172A"
          : "#FFFFFF";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderWidth: secondary ? 1 : 0,
          borderColor: c.line,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
          elevation: secondary ? 0 : 3,
          shadowColor: accent ? c.accent : "#0F172A",
          shadowOpacity: secondary ? 0 : 0.14,
        },
      ]}
    >
      {icon ? <Feather name={icon} size={16} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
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
      <Text style={[styles.fieldLabel, { color: c.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        multiline={multiline}
        maxLength={maxLength}
        style={[
          styles.input,
          {
            backgroundColor: c.isDark ? "#0F172A" : "#F8FAFC",
            color: c.text,
            borderColor: c.line,
            minHeight: multiline ? 96 : 50,
            textAlignVertical: multiline ? "top" : "center",
          },
        ]}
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
      {items.map((item) => {
        const active = item === selected;
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item)}
            style={[
              styles.chip,
              {
                backgroundColor: active
                  ? c.isDark
                    ? "#F8FAFC"
                    : "#0F172A"
                  : c.isDark
                    ? "#1E293B"
                    : "#F1F5F9",
                borderColor: active ? "transparent" : c.line,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: active
                    ? c.isDark
                      ? "#0F172A"
                      : "#FFFFFF"
                    : c.text,
                },
              ]}
            >
              {item}
            </Text>
          </Pressable>
        );
      })}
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
  const c = useColors();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28 }}>
      <IconCircle icon="star" size={48} color={c.accent} bg={c.accentSoft} />
      <Title small>{title}</Title>
      <Copy muted style={{ textAlign: "center" }}>
        {text}
      </Copy>
    </Card>
  );
}

export const styles = StyleSheet.create({
  simHeaderPad: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  simWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 4,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },
  simLeftLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingLeft: 4,
  },
  simLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  simTagText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  simTrack: {
    flex: 1,
    flexDirection: "row",
    borderRadius: 999,
    padding: 3,
    gap: 4,
  },
  simSegment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  simSegmentText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
    flexShrink: 1,
  },
  simUnreadDot: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  simUnreadText: {
    fontFamily: SANS_MEDIUM,
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
  },
  screen: {
    paddingHorizontal: 18,
    paddingTop: 12,
    flexGrow: 1,
  },
  inner: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    gap: 16,
  },
  card: {
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
    elevation: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
  },
  copy: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 21,
  },
  badgePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  backPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  backPillText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13,
    fontWeight: "700",
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  buttonText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  fieldLabel: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "700",
  },
  input: {
    fontFamily: SANS,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  chipText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "700",
  },
});

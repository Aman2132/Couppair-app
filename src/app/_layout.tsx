import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { NestProvider, useNest } from "../state/store";
import {
  Button,
  Card,
  Copy,
  SANS_MEDIUM,
  Screen,
  useColors,
} from "../components/ui";

function Shell() {
  const { state, ready, error, retry, reset, toast } = useNest();
  const c = useColors();
  const insets = useSafeAreaInsets();

  if (!ready)
    return (
      <Screen hideSimBar>
        <Card style={{ alignItems: "center", paddingVertical: 32 }}>
          {error ? (
            <>
              <Copy>{error}</Copy>
              <Button title="Try again" onPress={retry} />
              <Button
                title="Erase local data"
                secondary
                onPress={() => void reset()}
              />
            </>
          ) : (
            <>
              <ActivityIndicator color={c.accent} size="large" />
              <Copy muted>Making your nest cozy…</Copy>
            </>
          )}
        </Card>
      </Screen>
    );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={state.preferences.dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!state.onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected
          guard={
            state.onboarded &&
            state.pairing.selfAccepted &&
            state.pairing.partnerAccepted
          }
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="mood" />
          <Stack.Screen name="place" />
          <Stack.Screen name="saved-places" />
          <Stack.Screen name="memory" />
          <Stack.Screen name="floating" />
          <Stack.Screen name="doodle" />
          <Stack.Screen name="camera" />
        </Stack.Protected>
      </Stack>
      {error ? (
        <View
          style={[
            styles.errorBar,
            { backgroundColor: c.peach, borderColor: c.line },
          ]}
        >
          <Copy>{error}</Copy>
          <Button title="Retry saving" onPress={retry} />
        </View>
      ) : null}
      {toast ? (
        <View
          accessibilityLiveRegion="polite"
          pointerEvents="none"
          style={[
            styles.toastPill,
            {
              top: insets.top + 56,
              backgroundColor: c.isDark
                ? "rgba(15, 23, 42, 0.96)"
                : "rgba(15, 23, 42, 0.94)",
              borderColor: "rgba(255,255,255,0.14)",
            },
          ]}
        >
          <View style={[styles.toastDot, { backgroundColor: c.accent }]} />
          <Feather name="bell" size={14} color="#FFFFFF" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <NestProvider>
        <Shell />
      </NestProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorBar: {
    padding: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  toastPill: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    elevation: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
  },
  toastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  toastText: {
    fontFamily: SANS_MEDIUM,
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    flex: 1,
  },
});

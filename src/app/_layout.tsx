import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NestProvider, useNest } from "../state/store";
import { Button, Card, Copy, Screen, useColors } from "../components/ui";
function Shell() {
  const { state, ready, error, retry, reset, toast } = useNest();
  const c = useColors();
  if (!ready)
    return (
      <Screen>
        <Card>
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
              <ActivityIndicator color={c.primary} />
              <Copy>Making your nest cozy…</Copy>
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
        </Stack.Protected>
      </Stack>
      {error ? (
        <View style={{ padding: 12, backgroundColor: c.peach }}>
          <Copy>{error}</Copy>
          <Button title="Retry saving" onPress={retry} />
        </View>
      ) : null}
      {toast ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            position: "absolute",
            top: 60,
            left: 20,
            right: 20,
            borderRadius: 18,
            padding: 18,
            backgroundColor: c.primary,
          }}
        >
          <Copy style={{ color: c.bg }}>{toast}</Copy>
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

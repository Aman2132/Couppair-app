import React from "react";
import { View } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNest } from "../../state/store";
import { SANS_MEDIUM, useColors } from "../../components/ui";

export default function TabsLayout() {
  const { state } = useNest();
  const c = useColors();
  const insets = useSafeAreaInsets();

  if (!state.onboarded) return <Redirect href="/onboarding" />;

  const icons = {
    index: "heart",
    map: "compass",
    dragons: "feather",
    memories: "book-open",
    settings: "sliders",
  } as const;

  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.line,
          borderTopWidth: 1,
          height: 62 + bottomPad,
          paddingTop: 7,
          paddingBottom: bottomPad,
          elevation: 12,
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: c.isDark ? 0.28 : 0.06,
          shadowRadius: 12,
        },
        tabBarIconStyle: {
          width: 52,
          height: 30,
        },
        tabBarLabelStyle: {
          fontFamily: SANS_MEDIUM,
          fontSize: 10.5,
          fontWeight: "700",
          marginTop: 2,
        },
        tabBarIcon: ({ color, focused }) => (
          <View
            style={{
              width: 46,
              height: 28,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              backgroundColor: focused ? c.accentSoft : "transparent",
            }}
          >
            <Feather
              name={icons[route.name as keyof typeof icons]}
              size={18}
              color={String(color || c.accent)}
            />
          </View>
        ),
      })}
    >
      {Object.entries({
        index: "Home",
        map: "Map",
        dragons: "Dragons",
        memories: "Memories",
        settings: "Settings",
      }).map(([name, title]) => (
        <Tabs.Screen key={name} name={name} options={{ title }} />
      ))}
    </Tabs>
  );
}

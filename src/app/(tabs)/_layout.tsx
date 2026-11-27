import React from "react";
import { Redirect, Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useNest } from "../../state/store";
import { useColors } from "../../components/ui";
export default function TabsLayout() {
  const { state } = useNest();
  const c = useColors();
  if (!state.onboarded) return <Redirect href="/onboarding" />;
  const icons = {
    index: "home",
    map: "map-pin",
    dragons: "feather",
    memories: "book-open",
    settings: "sliders",
  } as const;
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.line,
          height: 83,
          paddingTop: 12,
          paddingBottom: 16,
        },
        tabBarLabelStyle: { fontSize: 10, marginTop: 4 },
        tabBarIcon: ({ color }) => (
          <Feather
            name={icons[route.name as keyof typeof icons]}
            size={21}
            color={String(color || c.primary)}
          />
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

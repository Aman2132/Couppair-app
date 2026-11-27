import React from "react";
import { Image, View } from "react-native";
import { router } from "expo-router";
import {
  Button,
  Card,
  Copy,
  Empty,
  Eyebrow,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { Dragon } from "../../components/Dragon";
import { useNest } from "../../state/store";
export default function Memories() {
  const { state } = useNest();
  const c = useColors();
  return (
    <Screen>
      <Eyebrow>THE GOOD LITTLE THINGS</Eyebrow>
      <Title>{"Our story,\none moment at a time."}</Title>
      <Copy muted>Some days deserve a little place to stay.</Copy>
      <Button title="+  Keep a memory" onPress={() => router.push("/memory")} />
      {!state.memories.length ? (
        <Empty
          title="Your first page is waiting"
          text="A date, an ordinary Tuesday, a little thing that made you smile. Keep it here."
        />
      ) : (
        [...state.memories]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((m) => (
            <Card key={m.id}>
              {m.photo ? (
                <Image
                  source={{ uri: m.photo }}
                  accessibilityLabel={`Photo for ${m.title}`}
                  style={{ height: 210, width: "100%", borderRadius: 15 }}
                />
              ) : (
                <View
                  style={{
                    backgroundColor: c.peach,
                    alignItems: "center",
                    borderRadius: 16,
                    padding: 10,
                  }}
                >
                  <Dragon
                    design={state.profile.dragon}
                    size={135}
                    visibleOn="/memories"
                  />
                </View>
              )}
              <Eyebrow>
                {m.date}
                {m.sample ? " · SAMPLE MEMORY" : ""}
              </Eyebrow>
              <Title small>{m.title}</Title>
              {m.placeId ? (
                <Copy muted>
                  {state.places.find((p) => p.id === m.placeId)?.title}
                </Copy>
              ) : null}
              <Copy>{m.note}</Copy>
              <Copy muted>♡ {m.sticker}</Copy>
              <Button
                secondary
                title="Open & edit memory"
                onPress={() =>
                  router.push({ pathname: "/memory", params: { id: m.id } })
                }
              />
            </Card>
          ))
      )}
    </Screen>
  );
}

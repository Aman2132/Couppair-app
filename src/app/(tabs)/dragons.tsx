import React, { useState } from "react";
import { View, Pressable } from "react-native";
import { Dragon } from "../../components/Dragon";
import {
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  Field,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { defaultDragon, DragonDesign } from "../../domain/models";
import { useNest } from "../../state/store";
const palette = [
  "#A4BC94",
  "#DCA294",
  "#B4A6CF",
  "#94B8CC",
  "#E0BD77",
  "#CB9EA9",
];
export default function Dragons() {
  const { state, update, notify } = useNest();
  const [owner, setOwner] = useState("My dragon");
  const [draft, setDraft] = useState({ ...state.profile.dragon });
  const c = useColors();
  const edit = <K extends keyof DragonDesign>(key: K, value: DragonDesign[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const design = owner === "My dragon" ? draft : state.partner.dragon;
  return (
    <Screen>
      <Eyebrow>A LITTLE MAGIC, ALL YOURS</Eyebrow>
      <Title>Meet your dragon.</Title>
      <Copy muted>
        A companion with your colors, your quirks, your kind of cozy.
      </Copy>
      <Chips
        items={["My dragon", "Partner · sample"]}
        selected={owner}
        onSelect={setOwner}
      />
      <View
        style={{
          backgroundColor: c.sage,
          alignItems: "center",
          borderRadius: 30,
          padding: 18,
        }}
      >
        <Dragon
          design={design}
          size={250}
          interactive
          visibleOn="/dragons"
          mood={state.profile.mood.mood}
          reducedMotion={state.preferences.reducedMotion}
        />
        <Title small>{design.name}</Title>
        <Copy muted style={{ fontSize: 12 }}>
          Made in 3D. Turn to see every little detail.
        </Copy>
      </View>
      {owner !== "My dragon" ? (
        <Card>
          <Copy>
            This is {state.partner.name}&apos;s sample dragon. Each person edits
            their own design.
          </Copy>
        </Card>
      ) : (
        <>
          <Field
            label="Dragon name"
            value={draft.name}
            onChangeText={(v) => edit("name", v)}
            maxLength={30}
          />
          {(["body", "accent"] as const).map((key) => (
            <Card key={key}>
              <Copy style={{ fontWeight: "600" }}>
                {key === "body" ? "Body color" : "Accent color"}
              </Copy>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
                {[...palette, "#E8D9A2"].map((color) => (
                  <Pressable
                    key={color}
                    accessibilityRole="button"
                    accessibilityLabel={`${key} ${color}`}
                    accessibilityState={{ selected: draft[key] === color }}
                    onPress={() => edit(key, color)}
                    style={{
                      backgroundColor: color,
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      borderWidth: draft[key] === color ? 3 : 0,
                      borderColor: c.text,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    {draft[key] === color ? <Copy>✓</Copy> : null}
                  </Pressable>
                ))}
              </View>
            </Card>
          ))}
          <Card>
            <Copy>Eyes</Copy>
            <Chips
              items={["bright", "sleepy"] as const}
              selected={draft.eyes}
              onSelect={(v) => edit("eyes", v)}
            />
            <Copy>Horns</Copy>
            <Chips
              items={["little", "curved"] as const}
              selected={draft.horns}
              onSelect={(v) => edit("horns", v)}
            />
            <Copy>Wings</Copy>
            <Chips
              items={["petal", "bat"] as const}
              selected={draft.wings}
              onSelect={(v) => edit("wings", v)}
            />
            <Copy>Tail</Copy>
            <Chips
              items={["heart", "leaf"] as const}
              selected={draft.tail}
              onSelect={(v) => edit("tail", v)}
            />
            <Copy>Belly</Copy>
            <Chips
              items={["plain", "stars"] as const}
              selected={draft.belly}
              onSelect={(v) => edit("belly", v)}
            />
            <Copy>The finishing touch</Copy>
            <Chips
              items={
                [
                  "scarf",
                  "flower",
                  "crown",
                  "glasses",
                  "bag",
                  "stars",
                  "none",
                ] as const
              }
              selected={draft.accessory}
              onSelect={(v) => edit("accessory", v)}
            />
          </Card>
          <Button
            title="Save my dragon"
            onPress={() => {
              if (!draft.name.trim()) {
                notify("Your dragon needs a little name.");
                return;
              }
              update((s) => ({
                ...s,
                profile: {
                  ...s.profile,
                  dragon: { ...draft, name: draft.name.trim() },
                },
              }));
              notify("Your dragon is saved. Looking lovely.");
            }}
          />
          <Button
            secondary
            title="Reset design to Clover"
            onPress={() => setDraft({ ...defaultDragon })}
          />
          <Button
            secondary
            title="Undo unsaved changes"
            onPress={() => setDraft({ ...state.profile.dragon })}
          />
        </>
      )}
    </Screen>
  );
}

import { closeEditor } from "../services/navigation";
import React, { useState } from "react";
import {
  Button,
  Card,
  Chips,
  Copy,
  Field,
  Screen,
  Title,
} from "../components/ui";
import { Dragon } from "../components/Dragon";
import { MOODS, SUPPORT } from "../domain/models";
import { useNest } from "../state/store";
export default function MoodScreen() {
  const { state, update, notify } = useNest();
  const [entry, setEntry] = useState(state.profile.mood);
  return (
    <Screen>
      <Button
        secondary
        title="‹ Back to our nest"
        onPress={() => closeEditor("/")}
      />
      <Title>Room for every feeling.</Title>
      <Dragon
        design={state.profile.dragon}
        mood={entry.mood}
        size={160}
        visibleOn="/mood"
      />
      <Chips
        items={MOODS}
        selected={entry.mood}
        onSelect={(mood) => setEntry({ ...entry, mood, custom: "" })}
      />
      {entry.mood === "Custom" ? (
        <Field
          label="Your feeling"
          value={entry.custom || ""}
          onChangeText={(custom) => setEntry({ ...entry, custom })}
          maxLength={35}
        />
      ) : null}
      <Field
        label="A little note (optional)"
        multiline
        value={entry.note}
        onChangeText={(note) => setEntry({ ...entry, note })}
        placeholder="Whatever feels right to share."
      />
      <Card>
        <Copy>What would feel supportive?</Copy>
        <Chips
          items={SUPPORT}
          selected={entry.support}
          onSelect={(support) =>
            setEntry({
              ...entry,
              support: support === entry.support ? "" : support,
            })
          }
        />
      </Card>
      <Button
        title="Save my check-in"
        onPress={() => {
          if (entry.mood === "Custom" && !entry.custom?.trim()) {
            notify("Give your feeling a name.");
            return;
          }
          update((s) => ({
            ...s,
            profile: {
              ...s.profile,
              mood: { ...entry, updatedAt: new Date().toISOString() },
            },
          }));
          notify("Your check-in is saved on this device.");
          closeEditor("/");
        }}
      />
    </Screen>
  );
}

import { closeEditor } from "../services/navigation";
import React, { useState } from "react";
import { Image } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Button,
  Card,
  Chips,
  Copy,
  Field,
  Screen,
  Title,
} from "../components/ui";
import { useNest } from "../state/store";
import { Memory, uid } from "../domain/models";
import { deleteLocalPhoto, pickLocalPhoto } from "../services/platform";
import { localDate, validDate } from "../domain/dates";
export default function MemoryEditor() {
  const { id, placeId } = useLocalSearchParams<{
    id?: string;
    placeId?: string;
  }>();
  const { state, update, notify } = useNest();
  const existing = state.memories.find((m) => m.id === id);
  const [title, setTitle] = useState(existing?.title || "");
  const [note, setNote] = useState(existing?.note || "");
  const [date, setDate] = useState(existing?.date || localDate());
  const [photo, setPhoto] = useState(existing?.photo);
  const [sticker, setSticker] = useState(existing?.sticker || "Little love");
  const [selectedPlace, setSelectedPlace] = useState(
    existing?.placeId || placeId || "",
  );
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const cleanup = async () => {
    if (photo && photo !== existing?.photo) await deleteLocalPhoto(photo);
  };
  const save = async () => {
    if (!title.trim() || !validDate(date)) {
      notify("Add a title and a valid date using YYYY-MM-DD.");
      return;
    }
    const m: Memory = {
      id: existing?.id || uid(),
      title: title.trim(),
      note,
      date,
      photo,
      sticker,
      placeId: selectedPlace || undefined,
    };
    update((s) => ({
      ...s,
      memories: existing
        ? s.memories.map((v) => (v.id === m.id ? m : v))
        : [...s.memories, m],
    }));
    if (existing?.photo !== photo) await deleteLocalPhoto(existing?.photo);
    closeEditor("/memories");
  };
  return (
    <Screen>
      <Button
        secondary
        title="‹ Memories"
        onPress={() => {
          void cleanup();
          closeEditor("/memories");
        }}
      />
      <Title>A moment worth keeping.</Title>
      <Field
        label="Memory title"
        value={title}
        onChangeText={setTitle}
        maxLength={90}
      />
      <Field
        label="Date (YYYY-MM-DD)"
        value={date}
        onChangeText={setDate}
        maxLength={10}
      />
      <Field
        label="The little details"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1200}
      />
      <Copy>Associated place</Copy>
      <Chips
        items={["No place", ...state.places.map((p) => p.title)]}
        selected={
          state.places.find((p) => p.id === selectedPlace)?.title || "No place"
        }
        onSelect={(v) =>
          setSelectedPlace(state.places.find((p) => p.title === v)?.id || "")
        }
      />
      <Copy>A dragon sticker</Copy>
      <Chips
        items={["Little love", "Warm hug", "Tiny adventure", "Pure magic"]}
        selected={sticker}
        onSelect={setSticker}
      />
      {photo ? (
        <>
          <Image
            source={{ uri: photo }}
            accessibilityLabel="Selected memory photo"
            style={{ width: "100%", height: 220, borderRadius: 20 }}
          />
          <Button
            secondary
            title="Remove photo"
            onPress={() => {
              void cleanup();
              setPhoto(undefined);
            }}
          />
        </>
      ) : null}
      <Button
        secondary
        title={
          busy ? "Opening photos…" : "Attach a photo · stored on this device"
        }
        disabled={busy}
        onPress={() => {
          setBusy(true);
          void pickLocalPhoto()
            .then(async (uri) => {
              if (uri) {
                await cleanup();
                setPhoto(uri);
              }
            })
            .catch(() =>
              notify(
                "Could not open photos. Check your photo access or try a smaller image.",
              ),
            )
            .finally(() => setBusy(false));
        }}
      />
      <Button
        title="Save this moment"
        disabled={busy}
        onPress={() => {
          void save().catch(() =>
            notify("The photo could not be updated. Please try again."),
          );
        }}
      />
      {existing ? (
        <Card>
          {confirm ? (
            <>
              <Copy>Delete this memory and its locally stored photo?</Copy>
              <Button
                danger
                title="Yes, delete memory"
                onPress={() => {
                  update((s) => ({
                    ...s,
                    memories: s.memories.filter((m) => m.id !== existing.id),
                  }));
                  void cleanup();
                  void deleteLocalPhoto(existing.photo);
                  closeEditor("/memories");
                }}
              />
              <Button
                secondary
                title="Keep this memory"
                onPress={() => setConfirm(false)}
              />
            </>
          ) : (
            <Button
              secondary
              title="Delete memory"
              onPress={() => setConfirm(true)}
            />
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

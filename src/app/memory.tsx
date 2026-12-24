import React, { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { closeEditor } from "../services/navigation";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  Field,
  HeaderBar,
  IconCircle,
  Row,
  Screen,
  Title,
  useColors,
} from "../components/ui";
import { useNest } from "../state/store";
import { Memory, uid } from "../domain/models";
import { deleteLocalPhoto, pickLocalPhoto } from "../services/platform";
import { localDate, validDate } from "../domain/dates";
import { addDaysYmd } from "../domain/couples";

export default function MemoryEditor() {
  const { id, placeId, photoUri, suggestedTitle } = useLocalSearchParams<{
    id?: string;
    placeId?: string;
    photoUri?: string;
    suggestedTitle?: string;
  }>();
  const { state, update, notify } = useNest();
  const c = useColors();
  const existing = state.memories.find((m) => m.id === id);
  const [title, setTitle] = useState(
    existing?.title ||
      (typeof suggestedTitle === "string" ? suggestedTitle : ""),
  );
  const [note, setNote] = useState(existing?.note || "");
  const [date, setDate] = useState(existing?.date || localDate());
  const [photo, setPhoto] = useState(
    existing?.photo || (typeof photoUri === "string" ? photoUri : undefined),
  );
  const [sticker, setSticker] = useState(existing?.sticker || "Little love");
  const [unlockDate, setUnlockDate] = useState(existing?.unlockDate || "");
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
    const cleanUnlock = unlockDate.trim();
    if (cleanUnlock && !validDate(cleanUnlock)) {
      notify("Use YYYY-MM-DD for the Time Capsule unlock date.");
      return;
    }
    const linked = state.places.find((p) => p.id === selectedPlace);
    const m: Memory = {
      id: existing?.id || uid(),
      title: title.trim(),
      note,
      date,
      photo,
      sticker,
      unlockDate: cleanUnlock || undefined,
      placeId: selectedPlace || undefined,
      latitude: linked?.latitude ?? existing?.latitude,
      longitude: linked?.longitude ?? existing?.longitude,
      addedBy: existing?.addedBy ?? state.simulation?.activeDevice ?? "girl",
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
      <HeaderBar
        title="Memories"
        onBack={() => {
          void cleanup();
          closeEditor("/memories");
        }}
        right={
          <Badge icon="heart" label={existing ? "EDIT MEMORY" : "NEW MOMENT"} />
        }
      />

      <Row>
        <View style={{ flex: 1, gap: 3 }}>
          <Title>A moment worth keeping.</Title>
          <Copy muted>Saved in your shared couple scrapbook.</Copy>
        </View>
        <IconCircle icon="camera" color={c.accent} bg={c.accentSoft} />
      </Row>

      <Card style={{ gap: 14 }}>
        <Field
          label="Memory title"
          value={title}
          onChangeText={setTitle}
          placeholder="Our quiet afternoon"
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
          placeholder="Write down what made this day feel special…"
          maxLength={1200}
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <Eyebrow color={c.accent}>ASSOCIATED PLACE</Eyebrow>
        <Chips
          items={["No place", ...state.places.map((p) => p.title)]}
          selected={
            state.places.find((p) => p.id === selectedPlace)?.title ||
            "No place"
          }
          onSelect={(v) =>
            setSelectedPlace(state.places.find((p) => p.title === v)?.id || "")
          }
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <Eyebrow color={c.accent}>MOOD STICKER</Eyebrow>
        <Chips
          items={["Little love", "Warm hug", "Tiny adventure", "Pure magic"]}
          selected={sticker}
          onSelect={setSticker}
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <Eyebrow color={c.accent}>TIME CAPSULE LOCK (OPTIONAL)</Eyebrow>
        <Copy muted style={{ fontSize: 12 }}>
          Seal this memory & photo until a future date—great for anniversaries
          or secret surprises.
        </Copy>
        <Chips
          items={["No lock", "+7 days", "+1 month", "+1 year"]}
          selected={
            !unlockDate
              ? "No lock"
              : unlockDate === addDaysYmd(localDate(), 7)
                ? "+7 days"
                : unlockDate === addDaysYmd(localDate(), 30)
                  ? "+1 month"
                  : unlockDate === addDaysYmd(localDate(), 365)
                    ? "+1 year"
                    : ""
          }
          onSelect={(choice) => {
            const today = localDate();
            if (choice === "No lock") setUnlockDate("");
            else if (choice === "+7 days") setUnlockDate(addDaysYmd(today, 7));
            else if (choice === "+1 month")
              setUnlockDate(addDaysYmd(today, 30));
            else if (choice === "+1 year")
              setUnlockDate(addDaysYmd(today, 365));
          }}
        />
        <Field
          label="Unlock date (YYYY-MM-DD)"
          value={unlockDate}
          onChangeText={setUnlockDate}
          placeholder="Optional, e.g. 2026-12-25"
          maxLength={10}
        />
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow color={c.accent}>PHOTO SNAPSHOT</Eyebrow>
        {photo ? (
          <>
            <Image
              source={{ uri: photo }}
              accessibilityLabel="Selected memory photo"
              style={styles.previewImage}
            />
            <Button
              secondary
              icon="x"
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
          icon="camera"
          title="Take AR filter photo"
          onPress={() => router.push("/camera")}
        />
        <Button
          secondary
          icon="image"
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
      </Card>

      <Button
        accent
        icon="check"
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
              icon="trash-2"
              title="Delete memory"
              onPress={() => setConfirm(true)}
            />
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewImage: {
    width: "100%",
    height: 225,
    borderRadius: 18,
  },
});

import React, { useState } from "react";
import { View } from "react-native";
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
import { Place, PlaceCategory, PlaceStatus, uid } from "../domain/models";
import { useNest } from "../state/store";
import { validDate } from "../domain/dates";

const VALID_CATEGORIES = new Set<PlaceCategory>([
  "cafe",
  "food",
  "outdoors",
  "sights",
  "movies",
]);

export default function PlaceEditor() {
  const {
    id,
    suggestedTitle,
    suggestedNote,
    suggestedLat,
    suggestedLng,
    suggestedCategory,
  } = useLocalSearchParams<{
    id?: string;
    suggestedTitle?: string;
    suggestedNote?: string;
    suggestedLat?: string;
    suggestedLng?: string;
    suggestedCategory?: string;
  }>();
  const { state, isProduction, update, notify } = useNest();
  const c = useColors();
  const existing = state.places.find((p) => p.id === id);
  const parsedLat =
    typeof suggestedLat === "string" ? Number(suggestedLat) : NaN;
  const parsedLng =
    typeof suggestedLng === "string" ? Number(suggestedLng) : NaN;
  const latitude =
    existing?.latitude ?? (Number.isFinite(parsedLat) ? parsedLat : undefined);
  const longitude =
    existing?.longitude ?? (Number.isFinite(parsedLng) ? parsedLng : undefined);
  const category =
    existing?.category ??
    (typeof suggestedCategory === "string" &&
    VALID_CATEGORIES.has(suggestedCategory as PlaceCategory)
      ? (suggestedCategory as PlaceCategory)
      : undefined);
  const [title, setTitle] = useState(
    existing?.title ||
      (typeof suggestedTitle === "string" ? suggestedTitle.slice(0, 90) : ""),
  );
  const [note, setNote] = useState(
    existing?.note ||
      (typeof suggestedNote === "string" ? suggestedNote.slice(0, 250) : ""),
  );
  const [date, setDate] = useState(existing?.date || "");
  const [status, setStatus] = useState<PlaceStatus>(existing?.status || "idea");
  const [confirm, setConfirm] = useState(false);

  const save = (memory = false) => {
    if (!title.trim()) {
      notify("Give your idea a title.");
      return;
    }
    if (date && !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(date)) {
      notify("Use YYYY-MM-DD, with optional HH:mm for the time.");
      return;
    }
    if (date && !validDate(date, true)) {
      notify("Choose a valid date.");
      return;
    }
    const place: Place = {
      id: existing?.id || uid(),
      title: title.trim(),
      note,
      date,
      status: memory ? "visited" : status,
      latitude,
      longitude,
      category,
      addedBy: existing?.addedBy ?? state.simulation?.activeDevice ?? "girl",
    };
    update((s) => ({
      ...s,
      places: existing
        ? s.places.map((p) => (p.id === existing.id ? place : p))
        : [...s.places, place],
    }));
    if (memory)
      router.replace({ pathname: "/memory", params: { placeId: place.id } });
    else closeEditor("/map");
  };

  return (
    <Screen>
      <HeaderBar
        title="Saved places"
        onBack={() => closeEditor("/map")}
        right={
          <Badge icon="map-pin" label={existing ? "EDIT SPOT" : "NEW IDEA"} />
        }
      />

      <Row>
        <View style={{ flex: 1, gap: 3 }}>
          <Title>
            {existing ? "A plan to keep." : "A little idea for us."}
          </Title>
          <Copy muted>
            {isProduction
              ? "Save date spots and plans for your next adventure together."
              : "Shared across both phones for your next date adventure."}
          </Copy>
        </View>
        <IconCircle icon="compass" color={c.accent} bg={c.accentSoft} />
      </Row>

      <Card style={{ gap: 14 }}>
        <Field
          label="Place or date title"
          value={title}
          onChangeText={setTitle}
          maxLength={90}
          placeholder="An evening at our favorite café"
        />
        <Field
          label="A note"
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="What would make it special?"
        />
        <Field
          label="Date and time (optional)"
          value={date}
          onChangeText={setDate}
          placeholder="2026-12-05 17:30"
          maxLength={16}
        />
        {latitude !== undefined && longitude !== undefined ? (
          <Badge
            icon="map-pin"
            label={`3D MAP PIN SAVED (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`}
            color={c.emerald}
            bg={c.isDark ? "#15372C" : "#DDFBEE"}
          />
        ) : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Eyebrow color={c.accent}>DATE STATUS</Eyebrow>
        <Copy muted style={{ fontSize: 12 }}>
          Planned dates appear right on both Home screens
        </Copy>
        <Chips
          items={["idea", "planned", "visited", "favorite"] as const}
          selected={status}
          onSelect={setStatus}
        />
      </Card>

      <Button
        accent
        icon="bookmark"
        title="Save our idea"
        onPress={() => save()}
      />
      <Button
        secondary
        icon="camera"
        title="Mark visited & save a memory"
        onPress={() => save(true)}
      />

      {existing ? (
        <Card>
          {confirm ? (
            <>
              <Copy>Delete this saved place? Your memories will stay.</Copy>
              <Button
                danger
                title="Yes, delete place"
                onPress={() => {
                  update((s) => ({
                    ...s,
                    places: s.places.filter((p) => p.id !== existing.id),
                    memories: s.memories.map((m) =>
                      m.placeId === existing.id
                        ? { ...m, placeId: undefined }
                        : m,
                    ),
                  }));
                  closeEditor("/map");
                }}
              />
              <Button
                secondary
                title="Keep it"
                onPress={() => setConfirm(false)}
              />
            </>
          ) : (
            <Button
              secondary
              icon="trash-2"
              title="Delete place"
              onPress={() => setConfirm(true)}
            />
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

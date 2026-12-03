import React, { useState } from "react";
import { Linking, View } from "react-native";
import { router } from "expo-router";
import {
  Badge,
  Button,
  Card,
  Chips,
  Copy,
  Empty,
  Eyebrow,
  HeaderBar,
  IconCircle,
  Row,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { useNest } from "../../state/store";
import { currentLocation } from "../../services/platform";
import { MapNotice } from "./MapNotice";

const STATUS_STYLE: Record<
  string,
  { color: string; bg: string; darkBg: string }
> = {
  idea: { color: "#0EA5E9", bg: "#E0F2FE", darkBg: "#132B43" },
  planned: { color: "#FF4D6D", bg: "#FFE8ED", darkBg: "#3F1E28" },
  visited: { color: "#10B981", bg: "#DDFBEE", darkBg: "#15372C" },
  favorite: { color: "#F59E0B", bg: "#FEF3C7", darkBg: "#3B2E16" },
};

export function SavedPlacesScreen({ onClose }: { onClose?: () => void }) {
  const { state, update } = useNest();
  const c = useColors();
  const [filter, setFilter] = useState("all");
  const [duration, setDuration] = useState("1 hour");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);

  async function once() {
    if (!consent) {
      setError("Read the explanation and accept before accessing location.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const point = await currentLocation();
      update((s) => ({ ...s, location: { ...s.location, point } }));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not get a location. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const filtered = state.places.filter(
    (p) => filter === "all" || p.status === filter,
  );

  return (
    <Screen>
      {onClose ? (
        <HeaderBar title="Back to 3D map" onBack={onClose} />
      ) : (
        <HeaderBar title="Back to map" onBack={() => router.back()} />
      )}

      <Row>
        <View style={{ flex: 1, gap: 2 }}>
          <Eyebrow color={c.accent}>PLACES WE&apos;LL GO</Eyebrow>
          <Title>{"A someday list,\nmade for two."}</Title>
        </View>
        <IconCircle icon="bookmark" color={c.accent} bg={c.accentSoft} />
      </Row>

      <MapNotice message="Keep the date ideas, cafés, and favorite corners you want to come back to together." />

      <Button
        accent
        title="+  Save a place or date idea"
        onPress={() => router.push("/place")}
      />

      <Chips
        items={["all", "idea", "planned", "visited", "favorite"]}
        selected={filter}
        onSelect={setFilter}
      />

      {!filtered.length ? (
        <Empty
          title="Our next favorite is out there"
          text="Save a little idea from the 3D map or add your own—choose a date anytime."
        />
      ) : (
        filtered.map((p) => {
          const st = STATUS_STYLE[p.status] ?? STATUS_STYLE.idea;
          return (
            <Card key={p.id}>
              <Row>
                <Badge
                  icon="map-pin"
                  label={p.status.toUpperCase()}
                  color={st.color}
                  bg={c.isDark ? st.darkBg : st.bg}
                />
                {p.date ? (
                  <Copy muted style={{ fontSize: 12 }}>
                    📅 {p.date}
                  </Copy>
                ) : null}
              </Row>
              <Title small>{p.title}</Title>
              {p.note ? <Copy muted>{p.note}</Copy> : null}
              <Button
                secondary
                icon="edit-2"
                title="Open & edit place"
                onPress={() =>
                  router.push({ pathname: "/place", params: { id: p.id } })
                }
              />
            </Card>
          );
        })
      )}

      <Card style={{ gap: 12 }}>
        <Row>
          <IconCircle
            icon="shield"
            color={c.emerald}
            bg={c.isDark ? "#15372C" : "#DDFBEE"}
          />
          <View style={{ flex: 1 }}>
            <Title small>Location is always a choice.</Title>
            <Copy muted style={{ fontSize: 12 }}>
              One-time local preview · No background tracking
            </Copy>
          </View>
        </Row>

        <Copy muted>
          Live sharing stays off. You can preview your current coordinates
          locally on this device without sending anything to a server.
        </Copy>

        <Button
          secondary
          icon={consent ? "check-square" : "square"}
          title={
            consent
              ? "✓ I agree to a local location preview"
              : "Allow a local location preview"
          }
          onPress={() => setConsent(!consent)}
        />
        <Button
          icon="navigation"
          title={
            busy ? "Finding your location…" : "Preview my current location once"
          }
          onPress={() => void once()}
          disabled={busy}
        />

        {state.location.point ? (
          <>
            <Copy>
              Local preview: {state.location.point.latitude.toFixed(4)},{" "}
              {state.location.point.longitude.toFixed(4)}
            </Copy>
            <Copy muted style={{ fontSize: 12 }}>
              {new Date(state.location.point.at).toLocaleString()}
            </Copy>
            <Button
              secondary
              title="Remove saved coordinates"
              onPress={() =>
                update((s) => ({
                  ...s,
                  location: { status: "off", expiresAt: null },
                }))
              }
            />
          </>
        ) : null}

        {error ? (
          <>
            <Copy style={{ color: c.danger }}>{error}</Copy>
            <Button
              secondary
              title="Open device settings"
              onPress={() => {
                void Linking.openSettings().catch(() =>
                  setError(
                    "Open your device or browser settings and allow location for couppair.",
                  ),
                );
              }}
            />
          </>
        ) : null}

        <Eyebrow>FUTURE SHARING DURATION</Eyebrow>
        <Chips
          items={["1 hour", "8 hours", "Until stopped"]}
          selected={duration}
          onSelect={setDuration}
        />
      </Card>
    </Screen>
  );
}

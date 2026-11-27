import React, { useState } from "react";
import { View, Linking } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Button,
  Card,
  Chips,
  Copy,
  Empty,
  Eyebrow,
  Row,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { useNest } from "../../state/store";
import { currentLocation, mapProvider } from "../../services/platform";
export default function MapScreen() {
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
  return (
    <Screen>
      <Eyebrow>PLACES WE&apos;LL GO</Eyebrow>
      <Title>{"A someday list,\nmade for two."}</Title>
      <Copy muted>
        Little adventures, favorite corners, and plans worth keeping.
      </Copy>
      <View
        style={{
          backgroundColor: c.sage,
          borderRadius: 25,
          alignItems: "center",
          padding: 30,
          gap: 13,
        }}
      >
        <Feather name="map" size={42} color={c.primary} />
        <Title small>A world of possibilities</Title>
        <Copy muted style={{ textAlign: "center" }}>
          {mapProvider.description} This is a saved-place list, not a live map.
        </Copy>
      </View>
      <Button
        title="+  Save a place or date idea"
        onPress={() => router.push("/place")}
      />
      <Chips
        items={["all", "idea", "planned", "visited", "favorite"]}
        selected={filter}
        onSelect={setFilter}
      />
      {!state.places.filter((p) => filter === "all" || p.status === filter)
        .length ? (
        <Empty
          title="Our next favorite is out there"
          text="Save a little idea. You can choose a date later."
        />
      ) : (
        state.places
          .filter((p) => filter === "all" || p.status === filter)
          .map((p) => (
            <Card key={p.id}>
              <Row>
                <Eyebrow>{p.status.toUpperCase()}</Eyebrow>
                {p.sample ? (
                  <Copy muted style={{ fontSize: 11 }}>
                    Sample idea
                  </Copy>
                ) : null}
              </Row>
              <Title small>{p.title}</Title>
              <Copy muted>{p.note}</Copy>
              {p.date ? <Copy>{p.date}</Copy> : null}
              <Button
                secondary
                title="Open & edit place"
                onPress={() =>
                  router.push({ pathname: "/place", params: { id: p.id } })
                }
              />
            </Card>
          ))
      )}
      <Card>
        <Feather name="shield" size={23} color={c.primary} />
        <Title small>Location is always a choice.</Title>
        <Copy>
          Live sharing: off for you and your sample partner. A backend is
          required to send locations between devices. No background tracking
          runs.
        </Copy>
        <Copy muted>
          One-time preview reads your current coordinates and stores them on
          this device only. Nothing is sent to a partner.
        </Copy>
        <Button
          secondary
          title={
            consent
              ? "✓ I agree to a local location preview"
              : "Allow a local location preview"
          }
          onPress={() => setConsent(!consent)}
        />
        <Button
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
            <Copy muted>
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
        <Copy>Future sharing duration</Copy>
        <Chips
          items={["1 hour", "8 hours", "Until stopped"]}
          selected={duration}
          onSelect={setDuration}
        />
        <Copy muted>
          Start, pause, and stop will be available when a real sharing service
          is connected. Choosing a duration does not enable sharing.
        </Copy>
      </Card>
    </Screen>
  );
}

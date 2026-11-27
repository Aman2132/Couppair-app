import React, { useState } from "react";
import { Switch } from "react-native";
import { router } from "expo-router";
import {
  Button,
  Card,
  Copy,
  Eyebrow,
  Field,
  Row,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { useNest } from "../../state/store";
import { exportData, deleteLocalPhoto } from "../../services/platform";
import { stopFloatingDragon } from "../../services/floatingDragon";
export default function Settings() {
  const { state, update, reset, notify } = useNest();
  const c = useColors();
  const [name, setName] = useState(state.profile.name);
  const [from, setFrom] = useState(state.preferences.notifications.from);
  const [to, setTo] = useState(state.preferences.notifications.to);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = (key: "dark" | "reducedMotion", value: boolean) =>
    update((s) => ({ ...s, preferences: { ...s.preferences, [key]: value } }));
  const notif = (key: "enabled" | "quiet", value: boolean) =>
    update((s) => ({
      ...s,
      preferences: {
        ...s.preferences,
        notifications: { ...s.preferences.notifications, [key]: value },
      },
    }));
  return (
    <Screen>
      <Eyebrow>MAKE YOURSELF AT HOME</Eyebrow>
      <Title>Your nest, your way.</Title>
      <Card>
        <Title small>You & your dragon</Title>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          maxLength={40}
        />
        <Button
          title="Save profile"
          onPress={() => {
            if (!name.trim()) {
              notify("Add a name first.");
              return;
            }
            update((s) => ({
              ...s,
              profile: { ...s.profile, name: name.trim() },
            }));
            notify("Profile saved.");
          }}
        />
        <Button
          secondary
          title="Edit my dragon"
          onPress={() => router.push("/dragons")}
        />
      </Card>
      <Card>
        <Title small>A comfortable pace</Title>
        <Button
          secondary
          title="Floating dragon over other apps"
          onPress={() => router.push("/floating")}
        />
        <Row>
          <Copy>Dark theme</Copy>
          <Switch
            accessibilityLabel="Dark theme"
            value={state.preferences.dark}
            onValueChange={(v) => toggle("dark", v)}
            trackColor={{ true: c.primary }}
          />
        </Row>
        <Row>
          <Copy>Reduced motion</Copy>
          <Switch
            accessibilityLabel="Reduced motion"
            value={state.preferences.reducedMotion}
            onValueChange={(v) => toggle("reducedMotion", v)}
          />
        </Row>
        <Copy muted>
          Device reduced-motion settings are respected automatically too.
        </Copy>
      </Card>
      <Card>
        <Title small>Gentle updates</Title>
        <Row>
          <Copy>In-app mood banners</Copy>
          <Switch
            accessibilityLabel="In-app mood banners"
            value={state.preferences.notifications.enabled}
            onValueChange={(v) => notif("enabled", v)}
          />
        </Row>
        <Row>
          <Copy>Quiet hours</Copy>
          <Switch
            accessibilityLabel="Quiet hours"
            value={state.preferences.notifications.quiet}
            onValueChange={(v) => notif("quiet", v)}
          />
        </Row>
        <Field
          label="Quiet from (24-hour HH:mm)"
          value={from}
          onChangeText={setFrom}
          maxLength={5}
        />
        <Field
          label="Until (24-hour HH:mm)"
          value={to}
          onChangeText={setTo}
          maxLength={5}
        />
        <Button
          secondary
          title="Save quiet hours"
          onPress={() => {
            if (![from, to].every((v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v))) {
              notify("Use 24-hour times such as 22:00 and 08:00.");
              return;
            }
            update((s) => ({
              ...s,
              preferences: {
                ...s.preferences,
                notifications: { ...s.preferences.notifications, from, to },
              },
            }));
            notify("Quiet hours saved in your device timezone.");
          }}
        />
        <Copy muted>
          In-app notifications only. Push delivery is not configured. Quiet
          hours silence sample partner mood banners.
        </Copy>
      </Card>
      <Card>
        <Title small>Private, by design.</Title>
        <Copy>
          This demo saves profiles, moods, places, memories, and photo files on
          this device. It does not connect to another person or upload your
          media. Local storage is not encrypted. Your device backup settings may
          include this data.
        </Copy>
        <Copy>
          Location stays off by default. The optional one-time preview saves
          coordinates locally until you remove them. Continuous and background
          tracking are not implemented.
        </Copy>
        <Button
          secondary
          title="Manage location privacy"
          onPress={() => router.push("/map")}
        />
        <Button
          secondary
          title="Export my local data as JSON"
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void exportData(state)
              .catch(() => notify("The export could not be opened. Try again."))
              .finally(() => setBusy(false));
          }}
        />
        <Copy muted>
          Exports include saved coordinates. Native photo exports contain local
          file paths, not the image files.
        </Copy>
      </Card>
      <Card>
        <Title small>Pairing · local demo</Title>
        <Copy>
          Paired with sample partner {state.partner.name}. Both demo acceptances
          are recorded on this device.
        </Copy>
        <Button
          secondary
          title="Create another invitation"
          onPress={() =>
            notify(
              "You already have a cozy nest. Disconnect below before creating another invitation.",
            )
          }
        />
        <Button
          secondary
          title="Disconnect our demo pairing"
          onPress={() => setConfirm("unpair")}
        />
        <Button
          secondary
          title="Delete all local data"
          onPress={() => setConfirm("delete")}
        />
        {confirm ? (
          <>
            <Copy>
              {confirm === "delete"
                ? "Erase this entire local nest, including saved memories and photos? This cannot be undone."
                : "Disconnect and clear shared demo content? Your profile and dragon will stay. Location previews will be cleared."}
            </Copy>
            <Button
              danger
              title={
                busy
                  ? "Clearing…"
                  : confirm === "delete"
                    ? "Yes, erase local nest"
                    : "Yes, disconnect"
              }
              disabled={busy}
              onPress={() => {
                setBusy(true);
                void (async () => {
                  await stopFloatingDragon();
                  await Promise.all(
                    state.memories.map((m) => deleteLocalPhoto(m.photo)),
                  );
                  if (confirm === "delete") await reset();
                  else
                    update((s) => ({
                      ...s,
                      onboarded: false,
                      pairing: {
                        status: "new",
                        code: "",
                        selfAccepted: false,
                        partnerAccepted: false,
                      },
                      memories: [],
                      places: [],
                      location: { status: "off", expiresAt: null },
                    }));
                })()
                  .catch(() =>
                    notify(
                      "Local data could not be fully cleared. Please retry.",
                    ),
                  )
                  .finally(() => setBusy(false));
              }}
            />
            <Button
              secondary
              title="Keep our nest"
              onPress={() => setConfirm("")}
            />
          </>
        ) : null}
      </Card>
      <Copy muted style={{ textAlign: "center", fontSize: 12 }}>
        {"couppair · a little world for two\nVersion 1.0 · local demo"}
      </Copy>
    </Screen>
  );
}

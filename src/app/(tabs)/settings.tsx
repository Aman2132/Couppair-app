import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Badge,
  Button,
  Card,
  Copy,
  Eyebrow,
  Field,
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { useNest } from "../../state/store";
import { exportData, deleteLocalPhoto } from "../../services/platform";
import { stopFloatingDragon } from "../../services/floatingDragon";
import { appVersion } from "../../services/appInfo";
import { validDate } from "../../domain/dates";
import type { AppMode } from "../../domain/models";

function AppModeSwitch({
  mode,
  onChange,
}: {
  mode: AppMode;
  onChange: (next: AppMode) => void;
}) {
  const c = useColors();
  return (
    <View
      style={[
        styles.modeTrack,
        { backgroundColor: c.isDark ? "#0F172A" : "#E2E8F0" },
      ]}
    >
      {(
        [
          { id: "test", label: "Test Mode" },
          { id: "production", label: "Production Mode" },
        ] as const
      ).map((item) => {
        const selected = mode === item.id;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(item.id)}
            style={[
              styles.modeBtn,
              selected && {
                backgroundColor:
                  item.id === "production" ? c.emerald : c.accent,
                elevation: 2,
              },
            ]}
          >
            <Text
              style={[
                styles.modeBtnText,
                { color: selected ? "#FFFFFF" : c.text },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const { state } = useNest();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  return <SettingsContent key={activeRole} />;
}

function SettingsContent() {
  const {
    state,
    isProduction,
    setAppMode,
    update,
    switchDevice,
    sendMoment,
    reset,
    notify,
  } = useNest();
  const c = useColors();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";
  const mode: AppMode = isProduction ? "production" : "test";

  const [name, setName] = useState(state.profile.name);
  const [anniversary, setAnniversary] = useState(
    state.anniversaryDate ?? "2026-06-14",
  );
  const [email, setEmail] = useState(state.account?.email ?? "");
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

  const toggleSimBar = (value: boolean) =>
    update((s) => ({
      ...s,
      simulation: {
        enabled: value,
        activeDevice: s.simulation?.activeDevice ?? "girl",
        moments: s.simulation?.moments ?? [],
      },
    }));

  const saveEmailAccount = () => {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      notify("Enter a valid email address.");
      return;
    }
    update((s) => ({
      ...s,
      account: { signedIn: true, email: trimmed, provider: "email" },
    }));
    notify(`Account linked to ${trimmed}.`);
  };

  const signOutAccount = () => {
    setEmail("");
    update((s) => ({
      ...s,
      account: { signedIn: false, email: "", provider: "guest" },
    }));
    notify("Signed out of email account. Local nest kept.");
  };

  return (
    <Screen>
      <Row>
        <View style={{ gap: 2, flex: 1 }}>
          <Eyebrow color={c.accent}>
            {isProduction ? "SETTINGS" : "PREFERENCES & LAB"}
          </Eyebrow>
          <Title>Your nest, your way.</Title>
        </View>
        <IconCircle icon="sliders" color={c.accent} bg={c.accentSoft} />
      </Row>

      {/* Dual-Device Simulation Lab Card (Test Mode only) */}
      {!isProduction ? (
        <GradientCard
          colors={c.isDark ? ["#1C2540", "#2A1934"] : ["#EEF6FF", "#FFF0F4"]}
          style={{ gap: 13 }}
        >
          <Row>
            <Badge
              icon="smartphone"
              label="TESTING SIMULATION LAB"
              color={c.accent}
              bg={c.isDark ? "rgba(15,23,42,0.75)" : "rgba(255,255,255,0.92)"}
            />
            <Text style={[styles.activePhoneBadge, { color: c.text }]}>
              Active: {activeRole === "girl" ? "♀ Girl's" : "♂ Boy's"}
            </Text>
          </Row>

          <AppModeSwitch mode={mode} onChange={setAppMode} />

          <Title small>Switch between Girl & Boy devices</Title>
          <Copy muted>
            Test how check-ins, 3D dragons, date plans, memories, and live
            moments look from both phones on a single device.
          </Copy>

          <Row style={{ gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button
                accent={activeRole === "girl"}
                secondary={activeRole !== "girl"}
                title="♀ Girl's Device"
                onPress={() => switchDevice("girl")}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                accent={activeRole === "boy"}
                secondary={activeRole !== "boy"}
                title="♂ Boy's Device"
                onPress={() => switchDevice("boy")}
              />
            </View>
          </Row>

          <Button
            secondary
            icon="send"
            title={`Send test hug to ${state.partner.name}'s phone`}
            onPress={() => sendMoment("Warm hug")}
          />

          <Row>
            <Copy style={{ fontWeight: "600" }}>
              Show top device switcher bar
            </Copy>
            <Switch
              accessibilityLabel="Show top device switcher bar"
              value={state.simulation?.enabled !== false}
              onValueChange={toggleSimBar}
              trackColor={{ true: c.accent }}
            />
          </Row>
        </GradientCard>
      ) : null}

      {/* Profile & Dragon */}
      <Card>
        <Row>
          <IconCircle icon="user" color={c.accent} bg={c.accentSoft} />
          <View style={{ flex: 1 }}>
            <Title small>You & your dragon</Title>
            <Copy muted style={{ fontSize: 12 }}>
              {isProduction
                ? `Companion: ${state.profile.dragon.name}`
                : `Editing ${activeRole === "girl" ? "Girl's" : "Boy's"} profile · Companion: ${state.profile.dragon.name}`}
            </Copy>
          </View>
        </Row>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          maxLength={40}
        />
        <Field
          label="Our anniversary (YYYY-MM-DD)"
          value={anniversary}
          onChangeText={setAnniversary}
          placeholder="2026-06-14"
          maxLength={10}
        />
        <Button
          accent
          icon="check"
          title="Save profile"
          onPress={() => {
            if (!name.trim()) {
              notify("Add a name first.");
              return;
            }
            if (anniversary.trim() && !validDate(anniversary.trim())) {
              notify("Use YYYY-MM-DD for your anniversary date.");
              return;
            }
            update((s) => ({
              ...s,
              anniversaryDate: anniversary.trim() || s.anniversaryDate,
              profile: { ...s.profile, name: name.trim() },
            }));
            notify("Profile saved across your nest.");
          }}
        />
        <Button
          secondary
          icon="feather"
          title="Edit my dragon"
          onPress={() => router.push("/dragons")}
        />

        {isProduction ? (
          <View style={[styles.accountSection, { borderTopColor: c.line }]}>
            <Eyebrow color={c.accent}>ACCOUNT & BACKUP</Eyebrow>
            {state.account?.signedIn ? (
              <>
                <Row>
                  <Badge
                    icon="mail"
                    label={state.account.email}
                    color={c.emerald}
                    bg={c.isDark ? "#15372C" : "#DDFBEE"}
                  />
                  <Copy muted style={{ fontSize: 12 }}>
                    Signed in
                  </Copy>
                </Row>
                <Button
                  secondary
                  icon="log-out"
                  title="Sign out"
                  onPress={signOutAccount}
                />
              </>
            ) : (
              <>
                <Copy muted style={{ fontSize: 12 }}>
                  Currently using a guest nest on this device. Add an email to
                  prepare your account for cloud sync.
                </Copy>
                <Field
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  maxLength={80}
                />
                <Button
                  secondary
                  icon="mail"
                  title="Save email account"
                  onPress={saveEmailAccount}
                />
              </>
            )}
          </View>
        ) : null}
      </Card>

      {/* Appearance & Companion */}
      <Card>
        <Row>
          <IconCircle
            icon="layers"
            color={c.violet}
            bg={c.isDark ? "#2C2247" : "#EDE9FE"}
          />
          <View style={{ flex: 1 }}>
            <Title small>Appearance & companion</Title>
            <Copy muted style={{ fontSize: 12 }}>
              Overlay bubble, dark mode, and motion
            </Copy>
          </View>
        </Row>

        <Button
          secondary
          icon="external-link"
          title="Floating dragon over other apps"
          onPress={() => router.push("/floating")}
        />

        <Row style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Copy style={{ fontWeight: "600" }}>Dark theme</Copy>
            <Copy muted style={{ fontSize: 12 }}>
              Midnight palette across tabs & 3D map
            </Copy>
          </View>
          <Switch
            accessibilityLabel="Dark theme"
            value={state.preferences.dark}
            onValueChange={(v) => toggle("dark", v)}
            trackColor={{ true: c.accent }}
          />
        </Row>

        <Row style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Copy style={{ fontWeight: "600" }}>Reduced motion</Copy>
            <Copy muted style={{ fontSize: 12 }}>
              Calmer transitions and 3D animations
            </Copy>
          </View>
          <Switch
            accessibilityLabel="Reduced motion"
            value={state.preferences.reducedMotion}
            onValueChange={(v) => toggle("reducedMotion", v)}
            trackColor={{ true: c.accent }}
          />
        </Row>
      </Card>

      {/* Gentle Notifications */}
      <Card>
        <Row>
          <IconCircle
            icon="bell"
            color={c.amber}
            bg={c.isDark ? "#3B2E16" : "#FEF3C7"}
          />
          <View style={{ flex: 1 }}>
            <Title small>Gentle updates</Title>
            <Copy muted style={{ fontSize: 12 }}>
              Quiet hours and in-app check-in banners
            </Copy>
          </View>
        </Row>

        <Row style={styles.settingRow}>
          <Copy style={{ fontWeight: "600" }}>In-app mood banners</Copy>
          <Switch
            accessibilityLabel="In-app mood banners"
            value={state.preferences.notifications.enabled}
            onValueChange={(v) => notif("enabled", v)}
            trackColor={{ true: c.accent }}
          />
        </Row>

        <Row style={styles.settingRow}>
          <Copy style={{ fontWeight: "600" }}>Quiet hours</Copy>
          <Switch
            accessibilityLabel="Quiet hours"
            value={state.preferences.notifications.quiet}
            onValueChange={(v) => notif("quiet", v)}
            trackColor={{ true: c.accent }}
          />
        </Row>

        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field
              label="Quiet from (HH:mm)"
              value={from}
              onChangeText={setFrom}
              maxLength={5}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Until (HH:mm)"
              value={to}
              onChangeText={setTo}
              maxLength={5}
            />
          </View>
        </Row>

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
      </Card>

      {/* Privacy & Data */}
      <Card>
        <Row>
          <IconCircle
            icon="shield"
            color={c.emerald}
            bg={c.isDark ? "#15372C" : "#DDFBEE"}
          />
          <View style={{ flex: 1 }}>
            <Title small>Private, by design.</Title>
            <Copy muted style={{ fontSize: 12 }}>
              On-device storage · Zero background tracking
            </Copy>
          </View>
        </Row>
        <Copy muted>
          Profiles, moods, places, memories, and photos stay on this device.
          Location stays off by default with no continuous or background
          tracking.
        </Copy>
        <Button
          secondary
          icon="map-pin"
          title="Manage location privacy"
          onPress={() => router.push("/map")}
        />
        <Button
          secondary
          icon="download"
          title="Export my local data as JSON"
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void exportData(state)
              .catch(() => notify("The export could not be opened. Try again."))
              .finally(() => setBusy(false));
          }}
        />
      </Card>

      {/* Pairing & Reset */}
      <Card>
        <Row>
          <IconCircle icon="link" color={c.partnerAccent} bg={c.partnerSoft} />
          <View style={{ flex: 1 }}>
            <Title small>Pairing & reset</Title>
            <Copy muted style={{ fontSize: 12 }}>
              {isProduction
                ? `Paired with ${state.partner.name}`
                : `Paired with ${state.partner.name} (${partnerRole === "boy" ? "Boy" : "Girl"})`}
            </Copy>
          </View>
        </Row>
        <Button
          secondary
          title={
            isProduction ? "Disconnect pairing" : "Disconnect our demo pairing"
          }
          onPress={() => setConfirm("unpair")}
        />
        <Button
          secondary
          title="Delete all local data"
          onPress={() => setConfirm("delete")}
        />
        {confirm ? (
          <View style={styles.confirmBox}>
            <Copy>
              {confirm === "delete"
                ? "Erase this entire local nest, including saved memories and photos? This cannot be undone."
                : isProduction
                  ? "Disconnect and clear shared content? Your profile and dragon will stay."
                  : "Disconnect and clear shared demo content? Your profile and dragon will stay."}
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
          </View>
        ) : null}
      </Card>

      {/* Discreet App Environment switcher in Production Mode */}
      {isProduction ? (
        <Card style={{ gap: 10 }}>
          <Row>
            <Eyebrow>APP ENVIRONMENT</Eyebrow>
            <Copy muted style={{ fontSize: 11.5 }}>
              Switch back to Test Mode anytime
            </Copy>
          </Row>
          <AppModeSwitch mode={mode} onChange={setAppMode} />
        </Card>
      ) : null}

      <Copy muted style={{ textAlign: "center", fontSize: 12 }}>
        {isProduction
          ? `couppair · crafted for two\nVersion ${appVersion()}`
          : `couppair · crafted for two\nVersion ${appVersion()} · Test Mode`}
      </Copy>
    </Screen>
  );
}

const styles = StyleSheet.create({
  activePhoneBadge: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  modeTrack: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  modeBtnText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12.5,
    fontWeight: "700",
  },
  accountSection: {
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  settingRow: {
    paddingVertical: 4,
  },
  confirmBox: {
    paddingTop: 6,
    gap: 10,
  },
});

import React, { useState } from "react";
import { Share, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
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
} from "../components/ui";
import { Dragon } from "../components/Dragon";
import { useNest } from "../state/store";
import { APP_NAME } from "../domain/models";
import { pairingService } from "../services/platform";

export default function Onboarding() {
  const { state } = useNest();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  return <OnboardingContent key={activeRole} />;
}

function OnboardingContent() {
  const { state, update, switchDevice, notify } = useNest();
  const c = useColors();
  const activeRole = state.simulation?.activeDevice ?? "girl";
  const [name, setName] = useState(state.profile.name);
  const [code, setCode] = useState("");
  const [accepted, setAccepted] = useState(false);

  const create = () => {
    if (!name.trim()) {
      notify("Add your name to make this nest yours.");
      return;
    }
    update((s) => ({
      ...s,
      profile: { ...s.profile, name: name.trim(), role: activeRole },
      pairing: {
        status: "waiting",
        code: pairingService.createCode(),
        selfAccepted: true,
        partnerAccepted: false,
      },
    }));
  };

  const enter = () => {
    if (
      !name.trim() ||
      !/^CP-[A-Z0-9]{6}$/.test(code.trim().toUpperCase()) ||
      !accepted
    ) {
      notify(
        "Add your name, a code like CP-ABC123, and accept the demo pairing.",
      );
      return;
    }
    update((s) => ({
      ...s,
      profile: { ...s.profile, name: name.trim(), role: activeRole },
      pairing: {
        status: "waiting",
        code: code.trim().toUpperCase(),
        selfAccepted: true,
        partnerAccepted: false,
      },
    }));
  };

  const finish = () => {
    update((s) => ({
      ...s,
      onboarded: true,
      profile: {
        ...s.profile,
        name:
          name.trim() ||
          s.profile.name ||
          (activeRole === "girl" ? "Maya" : "Leo"),
      },
      pairing: {
        ...s.pairing,
        status: "paired",
        selfAccepted: true,
        partnerAccepted: true,
      },
    }));
  };

  const heroColors: readonly [string, string] = c.isDark
    ? activeRole === "girl"
      ? ["#2A1728", "#132238"]
      : ["#13263E", "#1D1B38"]
    : activeRole === "girl"
      ? ["#FFF0F4", "#EEF6FF"]
      : ["#EAF6FF", "#FFF1F5"];

  const partnerTriggeredInvite =
    state.pairing.status === "waiting" &&
    !state.pairing.selfAccepted &&
    state.pairing.partnerAccepted;

  return (
    <Screen>
      <GradientCard colors={heroColors} style={{ padding: 22, gap: 14 }}>
        <Row>
          <Badge
            icon="heart"
            label={
              activeRole === "girl"
                ? "GIRL'S PHONE · NEST"
                : "BOY'S PHONE · NEST"
            }
          />
          <View
            style={[
              styles.brandPill,
              { backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF" },
            ]}
          >
            <Text style={[styles.brandPillText, { color: c.text }]}>
              {APP_NAME} ♡
            </Text>
          </View>
        </Row>

        <View style={{ alignItems: "center", paddingVertical: 4 }}>
          <Dragon
            visibleOn="/onboarding"
            design={state.profile.dragon}
            size={210}
            animate
            reducedMotion={state.preferences.reducedMotion}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Eyebrow color={c.accent}>A PRIVATE WORLD FOR TWO</Eyebrow>
          <Title>Closer, in the little things.</Title>
          <Copy muted>
            Share moods, 3D companion hugs, nearby 3D date spots, and favorite
            memories—crafted for just the two of you.
          </Copy>
        </View>
      </GradientCard>

      {state.pairing.status === "waiting" ? (
        <Card style={{ gap: 14 }}>
          <Row>
            <IconCircle
              icon={partnerTriggeredInvite ? "mail" : "clock"}
              color={c.accent}
              bg={c.accentSoft}
            />
            <View style={{ flex: 1 }}>
              <Eyebrow color={c.accent}>
                {partnerTriggeredInvite
                  ? `INVITE FROM ${state.partner.name.toUpperCase()}`
                  : "INVITATION READY"}
              </Eyebrow>
              <Title small>Your nest is waiting</Title>
            </View>
          </Row>

          <Copy muted>
            {partnerTriggeredInvite
              ? `${state.partner.name} created a private nest and invited this phone! Confirm your name below and accept to pair both devices.`
              : "You've accepted! Switch to the other phone in the top bar to accept from their perspective, or tap Simulate below."}
          </Copy>

          <View
            style={[
              styles.codeTicket,
              {
                backgroundColor: c.isDark ? "#0F172A" : "#F8FAFC",
                borderColor: c.accent,
              },
            ]}
          >
            <Eyebrow>PAIRING INVITE CODE</Eyebrow>
            <Text style={[styles.codeValue, { color: c.accent }]}>
              {state.pairing.code}
            </Text>
          </View>

          {partnerTriggeredInvite ? (
            <Field
              label="What should we call you?"
              value={name}
              onChangeText={setName}
              placeholder={activeRole === "boy" ? "Leo" : "Maya"}
              maxLength={40}
            />
          ) : null}

          <Button
            accent
            icon="check-circle"
            title="Simulate partner accepting"
            onPress={finish}
          />

          {!partnerTriggeredInvite ? (
            <Button
              secondary
              icon="smartphone"
              title={`Switch to ${activeRole === "girl" ? "Boy's" : "Girl's"} Phone to accept`}
              onPress={() =>
                switchDevice(activeRole === "girl" ? "boy" : "girl")
              }
            />
          ) : null}

          <Button
            title="Share demo invitation"
            secondary
            icon="share-2"
            onPress={() => {
              void Share.share({
                message: `${APP_NAME} invitation: ${state.pairing.code}`,
              }).catch(() => notify("The share sheet could not be opened."));
            }}
          />
          <Button
            title="Change invitation"
            secondary
            onPress={() =>
              update((s) => ({
                ...s,
                pairing: { ...s.pairing, status: "new" },
              }))
            }
          />
        </Card>
      ) : (
        <>
          <Card style={{ gap: 14 }}>
            <Row>
              <IconCircle icon="user" />
              <View style={{ flex: 1 }}>
                <Eyebrow color={c.accent}>START YOUR SANCTUARY</Eyebrow>
                <Title small>Set up this phone</Title>
              </View>
            </Row>
            <Field
              label="What should we call you?"
              value={name}
              onChangeText={setName}
              placeholder={activeRole === "girl" ? "e.g. Maya" : "e.g. Leo"}
              maxLength={40}
            />
            <Button
              accent
              icon="arrow-right"
              title="Create our private nest"
              onPress={create}
            />
          </Card>

          <Card style={{ gap: 13 }}>
            <Row>
              <IconCircle
                icon="key"
                color={c.partnerAccent}
                bg={c.partnerSoft}
              />
              <View style={{ flex: 1 }}>
                <Title small>Have an invitation?</Title>
                <Copy muted style={{ fontSize: 12 }}>
                  Enter a partner code like CP-ABC123
                </Copy>
              </View>
            </Row>
            <Field
              label="Demo invitation code"
              value={code}
              onChangeText={setCode}
              placeholder="CP-ABC123"
              maxLength={9}
            />
            <Button
              secondary
              icon={accepted ? "check-square" : "square"}
              title={
                accepted
                  ? "✓ I accept this local demo pairing"
                  : "I accept this local demo pairing"
              }
              onPress={() => setAccepted(!accepted)}
            />
            <Button title="Join with a demo code" onPress={enter} />
          </Card>
        </>
      )}

      <View style={styles.footerRow}>
        <Feather name="shield" size={13} color={c.muted} />
        <Copy muted style={{ fontSize: 12 }}>
          Private on-device demo · Switch Girl/Boy phones anytime at top
        </Copy>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  brandPillText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  codeTicket: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 4,
  },
  codeValue: {
    fontFamily: SANS_MEDIUM,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 2,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
  },
});

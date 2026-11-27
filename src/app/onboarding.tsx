import React, { useState } from "react";
import { View, Share } from "react-native";
import {
  Button,
  Card,
  Copy,
  Eyebrow,
  Field,
  Screen,
  Title,
  useColors,
} from "../components/ui";
import { Dragon } from "../components/Dragon";
import { useNest } from "../state/store";
import { APP_NAME } from "../domain/models";
import { pairingService } from "../services/platform";
export default function Onboarding() {
  const { state, update, notify } = useNest();
  const c = useColors();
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
      profile: { ...s.profile, name: name.trim() },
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
      profile: { ...s.profile, name: name.trim() },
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
      pairing: { ...s.pairing, status: "paired", partnerAccepted: true },
    }));
  };
  return (
    <Screen>
      <Eyebrow>A LITTLE WORLD FOR TWO</Eyebrow>
      <Title>{APP_NAME}</Title>
      <View
        style={{
          alignItems: "center",
          backgroundColor: c.sage,
          borderRadius: 36,
          paddingVertical: 20,
        }}
      >
        <Dragon
          visibleOn="/onboarding"
          design={state.profile.dragon}
          size={235}
          animate
          reducedMotion={state.preferences.reducedMotion}
        />
      </View>
      <Title small>Closer, in the little things.</Title>
      <Copy muted>
        A mood, a tiny dragon hug, a plan for someday. A softer place to be
        together.
      </Copy>
      <Card>
        <Eyebrow>LOCAL DEMO · JUST THIS DEVICE</Eyebrow>
        <Copy>
          No account, server, or real invitation delivery. Your partner is a
          sample profile until a backend is connected.
        </Copy>
      </Card>
      {state.pairing.status === "waiting" ? (
        <Card>
          <Title small>Your nest is waiting</Title>
          <Copy>
            You&apos;ve accepted. Shared content stays hidden until the partner
            accepts too.
          </Copy>
          <Title small>{state.pairing.code}</Title>
          <Button
            title="Share demo invitation"
            secondary
            onPress={() => {
              void Share.share({
                message: `${APP_NAME} local demo invitation: ${state.pairing.code}. This code does not connect devices yet.`,
              }).catch(() => notify("The share sheet could not be opened."));
            }}
          />
          <Button title="Simulate partner accepting" onPress={finish} />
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
          <Field
            label="What should we call you?"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            maxLength={40}
          />
          <Button title="Create our private nest" onPress={create} />
          <Card>
            <Title small>Have an invitation?</Title>
            <Field
              label="Demo invitation code"
              value={code}
              onChangeText={setCode}
              placeholder="CP-ABC123"
              maxLength={9}
            />
            <Button
              secondary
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
      <Copy muted style={{ textAlign: "center", fontSize: 11 }}>
        Your pace. Your privacy. Always optional.
      </Copy>
    </Screen>
  );
}

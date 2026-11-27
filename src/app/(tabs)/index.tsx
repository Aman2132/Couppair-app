import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Button,
  Card,
  Chips,
  Copy,
  Eyebrow,
  Row,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { Dragon } from "../../components/Dragon";
import { useNest } from "../../state/store";
import { APP_NAME, MOODS, Mood } from "../../domain/models";
import { notificationsAllowed } from "../../domain/privacy";
export default function Home() {
  const { state: s, update, notify } = useNest();
  const c = useColors();
  const [reaction, setReaction] = useState("");
  const plan = s.places
    .filter((p) => p.status === "planned")
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const simulate = () => {
    const mood: Mood =
      MOODS[(MOODS.indexOf(s.partner.mood.mood) + 1) % (MOODS.length - 1)];
    update((p) => ({
      ...p,
      partner: {
        ...p.partner,
        mood: { ...p.partner.mood, mood, updatedAt: new Date().toISOString() },
      },
    }));
    if (notificationsAllowed(s.preferences.notifications))
      notify(
        `${s.partner.dragon.name} brings a little update: ${s.partner.name} feels ${mood.toLowerCase()}. No need to reply right away.`,
      );
  };
  return (
    <Screen>
      <Row>
        <View>
          <Eyebrow>YOUR LITTLE WORLD</Eyebrow>
          <Copy style={{ fontSize: 23, fontWeight: "600", letterSpacing: -1 }}>
            {APP_NAME}
            <Copy style={{ color: c.primary }}> ♡</Copy>
          </Copy>
        </View>
        <View
          style={{ backgroundColor: c.sage, borderRadius: 30, padding: 12 }}
        >
          <Feather name="sun" size={22} color={c.primary} />
        </View>
      </Row>
      <View style={{ gap: 5 }}>
        <Title>{"A little closer,\nevery day."}</Title>
        <Copy muted>
          Welcome home, {s.profile.name}. Make room for a little us.
        </Copy>
      </View>
      <View
        style={{
          borderRadius: 28,
          backgroundColor: c.sage,
          overflow: "hidden",
          padding: 20,
          gap: 15,
        }}
      >
        <Row>
          <Eyebrow>TWO DRAGONS. ONE COZY NEST.</Eyebrow>
          <Copy>✦</Copy>
        </Row>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View style={{ flex: 1, alignItems: "center" }}>
            <Dragon
              design={s.profile.dragon}
              size={155}
              mood={s.profile.mood.mood}
              animate
              reducedMotion={s.preferences.reducedMotion}
            />
            <Copy style={{ fontWeight: "700" }}>{s.profile.dragon.name}</Copy>
            <Copy muted style={{ fontSize: 12 }}>
              {s.profile.name} · you
            </Copy>
          </View>
          <Copy style={{ color: "#B77667", fontSize: 25 }}>♡</Copy>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Dragon
              design={s.partner.dragon}
              size={155}
              mood={s.partner.mood.mood}
              animate
              reducedMotion={s.preferences.reducedMotion}
            />
            <Copy style={{ fontWeight: "700" }}>{s.partner.dragon.name}</Copy>
            <Copy muted style={{ fontSize: 12 }}>
              {s.partner.name} · sample
            </Copy>
          </View>
        </View>
        <Row>
          <View
            style={{
              flex: 1,
              backgroundColor: c.card,
              padding: 12,
              borderRadius: 14,
            }}
          >
            <Eyebrow>YOU&apos;RE FEELING</Eyebrow>
            <Copy>{s.profile.mood.custom || s.profile.mood.mood}</Copy>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: c.card,
              padding: 12,
              borderRadius: 14,
            }}
          >
            <Eyebrow>PARTNER · SAMPLE</Eyebrow>
            <Copy>{s.partner.mood.mood}</Copy>
          </View>
        </Row>
        <Button
          secondary
          title="How are you, really?"
          onPress={() => router.push("/mood")}
        />
      </View>
      {s.profile.mood.note || s.profile.mood.support ? (
        <Card>
          <Eyebrow>YOUR LITTLE CHECK-IN</Eyebrow>
          <Copy>{s.profile.mood.note || "A little quiet is okay, too."}</Copy>
          {s.profile.mood.support ? (
            <Copy muted>{s.profile.mood.support}</Copy>
          ) : null}
        </Card>
      ) : null}
      <Card>
        <Eyebrow>PARTNER CHECK-IN · SAMPLE</Eyebrow>
        <Copy>{s.partner.mood.note}</Copy>
        {s.partner.mood.support ? (
          <Copy muted>{s.partner.mood.support}</Copy>
        ) : null}
      </Card>
      <Card>
        <Row>
          <Title small>A little moment</Title>
          <Feather name="heart" size={20} color={c.primary} />
        </Row>
        <Copy muted>No big words needed. Just a little “thinking of you.”</Copy>
        <Chips
          items={["Warm hug", "Tiny kiss", "Little love"]}
          selected={reaction}
          onSelect={(v) => {
            setReaction(v);
            notify(
              `${v} saved as a local moment. No message was sent to another device.`,
            );
          }}
        />
        {reaction ? (
          <View style={{ alignItems: "center" }}>
            <Dragon
              key={reaction}
              design={s.profile.dragon}
              size={95}
              animate
              reducedMotion={s.preferences.reducedMotion}
            />
          </View>
        ) : null}
      </Card>
      <Row>
        <Title small>More time for us</Title>
        <Copy muted>✧</Copy>
      </Row>
      <Card style={{ backgroundColor: c.peach }}>
        <Eyebrow>
          {plan
            ? "OUR NEXT LITTLE ADVENTURE"
            : "GOOD THINGS START WITH AN IDEA"}
        </Eyebrow>
        <Title small>{plan?.title || "Something to look forward to."}</Title>
        <Copy>
          {plan
            ? `${plan.date || "Pick a date together"} · ${plan.note}`
            : "That café. A sunset walk. A whole day doing nothing."}
        </Copy>
        <Button
          title="+  Add a date idea"
          onPress={() => router.push("/place")}
        />
      </Card>
      <Card>
        <Row>
          <Feather name="shield" size={22} color={c.primary} />
          <View style={{ flex: 1 }}>
            <Copy style={{ fontWeight: "600" }}>
              Your location, your choice
            </Copy>
            <Copy muted style={{ fontSize: 12 }}>
              Live sharing is not connected · off
            </Copy>
          </View>
        </Row>
        <Button
          secondary
          title="Location & saved places"
          onPress={() => router.push("/map")}
        />
      </Card>
      <Copy muted style={{ textAlign: "center", fontSize: 11 }}>
        LOCAL DEMO · Partner, starter places, and starter memories are sample
        content.
      </Copy>
      <Button
        secondary
        title="Preview a partner mood update"
        onPress={simulate}
      />
    </Screen>
  );
}

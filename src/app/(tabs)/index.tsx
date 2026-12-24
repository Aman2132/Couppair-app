import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Card,
  Copy,
  Eyebrow,
  GradientCard,
  IconCircle,
  Row,
  SANS_MEDIUM,
  Screen,
  Title,
  useColors,
} from "../../components/ui";
import { Dragon } from "../../components/Dragon";
import { DailySparkCard } from "../../components/couples/DailySparkCard";
import { DoodleCard } from "../../components/couples/DoodleCard";
import { DatePlayCard } from "../../components/couples/DatePlayCard";
import { CoupleGameCard } from "../../components/couples/CoupleGameCard";
import { useNest } from "../../state/store";
import {
  APP_NAME,
  MOODS,
  MOOD_META,
  type CoopEmote,
  Mood,
} from "../../domain/models";
import { notificationsAllowed } from "../../domain/privacy";
import { localDate } from "../../domain/dates";
import {
  NEST_THEMES,
  dragonStage,
  nestTimeOfDay,
  nextAnniversaryInfo,
} from "../../domain/couples";

const QUICK_MOMENTS = [
  { label: "Warm hug", emoji: "🤗", sub: "Cozy squeeze" },
  { label: "Tiny kiss", emoji: "💋", sub: "Sweet spark" },
  { label: "Little love", emoji: "💌", sub: "Thinking of you" },
  { label: "Coffee date?", emoji: "☕", sub: "Let's go out" },
] as const;

export default function Home() {
  const {
    state: s,
    isProduction,
    update,
    switchDevice,
    sendMoment,
    markMomentsSeen,
    careForDragons,
    notify,
  } = useNest();
  const c = useColors();
  const [reaction, setReaction] = useState("");
  const [coopEmote, setCoopEmote] = useState<CoopEmote>("idle");
  const emoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRole = s.simulation?.activeDevice ?? "girl";
  const partnerRole = activeRole === "girl" ? "boy" : "girl";

  useEffect(() => {
    return () => {
      if (emoteTimer.current) clearTimeout(emoteTimer.current);
    };
  }, []);

  const triggerCoopEmote = (
    emote: Exclude<CoopEmote, "idle">,
    reward = false,
  ) => {
    if (emoteTimer.current) clearTimeout(emoteTimer.current);
    setCoopEmote(emote);
    if (reward) careForDragons("pet", 5);
    emoteTimer.current = setTimeout(() => {
      setCoopEmote("idle");
    }, 5500);
  };

  const incomingMoments = (s.simulation?.moments ?? []).filter(
    (m) => m.from !== activeRole && !m.seen,
  );
  const latestIncoming = incomingMoments[0];

  const plan = s.places
    .filter((p) => p.status === "planned")
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const myMoodMeta = MOOD_META[s.profile.mood.mood] ?? MOOD_META.Calm;
  const partnerMoodMeta = MOOD_META[s.partner.mood.mood] ?? MOOD_META.Happy;

  const today = localDate();
  const anniversary = nextAnniversaryInfo(
    s.anniversaryDate ?? "2026-06-14",
    today,
  );
  const petCare = s.petCare ?? {
    xp: 45,
    streak: 3,
    lastCareDate: today,
    careLog: [],
  };
  const stage = dragonStage(petCare.xp);
  const nestTheme = NEST_THEMES[s.nestTheme ?? "cozy"];
  const tod = nestTimeOfDay(new Date().getHours());

  const simulate = () => {
    const mood: Mood =
      MOODS[(MOODS.indexOf(s.partner.mood.mood) + 1) % (MOODS.length - 1)];
    update((p) => ({
      ...p,
      partner: {
        ...p.partner,
        mood: {
          ...p.partner.mood,
          mood,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
    if (notificationsAllowed(s.preferences.notifications))
      notify(
        `${s.partner.dragon.name} brings an update: ${s.partner.name} feels ${mood.toLowerCase()}.`,
      );
  };

  const heroColors: readonly [string, string] = c.isDark
    ? nestTheme.darkColors
    : nestTheme.lightColors;

  const adventureColors: readonly [string, string] = c.isDark
    ? ["#331F24", "#271F3A"]
    : ["#FFF3EC", "#FFE9F0"];

  return (
    <Screen>
      {/* Top Brand + Theme Toggle */}
      <Row>
        <View style={{ gap: 2 }}>
          <Eyebrow color={c.accent}>
            {isProduction
              ? "OUR SANCTUARY"
              : activeRole === "girl"
                ? "♀ GIRL'S SANCTUARY"
                : "♂ BOY'S SANCTUARY"}
          </Eyebrow>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={[styles.brandText, { color: c.text }]}>
              {APP_NAME}
            </Text>
            <View
              style={[styles.pairedPill, { backgroundColor: c.accentSoft }]}
            >
              <View style={[styles.liveDot, { backgroundColor: c.emerald }]} />
              <Text style={[styles.pairedPillText, { color: c.accent }]}>
                Paired with {s.partner.name}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open AR Filter Camera"
            onPress={() => router.push("/camera")}
            style={[
              styles.themeCircle,
              { backgroundColor: c.card, borderColor: c.line },
            ]}
          >
            <Feather name="camera" size={18} color={c.accent} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle color theme"
            onPress={() =>
              update((prev) => ({
                ...prev,
                preferences: {
                  ...prev.preferences,
                  dark: !prev.preferences.dark,
                },
              }))
            }
            style={[
              styles.themeCircle,
              { backgroundColor: c.card, borderColor: c.line },
            ]}
          >
            <Feather
              name={s.preferences.dark ? "moon" : "sun"}
              size={18}
              color={c.accent}
            />
          </Pressable>
        </View>
      </Row>

      {/* Greeting */}
      <View style={{ gap: 4 }}>
        <Title>{"A little closer,\nevery day."}</Title>
        <Copy muted>
          Welcome home, {s.profile.name || "love"}. Make room for a little us.
        </Copy>
      </View>

      {/* Anniversary & Milestone Strip */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Anniversary and dragon growth overview"
        onPress={() => router.push("/settings")}
        style={[
          styles.milestoneStrip,
          { backgroundColor: c.card, borderColor: c.line },
        ]}
      >
        <View style={[styles.milestonePill, { backgroundColor: c.accentSoft }]}>
          <Text style={[styles.milestonePillText, { color: c.accent }]}>
            💕 {anniversary.daysTogether} days together
          </Text>
        </View>
        <Text
          numberOfLines={1}
          style={[styles.milestoneMeta, { color: c.muted }]}
        >
          {anniversary.daysUntilMilestone}d to {anniversary.nextMilestoneLabel}
        </Text>
        <View
          style={[
            styles.milestonePill,
            { backgroundColor: c.isDark ? "#1E293B" : "#FEF3C7" },
          ]}
        >
          <Text
            style={[
              styles.milestonePillText,
              { color: c.isDark ? "#FBBF24" : "#B45309" },
            ]}
          >
            {stage.emoji} Lv.{stage.level} · {petCare.streak}d
          </Text>
        </View>
      </Pressable>

      {/* Incoming Cross-Device Moment Banner */}
      {latestIncoming ? (
        <GradientCard
          colors={c.isDark ? ["#3B1929", "#1E293B"] : ["#FFE4EC", "#E0F2FE"]}
          style={{ gap: 10 }}
        >
          <Row>
            <Badge
              icon="gift"
              label={`NEW FROM ${latestIncoming.fromName.toUpperCase()}`}
              color="#FFFFFF"
              bg={c.partnerAccent}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss received moment"
              onPress={markMomentsSeen}
            >
              <Feather name="x" size={18} color={c.muted} />
            </Pressable>
          </Row>
          <Title small>
            {latestIncoming.dragonName} delivered a &ldquo;
            {latestIncoming.label}
            &rdquo;!
          </Title>
          <Copy muted>
            Sent from {latestIncoming.fromName}&apos;s phone while you were
            away.
          </Copy>
          <Row style={{ gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button
                accent
                icon="heart"
                title="Send love back"
                onPress={() => {
                  markMomentsSeen();
                  sendMoment("Warm hug");
                }}
              />
            </View>
          </Row>
        </GradientCard>
      ) : null}

      {/* Hero Couple Nest Card */}
      <GradientCard colors={heroColors} style={{ padding: 20, gap: 16 }}>
        <Row>
          <Badge
            icon="feather"
            label={`${nestTheme.emoji} ${nestTheme.label.toUpperCase()} · ${tod.emoji} ${tod.label.toUpperCase()}`}
            color={c.accent}
            bg={c.isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.85)"}
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Feed berry treats to dragons"
              onPress={() => careForDragons("feed", 10)}
              style={[
                styles.miniStudioPill,
                {
                  backgroundColor: c.isDark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(255,255,255,0.92)",
                },
              ]}
            >
              <Text style={[styles.miniStudioText, { color: c.accent }]}>
                🍓 Feed ({petCare.xp} XP)
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Customize dragons"
              onPress={() => router.push("/dragons")}
              style={[
                styles.miniStudioPill,
                {
                  backgroundColor: c.isDark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(255,255,255,0.9)",
                },
              ]}
            >
              <Feather name="sliders" size={12} color={c.text} />
              <Text style={[styles.miniStudioText, { color: c.text }]}>
                Studio
              </Text>
            </Pressable>
          </View>
        </Row>

        <View style={styles.dragonsStage}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Nuzzle ${s.profile.dragon.name}`}
            onPress={() => triggerCoopEmote("nuzzle", true)}
            style={styles.dragonCol}
          >
            <View
              style={[
                styles.pedestal,
                {
                  backgroundColor: c.isDark
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(255,255,255,0.65)",
                  borderColor: c.accent,
                },
              ]}
            >
              <Dragon
                design={s.profile.dragon}
                size={142}
                mood={s.profile.mood.mood}
                stageScale={stage.scale}
                aura={stage.level >= 4}
                coopEmote={coopEmote}
                coopSide="left"
                timeOfDay={tod.id}
                animate
                reducedMotion={s.preferences.reducedMotion}
              />
            </View>
            <Text style={[styles.dragonName, { color: c.text }]}>
              {s.profile.dragon.name}
            </Text>
            <View style={[styles.ownerTag, { backgroundColor: c.accentSoft }]}>
              <Text style={[styles.ownerTagText, { color: c.accent }]}>
                {isProduction
                  ? `You · ${s.profile.name}`
                  : `${activeRole === "girl" ? "♀" : "♂"} ${s.profile.name} · You`}
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.heartBridge,
              {
                backgroundColor: c.isDark ? "#1E293B" : "#FFFFFF",
                borderColor: c.line,
              },
            ]}
          >
            <Text style={{ fontSize: 16 }}>💞</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Nuzzle ${s.partner.dragon.name}`}
            onPress={() => triggerCoopEmote("nuzzle", true)}
            style={styles.dragonCol}
          >
            <View
              style={[
                styles.pedestal,
                {
                  backgroundColor: c.isDark
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(255,255,255,0.65)",
                  borderColor: c.partnerAccent,
                },
              ]}
            >
              <Dragon
                design={s.partner.dragon}
                size={142}
                mood={s.partner.mood.mood}
                stageScale={stage.scale}
                aura={stage.level >= 4}
                coopEmote={coopEmote}
                coopSide="right"
                timeOfDay={tod.id}
                animate
                reducedMotion={s.preferences.reducedMotion}
              />
            </View>
            <Text style={[styles.dragonName, { color: c.text }]}>
              {s.partner.dragon.name}
            </Text>
            <View style={[styles.ownerTag, { backgroundColor: c.partnerSoft }]}>
              <Text style={[styles.ownerTagText, { color: c.partnerAccent }]}>
                {isProduction
                  ? s.partner.name
                  : `${partnerRole === "girl" ? "♀" : "♂"} ${s.partner.name}`}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Co-op Emote Bar */}
        <View style={styles.emoteRow}>
          {(
            [
              { id: "nuzzle", label: "🤗 Nuzzle" },
              { id: "highfive", label: "🙌 High-Five" },
              { id: "nap", label: "🌙 Nap" },
              { id: "dance", label: "✨ Dance" },
            ] as const
          ).map((item) => {
            const active = coopEmote === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => triggerCoopEmote(item.id)}
                style={[
                  styles.emotePill,
                  {
                    backgroundColor: active
                      ? c.accent
                      : c.isDark
                        ? "rgba(15,23,42,0.75)"
                        : "rgba(255,255,255,0.88)",
                    borderColor: active ? c.accent : c.line,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.emoteText,
                    { color: active ? "#FFFFFF" : c.text },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Mood Dual Strip */}
        <View style={styles.moodDualRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Update your mood"
            onPress={() => router.push("/mood")}
            style={[
              styles.moodTile,
              {
                backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF",
                borderColor: c.line,
              },
            ]}
          >
            <Eyebrow>YOU&apos;RE FEELING</Eyebrow>
            <View style={styles.moodValueRow}>
              <Text style={{ fontSize: 16 }}>{myMoodMeta.emoji}</Text>
              <Text
                numberOfLines={1}
                style={[styles.moodValueText, { color: c.text }]}
              >
                {s.profile.mood.custom || s.profile.mood.mood}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isProduction
                ? `${s.partner.name}'s current mood`
                : `Switch to ${s.partner.name}'s phone`
            }
            onPress={() => {
              if (isProduction) {
                notify(
                  `${s.partner.name} is feeling ${(s.partner.mood.custom || s.partner.mood.mood).toLowerCase()}.`,
                );
              } else {
                switchDevice(partnerRole);
              }
            }}
            style={[
              styles.moodTile,
              {
                backgroundColor: c.isDark ? "#0F172A" : "#FFFFFF",
                borderColor: c.line,
              },
            ]}
          >
            <Eyebrow>{s.partner.name.toUpperCase()} FEELS</Eyebrow>
            <View style={styles.moodValueRow}>
              <Text style={{ fontSize: 16 }}>{partnerMoodMeta.emoji}</Text>
              <Text
                numberOfLines={1}
                style={[styles.moodValueText, { color: c.text }]}
              >
                {s.partner.mood.custom || s.partner.mood.mood}
              </Text>
            </View>
          </Pressable>
        </View>

        <Button
          icon="smile"
          title="How are you, really?"
          onPress={() => router.push("/mood")}
        />
      </GradientCard>

      {/* Check-in Notes */}
      {s.profile.mood.note || s.profile.mood.support ? (
        <Card>
          <Row>
            <Badge
              icon="edit-3"
              label="YOUR CHECK-IN"
              color={myMoodMeta.color}
              bg={c.isDark ? myMoodMeta.darkSoft : myMoodMeta.soft}
            />
            <Copy muted style={{ fontSize: 12 }}>
              {myMoodMeta.emoji} {s.profile.mood.custom || s.profile.mood.mood}
            </Copy>
          </Row>
          <Copy style={{ fontSize: 15 }}>
            {s.profile.mood.note || "A little quiet is okay, too."}
          </Copy>
          {s.profile.mood.support ? (
            <View
              style={[
                styles.supportPill,
                { backgroundColor: c.isDark ? "#0F172A" : "#F8FAFC" },
              ]}
            >
              <Feather name="heart" size={12} color={c.accent} />
              <Text style={[styles.supportText, { color: c.muted }]}>
                Need right now: {s.profile.mood.support}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <Row>
          <Badge
            icon="message-circle"
            label={`${s.partner.name.toUpperCase()}'S CHECK-IN`}
            color={c.partnerAccent}
            bg={c.partnerSoft}
          />
          <Copy muted style={{ fontSize: 12 }}>
            {partnerMoodMeta.emoji}{" "}
            {s.partner.mood.custom || s.partner.mood.mood}
          </Copy>
        </Row>
        <Copy style={{ fontSize: 15 }}>
          {s.partner.mood.note ||
            "Thinking of you and hoping your day feels gentle."}
        </Copy>
        {s.partner.mood.support ? (
          <View
            style={[
              styles.supportPill,
              { backgroundColor: c.isDark ? "#0F172A" : "#F8FAFC" },
            ]}
          >
            <Feather name="star" size={12} color={c.partnerAccent} />
            <Text style={[styles.supportText, { color: c.muted }]}>
              Would love: {s.partner.mood.support}
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Send a Little Moment (Cross-Device Interactive!) */}
      <Card style={{ gap: 14 }}>
        <Row>
          <View style={{ gap: 2, flex: 1 }}>
            <Eyebrow color={c.accent}>INSTANT DRAGON DELIVERY</Eyebrow>
            <Title small>Send a little moment</Title>
          </View>
          <IconCircle icon="send" color={c.accent} bg={c.accentSoft} />
        </Row>
        <Copy muted>
          {isProduction
            ? `Tap a gesture—${s.profile.dragon.name} sends it softly to ${s.partner.name}.`
            : `Tap a gesture—${s.profile.dragon.name} flies it straight to ${s.partner.name}'s phone (switch phones above to see it arrive!).`}
        </Copy>

        <View style={styles.momentGrid}>
          {QUICK_MOMENTS.map((item) => {
            const active = reaction === item.label;
            return (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setReaction(item.label);
                  sendMoment(item.label);
                }}
                style={[
                  styles.momentTile,
                  {
                    backgroundColor: active
                      ? c.accentSoft
                      : c.isDark
                        ? "#0F172A"
                        : "#F8FAFC",
                    borderColor: active ? c.accent : c.line,
                  },
                ]}
              >
                <Text style={{ fontSize: 22 }}>{item.emoji}</Text>
                <Text style={[styles.momentTitle, { color: c.text }]}>
                  {item.label}
                </Text>
                <Text style={[styles.momentSub, { color: c.muted }]}>
                  {item.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {reaction ? (
          <View style={styles.reactionPreview}>
            <Dragon
              key={reaction}
              design={s.profile.dragon}
              size={86}
              animate
              reducedMotion={s.preferences.reducedMotion}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Copy style={{ fontWeight: "700" }}>
                {reaction} sent to {s.partner.name}!
              </Copy>
              <Copy muted style={{ fontSize: 12 }}>
                {isProduction
                  ? "Sent softly to your shared nest."
                  : `Tap ${partnerRole === "boy" ? "♂ Boy's Phone" : "♀ Girl's Phone"} in the top bar to open it.`}
              </Copy>
            </View>
          </View>
        ) : null}
      </Card>

      {/* Daily Spark & Shared Sticky Doodle */}
      <DailySparkCard />
      <DoodleCard />

      {/* Next Date Adventure Spotlight */}
      <GradientCard colors={adventureColors} style={{ gap: 13 }}>
        <Row>
          <Badge
            icon="calendar"
            label={
              plan
                ? "OUR NEXT DATE ADVENTURE"
                : "GOOD THINGS START WITH AN IDEA"
            }
            color="#E11D48"
            bg={c.isDark ? "rgba(244,63,94,0.22)" : "rgba(255,255,255,0.85)"}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Explore 3D map"
            onPress={() => router.push("/map")}
          >
            <Feather name="compass" size={20} color="#E11D48" />
          </Pressable>
        </Row>
        <Title small>{plan?.title || "Something to look forward to."}</Title>
        <Copy muted={!plan}>
          {plan
            ? `${plan.date ? `📅 ${plan.date} · ` : ""}${plan.note}`
            : "That cozy café, a golden-hour walk, or a spot from your 3D neighborhood map."}
        </Copy>
        <Button
          accent
          title="+  Add a date idea"
          onPress={() => router.push("/place")}
        />
        <Button
          secondary
          icon="map-pin"
          title="Explore 3D map & saved spots"
          onPress={() => router.push("/map")}
        />
      </GradientCard>

      {/* Date Roulette & Scratch-Off Surprise */}
      <DatePlayCard />

      {/* Playful Co-op Couple Sync Game */}
      <CoupleGameCard />

      {/* Simulation Quick Actions Card (Test Mode only) */}
      {!isProduction ? (
        <Card>
          <Row>
            <IconCircle
              icon="repeat"
              color={c.partnerAccent}
              bg={c.partnerSoft}
            />
            <View style={{ flex: 1 }}>
              <Copy style={{ fontWeight: "700" }}>Dual-Device Simulation</Copy>
              <Copy muted style={{ fontSize: 12 }}>
                Viewing {activeRole === "girl" ? "Girl's" : "Boy's"} device ·{" "}
                {s.places.length} spots · {s.memories.length} memories synced
              </Copy>
            </View>
          </Row>
          <Button
            secondary
            icon="smartphone"
            title={`Switch to ${partnerRole === "boy" ? "Boy's" : "Girl's"} Phone (${s.partner.name})`}
            onPress={() => switchDevice(partnerRole)}
          />
          <Button
            secondary
            icon="refresh-cw"
            title="Preview a partner mood update"
            onPress={simulate}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.7,
  },
  pairedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pairedPillText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "700",
  },
  themeCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  miniStudioPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  miniStudioText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "700",
  },
  dragonsStage: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dragonCol: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  pedestal: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  heartBridge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: -6,
    zIndex: 2,
    elevation: 3,
  },
  dragonName: {
    fontFamily: SANS_MEDIUM,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 2,
  },
  ownerTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ownerTagText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
    fontWeight: "700",
  },
  moodDualRow: {
    flexDirection: "row",
    gap: 10,
  },
  moodTile: {
    flex: 1,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
  },
  moodValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  moodValueText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
  },
  supportPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  supportText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 12,
    fontWeight: "600",
  },
  momentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  momentTile: {
    width: "48%",
    flexGrow: 1,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 3,
  },
  momentTitle: {
    fontFamily: SANS_MEDIUM,
    fontSize: 13.5,
    fontWeight: "700",
    marginTop: 2,
  },
  momentSub: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11,
  },
  reactionPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  milestoneStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 2,
  },
  milestonePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  milestonePillText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
  milestoneMeta: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "600",
    flex: 1,
    textAlign: "center",
  },
  emoteRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  emotePill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  emoteText: {
    fontFamily: SANS_MEDIUM,
    fontSize: 11.5,
    fontWeight: "700",
  },
});

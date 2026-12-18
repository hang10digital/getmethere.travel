import { router, useLocalSearchParams } from "expo-router";
import type React from "react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineIcon } from "@/components/line-icon";
import { useTabBarSpace } from "@/components/main-nav";
import { SheetGrab, useSwipeDown } from "@/components/swipe-sheet";

import {
  AiHero,
  AiModeTabs,
  CreditsBadge,
  DraftButton,
  DraftingDays,
  DraftingLoader,
  DraftTips,
  ExampleCards,
  HowItWorks,
  ROUTE_EXAMPLES,
  ROUTE_MESSAGES,
  ROUTE_STEPS,
  ROUTE_TIPS,
} from "@/components/ai-planner-home";
import { RouteDetailsPanel } from "@/components/route-details";
import { FlyUpSheet } from "@/components/fly-up-sheet";
import { RouteCard, routeCovers, useRouteLook } from "@/components/route-ui";
import { Shelf } from "@/components/shelf";
import { DateField } from "@/components/date-field";
import { usePhone } from "@/components/explore-ui";
import { HScroll } from "@/components/hscroll";
import { Photo } from "@/components/place-card";
import { ThemedText } from "@/components/themed-text";
import { nextMonths } from "@/components/trip-when";
import {
  Button,
  Chip,
  ErrorText,
  Field,
  Screen,
  Segmented,
} from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { changeCredits, useAiSettings } from "@/lib/ai-settings";
import { AiPlanError } from "@/lib/ai-trip";
import { useTravelCredits } from "@/lib/billing";
import { useLoad } from "@/hooks/use-load";
import { PlanLimitError } from "@/lib/api";
import { useCityCover } from "@/lib/city-photos";
import { monthLabel } from "@/lib/dates";
import type { City } from "@/lib/discover";
import { searchPlaces } from "@/lib/geo";
import { askToJoin } from "@/lib/join-prompt";
import { LIMITS } from "@/lib/limits";
import { usePageTitle } from "@/lib/nav-trail";
import { usePageMeta } from "@/lib/page-meta";
import {
  MODE_ICON,
  MODE_LABEL,
  routeCityKey,
  type RouteMode,
} from "@/lib/route-facts";
import {
  clampNights,
  decodeStops,
  encodeStops,
  MAX_PLAN_STOPS,
  MAX_STOP_NIGHTS,
  stopKey,
  totalNights,
  type PlanStop,
} from "@/lib/route-plan";
import { metresBetween, type LatLng } from "@/lib/geocode";
import {
  cityPoint,
  routePoints,
  legTimeLine,
  legTimes,
  type LegTimes,
} from "@/lib/route-points";
import {
  detailChips,
  detailCount,
  detailLines,
  NO_ROUTE_DETAILS,
  type RouteDetails,
} from "@/lib/route-details";
import {
  createRouteTrip,
  planRouteWithAi,
  routeTripTitle,
  type AiRoute,
  type RouteEnd,
} from "@/lib/route-trip";
import {
  loadRoute,
  routeIdeas,
  searchRoutes,
  type Route,
  type RouteIdea,
} from "@/lib/routes";
import { slug } from "@/lib/slug";
import { selectCurrentUser, selectMyHearts, useStore } from "@/lib/store";

// Leaflet only loads on pages with a map.
const RouteMap = lazy(() =>
  import("@/components/route-map").then((m) => ({ default: m.RouteMap })),
);

const PICK_MODES: Exclude<RouteMode, "">[] = [
  "train",
  "car",
  "bus",
  "flight",
  "ferry",
];
const PROMPT_MAX = 600;

const keyOf = (name: string) => routeCityKey(name) ?? stopKey(name);
const withKeys = (stops: PlanStop[]) =>
  stops.map((s) => ({ ...s, key: keyOf(s.name) }));

type ChatLine = { who: "you" | "ai"; text: string };
type Ends = { arrive: RouteEnd | null; depart: RouteEnd | null };
const NO_ENDS: Ends = { arrive: null, depart: null };

/** The AI chat and flights in/home live in this tab's session, so Back, refresh and the results page keep them. */
const SAVE_KEY = "route-build";
type Saved = {
  ai: AiRoute | null;
  chat: ChatLine[];
  ends: Ends;
  details?: RouteDetails;
};
function loadSaved(): Saved | null {
  if (Platform.OS !== "web" || typeof sessionStorage === "undefined")
    return null;
  try {
    const raw = sessionStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}
function storeSaved(v: Saved | null) {
  if (Platform.OS !== "web" || typeof sessionStorage === "undefined") return;
  try {
    if (v) sessionStorage.setItem(SAVE_KEY, JSON.stringify(v));
    else sessionStorage.removeItem(SAVE_KEY);
  } catch {
    /* private mode: nothing kept */
  }
}

/**
 * Build a route (/routes/build): the step before an itinerary. Pick cities in order (search, the map's
 * suggestion pins, or ✨ AI from a sentence), set nights in each, see how long each hop takes and how other
 * travellers made it, then make a trip of stays (dated from a start day, or undated ideas).
 * ?stops=Rome~Italy~3;Florence~Italy~2 opens a route (route pages, "Where people go next"); ?q= fills the AI box.
 * Also the AI Planner's middle mode (Plan a trip · Build a route · Ask anything).
 */
export default function BuildRouteScreen() {
  const params = useLocalSearchParams<{ stops?: string; q?: string }>();
  const user = useStore(selectCurrentUser);
  const phone = usePhone();
  usePageTitle("Build a route");
  usePageMeta({
    title: "Build a route",
    description:
      "Pick the cities, set nights in each and see how long each hop takes, with the routes other travellers took. Then turn it into a trip.",
  });

  const [stops, setStops] = useState<PlanStop[]>(() =>
    withKeys(decodeStops(params.stops)),
  );
  const [modes, setModes] = useState<RouteMode[]>([]);
  const [prompt, setPrompt] = useState(
    typeof params.q === "string" ? params.q.slice(0, PROMPT_MAX) : "",
  );
  const [saved] = useState(() =>
    decodeStops(params.stops).length ? loadSaved() : null,
  );
  const [ai, setAi] = useState<AiRoute | null>(saved?.ai ?? null);
  const [chat, setChat] = useState<ChatLine[]>(saved?.chat ?? []);
  const [ends, setEnds] = useState<Ends>(saved?.ends ?? NO_ENDS);
  // Route details start from the profile's home airport; the session keeps any changes.
  const [details, setDetails] = useState<RouteDetails>(
    () =>
      saved?.details ??
      loadSaved()?.details ?? {
        ...NO_ROUTE_DETAILS,
        from: user?.homeAirport ?? "",
      },
  );
  const [detailsOpen, setDetailsOpen] = useState(false);
  // Phones and tablets: the chat is a bottom sheet from the ✨ button, and a short note after each AI answer.
  const [chatOpen, setChatOpen] = useState(false);
  const [note, setNote] = useState<"first" | "update" | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 9000);
    return () => clearTimeout(t);
  }, [note]);
  const wide = useWindowDimensions().width >= 1000;
  const [busy, setBusy] = useState<"ai" | "create" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const credits = useTravelCredits(user?.plan);
  const perRoute = changeCredits(useAiSettings());

  useEffect(() => {
    storeSaved({ ai, chat, ends, details });
  }, [ai, chat, ends, details]);

  // Keep the route in the link, so Back, refresh and sharing keep it.
  const encoded = encodeStops(stops);
  useEffect(() => {
    if ((params.stops ?? "") !== encoded)
      router.setParams({ stops: encoded || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded]);

  const set = (next: PlanStop[], nextModes?: RouteMode[]) => {
    setStops(next.slice(0, MAX_PLAN_STOPS));
    if (nextModes) setModes(nextModes);
  };
  const add = (stop: Omit<PlanStop, "key">, at?: number) => {
    if (stops.length >= MAX_PLAN_STOPS) return;
    const s = { ...stop, key: keyOf(stop.name) };
    if (stops.some((x) => x.key === s.key)) return;
    const i = at ?? stops.length;
    set(
      [...stops.slice(0, i), s, ...stops.slice(i)],
      i > 0 && i < stops.length
        ? [...modes.slice(0, i - 1), "", "", ...modes.slice(i)]
        : modes,
    );
  };
  const remove = (i: number) =>
    set(
      stops.filter((_, j) => j !== i),
      [
        ...modes.slice(0, Math.max(i - 1, 0)),
        ...(i > 0 && i < stops.length - 1 ? ([""] as RouteMode[]) : []),
        ...modes.slice(i + 1),
      ],
    );
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= stops.length) return;
    const next = [...stops];
    [next[i], next[j]] = [next[j], next[i]];
    set(next, []);
  };
  const nights = (i: number, n: number) =>
    set(stops.map((s, j) => (j === i ? { ...s, nights: clampNights(n) } : s)));

  const askAi = async (text: string) => {
    const q = text.trim();
    if (!q) return;
    if (!user) return askToJoin({ reason: "ask", resume: () => void askAi(q) });
    setBusy("ai");
    setError(null);
    try {
      const earlier = chat.filter((c) => c.who === "you").map((c) => c.text);
      const got = await planRouteWithAi(
        q,
        stops,
        earlier,
        detailLines(details),
      );
      set(withKeys(got.stops), got.modes);
      setAi(got);
      setEnds({ arrive: got.arrive, depart: got.depart });
      setChat((c) => [
        ...c,
        { who: "you", text: q },
        { who: "ai", text: got.reply },
      ]);
      setNote(stops.length ? "update" : "first");
      setPrompt("");
    } catch (e) {
      if (e instanceof AiPlanError && e.upgrade)
        router.push("/account/billing");
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const aiButton = (label: string) => (
    <DraftButton
      label={busy === "ai" ? "Sketching…" : label}
      onPress={() => void askAi(prompt)}
      disabled={busy !== null || !prompt.trim()}
      block={phone}
    />
  );

  if (!stops.length) {
    return (
      <Screen
        overlay={
          // Phones: the details fly up over the page, so it's clear they opened.
          phone && detailsOpen && busy !== "ai" ? (
            <FlyUpSheet
              onClose={() => setDetailsOpen(false)}
              label="Route details"
            >
              <RouteDetailsPanel
                value={details}
                onChange={setDetails}
                onClose={() => setDetailsOpen(false)}
                sheet
              />
            </FlyUpSheet>
          ) : undefined
        }
      >
        <AiHero
          prompt={prompt}
          onPrompt={setPrompt}
          max={PROMPT_MAX}
          chips={detailChips(details)}
          detailsOpen={detailsOpen}
          onDetails={() => setDetailsOpen((o) => !o)}
          detailCount={detailCount(details)}
          detailsName="Route details"
          headline="Build your route"
          placeholder="Two weeks in Italy by train, starting in Rome. Big cities plus one quiet stop by the sea."
          tip="ⓘ Say where, how long and how you like to travel. You get cities and nights, then make it yours."
          tabs={<AiModeTabs current="route" />}
          loading={
            busy === "ai" ? (
              <DraftingLoader
                brief={prompt}
                onHero
                title="Sketching your route"
                time="About 20 seconds"
                messages={ROUTE_MESSAGES}
                seconds={25}
                mover="🚆"
                goal="🏁"
              />
            ) : undefined
          }
          action={aiButton("🧭 Sketch my route")}
          badge={
            credits ? (
              <CreditsBadge
                credits={credits}
                perDraft={perRoute}
                unit="a route"
                onDark
              />
            ) : null
          }
        />
        {detailsOpen && busy !== "ai" && !phone ? (
          <RouteDetailsPanel
            value={details}
            onChange={setDetails}
            onClose={() => setDetailsOpen(false)}
          />
        ) : null}
        <ErrorText message={error} />
        {busy === "ai" ? <DraftingDays label="Stop" /> : null}
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 20 }}>
            Or pick the cities yourself
          </ThemedText>
          <CityAdd
            taken={[]}
            onAdd={(s) => add(s)}
            placeholder="Start with a city"
          />
        </View>
        {busy === "ai" ? null : (
          <>
            <SavedRoutes />
            <PopularRoutes />
            <ExampleCards
              selected={prompt}
              onPick={setPrompt}
              pool={ROUTE_EXAMPLES}
              sub="Tap one to start from it, then make it yours."
            />
            <HowItWorks steps={ROUTE_STEPS} />
            <DraftTips
              title="Tips for a great route"
              sub="A few words on time and travel style go a long way."
              tips={ROUTE_TIPS}
            />
            <RouteQuietLinks />
          </>
        )}
      </Screen>
    );
  }

  const chatBox = (sheet: boolean) => (
    <RouteChat
      onClose={sheet ? () => setChatOpen(false) : undefined}
      chat={chat}
      followups={ai?.followups ?? []}
      prompt={prompt}
      onPrompt={setPrompt}
      onAsk={(t) => void askAi(t)}
      busy={busy}
      error={error}
      credits={ai?.credits}
      button={aiButton("✨ Update route")}
      wide={wide}
      details={details}
      onDetails={setDetails}
    />
  );
  const editor = (
    <RouteEditor
      stops={stops}
      modes={modes}
      ai={ai}
      ends={ends}
      onEnds={setEnds}
      onAdd={add}
      onRemove={remove}
      onMove={move}
      onNights={nights}
      onMode={(i, m) =>
        setModes(
          Array.from({ length: Math.max(stops.length - 1, 0) }, (_, j) =>
            j === i ? m : (modes[j] ?? ""),
          ),
        )
      }
      onReset={() => {
        set([], []);
        setAi(null);
        setChat([]);
        setEnds(NO_ENDS);
      }}
      user={!!user}
      home={
        details.from ||
        (user?.homeCity
          ? `${user.homeCity.split(",")[0]}${user.homeAirport ? ` (${user.homeAirport})` : ""}`
          : (user?.homeAirport ?? ""))
      }
      busy={busy}
      setBusy={setBusy}
    />
  );
  const openChat = () => {
    setNote(null);
    setChatOpen(true);
  };
  return (
    <Screen
      overlay={
        wide ? undefined : (
          <>
            {note && !chatOpen ? (
              <RouteNote
                first={note === "first"}
                onChat={openChat}
                onClose={() => setNote(null)}
              />
            ) : null}
            {chatOpen ? null : (
              <RouteBar
                busy={busy === "ai"}
                onChat={openChat}
                onMake={() => {
                  if (Platform.OS === "web" && typeof document !== "undefined")
                    document
                      .getElementById("route-make-trip")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              />
            )}
            {chatOpen ? (
              <ChatSheet onClose={() => setChatOpen(false)}>
                {chatBox(true)}
              </ChatSheet>
            ) : null}
          </>
        )
      }
    >
      {wide ? (
        <View style={styles.wideRow}>
          <View style={{ flex: 1, minWidth: 0 }}>{editor}</View>
          <View style={styles.side}>{chatBox(false)}</View>
        </View>
      ) : (
        <>
          {editor}
          {/* Room for the bar at the bottom. */}
          <View style={{ height: 72 }} />
        </>
      )}
    </Screen>
  );
}

/** The AI chat beside the route (wide screens) or under the map: your brief, each change and its answer. */
function RouteChat({
  chat,
  followups,
  prompt,
  onPrompt,
  onAsk,
  busy,
  error,
  credits,
  button,
  wide,
  details,
  onDetails,
  onClose,
}: {
  /** In the phone bottom sheet: a plain header with ✕. */
  onClose?: () => void;
  details: RouteDetails;
  onDetails: (d: RouteDetails) => void;
  chat: ChatLine[];
  followups: string[];
  prompt: string;
  onPrompt: (t: string) => void;
  onAsk: (t: string) => void;
  busy: "ai" | "create" | null;
  error: string | null;
  credits?: { used: number; left: number };
  button: React.ReactNode;
  wide: boolean;
}) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [brief, ...rest] = chat;
  const [open, setOpen] = useState(false);
  const chips = detailChips(details);
  const sheet = !!onClose;
  const screenH = useWindowDimensions().height;
  const detailsToggle = (onDark: boolean) => (
    <Pressable
      onPress={() => setOpen((o) => !o)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={open ? "Hide route details" : "Route details"}
      hitSlop={8}
    >
      <LineIcon
        name="sliders"
        color={
          open
            ? onDark
              ? "#9FF0E2"
              : Accent
            : onDark
              ? "#ffffff"
              : theme.textSecondary
        }
        size={20}
      />
    </Pressable>
  );
  return (
    <View
      style={
        sheet
          ? styles.chatSheet
          : [
              styles.chatCard,
              {
                backgroundColor: theme.background,
                borderColor: theme.backgroundSelected,
              },
            ]
      }
    >
      {sheet ? (
        <View
          style={[
            styles.sheetHead,
            { borderBottomColor: theme.backgroundSelected },
          ]}
        >
          <View style={styles.sheetIcon}>
            <ThemedText style={{ fontSize: 14 }}>✨</ThemedText>
          </View>
          <ThemedText
            type="smallBold"
            style={{ fontSize: 17, flex: 1 }}
            numberOfLines={1}
          >
            Change this route
          </ThemedText>
          {detailsToggle(false)}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close the chat"
            hitSlop={10}
            style={styles.sheetClose}
          >
            <LineIcon name="x" color={theme.text} size={18} />
          </Pressable>
        </View>
      ) : (
        <LinearGradient
          colors={["#0B5D73", "#0E9F8B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradHead}
        >
          <View style={styles.avatar}>
            <ThemedText style={{ fontSize: 20, lineHeight: 24 }}>✨</ThemedText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText style={styles.gradTitle}>Change this route</ThemedText>
            <ThemedText style={styles.gradSub}>
              Ask for any change. I update the route and keep the rest.
            </ThemedText>
          </View>
          {detailsToggle(true)}
        </LinearGradient>
      )}
      <ScrollView
        ref={scroller}
        style={
          sheet
            ? { flexShrink: 1 }
            : { maxHeight: Math.max(320, screenH - 420) }
        }
        contentContainerStyle={styles.chatBody}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          open ? undefined : scroller.current?.scrollToEnd({ animated: false })
        }
      >
        {open ? (
          <RouteDetailsPanel
            value={details}
            onChange={onDetails}
            onClose={() => setOpen(false)}
            note="Then ask for a change, or tap Update route."
            compact
          />
        ) : chips.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            ⚙️ {chips.join(" · ")}
          </ThemedText>
        ) : null}
        {brief ? (
          <View
            style={[styles.brief, { backgroundColor: theme.backgroundElement }]}
          >
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={{ fontWeight: "700" }}
            >
              Your brief
            </ThemedText>
            <ThemedText type="small">“{brief.text}”</ThemedText>
          </View>
        ) : null}
        {rest.map((c, i) => (
          <View
            key={i}
            style={[
              styles.msgRow,
              c.who === "you" && { justifyContent: "flex-end" },
            ]}
          >
            {c.who === "ai" ? (
              <View style={styles.msgAvatar}>
                <ThemedText style={{ fontSize: 12 }}>✨</ThemedText>
              </View>
            ) : null}
            <View
              style={[
                styles.bubble,
                c.who === "you"
                  ? { backgroundColor: Accent, borderBottomRightRadius: 4 }
                  : {
                      backgroundColor: theme.backgroundElement,
                      borderBottomLeftRadius: 4,
                    },
              ]}
            >
              <ThemedText
                type="small"
                style={c.who === "you" ? { color: "#ffffff" } : undefined}
              >
                {c.text}
              </ThemedText>
            </View>
          </View>
        ))}
        {busy === "ai" ? (
          <View style={styles.msgRow}>
            <View style={styles.msgAvatar}>
              <ThemedText style={{ fontSize: 12 }}>✨</ThemedText>
            </View>
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: theme.backgroundElement,
                  borderBottomLeftRadius: 4,
                },
              ]}
            >
              <ThemedText type="small">🚆 Updating your route…</ThemedText>
            </View>
          </View>
        ) : null}
        {!rest.length && !brief && busy !== "ai" ? (
          <ThemedText type="small" themeColor="textSecondary">
            Ask me to plan or change this route: add a stop, change the nights,
            end somewhere else.
          </ThemedText>
        ) : null}
      </ScrollView>
      <View
        style={[styles.chatFoot, { borderTopColor: theme.backgroundSelected }]}
      >
        {followups.length ? (
          <HScroll
            contentContainerStyle={{ gap: Spacing.two, paddingVertical: 2 }}
          >
            {followups.map((f) => (
              <Pressable
                key={f}
                onPress={() => onAsk(f)}
                disabled={busy !== null}
                accessibilityRole="button"
                style={[styles.pill, { borderColor: Accent }]}
              >
                <ThemedText
                  type="small"
                  style={{ color: Accent, fontWeight: "700" }}
                  numberOfLines={1}
                >
                  {f}
                </ThemedText>
              </Pressable>
            ))}
          </HScroll>
        ) : null}
        <TextInput
          value={prompt}
          onChangeText={onPrompt}
          maxLength={PROMPT_MAX}
          multiline
          placeholder={
            busy === "ai"
              ? "Sketching…"
              : "Add a beach stop, fewer nights in Rome, end in Milan…"
          }
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.aiInput,
            { color: theme.text, borderColor: theme.backgroundSelected },
          ]}
          accessibilityLabel="Ask AI to change the route"
        />
        <ErrorText message={error} />
        {button}
        {credits ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ fontSize: 12 }}
          >
            Used {credits.used.toLocaleString("en-US")} credits ·{" "}
            {credits.left.toLocaleString("en-US")} left
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** Phones and tablets: Make it a trip, always in reach, with the ✨ chat button beside it (the trip builder's bar). */
function RouteBar({
  onMake,
  onChat,
  busy,
}: {
  onMake: () => void;
  onChat: () => void;
  busy: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.background,
          borderTopColor: theme.backgroundSelected,
          paddingBottom: Spacing.two + (tabSpace ? 0 : insets.bottom),
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <DraftButton label="🗺️ Make it a trip" onPress={onMake} block />
      </View>
      <Pressable
        onPress={onChat}
        accessibilityRole="button"
        accessibilityLabel="Change this route with AI"
        style={({ pressed }) => [
          styles.chatBubble,
          { transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
      >
        {busy ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : (
          <ThemedText style={{ fontSize: 22, lineHeight: 26 }}>✨</ThemedText>
        )}
      </Pressable>
    </View>
  );
}

/** Just after the AI sketches or changes the route: where it is and what the ✨ chat does, for a few seconds. */
function RouteNote({
  first,
  onChat,
  onClose,
}: {
  first: boolean;
  onChat: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[styles.note, { backgroundColor: theme.text }]}
      accessibilityLiveRegion="polite"
    >
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={{ color: theme.background }}>
          {first ? "🧭 Your route is ready below" : "✨ Route updated"}
        </ThemedText>
        <ThemedText
          type="small"
          style={{ color: theme.background, opacity: 0.85 }}
        >
          Chat with AI to add stops, change nights or end somewhere else.{" "}
          <ThemedText
            type="smallBold"
            style={{ color: "#7FD8C6" }}
            onPress={onChat}
            accessibilityRole="button"
          >
            Open chat
          </ThemedText>
        </ThemedText>
      </View>
      <Pressable
        onPress={onClose}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
      >
        <LineIcon name="x" color={theme.background} size={16} />
      </Pressable>
    </View>
  );
}

/** The route chat as a bottom sheet (the trip builder's pattern): swipe down, ✕ or tap outside to close. */
function ChatSheet({
  onClose,
  children,
}: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const swipe = useSwipeDown(onClose);
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <View style={styles.cover}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close the chat"
      />
      <View
        ref={swipe}
        style={[
          styles.sheet,
          {
            backgroundColor: theme.background,
            paddingBottom: tabSpace ? 0 : insets.bottom,
          },
        ]}
        accessibilityViewIsModal
      >
        <SheetGrab onClose={onClose} />
        {children}
      </View>
    </View>
  );
}

/** Getting there from home, or home again: "✈️ Fly in from San Diego (SAN) · ~11h flight", with ✕. */
function EndLeg({
  end,
  home,
  onRemove,
}: {
  end: RouteEnd;
  home: boolean;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const verb =
    end.mode === "flight"
      ? home
        ? "Fly home"
        : "Fly in"
      : end.mode === "car"
        ? home
          ? "Drive home"
          : "Drive in"
        : home
          ? "Home"
          : "Arrive";
  const place = end.place ? `${home ? " to" : " from"} ${end.place}` : "";
  return (
    <View style={[styles.end, { borderColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: 18 }}>
        {(end.mode && MODE_ICON[end.mode]) || "🧳"}
      </ThemedText>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText
          type="small"
          style={{ fontWeight: "700" }}
          numberOfLines={1}
        >
          {verb}
          {place}
        </ThemedText>
        {end.note ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {end.note}
          </ThemedText>
        ) : null}
      </View>
      <IconBtn
        label="✕"
        a11y={home ? "Remove the trip home" : "Remove getting there"}
        onPress={onRemove}
      />
    </View>
  );
}

/** "San Diego (SAN)" → "San Diego", for the map and chips. */
const endName = (place: string) => place.replace(/\s*\([A-Z]{3}\)$/, "").trim();

/** "+ ✈️ Flight from SAN": adds getting there (or home) when the route has none. */
function AddEnd({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={{ alignSelf: "flex-start" }}>
      <Chip label={label} selected={false} onPress={onPress} />
    </View>
  );
}

/** Routes they saved, as cards: tap to open, + to add to a trip. */
function SavedRoutes() {
  const hearts = useStore(selectMyHearts);
  const slugs = hearts
    .filter((h) => h.kind === "route")
    .map((h) => h.key)
    .slice(0, 8);
  const [routes, setRoutes] = useState<Route[]>([]);
  useLoad(
    async () => {
      if (!slugs.length) return setRoutes([]);
      const got = await Promise.all(
        slugs.map((s) => loadRoute(s).catch(() => null)),
      );
      setRoutes(got.flatMap((g) => (g ? [g.route] : [])));
    },
    `saved-routes:${slugs.join(",")}`,
  );
  const { open, look } = useRouteLook(routes);
  if (!routes.length) return null;
  const covers = routeCovers(routes);
  return (
    <>
      <Shelf
        title="Your saved routes"
        more={{ href: "/saved?kind=routes", label: "View all" }}
      >
        {routes.map((r, i) => (
          <RouteCard
            key={r.key}
            route={r}
            cover={covers.get(r.key)}
            onOpen={() => open(i)}
          />
        ))}
      </Shelf>
      {look}
    </>
  );
}

/** The routes most travellers took, so there's something to start from. */
function PopularRoutes() {
  const [routes, setRoutes] = useState<Route[]>([]);
  useLoad(async () => {
    const r = await searchRoutes({ sort: "popular" }, 0, 9).catch(() => null);
    setRoutes(r?.routes ?? []);
  }, "popular-routes");
  const { open, look } = useRouteLook(routes);
  if (!routes.length) return null;
  const covers = routeCovers(routes);
  return (
    <>
      <Shelf
        title="Popular routes"
        hint="Routes real travellers took. Open one to build from it."
        more={{ href: "/world/routes", label: "View all" }}
      >
        {routes.map((r, i) => (
          <RouteCard
            key={r.key}
            route={r}
            cover={covers.get(r.key)}
            onOpen={() => open(i)}
          />
        ))}
      </Shelf>
      {look}
    </>
  );
}

/** Quiet links at the bottom: browse every route, or plan a whole trip instead. */
function RouteQuietLinks() {
  const theme = useTheme();
  const link = {
    color: theme.textSecondary,
    textDecorationLine: "underline" as const,
  };
  return (
    <View style={[styles.quiet, { borderTopColor: theme.backgroundSelected }]}>
      <ThemedText type="small" themeColor="textSecondary">
        Want ideas first?{" "}
        <ThemedText
          type="small"
          style={link}
          onPress={() => router.push("/world/routes")}
          accessibilityRole="link"
        >
          Browse routes travellers took
        </ThemedText>
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Want the days planned too?{" "}
        <ThemedText
          type="small"
          style={link}
          onPress={() => router.push("/trips/ai")}
          accessibilityRole="link"
        >
          Plan a whole trip with AI
        </ThemedText>
      </ThemedText>
    </View>
  );
}

function RouteEditor({
  stops,
  modes,
  ai,
  onAdd,
  onRemove,
  onMove,
  onNights,
  onMode,
  onReset,
  user,
  home,
  ends,
  onEnds,
  busy,
  setBusy,
}: {
  stops: PlanStop[];
  modes: RouteMode[];
  ai: AiRoute | null;
  /** Their home, "San Diego (SAN)", for + Flight from home. */
  home: string;
  ends: Ends;
  onEnds: (e: Ends) => void;
  onAdd: (s: Omit<PlanStop, "key">, at?: number) => void;
  onRemove: (i: number) => void;
  onMove: (i: number, d: -1 | 1) => void;
  onNights: (i: number, n: number) => void;
  onMode: (i: number, m: RouteMode) => void;
  onReset: () => void;
  user: boolean;
  busy: "ai" | "create" | null;
  setBusy: (b: "ai" | "create" | null) => void;
}) {
  const phone = usePhone();
  const total = totalNights(stops);
  const keys = stops.map((s) => s.key).join(">");

  // Hop times (roads, else a guess) once the cities are placed.
  const [legsFor, setLegs] = useState<{
    keys: string;
    legs: (LegTimes | null)[];
  }>({ keys: "", legs: [] });
  const legs = legsFor.keys === keys ? legsFor.legs : [];
  useEffect(() => {
    let live = true;
    if (stops.length < 2) return;
    void (async () => {
      const points = await routePoints(stops).catch(() =>
        stops.map(() => null),
      );
      const got = await legTimes(points).catch(() => []);
      if (live) setLegs({ keys, legs: got });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  // Is home close enough to drive to the first stop (San Diego → LA)? Then "+ Drive from…", not a flight.
  const homeName = endName(home);
  const firstStop = stops[0];
  const lastStop = stops[stops.length - 1];
  const [drivable, setDrivable] = useState<{
    k: string;
    near: boolean;
    lastNear: boolean;
  } | null>(null);
  const nearKey = `${homeName}>${firstStop?.key ?? ""}>${lastStop?.key ?? ""}`;
  useEffect(() => {
    let live = true;
    if (!homeName || !firstStop || !lastStop) return;
    void Promise.all([
      cityPoint(homeName).catch(() => null),
      routePoints(stops).catch(() => [] as (LatLng | null)[]),
    ]).then(([h, at]) => {
      const a = at[0] ?? null;
      const b = at[at.length - 1] ?? null;
      if (live && h && a)
        setDrivable({
          k: nearKey,
          near: metresBetween(h, a) / 1000 < 600,
          lastNear: !!b && metresBetween(h, b) / 1000 < 600,
        });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearKey]);
  const known = drivable?.k === nearKey ? drivable : null;
  const homeMode: RouteMode = known?.near ? "car" : "flight";
  const lastFar = !known?.lastNear;

  // What other travellers did: the city most add between two stops, where they go next, and how they got
  // between each pair.
  const [ideas, setIdeas] = useState<RouteIdea[]>([]);
  const [usual, setUsual] = useState<
    ({ mode: RouteMode; trips: number; nights: [number, number] } | null)[]
  >([]);
  useEffect(() => {
    let live = true;
    routeIdeas(
      stops.map((s) => s.key),
      4,
    )
      .then((r) => live && setIdeas(r))
      .catch(() => live && setIdeas([]));
    Promise.all(
      stops.slice(1).map((b, i) =>
        loadRoute(`${slug(stops[i].key)}--${slug(b.key)}`)
          .then((got) => {
            if (!got) return null;
            const r = got.route;
            const n = got.reversed ? [...r.nights].reverse() : r.nights;
            return {
              mode: r.modes[0] ?? "",
              trips: r.trips,
              nights: [n[0] ?? 0, n[1] ?? 0] as [number, number],
            };
          })
          .catch(() => null),
      ),
    ).then((r) => live && setUsual(r));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  const via = (i: number) =>
    ideas.find((x) => x.kind === "via" && x.at === i + 1);
  const next = ideas.filter((x) => x.kind === "next").slice(0, 4);
  const mapIdeas = ideas.filter(
    (x, i, a) => a.findIndex((y) => y.key === x.key) === i,
  );
  const modeAt = (i: number): RouteMode => modes[i] || usual[i]?.mode || "";

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.headRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="small" themeColor="textSecondary">
            🧭 {stops.length} {stops.length === 1 ? "city" : "cities"} · {total}{" "}
            {total === 1 ? "night" : "nights"}
          </ThemedText>
          <ThemedText
            type="subtitle"
            style={{ fontSize: phone ? 24 : 30, lineHeight: phone ? 30 : 36 }}
            numberOfLines={2}
          >
            {ai?.title || routeTripTitle(stops)}
          </ThemedText>
        </View>
        <Pressable onPress={onReset} accessibilityRole="button" hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: "700" }}>
            Start over
          </ThemedText>
        </Pressable>
      </View>
      {ai?.summary ? (
        <ThemedText type="small" themeColor="textSecondary">
          {ai.summary}
        </ThemedText>
      ) : null}

      <Suspense fallback={<View style={{ height: phone ? 220 : 320 }} />}>
        <RouteMap
          stops={stops.map((s) => ({
            key: s.key,
            name: s.name,
            country: s.country,
          }))}
          modes={stops.slice(1).map((_, i) => modeAt(i))}
          from={
            ends.arrive?.place
              ? { name: endName(ends.arrive.place), mode: ends.arrive.mode }
              : null
          }
          back={
            ends.depart?.place
              ? { name: endName(ends.depart.place), mode: ends.depart.mode }
              : null
          }
          ideas={mapIdeas.map((x) => ({
            key: x.key,
            name: x.name,
            country: x.country,
          }))}
          onIdea={(k) => {
            const x = mapIdeas.find((y) => y.key === k);
            if (x)
              onAdd(
                { name: x.name, country: x.country, nights: 2 },
                x.kind === "via" ? x.at : x.kind === "start" ? 0 : undefined,
              );
          }}
          height={phone ? 220 : 320}
        />
      </Suspense>

      <View style={{ gap: Spacing.one }}>
        {ends.arrive ? (
          <EndLeg
            end={ends.arrive}
            home={false}
            onRemove={() => onEnds({ ...ends, arrive: null })}
          />
        ) : home ? (
          <AddEnd
            label={
              homeMode === "car"
                ? `+ 🚗 Drive from ${homeName}`
                : `+ ✈️ Flight from ${home}`
            }
            onPress={() =>
              onEnds({
                ...ends,
                arrive: { mode: homeMode, place: home, note: "" },
              })
            }
          />
        ) : null}
        {stops.map((s, i) => (
          <View key={s.key} style={{ gap: Spacing.one }}>
            <StopEdit
              stop={s}
              n={i + 1}
              why={ai?.stops.find((x) => keyOf(x.name) === s.key)?.why}
              usualNights={
                i > 0 ? usual[i - 1]?.nights[1] : usual[0]?.nights[0]
              }
              first={i === 0}
              last={i === stops.length - 1}
              onNights={(n) => onNights(i, n)}
              onMove={(d) => onMove(i, d)}
              onRemove={() => onRemove(i)}
            />
            {i < stops.length - 1 ? (
              <LegEdit
                times={legs[i] ?? null}
                mode={modeAt(i)}
                usual={usual[i] ?? null}
                note={ai?.legNotes[i]}
                via={via(i)}
                onMode={(m) => onMode(i, m)}
                onVia={(x) =>
                  onAdd({ name: x.name, country: x.country, nights: 2 }, i + 1)
                }
              />
            ) : null}
          </View>
        ))}
        {ends.depart ? (
          <EndLeg
            end={ends.depart}
            home
            onRemove={() => onEnds({ ...ends, depart: null })}
          />
        ) : home && stops.length ? (
          <AddEnd
            label={
              !lastFar
                ? `+ 🚗 Drive home to ${homeName}`
                : `+ ✈️ Flight home to ${home}`
            }
            onPress={() =>
              onEnds({
                ...ends,
                depart: {
                  mode: !lastFar ? "car" : "flight",
                  place: home,
                  note: "",
                },
              })
            }
          />
        ) : null}
      </View>

      {stops.length < MAX_PLAN_STOPS ? (
        <View style={{ gap: Spacing.two }}>
          {next.length ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary">
                Where travellers go next from {stops[stops.length - 1].name}
              </ThemedText>
              <HScroll
                contentContainerStyle={{ gap: Spacing.two, paddingVertical: 2 }}
              >
                {next.map((x) => (
                  <Chip
                    key={x.key}
                    label={`+ ${x.name}`}
                    selected={false}
                    onPress={() =>
                      onAdd({ name: x.name, country: x.country, nights: 2 })
                    }
                  />
                ))}
              </HScroll>
            </View>
          ) : null}
          <CityAdd
            taken={stops.map((s) => s.key)}
            onAdd={(s) => onAdd(s)}
            placeholder="Add a city"
          />
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          That&apos;s {MAX_PLAN_STOPS} stops, the most a route can have.
        </ThemedText>
      )}

      <MakeTrip
        stops={stops}
        modes={stops.slice(1).map((_, i) => modeAt(i))}
        ends={ends}
        title={ai?.title}
        user={user}
        busy={busy}
        setBusy={setBusy}
      />
    </View>
  );
}

function StopEdit({
  stop,
  n,
  why,
  usualNights,
  first,
  last,
  onNights,
  onMove,
  onRemove,
}: {
  stop: PlanStop;
  n: number;
  why?: string;
  usualNights?: number;
  first: boolean;
  last: boolean;
  onNights: (n: number) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const cover = useCityCover({
    key: stop.key,
    name: stop.name,
    country: stop.country,
    trips: [],
    places: [],
  } as unknown as City);
  return (
    <View style={[styles.stop, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.stopTop}>
        <View style={styles.stopPhoto}>
          <Photo
            id={`city:${stop.key}`}
            url={cover?.url}
            icon="📍"
            height={56}
            tag={false}
          />
          <View style={styles.stopNum}>
            <ThemedText style={styles.stopNumText}>{n}</ThemedText>
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText
            type="default"
            style={{ fontWeight: "700" }}
            numberOfLines={1}
          >
            {stop.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[stop.country, usualNights ? `most stay ${usualNights}` : ""]
              .filter(Boolean)
              .join(" · ")}
          </ThemedText>
        </View>
        <View style={styles.icons}>
          <IconBtn
            label="↑"
            a11y={`Move ${stop.name} earlier`}
            onPress={() => onMove(-1)}
            disabled={first}
          />
          <IconBtn
            label="↓"
            a11y={`Move ${stop.name} later`}
            onPress={() => onMove(1)}
            disabled={last}
          />
          <IconBtn label="✕" a11y={`Remove ${stop.name}`} onPress={onRemove} />
        </View>
      </View>
      <View style={styles.nightsRow}>
        <IconBtn
          label="−"
          a11y={`One night fewer in ${stop.name}`}
          onPress={() => onNights(stop.nights - 1)}
          disabled={stop.nights <= 0}
        />
        <ThemedText
          type="default"
          style={{ fontWeight: "700", minWidth: 78, textAlign: "center" }}
        >
          {stop.nights
            ? `${stop.nights} ${stop.nights === 1 ? "night" : "nights"}`
            : "Day stop"}
        </ThemedText>
        <IconBtn
          label="+"
          a11y={`One more night in ${stop.name}`}
          onPress={() => onNights(stop.nights + 1)}
          disabled={stop.nights >= MAX_STOP_NIGHTS}
        />
        {why ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ flex: 1, minWidth: 0 }}
            numberOfLines={2}
          >
            {why}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

function LegEdit({
  times,
  mode,
  usual,
  note,
  via,
  onMode,
  onVia,
}: {
  times: LegTimes | null;
  mode: RouteMode;
  usual: { mode: RouteMode; trips: number } | null;
  note?: string;
  via?: RouteIdea;
  onMode: (m: RouteMode) => void;
  onVia: (x: RouteIdea) => void;
}) {
  const theme = useTheme();
  const time = legTimeLine(times, mode);
  return (
    <View style={styles.leg}>
      <View
        style={[styles.legBar, { backgroundColor: theme.backgroundSelected }]}
      />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <HScroll contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
          {PICK_MODES.map((m) => {
            const on = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => onMode(on ? "" : m)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={MODE_LABEL[m]}
                style={[
                  styles.modePill,
                  {
                    borderColor: on ? Accent : theme.backgroundSelected,
                    backgroundColor: on ? Accent + "1A" : "transparent",
                  },
                ]}
              >
                <ThemedText type="small">
                  {MODE_ICON[m]}
                  {on ? ` ${MODE_LABEL[m]}` : ""}
                </ThemedText>
              </Pressable>
            );
          })}
        </HScroll>
        {time || note ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {[note, time].filter(Boolean).join(" · ")}
          </ThemedText>
        ) : null}
        {usual?.mode ? (
          <ThemedText type="small" themeColor="textSecondary">
            Most travellers: {MODE_ICON[usual.mode]}{" "}
            {MODE_LABEL[usual.mode].toLowerCase()} ({usual.trips}{" "}
            {usual.trips === 1 ? "trip" : "trips"})
          </ThemedText>
        ) : null}
        {via ? (
          <Pressable
            onPress={() => onVia(via)}
            accessibilityRole="button"
            style={styles.via}
          >
            <ThemedText type="small">
              💡 Many travellers stop in {via.name} here ({via.trips}{" "}
              {via.trips === 1 ? "trip" : "trips"}){" "}
              <ThemedText
                type="small"
                style={{ color: Accent, fontWeight: "700" }}
              >
                + Add
              </ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function IconBtn({
  label,
  a11y,
  onPress,
  disabled,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          borderColor: theme.backgroundSelected,
          opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
        },
      ]}
    >
      <ThemedText style={{ fontSize: 16, lineHeight: 18, fontWeight: "700" }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Search our city list; Enter adds the top match. Cities only (a route is cities). */
function CityAdd({
  taken,
  onAdd,
  placeholder,
}: {
  taken: string[];
  onAdd: (s: Omit<PlanStop, "key">) => void;
  placeholder: string;
}) {
  const theme = useTheme();
  const [q, setQ] = useState("");
  const have = useMemo(() => new Set(taken), [taken]);
  const hits = useMemo(
    () =>
      q.trim()
        ? searchPlaces(q, { limit: 12 })
            .filter((p) => p.kind === "city" && !have.has(keyOf(p.name)))
            .slice(0, 6)
        : [],
    [q, have],
  );
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pick = (name: string, country?: string) => {
    onAdd({ name, country, nights: 2 });
    setQ("");
    input.current?.focus();
  };
  return (
    <View style={{ gap: Spacing.one }}>
      <TextInput
        ref={input}
        value={q}
        onChangeText={setQ}
        onSubmitEditing={() =>
          hits[0] ? pick(hits[0].name, hits[0].country) : undefined
        }
        maxLength={LIMITS.dream}
        placeholder={`🔍 ${placeholder}`}
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoComplete="off"
        style={[
          styles.search,
          {
            color: theme.text,
            borderColor: theme.backgroundSelected,
            backgroundColor: theme.background,
          },
        ]}
        accessibilityLabel={placeholder}
      />
      {hits.length ? (
        <View
          style={[
            styles.hits,
            {
              borderColor: theme.backgroundSelected,
              backgroundColor: theme.background,
            },
          ]}
        >
          {hits.map((p) => (
            <Pressable
              key={p.key}
              onPress={() => pick(p.name, p.country)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${p.label}`}
              style={({ pressed }) => [
                styles.hit,
                pressed && { backgroundColor: theme.backgroundElement },
              ]}
            >
              <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                {p.name}
                <ThemedText type="small" themeColor="textSecondary">
                  {"  "}
                  {p.detail.replace(/^City · /, "")}
                </ThemedText>
              </ThemedText>
              <ThemedText
                type="small"
                style={{ color: Accent, fontWeight: "700" }}
              >
                + Add
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const DAY = 864e5;
const plusDays = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** Name, when, and Create trip. */
function MakeTrip({
  stops,
  modes,
  title: aiTitle,
  ends,
  user,
  busy,
  setBusy,
}: {
  stops: PlanStop[];
  modes: RouteMode[];
  ends: Ends;
  title?: string;
  user: boolean;
  busy: "ai" | "create" | null;
  setBusy: (b: "ai" | "create" | null) => void;
}) {
  const theme = useTheme();
  const phone = usePhone();
  const [title, setTitle] = useState<string | null>(null);
  const [when, setWhen] = useState<"none" | "month" | "dates">("none");
  const [start, setStart] = useState("");
  const [month, setMonth] = useState("");
  const [error, setError] = useState<string | null>(null);
  const shownTitle = title ?? aiTitle ?? routeTripTitle(stops);
  const total = totalNights(stops);
  const today = new Date().toISOString().slice(0, 10);

  const create = async () => {
    if (!user)
      return askToJoin({
        reason: "plan",
        name: shownTitle,
        resume: () => void create(),
      });
    if (when === "dates" && !start)
      return setError("Pick a start date, or choose Not sure yet.");
    setBusy("create");
    setError(null);
    try {
      const id = await createRouteTrip(stops, {
        title: shownTitle,
        modes,
        arrive: ends.arrive,
        depart: ends.depart,
        ...(when === "dates"
          ? { start }
          : when === "month" && month
            ? { roughMonth: month }
            : {}),
      });
      router.push(`/trips/${id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push("/pricing");
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View
      nativeID="route-make-trip"
      style={[styles.box, { borderColor: theme.backgroundSelected }]}
    >
      <ThemedText type="subtitle" style={{ fontSize: 20 }}>
        Make it a trip
      </ThemedText>
      <Field
        label="Trip name"
        value={shownTitle}
        onChangeText={setTitle}
        maxLength={LIMITS.tripTitle}
      />
      <View style={{ alignSelf: "flex-start", maxWidth: "100%" }}>
        <Segmented
          accessibilityLabel="When"
          value={when}
          onChange={setWhen}
          options={[
            { value: "none", label: "Not sure yet" },
            { value: "month", label: "Rough month" },
            { value: "dates", label: "Start date" },
          ]}
        />
      </View>
      {when === "month" ? (
        <HScroll
          contentContainerStyle={{ gap: Spacing.two, paddingVertical: 2 }}
        >
          {nextMonths().map((m) => (
            <Chip
              key={m}
              label={monthLabel(m)}
              selected={m === month}
              onPress={() => setMonth(m === month ? "" : m)}
            />
          ))}
        </HScroll>
      ) : when === "dates" ? (
        <View style={{ gap: Spacing.one }}>
          <DateField
            label="Start"
            value={start}
            min={today}
            onChange={setStart}
          />
          {start ? (
            <ThemedText type="small" themeColor="textSecondary">
              Home on{" "}
              {new Date(
                `${plusDays(start, Math.max(total, 1))}T00:00:00Z`,
              ).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}
              , after {total} {total === 1 ? "night" : "nights"}.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {when === "dates"
          ? "Each city becomes a stay on its days, with the journeys between them. Book or swap them later."
          : "Each city becomes a stay in Ideas, ready to put on days once you know your dates."}
      </ThemedText>
      <ErrorText message={error} />
      <View style={{ alignSelf: phone ? "stretch" : "flex-start" }}>
        <Button
          label={busy === "create" ? "Making your trip…" : "Create trip"}
          onPress={() => void create()}
          disabled={busy !== null}
          block={phone}
        />
      </View>
      <Pressable
        onPress={() =>
          router.push(
            `/trips/ai?route=${encodeURIComponent(stops.map((s) => `${s.name}${s.nights ? ` (${s.nights} ${s.nights === 1 ? "night" : "nights"})` : ""}`).join(" → "))}`,
          )
        }
        accessibilityRole="link"
        style={{
          alignSelf: phone ? "center" : "flex-start",
          paddingVertical: 4,
        }}
      >
        <ThemedText type="small" style={{ color: Accent, fontWeight: "700" }}>
          ✨ Or let AI plan every day of this route
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  chatCard: { borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  chatSheet: { flexShrink: 1, minHeight: 0 },
  gradHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    paddingVertical: Spacing.three + 2,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  gradTitle: {
    color: "#ffffff",
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
  },
  gradSub: { color: "rgba(255,255,255,0.88)", fontSize: 13, lineHeight: 18 },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E3F6F2",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  chatBody: { padding: Spacing.three, gap: Spacing.two },
  chatFoot: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    gap: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  msgAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#E3F6F2",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  note: {
    position: "absolute",
    left: Spacing.three,
    right: Spacing.three,
    bottom: 80,
    zIndex: 31,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.three,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chatBubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  cover: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  chatHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
  },
  wideRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.four,
  },
  side: {
    width: 360,
    ...(Platform.OS === "web"
      ? ({ position: "sticky", top: Spacing.three } as object)
      : null),
  },
  brief: { borderRadius: 12, padding: Spacing.two, gap: 2 },
  bubble: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: "88%",
  },
  end: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  quiet: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: Spacing.five,
    rowGap: Spacing.one,
  },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.two },
  box: {
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  aiInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.two,
    minHeight: 64,
    fontSize: 16,
    textAlignVertical: "top",
  },
  sketching: { borderRadius: 18, padding: Spacing.four, gap: Spacing.one },
  stop: { borderRadius: 14, padding: Spacing.two, gap: Spacing.two },
  stopTop: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  stopPhoto: { width: 72, borderRadius: 10, overflow: "hidden" },
  stopNum: {
    position: "absolute",
    top: 4,
    left: 4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  stopNumText: {
    color: "#ffffff",
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "800",
  },
  icons: { flexDirection: "row", gap: 4 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  nightsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    flexWrap: "wrap",
  },
  leg: {
    flexDirection: "row",
    gap: Spacing.two,
    paddingLeft: 34,
    paddingVertical: 2,
  },
  legBar: { width: 2, borderRadius: 1 },
  modePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  via: { paddingVertical: 2 },
  search: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    height: 44,
    fontSize: 16,
  },
  hits: { borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  hit: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
});

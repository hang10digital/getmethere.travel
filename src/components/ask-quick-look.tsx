import { Image } from "@/components/image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeartButton } from "@/components/heart-button";
import { LineIcon } from "@/components/line-icon";
import { Photo } from "@/components/place-card";
import { CardArtBanner, ProgramBanner, RewardsStats } from "@/components/rewards-look";
import { cardById } from "@/lib/wallet";
import { PlaceInfoSheet } from "@/components/place-info-sheet";
import { ResourcePreview } from "@/components/resource-sheet";
import { RouteLook } from "@/components/route-look";
import { LoungeLook, QuestionLook } from "@/components/more-looks";
import { LookPushCtx } from "@/components/look-push";
import {
  ExperienceLook,
  useExpGroup,
  type ExpLookCard,
} from "@/components/experience-look";
import { asItem } from "@/components/save-to-trip";
import { SheetGrab, useSwipeDown } from "@/components/swipe-sheet";
import { ThemedText } from "@/components/themed-text";
import { openTripPicker } from "@/components/trip-pick-state";
import { pickTripFor, TripSaveBar } from "@/components/trip-save";
import { Button } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { usePopupEdge } from "@/hooks/use-popup-edge";
import { openPartner } from "@/lib/affiliate";
import { copyTrip, PlanLimitError } from "@/lib/api";
import { askCardPath, PHOTO_CARD_KINDS, type AskCard } from "@/lib/ask-cards";
import { airlineLogoUrl } from "@/lib/airlines";
import { loungeById } from "@/lib/lounges";
import { buildHref, routeStayIdeas } from "@/lib/route-plan";
import {
  areaHeartKey,
  dayHeartKey,
  experienceHeartKey,
  guideHeartKey,
} from "@/lib/hearts";
import { citySlug, slug } from "@/lib/discover";
import { askToJoin } from "@/lib/join-prompt";
import { standInFor } from "@/lib/stock-photos";
import { selectCurrentUser, useStore } from "@/lib/store";
import { usePlacePhotoLookup } from "@/lib/stored-place-photos";
import { routeName } from "@/lib/route-name";
import type { TripResource } from "@/lib/trip-resources";
import type { Category, ItineraryItem } from "@/lib/types";

/** The cards a quick look can show: the ones with a page of their own (or a ticket link). */
export type AskLookCard = Extract<AskCard, { kind: (typeof PHOTO_CARD_KINDS)[number] }>;
export type LookCard =
  | AskLookCard
  /** A traveller question (Explore → Questions): the question, then its answers. */
  | { kind: "question"; id: string; body: string; where: string }
  /** An airport lounge (Flights → Lounges): hours, who gets in, what's there. */
  | { kind: "lounge"; id: string; photo?: string }
  /** One kind of experience in a city (a city page's Experiences): who runs it, where, how to book. */
  | ExpLookCard;

/** A card's name, for "from …" and the back arrow's label. */
export const lookTitle = (card: LookCard): string => {
  switch (card.kind) {
    case "trip":
    case "guide":
    case "list":
    case "day":
    case "howto":
    case "experience":
      return card.title;
    case "route":
      return routeName(card.names);
    case "question":
      return "the question";
    case "lounge":
      return loungeById(card.id)?.name ?? "the lounge";
    default:
      return card.name;
  }
};

/** The page a quick look's View details opens. */
const lookPath = (card: LookCard): string | null =>
  card.kind === "question"
    ? `/questions/${card.id}`
    : card.kind === "lounge"
      ? `/lounges/${card.id}`
      : card.kind === "expgroup"
        ? `/places/${citySlug(card.cityKey)}/experiences/${slug(card.key)}`
        : askCardPath(card);

const SIDE_W = 460;
const BIG_KEY = "quick-look-big";

function readBig(): boolean {
  try {
    return (
      typeof localStorage !== "undefined" &&
      localStorage.getItem(BIG_KEY) === "1"
    );
  } catch {
    return false;
  }
}

function writeBig(on: boolean) {
  try {
    if (typeof localStorage !== "undefined")
      localStorage.setItem(BIG_KEY, on ? "1" : "0");
  } catch {
    // private mode: just not remembered
  }
}
/** The Ask AI side panel's width (ask-bubble.tsx): a quick look from the panel opens beside it. */
const PANEL_W = 420;

const KICKER: Record<LookCard["kind"], string> = {
  city: "City",
  trip: "Trip",
  place: "Place",
  experience: "Tickets",
  guide: "Travel guide",
  airport: "Airport",
  list: "List",
  day: "Sample day",
  area: "Neighbourhood",
  airline: "Airline",
  brand: "Hotel group",
  rewards: "Rewards program",
  card: "Card guide",
  howto: "Points how-to",
  event: "Event",
  route: "Route",
  question: "Question",
  lounge: "Lounge",
  expgroup: "Experience",
};

const resourceOf = (
  kind: TripResource["kind"],
  key: string,
  name: string,
  location?: string,
): TripResource => ({
  tripId: "",
  kind,
  key,
  name,
  location,
  addedBy: "",
  createdAt: "",
});

/**
 * A quick look at a card under an Ask AI answer, without leaving the chat: a side sheet on wide screens
 * (beside the Ask AI panel when opened from it), a bottom sheet on phones. ‹ › steps through the
 * answer's other cards. Trips and guides list their places, places show their facts and votes.
 */
export function AskQuickLook({
  cards,
  index,
  onIndex,
  onClose,
  beside,
}: {
  cards: LookCard[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  beside?: boolean;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const phone = width < 760;
  // Bigger view: a large popup in the middle instead of the side panel (like Ask AI's expand). Remembered.
  const [bigPick, setBigPick] = useState(readBig);
  const big = bigPick && !phone;
  const toggleBig = () => {
    setBigPick(!bigPick);
    writeBig(!bigPick);
  };
  const swipe = useSwipeDown(onClose, phone);
  // Items opened inside the look (a trip's stop, a route's city…), newest last; the back arrow pops one.
  // Stepping ← → to another card starts that card fresh.
  const [opened, setOpened] = useState<{ index: number; trail: LookCard[] }>({ index, trail: [] });
  const trail = opened.index === index ? opened.trail : [];
  const setTrail = (fn: (t: LookCard[]) => LookCard[]) => setOpened({ index, trail: fn(trail) });
  const scroller = useRef<ScrollViewInstance>(null);
  // Where each level was scrolled to, so Back lands where you left it.
  const offsets = useRef<number[]>([]);
  const scrollY = useRef(0);
  const restore = useRef<number | null>(null);
  const root = cards[index];
  const card = trail[trail.length - 1] ?? root;
  const count = cards.length;
  const step = (dir: 1 | -1) => onIndex((index + dir + count) % count);
  const push = (next: LookCard) => {
    offsets.current[trail.length] = scrollY.current;
    scrollY.current = 0;
    restore.current = 0;
    setTrail((t) => [...t, next]);
  };
  const back = () => {
    restore.current = offsets.current[trail.length - 1] ?? 0;
    scrollY.current = restore.current;
    setTrail((t) => t.slice(0, -1));
  };
  useEffect(() => {
    if (restore.current === null) return;
    const y = restore.current;
    restore.current = null;
    // After the level below has drawn (its rows load from the store, so they're usually there at once).
    const t = setTimeout(() => scroller.current?.scrollTo({ y, animated: false }), 30);
    return () => clearTimeout(t);
  }, [trail.length]);

  // Arrow keys step through the cards, Escape closes (web).
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (trail.length) back();
        else onClose();
      }
      else if (count > 1 && e.key === "ArrowRight")
        onIndex((index + 1) % count);
      else if (count > 1 && e.key === "ArrowLeft")
        onIndex((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, count, onIndex, onClose, trail.length]);

  if (!card) return null;
  const parent = trail.length ? (trail[trail.length - 2] ?? root) : null;
  const path = lookPath(card);
  const openFull = () => {
    onClose();
    if (path) router.push(path as Href);
  };
  // Beside the panel only when both fit; otherwise over it.
  const right = beside && width >= PANEL_W + SIDE_W + 120 ? PANEL_W : 0;

  const navButton = (dir: 1 | -1) => (
    <Pressable
      onPress={() => step(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? "Previous card" : "Next card"}
      hitSlop={6}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.navButton,
        { borderColor: theme.backgroundSelected },
        hovered && { borderColor: Accent },
      ]}
    >
      <LineIcon
        name={dir < 0 ? "chevronLeft" : "chevronRight"}
        color={theme.text}
        size={16}
      />
    </Pressable>
  );

  const head = (
    <View
      style={[styles.head, { borderBottomColor: theme.backgroundSelected }]}
    >
      {parent ? (
        // A labelled back link, so it never reads as the ‹ of the 1-of-N arrows beside it.
        <Pressable
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel={`Back to ${lookTitle(parent)}`}
          hitSlop={8}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.back,
            { borderColor: theme.backgroundSelected },
            hovered && { borderColor: Accent },
          ]}
        >
          <LineIcon name="chevronLeft" color={theme.text} size={15} />
          <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {lookTitle(parent)}
          </ThemedText>
        </Pressable>
      ) : (
        <ThemedText type="smallBold" style={styles.headKicker} numberOfLines={1}>
          {card.kind === "howto" && card.path.startsWith("/news/")
            ? "Travel news"
            : card.kind === "howto" && card.path.startsWith("/how-to")
              ? card.path.startsWith("/how-to/currency")
                ? "Travel tool"
                : "Travel how-to"
              : KICKER[card.kind]}
        </ThemedText>
      )}
      {count > 1 ? (
        <View style={styles.nav}>
          {navButton(-1)}
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ minWidth: 44, textAlign: "center" }}
          >
            {index + 1} of {count}
          </ThemedText>
          {navButton(1)}
        </View>
      ) : null}
      {!phone ? (
        <Pressable
          onPress={toggleBig}
          accessibilityRole="button"
          accessibilityLabel={big ? "Smaller view" : "Bigger view"}
          hitSlop={6}
          style={styles.close}
        >
          <LineIcon
            name={big ? "shrink" : "expand"}
            color={theme.textSecondary}
            size={16}
          />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={10}
        style={styles.close}
      >
        <LineIcon name="x" color={theme.text} size={18} />
      </Pressable>
    </View>
  );

  const foot = (
    <View
      style={[
        styles.foot,
        {
          borderTopColor: theme.backgroundSelected,
          paddingBottom: Spacing.three + (phone ? insets.bottom : 0),
        },
      ]}
    >
      <Actions
        card={card}
        onOpenFull={path ? openFull : undefined}
        onClose={onClose}
      />
    </View>
  );

  const frame = (
    <>
      {head}
      <ScrollView
        ref={scroller}
        key={`${index}-${trail.length}`}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={100}
        style={{ flex: 1 }}
        contentContainerStyle={[
          { padding: big ? Spacing.four : Spacing.three, gap: Spacing.three },
          big && styles.bigInner,
        ]}
      >
        <LookPushCtx.Provider value={push}>
          <Body key={`${card.kind}-${index}-${trail.length}`} card={card} big={big} />
        </LookPushCtx.Provider>
      </ScrollView>
      <View style={big ? styles.bigInner : undefined}>{foot}</View>
    </>
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      />
      {phone ? (
        <View style={styles.phoneWrap} pointerEvents="box-none">
          <View
            ref={swipe}
            style={[styles.sheet, { backgroundColor: theme.background }, edge]}
            accessibilityViewIsModal
          >
            <SheetGrab onClose={onClose} />
            {frame}
          </View>
        </View>
      ) : big ? (
        <View style={styles.bigWrap} pointerEvents="box-none">
          <View
            style={[styles.popup, { backgroundColor: theme.background }]}
            accessibilityViewIsModal
          >
            {frame}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.side,
            {
              right,
              backgroundColor: theme.background,
              borderLeftColor: theme.backgroundSelected,
            },
          ]}
          accessibilityViewIsModal
        >
          {frame}
        </View>
      )}
      <TripSaveBar />
    </Modal>
  );
}

/**
 * A place: the same photo its card or row shows (the card's own, else the stored place photo, the same
 * lookup the thumbnails use), so the look never swaps in a different or stock picture while it searches.
 */
function PlaceLook({ card }: { card: Extract<LookCard, { kind: "place" }> }) {
  const location = card.location ?? card.cityKey;
  const category = card.category as Category;
  const subtype = card.subtype ?? "other";
  const { photo: found, settled } = usePlacePhotoLookup(
    card.photo ? null : { title: card.name, location, category, subtype },
  );
  const photo = card.photo ?? found?.url;
  const item: ItineraryItem = {
    id: `ask-${card.cityKey}/${card.slug}`,
    tripId: "",
    category,
    subtype,
    title: card.name,
    day: null,
    time: null,
    details: { location, photoUrl: photo },
    createdBy: "",
  };
  const theme = useTheme();
  // Still looking (and nothing stored to show yet): a plain box, not a stock picture that then changes.
  if (!photo && !settled)
    return <View style={[styles.photo, { height: 220, backgroundColor: theme.backgroundElement }]} />;
  return <PlaceInfoSheet item={item} photoUrl={photo} onClose={() => {}} embedded />;
}

/** The card's own look: title and facts, then what's in it. */
function Body({ card, big }: { card: LookCard; big?: boolean }) {
  if (card.kind === "question") return <QuestionLook card={card} />;
  if (card.kind === "lounge") return <LoungeLook id={card.id} photo={card.photo} />;
  if (card.kind === "expgroup") return <ExperienceLook card={card} />;
  if (card.kind === "city") {
    const facts = [
      card.trips
        ? `${card.trips} shared ${card.trips === 1 ? "trip" : "trips"}`
        : "",
      card.things ? `${card.things} things to do` : "",
    ].filter(Boolean);
    return (
      <>
        <Banner colors={["#0B5D73", "#0E9F8B"]} icon="🏙️" image={card.photo} />
        <Title
          title={card.name}
          sub={[card.country, ...facts].filter(Boolean).join(" · ")}
        />
        {card.styles.length ? <Chips items={card.styles} /> : null}
        {card.weather ? (
          <ThemedText type="small" style={{ lineHeight: 20 }}>
            🌤️ {card.weather} (long-term averages)
          </ThemedText>
        ) : null}
        <ResourcePreview
          resource={resourceOf("city", card.key, card.name, card.country)}
        />
        <ThemedText type="small" themeColor="textSecondary">
          The full page has things to do, where to eat and stay, neighbourhoods,
          sample days and trips travellers shared.
        </ThemedText>
      </>
    );
  }
  if (card.kind === "place") return <PlaceLook card={card} />;
  if (card.kind === "trip") {
    const facts = [
      card.days ? `${card.days} ${card.days === 1 ? "day" : "days"}` : "",
      card.saves ? `${card.saves} ${card.saves === 1 ? "save" : "saves"}` : "",
      card.from ? `From ${card.from}` : "",
    ].filter(Boolean);
    return (
      <>
        <Title title={card.title} sub={facts.join(" · ")} />
        {card.styles.length ? <Chips items={card.styles} /> : null}
        {card.places.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            Places: {card.places.join(", ")}
          </ThemedText>
        ) : null}
        <ResourcePreview
          resource={resourceOf("trip", card.id, card.title, card.destination)}
        />
      </>
    );
  }
  if (card.kind === "guide") {
    return (
      <>
        <Banner colors={["#1d3b4a", "#0E9F8B"]} icon="📖" />
        <Title title={card.title} />
        <ResourcePreview
          resource={resourceOf(
            "guide",
            guideHeartKey(card.cityKey, card.areaKey),
            card.title,
            card.cityKey,
          )}
        />
      </>
    );
  }
  if (card.kind === "list") {
    return (
      <>
        {card.photo ? (
          <Banner colors={["#5b3b8c", "#0E9F8B"]} icon="" image={card.photo} />
        ) : null}
        <Title
          title={card.title}
          sub={[
            `${card.places} places`,
            card.saves
              ? `${card.saves} ${card.saves === 1 ? "save" : "saves"}`
              : "",
            card.ranked ? "Ranked" : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <ResourcePreview
          resource={resourceOf("list", card.id, card.title, card.cityKey)}
        />
      </>
    );
  }
  if (card.kind === "day") {
    return (
      <>
        <Title
          title={card.title}
          sub={
            card.month
              ? `A real traveller’s day in ${card.month}`
              : "A real traveller’s day"
          }
        />
        <ResourcePreview
          resource={resourceOf(
            "day",
            dayHeartKey(card.cityKey, card.dayId),
            card.title,
            card.cityKey,
          )}
        />
      </>
    );
  }
  if (card.kind === "area") {
    return (
      <>
        <Banner colors={["#0B5D73", "#3b8fa8"]} icon="🏘️" />
        <Title title={card.name} />
        {card.tags.length ? <Chips items={card.tags} /> : null}
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          {card.blurb}
        </ThemedText>
        <ResourcePreview
          resource={resourceOf(
            "area",
            areaHeartKey(card.cityKey, card.areaKey),
            card.name,
            card.cityKey,
          )}
        />
      </>
    );
  }
  if (card.kind === "airline") {
    return (
      <>
        <Banner
          colors={["#20304a", "#3b6fa8"]}
          icon=""
          logo={airlineLogoUrl(card.code)}
        />
        <Title
          title={`${card.name} (${card.code})`}
          sub={[card.alliance ?? "No alliance", card.country]
            .filter(Boolean)
            .join(" · ")}
        />
        {card.summary ? (
          <ThemedText type="small" style={{ lineHeight: 20 }}>
            {card.summary}
          </ThemedText>
        ) : null}
        <Facts
          rows={[
            card.loyalty ? ["Rewards program", card.loyalty] : null,
            card.hubs.length ? ["Hubs", card.hubs.join(" · ")] : null,
          ]}
        />
        <ThemedText type="small" themeColor="textSecondary">
          The full page has its cabins, lounges, bags and how to earn and use
          its miles.
        </ThemedText>
      </>
    );
  }
  if (card.kind === "brand") {
    return (
      <>
        <Banner colors={["#3a2b4a", "#8a5a9a"]} icon="🏨" />
        <Title
          title={card.name}
          sub={card.loyalty ? `Rewards: ${card.loyalty}` : "No points program"}
        />
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          {card.summary}
        </ThemedText>
        {card.brands.length ? <Chips items={card.brands} max={8} /> : null}
      </>
    );
  }
  if (card.kind === "rewards") {
    return (
      <>
        <ProgramBanner id={card.id} colors={["#6b4e10", "#c8962a"]} />
        <Title title={card.name} sub={`By ${card.by} · earns ${card.unit}`} />
        <RewardsStats kind="program" id={card.id} />
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          {card.summary}
        </ThemedText>
        {card.uses.length ? (
          <View style={{ gap: 6 }}>
            <ThemedText type="smallBold">Good ways to use it</ThemedText>
            {card.uses.map((u) => (
              <ThemedText key={u} type="small" style={{ lineHeight: 20 }}>
                • {u}
              </ThemedText>
            ))}
          </View>
        ) : null}
      </>
    );
  }
  if (card.kind === "card") {
    return (
      <>
        {cardById(card.id) ? (
          <CardArtBanner id={card.id} />
        ) : (
          <Banner colors={["#1d2b3a", "#4a6a8a"]} icon="💳" />
        )}
        <Title
          title={card.name}
          sub={[card.fee, card.programName].filter(Boolean).join(" · ")}
        />
        <RewardsStats kind="card" id={card.id} />
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          Best for{" "}
          {card.bestFor.charAt(0).toLowerCase() + card.bestFor.slice(1)}
        </ThemedText>
        {card.offer ? (
          <ThemedText type="smallBold" style={{ lineHeight: 20 }}>
            Welcome offer: {card.offer}
          </ThemedText>
        ) : null}
        {card.pros.map((p) => (
          <ThemedText key={p} type="small" style={{ lineHeight: 20 }}>
            + {p}
          </ThemedText>
        ))}
        {card.cons.map((c) => (
          <ThemedText
            key={c}
            type="small"
            themeColor="textSecondary"
            style={{ lineHeight: 20 }}
          >
            − {c}
          </ThemedText>
        ))}
        <ThemedText type="small" themeColor="textSecondary">
          General information, not financial advice. Terms change, so check the
          issuer&apos;s page before you apply.
        </ThemedText>
      </>
    );
  }
  if (card.kind === "howto") {
    return (
      <>
        <Banner
          colors={["#0f4a44", "#0E9F8B"]}
          icon={
            card.photo
              ? ""
              : card.path.startsWith("/how-to/currency")
                ? "💱"
                : "💡"
          }
          image={card.photo}
        />
        <Title
          title={card.title}
          sub={
            card.path.startsWith("/news/")
              ? "Travel news · with sources"
              : card.travel
                ? "Travel how-to · checked against official sources"
                : card.path.startsWith("/how-to")
                  ? "Travel how-to"
                  : "Rewards"
          }
        />
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          {card.blurb}
        </ThemedText>
        {card.sections?.length ? (
          <View style={{ gap: 6 }}>
            <ThemedText type="smallBold">In this article</ThemedText>
            {card.sections.map((s) => (
              <ThemedText
                key={s}
                type="small"
                themeColor="textSecondary"
                style={{ lineHeight: 20 }}
              >
                · {s}
              </ThemedText>
            ))}
          </View>
        ) : null}
      </>
    );
  }
  if (card.kind === "airport") {
    return (
      <>
        <Banner colors={["#20304a", "#3b6fa8"]} icon="✈️" />
        <Title title={`${card.name} (${card.code})`} sub={card.place} />
        {card.toTown ? (
          <ThemedText type="small" style={{ lineHeight: 20 }}>
            {card.toTown}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          The full page has terminals, lounges, getting into town, parking and
          airport hotels.
        </ThemedText>
      </>
    );
  }
  if (card.kind === "route") return <RouteLook card={card} big={big} />;
  if (card.kind === "event") {
    return (
      <>
        <Banner colors={["#5a2a6b", "#d0603a"]} icon="🎉" image={card.photo} />
        <Title title={card.name} sub={`${card.eventKind} · ${card.place}`} />
        <Facts
          rows={[
            ["Next dates", card.dates],
            card.cost
              ? [
                  "Cost",
                  card.cost === "free"
                    ? "Free"
                    : card.cost === "mixed"
                      ? "Free and paid parts"
                      : "Paid",
                ]
              : null,
          ]}
        />
        <ThemedText type="small" style={{ lineHeight: 20 }}>
          {card.summary}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          The full page has the next few years&apos; dates, the official site
          and our sources.
        </ThemedText>
      </>
    );
  }
  return (
    <>
      <View style={styles.photo}>
        <Photo
          id={`exp:${card.url}`}
          icon="🎟️"
          height={200}
          alt={card.title}
          standIn={standInFor("activity", "tour", card.title)}
          now
        />
      </View>
      <Title title={card.title} sub={`${card.label} · by ${card.provider}`} />
      <ThemedText type="small" themeColor="textSecondary">
        Tickets are sold by {card.provider}. Prices, times and what&apos;s
        included are on their page.
      </ThemedText>
    </>
  );
}

function Actions({
  card,
  onOpenFull,
  onClose,
}: {
  card: LookCard;
  onOpenFull?: () => void;
  onClose: () => void;
}) {
  const user = useStore(selectCurrentUser);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  let copy: (() => void) | null = null;
  let add: (() => void) | null = null;
  let save: ReactNode = null;
  let main: ReactNode = null;
  if (card.kind === "city") {
    const thing = {
      kind: "city" as const,
      key: card.key,
      name: card.name,
      location: card.country,
      photoUrl: card.photo,
    };
    add = () => pickTripFor(thing);
    save = <HeartButton thing={thing} look="text" withLabel />;
  } else if (card.kind === "trip") {
    add = () =>
      pickTripFor({
        kind: "trip",
        key: card.id,
        name: card.title,
        location: card.destination,
        photoUrl: card.cover,
      });
    // Same as Copy on Discover trip cards: a private copy of the whole trip (copy_trip checks plan caps).
    copy = async () => {
      if (!user)
        return askToJoin({
          reason: "copy",
          name: card.title,
          persist: { kind: "copy-trip", tripId: card.id },
        });
      setCopying(true);
      setError(null);
      try {
        const id = await copyTrip(card.id);
        onClose();
        router.push(`/trips/${id}`);
      } catch (e) {
        if (e instanceof PlanLimitError) {
          onClose();
          router.push("/pricing?show=trips");
        } else setError((e as Error).message);
      } finally {
        setCopying(false);
      }
    };
  } else if (card.kind === "guide") {
    const key = guideHeartKey(card.cityKey, card.areaKey);
    add = () =>
      pickTripFor({
        kind: "guide",
        key,
        name: card.title,
        location: card.cityKey,
      });
    save = (
      <HeartButton
        thing={{ kind: "guide", key, name: card.title, location: card.cityKey }}
        look="text"
        withLabel
      />
    );
  } else if (
    card.kind === "list" ||
    card.kind === "day" ||
    card.kind === "area"
  ) {
    const key =
      card.kind === "list"
        ? card.id
        : card.kind === "day"
          ? dayHeartKey(card.cityKey, card.dayId)
          : areaHeartKey(card.cityKey, card.areaKey);
    const name = card.kind === "area" ? card.name : card.title;
    add = () =>
      pickTripFor({ kind: card.kind, key, name, location: card.cityKey });
    save = (
      <HeartButton
        thing={{ kind: card.kind, key, name, location: card.cityKey }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === "place") {
    const place = {
      title: card.name,
      category: card.category as "stay" | "activity",
      subtype: card.subtype ?? "other",
      location: card.location ?? card.cityKey,
      photoUrl: card.photo,
    };
    add = () =>
      openTripPicker({
        name: card.name,
        where: place.location,
        items: [asItem(place)],
      });
    save = (
      <HeartButton
        thing={{
          kind: "place",
          key: `${card.cityKey}/${card.slug}`,
          name: card.name,
          category: place.category,
          subtype: place.subtype,
          location: place.location,
          photoUrl: card.photo,
        }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === "lounge") {
    const lounge = loungeById(card.id);
    if (lounge) {
      add = () =>
        openTripPicker({
          name: lounge.name,
          items: [
            {
              category: "other",
              subtype: "lounge",
              title: lounge.name,
              day: null,
              time: null,
              details: { location: `${lounge.airport}, ${lounge.terminal}`, loungeId: lounge.id, photoUrl: card.photo },
            },
          ],
        });
      save = (
        <HeartButton
          thing={{ kind: "lounge", key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: card.photo }}
          look="text"
          withLabel
        />
      );
    }
  } else if (card.kind === "event") {
    const place = {
      title: card.name,
      category: "activity" as const,
      subtype: "other",
      location: card.location ?? card.place,
      photoUrl: card.photo,
    };
    add = () =>
      openTripPicker({
        name: card.name,
        where: place.location,
        items: [asItem(place)],
      });
    save = (
      <HeartButton
        thing={{
          kind: "event",
          key: card.id,
          name: card.name,
          location: place.location,
          photoUrl: card.photo,
        }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === "route") {
    // + keeps the route with a trip (Resources tab); Plan this route opens the builder with the typical nights.
    const name = routeName(card.names);
    const plan = card.names.map((n, i) => ({
      key: card.stops?.[i] ?? n.toLowerCase(),
      name: n,
      country: card.countries?.[i] || undefined,
      nights: card.nights[i] || 2,
    }));
    add = () =>
      pickTripFor({
        kind: "route",
        key: card.slug,
        name,
        location: [...new Set((card.countries ?? []).filter(Boolean))].join(", "),
      });
    main = (
      <Button
        label="🧭 Plan this route"
        onPress={() => {
          onClose();
          router.push(buildHref(plan) as Href);
        }}
      />
    );
    save = (
      <HeartButton
        thing={{
          kind: "route",
          key: card.slug,
          name,
          location: [...new Set((card.countries ?? []).filter(Boolean))].join(
            ", ",
          ),
        }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === "expgroup") {
    main = <ExpBook card={card} />;
    add = () =>
      openTripPicker({
        name: card.name,
        where: card.cityName,
        items: [
          asItem({
            title: card.name,
            category: "activity",
            subtype: "tour",
            location: card.cityName,
          }),
        ],
      });
    save = (
      <HeartButton
        thing={{
          kind: "experience",
          key: experienceHeartKey(card.cityKey, card.key),
          name: card.name,
          location: card.cityName,
        }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === "experience") {
    main = (
      <Button label="Get tickets ↗" onPress={() => openPartner(card.url)} />
    );
    add = () =>
      openTripPicker({
        name: card.title,
        where: card.city,
        items: [
          asItem({
            title: card.title,
            category: "activity",
            subtype: "tour",
            location: card.city,
          }),
        ],
      });
  }
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.actions}>
        {main}
        {add ? (
          <Button
            label="Add to trip"
            icon="+"
            variant={main || card.kind === "place" ? "secondary" : "primary"}
            onPress={add}
          />
        ) : null}
        {copy ? (
          <Button
            label={copying ? "Copying…" : "Copy trip"}
            icon="⧉"
            variant="secondary"
            disabled={copying}
            onPress={copy}
            accessibilityLabel="Copy this trip as your own"
          />
        ) : null}
        {onOpenFull ? (
          <Button
            label="View details"
            variant={add ? "tertiary" : "primary"}
            onPress={onOpenFull}
            style={{ alignSelf: "center", marginLeft: Spacing.two }}
          />
        ) : null}
        {save ? <View style={{ marginLeft: "auto" }}>{save}</View> : null}
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: "#B42318" }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Book on Tiqets when there's one way to book it (several are listed in the look itself). */
function ExpBook({ card }: { card: ExpLookCard }) {
  const { group } = useExpGroup(card);
  const offers = group?.offers ?? [];
  if (offers.length !== 1) return null;
  return (
    <Button
      label="Book on Tiqets ↗"
      onPress={() => openPartner(offers[0].url, "city")}
    />
  );
}

function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Banner({
  colors,
  icon,
  image,
  logo,
}: {
  colors: [string, string];
  icon: string;
  image?: string;
  logo?: string;
}) {
  return (
    <View style={[styles.photo, { height: image ? 160 : 110 }]}>
      {image ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : (
        <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
      )}
      {logo ? (
        <View style={styles.logoBox}>
          <Image
            source={{ uri: logo }}
            style={{ width: 54, height: 54 }}
            contentFit="contain"
          />
        </View>
      ) : icon ? (
        <ThemedText style={{ fontSize: 34, lineHeight: 40 }}>{icon}</ThemedText>
      ) : null}
    </View>
  );
}

function Facts({ rows }: { rows: ([string, string] | null)[] }) {
  const theme = useTheme();
  const shown = rows.filter((r): r is [string, string] => !!r);
  if (!shown.length) return null;
  return (
    <View style={[styles.facts, { borderColor: theme.backgroundSelected }]}>
      {shown.map(([label, value]) => (
        <View key={label} style={{ gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary">
            {label}
          </ThemedText>
          <ThemedText type="small">{value}</ThemedText>
        </View>
      ))}
    </View>
  );
}

function Chips({ items, max = 5 }: { items: string[]; max?: number }) {
  const theme = useTheme();
  return (
    <View style={styles.chips}>
      {items.slice(0, max).map((s) => (
        <View
          key={s}
          style={[styles.chip, { backgroundColor: theme.backgroundElement }]}
        >
          <ThemedText type="small">{s}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const shadow = {
  shadowColor: "#000",
  shadowOpacity: 0.18,
  shadowRadius: 30,
  shadowOffset: { width: -6, height: 0 },
  elevation: 12,
};

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  side: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: SIDE_W,
    maxWidth: "100%",
    borderLeftWidth: StyleSheet.hairlineWidth,
    ...shadow,
  },
  phoneWrap: { flex: 1, justifyContent: "flex-end" },
  bigWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.four,
  },
  popup: {
    width: 880,
    maxWidth: "100%",
    height: "90%",
    maxHeight: 980,
    borderRadius: 20,
    overflow: "hidden",
    ...shadow,
  },
  bigInner: { width: "100%", maxWidth: 760, alignSelf: "center" },
  sheet: {
    height: "88%",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
    ...shadow,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headKicker: {
    flex: 1,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontSize: 12,
  },
  back: {
    flexShrink: 1,
    minWidth: 0,
    marginRight: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    height: 30,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 15,
    borderWidth: 1,
  },
  nav: { flexDirection: "row", alignItems: "center", gap: 4 },
  navButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  foot: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: Spacing.two,
  },
  photo: {
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  facts: { gap: Spacing.two, paddingTop: Spacing.two, borderTopWidth: 1 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
});

import { Image } from '@/components/image';
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { addItem, createTrip, PlanLimitError } from '@/lib/api';
import { useTheme } from '@/hooks/use-theme';
import { adminCover, curatedCover, useCityCover } from '@/lib/city-photos';
import { cityKeyOf, type City } from '@/lib/discover';
import { useStockPhoto } from '@/lib/stock-photos';
import { usePlacePhoto } from '@/lib/place-photos';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import type { Heartable } from '@/lib/hearts';
import type { TripSaveable } from '@/lib/trip-resources';
import { askToJoin } from '@/lib/join-prompt';

import { CardStats } from './card-stats';
import { useThingStats } from './heart-button';
import { Photo, standInFor } from './place-card';
import { AddToTripButton } from './save-to-trip';
import { useLookPress } from './look-group';
import type { LookCard } from './ask-quick-look';
import { ThemedText } from './themed-text';

/**
 * A deal: the photo with only a heart on it, then the name and price, where, and the facts (lines of
 * text, or icon rows), all below the photo so they're readable on any picture. The actions are real
 * buttons: the booking link filled in our colour, the rest outlined, so the next step is easy to spot.
 * The photo is the city's cover (an admin's pick, our landmark pick, then its Wikipedia photo), else a
 * looked-up photo, else a stock photo of the city, so cards don't fall back to emoji tiles.
 */
export function DealCard({
  id,
  photoOf,
  photoFallback,
  place,
  icon = '✈️',
  kicker,
  title,
  titleMark,
  price,
  priceNote,
  off = 0,
  badge,
  facts,
  rows,
  photoHeight = 190,
  logo,
  extra,
  photoBadges,
  spreadActions,
  book,
  tripTitle,
  items,
  save,
  heart,
  href,
  look,
  more,
}: {
  id: string;
  /** What to find a photo of, e.g. "Lisbon" or "Park Hyatt Tokyo". */
  photoOf: string;
  /** A second place to try when the first has no photo, e.g. the hotel's city. */
  photoFallback?: string;
  /**
   * The place itself, when the card is about one (a hotel): its photo then comes the same way as on its
   * place page (an admin's pick, else Google's, else a strictly matched free one), and photoOf is unused.
   */
  place?: PhotoSubject;
  icon?: string;
  kicker: string;
  title: string;
  /** A small mark right after the name, e.g. the hotel's "you earn points here" check. */
  titleMark?: React.ReactNode;
  /** Left out when there's no real price to show. */
  price?: string;
  priceNote?: string;
  off?: number;
  badge?: string;
  /** One line each; nothing is cut short, so keep them brief. */
  facts?: string | (string | undefined)[];
  /** Icon rows in place of facts (flight deals). */
  rows?: React.ReactNode;
  /** Photo height; 190 unless given. */
  photoHeight?: number;
  /** A small logo at the start of the first facts line, e.g. the airline's. */
  logo?: string;
  extra?: React.ReactNode;
  /**
   * Booking link on the left, Plan this trip on the right, so the bottom of the card is balanced.
   * On by default whenever there are two buttons (See flights / See prices + Plan this trip).
   */
  spreadActions?: boolean;
  /** Small pills on the bottom-left of the photo, e.g. "2 seats left" and a value badge. */
  photoBadges?: React.ReactNode;
  /** The booking link, shown first among the quiet actions: "See flights", "See prices". */
  book?: { label: string; onPress: () => void };
  tripTitle: string;
  items: NewItem[];
  /**
   * Save to a trip instead of Add to a trip: keeps the thing with a trip's saved resources rather than
   * putting it on its days (flight fares, whose prices change).
   */
  save?: TripSaveable;
  /** What the save keeps, e.g. the hotel: shown as the card's icon row (votes, saves, trips) unless `rows` is given. */
  heart?: Heartable;
  /** The thing's own page (e.g. the hotel's place page): the photo and name open it. */
  href?: Href;
  /** Inside a LookGroup, the photo and name open this quick look instead of `href`. */
  look?: LookCard;
  /** A quiet link after the actions, e.g. "More hotels in Lisbon". */
  more?: { href: Href; label: string };
}) {
  const first = usePlacePhoto(place ? '' : photoOf);
  const second = usePlacePhoto(place ? '' : (photoFallback ?? ''));
  const own = usePlacePhotoFor(place);
  // A city's own cover (an admin's pick or our hand-picked landmark) beats a looked-up photo, so San Francisco shows the Golden Gate.
  const cityKey = place ? '' : photoOf.trim().toLowerCase();
  const cover = cityKey ? (adminCover(cityKey) ?? curatedCover(cityKey)) : null;
  // Then the city's own cover as City pages show it (its Wikipedia photo), for cities we have no pick for.
  const cityName = photoOf.split(',')[0].trim();
  const key = !place && !cover ? cityKeyOf(photoFallback ?? photoOf) : '';
  const city = key ? ({ key, name: cityName, trips: [], places: [], ideas: [], experiences: [], dayTrips: [], stays: [], nights: [] } as unknown as City) : null;
  const cityCover = useCityCover(city);
  const found = (place ? own : (cover?.url ?? cityCover?.url ?? first ?? (photoFallback ? second : null))) ?? null;
  // Last, a stock photo of the city (only looked up when nothing else turned up).
  const stock = useStockPhoto(!place && !found && cityName ? `${cityName} city` : null);
  const photoUrl = typeof found === 'string' ? found : (found?.url ?? stock?.url);
  const { busy, error, plan } = usePlanTrip(tripTitle, items);
  // Inside a LookGroup the photo and the name open the quick look instead of the page.
  const press = useLookPress(href ? look : null);

  return (
    <View style={styles.card}>
      <View>
        <Linked href={href} press={press}>
          <View>
            <Photo id={id} url={photoUrl} icon={icon} height={photoHeight} alt={title} standIn={place ? standInFor(place.category, place.subtype, place.title) : undefined} />
            {off >= 10 ? <OffBadge off={off} /> : null}
            {photoBadges ? (
              <View style={styles.photoBadges} pointerEvents="none">
                {photoBadges}
              </View>
            ) : null}
          </View>
        </Linked>
        {/* "Save to a trip" keeps a fare with the trip's saved things; "Add to a trip" puts items on it. */}
        {save ? <AddToTripButton thing={save} /> : <AddToTripButton items={items} newTripTitle={tripTitle} />}
      </View>
      <View style={{ gap: 2 }}>
        {/* Name and price share the top line; where and "round trip" the next. */}
        <View style={styles.row}>
          <View style={styles.titleWrap}>
            <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>
              {press ? <ThemedText type="smallBold" style={{ fontSize: 16 }} onPress={press}>{title}</ThemedText> : href ? <Link href={href}>{title}</Link> : title}
            </ThemedText>
            {titleMark}
          </View>
          {price ? (
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {price}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {[kicker, badge].filter(Boolean).join(' · ')}
          </ThemedText>
          {price && priceNote ? (
            // One line under the price; the route beside it gives way with "…" on narrow cards.
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 0, maxWidth: '60%' }}>
              {priceNote}
            </ThemedText>
          ) : null}
        </View>
        {rows ??
          (heart ? (
            more ? (
              // The "Lisbon hotels" link sits at the end of the icon row, right above Plan this trip.
              <View style={styles.statsRow}>
                <HeartStats heart={heart} />
                <MoreLink more={more} />
              </View>
            ) : (
              <HeartStats heart={heart} />
            )
          ) : null)}
        {(Array.isArray(facts) ? facts : [facts]).filter(Boolean).map((line, i) => (
          <View key={i} style={styles.facts}>
            {logo && i === 0 ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors /> : null}
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              {line}
            </ThemedText>
          </View>
        ))}
        {extra}
      </View>
      <View style={[styles.actions, (spreadActions ?? !!book) && { justifyContent: 'space-between' }]}>
        {book ? <ActionButton label={`${book.label} ↗`} onPress={book.onPress} primary role="link" /> : null}
        <ActionButton label={busy ? 'Making your trip…' : 'Plan this trip'} onPress={plan} disabled={busy} primary={!book} />
      </View>
      {more && !(heart && !rows) ? <MoreLink more={more} /> : null}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** A quiet link such as "Lisbon hotels →". */
function MoreLink({ more }: { more: { href: Href; label: string } }) {
  return (
    <Link href={more.href}>
      <ThemedText type="small" numberOfLines={1} style={{ color: Accent, fontWeight: '600' }}>
        {more.label} →
      </ThemedText>
    </Link>
  );
}

/**
 * The standard icon row for a card with a heart and no rows of its own: votes (shown at 0 for places),
 * saves, and trips that stayed there, so deal cards look like every other card. Never beside the buttons.
 */
function HeartStats({ heart }: { heart: Heartable }) {
  const stats = useThingStats(heart.kind, heart.key);
  return <CardStats stats={{ ...stats, trips: stats?.trips ?? 0 }} save={heart} />;
}

/** "Plan this trip": makes a new trip with these items and opens it (asks signed-out visitors to join first). */
export function usePlanTrip(tripTitle: string, items: NewItem[]) {
  const user = useStore(selectCurrentUser);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const makeTrip = async () => {
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip({ title: tripTitle, visibility: 'private', coverEmoji: '✈️' });
      for (const item of items) await addItem(trip.id, item);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing?show=trips');
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const plan = async () => {
    if (!user) return askToJoin({ reason: 'plan', resume: () => void makeTrip() });
    await makeTrip();
  };
  return { busy, error, plan };
}

/** A small pill button: filled in our colour for the main action, outlined for the rest. */
function ActionButton({ label, onPress, primary, disabled, role = 'button' }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean; role?: 'button' | 'link' }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.action,
        primary ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: hovered ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.background },
        { opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}>
      <ThemedText style={[styles.actionText, { color: primary ? '#ffffff' : theme.text }]} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Wraps its child in a link when there's somewhere to go. */
function Linked({ href, press, children }: { href?: Href; press: (() => void) | null; children: React.ReactNode }) {
  if (!href) return <>{children}</>;
  if (press) return <Pressable onPress={press}>{children}</Pressable>;
  return (
    <Link href={href} asChild>
      <Pressable>{children}</Pressable>
    </Link>
  );
}

/** A quiet grey note under the filters: where the deals come from. */
export function SampleNote({ what, children }: { what?: string; children?: React.ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {children ?? `Sample ${what} for now, to show how this will work. Live prices are coming.`}
    </ThemedText>
  );
}

/**
 * "-74%" in the photo's bottom right corner, greener the better the deal: deep green from half off,
 * our accent from 30%, a quiet dark glass below that.
 */
function OffBadge({ off }: { off: number }) {
  const bg = off >= 50 ? '#0A7D6D' : off >= 30 ? Accent : 'rgba(0,0,0,0.55)';
  return (
    <View style={[styles.off, { backgroundColor: bg }]} accessibilityLabel={`${off}% below the usual fare`}>
      <ThemedText style={styles.offText}>-{off}%</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 2 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, minWidth: 0 },
  off: { position: 'absolute', bottom: 12, right: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  photoBadges: { position: 'absolute', left: 12, bottom: 12, right: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  offText: { color: '#fff', fontSize: 13, lineHeight: 16, fontWeight: '700' },
  card: { gap: Spacing.two },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 16, height: 16, borderRadius: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, marginTop: 2 },
  action: { borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: 12, paddingVertical: 5 },
  actionText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
});

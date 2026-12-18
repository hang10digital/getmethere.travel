import { Image } from '@/components/image';
import { Link, router, useLocalSearchParams, usePathname, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import type { LinkSource } from '@/lib/affiliate';
import { hasAlternatives, planDay, type PlannedSlot } from '@/lib/day-planner';
import { cityKeyFromParam, citySlug, slug, gettingThere, timeLabel, type City, type Place, type SampleDay } from '@/lib/discover';
import type { LatLng } from '@/lib/geocode';
import { usePlaceCoords } from '@/lib/place-coords';
import { dayStop, type DayStop } from '@/lib/day-stops';
import { formatShortDistance, formatTime, usePrefsVersion } from '@/lib/prefs';
import { subtypeOf } from '@/lib/item-types';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';
import { usePlacePhotoLookup } from '@/lib/stored-place-photos';
import { pickFor } from '@/lib/plan-photo';
import { standInFor, useStandInPool } from '@/lib/stock-photos';

import { BookLinks } from './book-links-row';
import { cityHref, PlacePhoto, THING_PHOTO, placeHeart, placeHref, placeLink, placeLook, usePlaceNumbers } from './place-card';
import { LookLink } from './look-group';
import { CardStats } from './card-stats';
import { FeaturedBadge, useFeaturedView } from './featured';
import { LineIcon, type LineIconName } from './line-icon';
import { dayHeartKey, type Heartable } from '@/lib/hearts';
import { BackLink } from './hero-top';
import { AddToTripButton } from './save-to-trip';
import { below, heading, HeadingLevel, ThemedText, useHeadingLevel } from './themed-text';
import { usePageMeta } from '@/lib/page-meta';
import { Button, ErrorText } from './ui';

/** The city in the url, from the public trips that go there. */
export function useCity() {
  const { city: raw } = useLocalSearchParams<{ city: string }>();
  const { cities, loading, error } = useCityTrips(raw);
  const key = cityKeyFromParam(raw, cities);
  const city = cities.find((c) => c.key === key);
  useCanonicalCity(raw, city?.key);
  return { city, loading, error };
}

/** Swaps an old city link ("san%20diego") for the clean one ("san-diego") once we know the city. */
export function useCanonicalCity(raw: string | undefined, key: string | undefined) {
  const pathname = usePathname();
  useEffect(() => {
    if (!key || !raw) return;
    const clean = citySlug(key);
    if (raw === clean || safeDecode(raw) === safeDecode(clean)) return;
    const parts = pathname.split('/');
    if (parts[1] !== 'places' || !parts[2]) return;
    parts[2] = clean;
    const search = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '';
    router.replace(`${parts.join('/')}${search}` as Href);
  }, [raw, key, pathname]);
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** See & do, the city's sights and places to go (Eat & drink and Experiences have their own pages). */
export const thingsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/see-and-do` as const;
export const eatHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/eat-and-drink` as const;
export const experiencesHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/experiences` as const;
/** One experience's own page, e.g. /places/san-diego/experiences/surf-lesson. */
export const experienceHref = (c: Pick<City, 'key'>, groupKey: string) => `/places/${citySlug(c.key)}/experiences/${slug(groupKey)}` as const;
export const dayTripsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/day-trips` as const;
export const daysHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/days` as const;
export const staysHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/stays` as const;
export const listsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/lists` as const;
export const tripsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/trips` as const;
export const dayHref = (d: SampleDay) => `/places/${citySlug(d.cityKey)}/days/${encodeURIComponent(d.id)}` as const;

export function CityMissing({ loading, error }: { loading: boolean; error: string | null }) {
  return (
    <>
      <ErrorText message={error} />
      {error && Platform.OS === 'web' && typeof window !== 'undefined' ? (
        <Button label="Try again" variant="secondary" onPress={() => window.location.reload()} />
      ) : null}
      {!loading && !error && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle">Nothing here yet</ThemedText>
          <ThemedText themeColor="textSecondary">
            No public trips go here yet.{' '}
            <Link href="/world">
              <ThemedText style={{ color: Accent }}>Explore other cities</ThemedText>
            </Link>
          </ThemedText>
        </View>
      )}
    </>
  );
}

/** "← Sydney" plus the page title, for the pages inside a city. */
export function SubpageHead({ city, title, note, back }: { city: City; title: string; note?: string; back?: { label: string; href: Href } }) {
  // The page's own usePageMeta, when it has one, runs after this and wins.
  usePageMeta({ title: `${title} · ${city.name}`, description: note, type: 'website' });
  return (
    <View style={{ gap: Spacing.three }}>
      <BackLink parent={back ?? { label: city.name, href: cityHref(city) }} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title" style={styles.pageTitle} {...heading(1)}>
          {title}
        </ThemedText>
        {note ? <ThemedText themeColor="textSecondary">{note}</ThemedText> : null}
      </View>
    </View>
  );
}

/** A section of the city page, with an optional quiet "View all" link on the right. */
export function CitySection({
  title,
  note,
  more,
  action,
  level: given,
  children,
}: {
  title: string;
  /** Heading level; by default from where it sits (2 at the top of a page, 3 inside another section). */
  level?: 2 | 3 | 4;
  note?: string;
  more?: { href: Href; label: string };
  /** Something small at the right end of the title line (a search bubble). */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  // Phones: a smaller title, and the "See all" link never squeezed onto two lines.
  const phone = useWindowDimensions().width < 600;
  const depth = useHeadingLevel();
  const level = given ?? depth;
  return (
    <View style={{ gap: Spacing.three, marginTop: Spacing.two }} {...({ dataSet: { jump: title } } as object)}>
      <View style={{ gap: Spacing.one }}>
        <View style={styles.sectionHead}>
          <ThemedText type="subtitle" style={[styles.sectionTitle, phone && styles.sectionTitlePhone, { flexShrink: 1 }]} {...heading(level)}>
            {title}
          </ThemedText>
          {more ? (
            <Link href={more.href} style={{ flexShrink: 0 }}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {more.label} →
              </ThemedText>
            </Link>
          ) : null}
          {action ? <View style={{ flexShrink: 0, alignSelf: 'center' }}>{action}</View> : null}
        </View>
        {note ? <ThemedText themeColor="textSecondary">{note}</ThemedText> : null}
      </View>
      <HeadingLevel level={below(level)}>{children}</HeadingLevel>
    </View>
  );
}

/** "How people plan it": a few numbers, then a typical day the reader can reshuffle. */
/**
 * One fact in "How people plan it": a value, what it means, and a small detail under it so every tile
 * says something more: bars (with their labels and which to colour), a two-part split, or a short line.
 */
export type PlanStat = {
  value: string;
  label: string;
  bars?: { counts: number[]; labels: string[]; on: (i: number) => boolean; name: string };
  split?: { label: string; n: number }[];
  note?: string;
  href?: Href;
};

/**
 * The city's key facts as a quiet strip (hairline dividers, no tiles or emoji), with when people go as
 * a 12-month bar chart from real trips, then a typical day.
 */
export function HowPeoplePlan({ city, stats }: { /** Left out on country pages: no typical day. */ city?: City; stats: PlanStat[] }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  return (
    <View style={{ gap: Spacing.four }}>
      {stats.length > 0 && (
        <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
          {stats.map((s, i) => {
            const body = (
              <View
                style={[
                  styles.stat,
                  narrow ? styles.statNarrow : null,
                  i > 0 && !narrow ? { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected } : null,
                  narrow && i > 1 ? { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected } : null,
                ]}>
                <ThemedText style={styles.statLabel} themeColor="textSecondary">
                  {s.label}
                </ThemedText>
                <ThemedText style={[styles.statValue, narrow && { fontSize: 19, lineHeight: 24 }]} numberOfLines={narrow ? 2 : 1}>
                  {s.value}
                </ThemedText>
                {s.bars ? <Bars {...s.bars} /> : null}
                {s.split ? <Split parts={s.split} /> : null}
                {s.note ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={styles.statNote}>
                    {s.note}
                  </ThemedText>
                ) : null}
              </View>
            );
            return s.href ? (
              <Link key={s.label} href={s.href} asChild>
                <Pressable style={narrow ? styles.statCellNarrow : styles.statCell}>{body}</Pressable>
              </Link>
            ) : (
              <View key={s.label} style={narrow ? styles.statCellNarrow : styles.statCell}>
                {body}
              </View>
            );
          })}
        </View>
      )}
      {city ? <TypicalDay city={city} /> : null}
    </View>
  );
}

export const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Small bars with a letter or number under each; the ones that matter in the accent colour. */
function Bars({ counts, labels, on, name }: { counts: number[]; labels: string[]; on: (i: number) => boolean; name: string }) {
  const theme = useTheme();
  const max = Math.max(1, ...counts);
  return (
    <View style={{ gap: 2, marginTop: 4 }} accessibilityLabel={name}>
      <View style={styles.bars}>
        {counts.map((n, i) => (
          <View key={i} style={styles.barSlot}>
            <View style={{ height: Math.max(2, Math.round((n / max) * 22)), borderRadius: 2, backgroundColor: n && on(i) ? Accent : theme.backgroundSelected }} />
          </View>
        ))}
      </View>
      <View style={styles.bars}>
        {labels.map((l, i) => (
          <ThemedText key={i} style={styles.barLetter} themeColor="textSecondary">
            {l}
          </ThemedText>
        ))}
      </View>
    </View>
  );
}

/** Shades of the accent for a split bar's parts, strongest first; the last part is left plain. */
const SPLIT_SHADES = [Accent, '#7FCFC3'];

/**
 * A thin bar split into parts ("34 eat & drink · 56 see & do · 15 experiences"), with each part named
 * under it beside a small dot of its colour.
 */
function Split({ parts }: { parts: { label: string; n: number }[] }) {
  const theme = useTheme();
  const total = Math.max(1, parts.reduce((a, p) => a + p.n, 0));
  const shade = (i: number) => (i < parts.length - 1 ? SPLIT_SHADES[i] ?? theme.textSecondary : theme.backgroundSelected);
  return (
    <View style={{ gap: 6, marginTop: 6 }}>
      <View style={[styles.split, { gap: 2 }]}>
        {parts.map((p, i) => (
          <View key={p.label} style={{ flex: p.n / total, backgroundColor: shade(i) }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two + 2, rowGap: 2 }}>
        {parts.map((p, i) => (
          <View key={p.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: shade(i) }} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.statNote}>
              <ThemedText type="small" style={[styles.statNote, { fontWeight: '700' }]}>
                {p.n}
              </ThemedText>{' '}
              {p.label}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * A typical day: morning, afternoon, evening and a day out, picked to suit the time of day, to sit near
 * each other, and to match the reader's travel styles. "New ideas" draws another batch.
 */
export function TypicalDay({ city }: { city: City }) {
  const theme = useTheme();
  usePrefsVersion();
  const user = useStore(selectCurrentUser);
  const styles_ = user?.travelStyles ?? NO_STYLES;
  const [batch, setBatch] = useState<{ seed: number; avoid: string[] }>({ seed: 0, avoid: [] });
  // Look up where the most likely picks are, so later batches can keep the day in one part of town.
  const candidates = useMemo(() => city.places.slice(0, 14).map((p) => ({ key: p.key, name: p.title, town: p.location })), [city]);
  const found = usePlaceCoords(candidates);
  // Only use coordinates known when this batch was drawn, so the cards don't reshuffle as lookups land.
  const known = () => {
    const out: Record<string, LatLng | null> = {};
    for (const [k, v] of Object.entries(found)) if (v !== undefined) out[k] = v?.at ?? null;
    return out;
  };
  const [where, setWhere] = useState<Record<string, LatLng | null>>(known);
  const slots = useMemo(
    () => planDay(city, { styles: styles_, seed: batch.seed, avoid: batch.avoid, where }),
    [city, styles_, batch, where],
  );
  if (!slots.length) return null;
  const refresh = () => {
    setWhere(known());
    setBatch((b) => ({ seed: b.seed + 1, avoid: slots.map((s) => s.place.key) }));
  };
  const note = styles_.length
    ? `Picked for you: ${styles_.slice(0, 3).join(', ')}${styles_.length > 3 ? ' and more' : ''}`
    : 'What travellers do here, at the time they do it';
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={{ gap: Spacing.one }}>
        <View style={styles.dayHead}>
          <ThemedText type="smallBold" style={{ flex: 1, minWidth: 0 }}>
            A typical day
          </ThemedText>
          {hasAlternatives(city) && (
            <Pressable
              onPress={refresh}
              accessibilityRole="button"
              accessibilityLabel="Show a different day"
              style={({ pressed }) => [styles.refresh, { borderColor: theme.backgroundSelected }, pressed && { opacity: 0.6 }]}>
              <ThemedText type="small" style={{ fontWeight: '600' }}>
                ↻ New ideas
              </ThemedText>
            </Pressable>
          )}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {note}
          {!styles_.length && user ? (
            <>
              {' · '}
              <Link href="/settings/profile">
                <ThemedText type="small" style={{ color: Accent }}>
                  Add your travel styles
                </ThemedText>
              </Link>
            </>
          ) : null}
        </ThemedText>
      </View>
      <DayLine slots={slots} />
    </View>
  );
}

const NO_STYLES: string[] = [];

const SLOT_ICON: Record<PlannedSlot['when'], LineIconName> = { Morning: 'sunrise', Afternoon: 'sun', Evening: 'moon', 'Day out': 'pin' };

/**
 * The day as one quiet line: morning, afternoon and evening along a thin timeline, each a small photo,
 * its name and why it fits; then "Or a day out" set a little apart. Wide screens read it left to right,
 * phones top to bottom.
 */
function DayLine({ slots }: { slots: PlannedSlot[] }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const day = slots.filter((s) => s.when !== 'Day out');
  const out = slots.find((s) => s.when === 'Day out');
  return (
    <View style={[styles.dayLine, narrow ? { flexDirection: 'column', gap: Spacing.three } : null]}>
      <View style={[styles.dayStops, narrow ? { flexDirection: 'column', gap: Spacing.three, flexBasis: 'auto' } : null]}>
        {!narrow && day.length > 1 ? <View style={[styles.rail, { backgroundColor: theme.backgroundSelected }]} /> : null}
        {day.map((s) => (
          <DayStopItem key={s.when} slot={s} narrow={narrow} />
        ))}
      </View>
      {out ? (
        <View
          style={[
            styles.dayOut,
            narrow ? { flexBasis: 'auto' } : null,
            narrow
              ? { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected, paddingTop: Spacing.three }
              : { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected, paddingLeft: Spacing.four },
          ]}>
          <DayStopItem slot={out} narrow={narrow} />
        </View>
      ) : null}
    </View>
  );
}

function DayStopItem({ slot: s, narrow }: { slot: PlannedSlot; narrow?: boolean }) {
  const theme = useTheme();
  const when = s.when === 'Day out' ? 'Or a day out' : `${s.when} · ${formatTime(s.time)}`;
  const near = s.km !== undefined && s.km < 3 ? (s.km < 1 ? 'A short walk from the last stop' : `${formatShortDistance(s.km)} from the last stop`) : undefined;
  const reason = near ?? s.why[0] ?? (s.place.dayTrip ? s.place.location : undefined);
  return (
    // The column is sized on a plain View: the link's own element doesn't take flex styles.
    <View style={[styles.dayStop, narrow && { flexBasis: 'auto' }]}>
      <Link href={placeHref(s.place)} asChild>
      <Pressable style={{ gap: Spacing.two, minWidth: 0 }}>
        <View style={[styles.dayWhen, { backgroundColor: theme.background }]}>
          <View style={[styles.dayDot, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <LineIcon name={SLOT_ICON[s.when]} color={theme.textSecondary} size={13} />
          </View>
          <ThemedText style={styles.slotWhen} themeColor="textSecondary">
            {when}
          </ThemedText>
        </View>
        <View style={styles.dayBody}>
          <View style={styles.dayThumb}>
            <PlacePhoto place={s.place} id={s.place.key} height={64} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="smallBold" numberOfLines={2} style={{ fontSize: 15, lineHeight: 20 }}>
              {s.place.title}
            </ThemedText>
            {reason ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={{ fontSize: 13, lineHeight: 17 }}>
                {reason}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </Pressable>
      </Link>
    </View>
  );
}

/** A thing to do with more to go on: photo, how often it's planned, the best tip, and save. */
export function PlaceRow({ place, extra }: { place: Place; extra?: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const tip = place.tips[0];
  const numbers = usePlaceNumbers(place);
  const how = place.dayTrip ? gettingThere(place) : [];
  const meta = [
    subtypeOf(place.category, place.subtype).label,
    place.dayTrip ? place.location : undefined,
    timeLabel(place.timeOfDay),
    extra,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <View style={narrow ? styles.rowPhotoFull : styles.rowPhoto}>
        <Link href={placeHref(place)} asChild>
          <Pressable>
            <PlacePhoto place={place} id={place.key} height={narrow ? 180 : 128} />
          </Pressable>
        </Link>
        <AddToTripButton place={place} />
      </View>
      <View style={styles.rowBody}>
        <Link href={placeHref(place)}>
          <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
            {place.title}
          </ThemedText>
        </Link>
        <ThemedText type="small" themeColor="textSecondary">
          {meta}
        </ThemedText>
        <CardStats stats={numbers} save={placeHeart(place)} />
        {how.length > 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Getting there: {how.join(', ').toLowerCase()}
          </ThemedText>
        )}
        {tip ? (
          <ThemedText type="small" numberOfLines={2}>
            “{tip.text}”
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/**
 * A compact card for the "View all" grids: photo with the name over it and a heart, one line of numbers,
 * the best tip, and Add to trip. `kicker` sits above the name (e.g. "Museum"), `extra` under the numbers.
 */
export function ThingCard({
  place,
  kicker,
  meta,
  extra,
  highlight,
  onHover,
  book,
  cost,
  photoHeight = THING_PHOTO,
  featured,
}: {
  place: Place;
  kicker?: string;
  meta?: string;
  extra?: React.ReactNode;
  highlight?: boolean;
  onHover?: (on: boolean) => void;
  /** A quiet booking link beside Add to trip, e.g. "See prices". */
  book?: { label: string; url: string; source: LinkSource };
  /** What it costs, e.g. "Free" or "$$" (src/lib/thing-filters.ts). */
  cost?: string;
  /** Photo height; every three-column card uses THING_PHOTO. */
  photoHeight?: number;
  /** A paid Featured slot (featured.tsx): the same card with a badge on the photo. */
  featured?: boolean;
}) {
  const numbers = usePlaceNumbers(place);
  const tip = place.tips[0];
  const onFeaturedTap = useFeaturedView(place, featured);
  return (
    <View
      style={[styles.thing, highlight && { transform: [{ translateY: -2 }] }]}
      {...({ onMouseEnter: () => onHover?.(true), onMouseLeave: () => onHover?.(false) } as object)}>
      <LookLink href={placeLink(place)} look={placeLook(place)}>
        <Pressable onPress={onFeaturedTap}>
          <View style={highlight ? { borderRadius: 18, boxShadow: `0 0 0 3px ${Accent}` } as object : undefined}>
            <PlacePhoto place={place} id={place.key} height={photoHeight} />
          </View>
          {featured ? <FeaturedBadge placeKey={`${place.cityKey}/${place.key}`} /> : null}
          <View style={[styles.thingText, { height: photoHeight }]}>
            <ThemedText style={styles.thingTitle} numberOfLines={2}>
              {place.title}
            </ThemedText>
          </View>
        </Pressable>
      </LookLink>
      <AddToTripButton place={place} />
      {kicker || meta ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[kicker, meta].filter(Boolean).join(' · ')}
        </ThemedText>
      ) : null}
      <CardStats stats={numbers} time={place.timeOfDay} save={placeHeart(place)}>
        {cost ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, fontWeight: '600' }} accessibilityLabel={`Cost ${cost}`}>
            {cost}
          </ThemedText>
        ) : null}
      </CardStats>
      {extra}
      {tip ? (
        <ThemedText type="small" numberOfLines={2} style={{ fontStyle: 'italic' }}>
          “{tip.text}”
        </ThemedText>
      ) : null}
      {book ? (
        <View style={styles.thingActions}>
          <BookLinks links={[book]} source={book.source} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * A stop's photo, found by the place's own name (Petco Park, not "Padres game in Downtown"). An idea
 * with no place picked gets a quiet tile instead of somebody else's photo.
 */
export function StopThumb({
  stop,
  width,
  height,
  radius = 10,
  stockIdea,
}: {
  stop: DayStop;
  width?: number | `${number}%`;
  height: number;
  radius?: number;
  /** Give a loose plan (no place picked) a stock photo too, instead of the dashed "Your pick" box (card strips). */
  stockIdea?: boolean;
}) {
  const theme = useTheme();
  const { photo, settled } = usePlacePhotoLookup(stop.place);
  // A photo that won't load, or a lookup still going after a few seconds, counts as no photo.
  const [broken, setBroken] = useState<string | null>(null);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (settled) return;
    const t = setTimeout(() => setWaited(true), 5000);
    return () => clearTimeout(t);
  }, [settled]);
  const own = photo && photo.url !== broken ? photo : null;
  // No photo of the place itself: a stock photo of its kind, like plans on trips (consistency over accuracy).
  const wantStock = !own && (settled || waited || !!photo) && (!stop.idea || stockIdea);
  const kind = wantStock ? standInFor(stop.item.category, stop.item.subtype, stop.place?.title ?? stop.item.title) : undefined;
  const pool = useStandInPool(kind, !wantStock);
  const url = own?.url ?? (wantStock && pool.length ? pickFor(stop.item.id, pool).url : null);
  const box = { width, height, borderRadius: radius, flex: width === undefined ? 1 : undefined } as const;
  if (url)
    return (
      <Image
        source={{ uri: url }}
        style={[box, { backgroundColor: theme.backgroundElement }]}
        contentFit="cover"
        transition={200}
        onError={() => own && url === own.url && setBroken(url)}
      />
    );
  return (
    <View
      style={[
        box,
        { backgroundColor: theme.backgroundElement, alignItems: 'center', justifyContent: 'center' },
        stop.idea ? { borderWidth: 1, borderStyle: 'dashed', borderColor: theme.backgroundSelected, backgroundColor: 'transparent' } : null,
      ]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, textAlign: 'center', paddingHorizontal: 4 }} numberOfLines={2}>
        {stop.idea ? 'Your pick' : ''}
      </ThemedText>
    </View>
  );
}

/** A sample day as a card: a strip of its photos, its title, and whose day it was. */
export function DayPreview({ day, showCity }: { day: SampleDay; /** Name its city, for pages with days from everywhere. */ showCity?: boolean }) {
  const theme = useTheme();
  const owner = useStore(selectUser(day.trip.ownerId), day.trip.ownerId);
  const city = cityNameOf(day);
  const stops = day.items.map((i) => dayStop(i, city));
  // Up to three different places with photos to look up (not ideas, not the same place twice).
  const placed = stops.filter((s, n) => s.place && stops.findIndex((x) => x.placeKey === s.placeKey) === n).slice(0, 3);
  // A day of loose plans only still gets photos (stock ones), never a blank grey strip.
  const photos = placed.length ? placed : stops.slice(0, 3);
  return (
    <LookLink href={dayHref(day)} look={{ kind: 'day', cityKey: day.cityKey, dayId: day.id, title: day.title, stops: stops.map((s) => s.name), photo: dayHeart(day).photoUrl, month: monthName(day.day) }}>
      <Pressable style={StyleSheet.flatten([styles.dayCard, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.strip}>
          {photos.length ? (
            photos.map((s) => <StopThumb key={s.item.id} stop={s} height={120} radius={0} stockIdea />)
          ) : (
            <View style={[styles.stripPhoto, { backgroundColor: theme.backgroundElement }]} />
          )}
          <AddToTripButton thing={dayHeart(day)} />
        </View>
        <View style={{ gap: 2, padding: Spacing.three }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {day.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[showCity ? city.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '', `${day.items.length} stops`, formatDay(day.day), owner?.name.split(' ')[0]].filter(Boolean).join(' · ')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {stops.map((s) => s.name).join(' → ')}
          </ThemedText>
          <View style={{ marginTop: Spacing.one }}>
            <CardStats stats={undefined} save={dayHeart(day)} />
          </View>
        </View>
      </Pressable>
    </LookLink>
  );
}

const monthName = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleString('en', { month: 'long', timeZone: 'UTC' });

/** What a heart on a sample day keeps (key "<city key>|<day id>"). */
export const dayHeart = (day: SampleDay): Heartable => ({
  kind: 'day',
  key: dayHeartKey(day.cityKey, day.id),
  name: day.title,
  location: cityNameOf(day),
  photoUrl: day.photoUrl?.startsWith('https://') ? day.photoUrl : day.items.find((i) => i.details.photoUrl?.startsWith('https://'))?.details.photoUrl,
});

/** The city a sample day is in, by name, for reading its items' titles ("Tacos in Mission Hills"). */
const cityNameOf = (day: SampleDay) => day.trip.destination?.split(',')[0].trim() || day.cityKey;

export const cityStyles = StyleSheet.create({
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
});

const styles = StyleSheet.create({
  pageTitle: { fontSize: 34, lineHeight: 40 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  sectionTitlePhone: { fontSize: 21, lineHeight: 27 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  statCell: { flex: 1, minWidth: 0 },
  statCellNarrow: { width: '50%' },
  stat: { flex: 1, paddingVertical: Spacing.two + 4, paddingHorizontal: Spacing.three, gap: 2 },
  statNote: { fontSize: 12, lineHeight: 16 },
  split: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', maxWidth: 200 },
  statNarrow: { paddingHorizontal: Spacing.two },
  statLabel: { fontSize: 11, lineHeight: 14, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
  statValue: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.3 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, maxWidth: 160 },
  barSlot: { flex: 1, justifyContent: 'flex-end', height: 22 },
  barLetter: { flex: 1, fontSize: 9, lineHeight: 11, textAlign: 'center' },
  dayLine: { flexDirection: 'row', gap: Spacing.four, paddingTop: Spacing.two },
  dayStops: { flexGrow: 3, flexShrink: 1, flexBasis: 0, minWidth: 0, flexDirection: 'row', gap: Spacing.four },
  rail: { position: 'absolute', left: 12, right: 0, top: 12, height: StyleSheet.hairlineWidth },
  dayOut: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden' },
  dayStop: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden' },
  dayWhen: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', paddingRight: Spacing.two },
  dayDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dayBody: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minWidth: 0 },
  dayThumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', flexShrink: 0 },
  thing: { gap: 4 },
  thingActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: Spacing.four, rowGap: Spacing.one },
  thingText: { position: 'absolute', left: 0, right: 0, top: 0, height: 150, justifyContent: 'flex-end', padding: Spacing.two + 4 },
  thingTitle: { color: '#ffffff', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  refresh: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  slotWhen: { fontSize: 11, lineHeight: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, borderBottomWidth: 1, paddingBottom: Spacing.three },
  rowPhoto: { width: 180, flexGrow: 0 },
  rowPhotoFull: { width: '100%' },
  rowBody: { flex: 1, minWidth: 220, gap: Spacing.one },
  dayCard: { flex: 1, borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  strip: { flexDirection: 'row', height: 120, gap: 2 },
  stripPhoto: { flex: 1, height: 120 },
});

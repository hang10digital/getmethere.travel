import { Image } from '@/components/image';
import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadTrip } from '@/lib/api';
import type { CityArea } from '@/lib/areas';
import { AREA_SEEDS } from '@/lib/areas-data';
import { slug } from '@/lib/discover';
import { contentEdits, useContentVersion } from '@/lib/site-content';
import { useCityCover } from '@/lib/city-photos';
import { countryCover } from '@/lib/country-cover';
import { flag } from '@/lib/countries';
import { dayStop } from '@/lib/day-stops';
import { loadList, type ListItem } from '@/lib/lists';
import { selectItems, selectTrip, useStore } from '@/lib/store';
import { RESOURCE_KINDS, RESOURCE_LABEL, resourceHref, sampleDaySource, type SavedFare, type TripResource } from '@/lib/trip-resources';
import { flightSearchUrl, openPartner } from '@/lib/affiliate';
import { formatDay } from '@/lib/dates';
import { cityOf, money } from '@/lib/deals';
import { usePlacePhoto } from '@/lib/place-photos';
import { useLoad } from '@/hooks/use-load';
import { shortName } from '@/lib/profile';
import type { User } from '@/lib/types';

import { AreaPhoto } from './area-ui';
import { StopThumb } from './city-ui';
import { LineIcon } from './line-icon';
import { photoSubject } from './list-ui';
import { Photo, PlacePhoto } from './place-card';
import { ThemedText } from './themed-text';
import { TripCover } from './trip-cover';
import { HScroll } from '@/components/hscroll';

/** Section titles on the Resources tab, one per kind. */
const SECTION_TITLE: Record<TripResource['kind'], string> = {
  flight: 'Flight fares',
  trip: 'Other travellers\u2019 trips',
  guide: 'Travel guides',
  list: 'Guides',
  area: 'Neighbourhoods',
  day: 'Sample days',
  city: 'Cities',
  country: 'Countries',
  route: 'Routes',
};

/**
 * Saved for this trip: the guides, neighbourhoods, sample days, cities, fares and other trips the
 * people planning a trip keep with it, on its Resources tab: one row of small photo cards per kind.
 * Each opens in a sheet. Planners can take one off (×), and copy a sample day's stops onto a day.
 */
export function TripResources({
  resources,
  people,
  editable,
  copying,
  onCopyDay,
  onAddFlights,
  onRemove,
  onOpen,
}: {
  resources: TripResource[];
  people: User[];
  editable: boolean;
  /** The sample day being copied (its key), while its stops load. */
  copying?: string | null;
  onCopyDay: (r: TripResource) => void;
  /** A saved fare's flights onto the itinerary, on its dates. */
  onAddFlights: (r: TripResource) => void;
  onRemove: (r: TripResource) => void;
  /** Opens a saved guide, neighbourhood, city or day in a sheet on the trip page (no page change). */
  onOpen?: (r: TripResource) => void;
}) {
  const theme = useTheme();
  if (!resources.length) {
    return editable ? (
      <View style={[styles.empty, { borderColor: theme.backgroundSelected }]}>
        <LineIcon name="bookmark" color={theme.textSecondary} size={16} />
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          Keep guides, neighbourhoods, sample days, flight fares and other travellers&apos; trips with this trip: tap Save or + on one, then pick this trip. They land here; places and experiences go to Ideas.
        </ThemedText>
      </View>
    ) : (
      <ThemedText themeColor="textSecondary">Nothing saved for this trip yet.</ThemedText>
    );
  }

  // Flights first, then guides, neighbourhoods, days and cities; newest first within each.
  const sorted = [...resources].sort(
    (a, b) => RESOURCE_KINDS.indexOf(a.kind) - RESOURCE_KINDS.indexOf(b.kind) || b.createdAt.localeCompare(a.createdAt),
  );
  const nameOf = (id: string) => {
    const p = people.find((x) => x.id === id);
    return p ? shortName(p) : undefined;
  };

  const card = (r: TripResource) => {
    const by = nameOf(r.addedBy);
    return (
      <View key={`${r.kind}:${r.key}`} style={styles.card}>
        {r.kind === 'flight' && r.fare ? (
          <FareBody resource={r} fare={r.fare} by={by} />
        ) : (
          <OpenCard resource={r} onOpen={onOpen}>
              <View style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
                <ResourcePhoto resource={r} />
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={styles.kind}>
                {RESOURCE_LABEL[r.kind]}
                {r.location && r.kind !== 'city' ? ` · ${r.location}` : ''}
              </ThemedText>
              <ThemedText type="smallBold" numberOfLines={2}>
                {r.name}
              </ThemedText>
              {by ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  Saved by {by}
                </ThemedText>
              ) : null}
          </OpenCard>
        )}
        {editable ? (
          <Pressable
            onPress={() => onRemove(r)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Take ${r.name} off this trip`}
            style={styles.remove}>
            <LineIcon name="x" color="#ffffff" size={14} />
          </Pressable>
        ) : null}
        {editable && r.kind === 'day' ? (
          <Pressable onPress={() => onCopyDay(r)} hitSlop={6} accessibilityRole="button" style={styles.copy} disabled={copying === r.key}>
            <LineIcon name="calendarPlus" color={theme.text} size={15} />
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              {copying === r.key ? 'Loading its stops…' : 'Add whole day'}
            </ThemedText>
          </Pressable>
        ) : null}
        {r.kind === 'flight' && r.fare ? (
          <View style={styles.fareActions}>
            <Pressable
              onPress={() => openPartner(r.fare!.link ?? flightSearchUrl(r.fare!.from, r.fare!.to, r.fare!.depart, r.fare!.return || undefined), 'flights')}
              hitSlop={6}
              accessibilityRole="link">
              <ThemedText type="small" style={{ fontWeight: '600' }}>
                Check price ↗
              </ThemedText>
            </Pressable>
            {editable ? (
              <Pressable onPress={() => onAddFlights(r)} hitSlop={6} accessibilityRole="button" style={styles.copy}>
                <LineIcon name="calendarPlus" color={theme.text} size={15} />
                <ThemedText type="small" style={{ fontWeight: '600' }}>
                  Add to itinerary
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  const kinds = RESOURCE_KINDS.filter((k) => sorted.some((r) => r.kind === k));
  return (
    <View style={{ gap: Spacing.four }}>
      {kinds.map((k) => {
        const group = sorted.filter((r) => r.kind === k);
        return (
          <View key={k} style={{ gap: Spacing.two }}>
            <View style={styles.head}>
              <ThemedText type="smallBold">{SECTION_TITLE[k]}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {group.length}
              </ThemedText>
            </View>
            <HScroll contentContainerStyle={{ gap: Spacing.three, paddingBottom: Spacing.one }}>{group.map(card)}</HScroll>
          </View>
        );
      })}
    </View>
  );
}

/** A saved card: opens in the trip page's sheet when it can, else goes to the thing's own page. */
function OpenCard({ resource: r, onOpen, children }: { resource: TripResource; onOpen?: (r: TripResource) => void; children: React.ReactNode }) {
  const style = { gap: Spacing.one, width: CARD };
  if (onOpen) {
    return (
      <Pressable style={style} onPress={() => onOpen(r)} accessibilityRole="button" accessibilityLabel={`Open ${r.name}`}>
        {children}
      </Pressable>
    );
  }
  return (
    <Link href={resourceHref(r) as Href} asChild>
      <Pressable style={style}>{children}</Pressable>
    </Link>
  );
}

/** A saved fare: where to, the price as it was when saved (and when), dates, airline and stops. */
function FareBody({ resource: r, fare: f, by }: { resource: TripResource; fare: SavedFare; by?: string }) {
  const theme = useTheme();
  const city = cityOf(f);
  const stops = f.stops === 0 ? 'Nonstop' : f.stops === 1 ? '1 stop' : `${f.stops} stops`;
  const when = f.return ? `${formatDay(f.depart)} to ${formatDay(f.return)}` : formatDay(f.depart);
  // The day it was seen, without the weekday: "Dec 13".
  const seen = new Date(f.seenAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <View style={{ gap: Spacing.one, width: CARD }}>
      <View style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
        <FarePhoto id={r.key} city={city} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.kind}>
        Flight · {f.from} → {f.to}
      </ThemedText>
      <ThemedText type="smallBold" numberOfLines={1}>
        {city}
      </ThemedText>
      <ThemedText type="small" numberOfLines={1}>
        {f.points ? `${f.points.toLocaleString('en-US')} pts + ${money(f.price)}` : money(f.price)} {f.return ? 'round trip' : 'one way'}
        <ThemedText type="small" themeColor="textSecondary">
          {' '}
          · seen {seen}
        </ThemedText>
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
        {when} · {f.airline} · {stops}
      </ThemedText>
      {by ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          Saved by {by}
        </ThemedText>
      ) : null}
    </View>
  );
}

function FarePhoto({ id, city }: { id: string; city: string }) {
  const photo = usePlacePhoto(city);
  return <Photo id={id} url={photo?.url} icon="✈️" height={PHOTO_HEIGHT} />;
}

const CARD = 200;
const PHOTO_HEIGHT = 120;

/**
 * A saved thing's photo, found the same way its own card finds one: a city's cover, a neighbourhood's
 * photo, a guide's first place with a photo, a sample day's first place. Saves rarely carry a photo of
 * their own (most plans have none stored), so it's looked up here.
 */
function ResourcePhoto({ resource: r }: { resource: TripResource }) {
  // A trip's cover keeps its colour underneath, so a slow or missing photo never leaves a blank card.
  if (r.kind === 'trip') return <TripPhoto resource={r} />;
  if (r.photoUrl) return <Image source={{ uri: r.photoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />;
  switch (r.kind) {
    case 'flight':
      return <FarePhoto id={r.key} city={r.location ?? r.name} />;
    case 'city':
      return <CityPhoto resource={r} />;
    case 'country':
      return <Photo id={`country:${r.key}`} url={countryCover(r.key)?.url} icon={flag(r.key)} height={PHOTO_HEIGHT} />;
    case 'area':
      return <AreaResourcePhoto resource={r} />;
    case 'guide':
      // A city's guide has the city's cover; a neighbourhood's guide, the neighbourhood's photo.
      return r.key.includes('|') ? <AreaResourcePhoto resource={r} /> : <CityPhoto resource={{ ...r, name: r.location ?? r.name }} />;
    case 'list':
      return <ListPhoto resource={r} />;
    case 'day':
      return <DayPhoto resource={r} />;
    case 'route':
      return <Photo id={`route:${r.key}`} icon="🧭" height={PHOTO_HEIGHT} />;
  }
}

function CityPhoto({ resource: r }: { resource: TripResource }) {
  const cover = useCityCover({ key: r.key, name: r.name });
  return <Photo id={r.key} url={cover?.url} icon="🏙️" height={PHOTO_HEIGHT} />;
}

/**
 * The cover a list, sample day or neighbourhood gets on its own cards, for cards elsewhere (Ask AI answers)
 * that only know its key: a list's first places, a day's first stop, a neighbourhood's photo.
 */
export function ResourceCover({ kind, id, name, cityKey, height }: { kind: 'list' | 'day' | 'area'; id: string; name: string; cityKey: string; height: number }) {
  const r: TripResource = { tripId: '', kind, key: id, name, location: cityKey, addedBy: '', createdAt: '' };
  if (kind === 'list') return <ListPhoto resource={r} height={height} />;
  if (kind === 'day') return <DayPhoto resource={r} height={height} />;
  return <AreaResourcePhoto resource={r} height={height} />;
}

function AreaResourcePhoto({ resource: r, height = PHOTO_HEIGHT }: { resource: TripResource; height?: number }) {
  const bar = r.key.indexOf('|');
  const cityKey = r.key.slice(0, bar);
  const key = r.key.slice(bar + 1);
  useContentVersion();
  // Just enough of an area for its photo: an admin's photo if one was set, and its other names to search by.
  const seed = (AREA_SEEDS[cityKey] ?? []).find((s) => slug(s.name) === key);
  const edit = contentEdits('area')[r.key] as { photoUrl?: string; aliases?: string[] } | undefined;
  const area = {
    key,
    cityKey,
    name: r.name,
    aliases: edit?.aliases ?? seed?.aliases ?? [],
    photoUrl: edit?.photoUrl || undefined,
  } as unknown as CityArea;
  return <AreaPhoto area={area} cityName={r.location ?? ''} height={height} />;
}

function ListPhoto({ resource: r, height = PHOTO_HEIGHT }: { resource: TripResource; height?: number }) {
  const [items, setItems] = useState<ListItem[] | null>(null);
  useEffect(() => {
    let live = true;
    void loadList(r.key).then((list) => live && setItems(list?.items ?? []));
    return () => {
      live = false;
    };
  }, [r.key]);
  // Like the guide's own card: its first places side by side (ones with a photo of their own first).
  const shown = [...(items ?? [])].sort((a, b) => Number(!!b.photoUrl) - Number(!!a.photoUrl)).slice(0, 2);
  if (!shown.length) return <Photo id={r.key} icon="📍" height={height} />;
  return (
    <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', gap: 2 }]}>
      {shown.map((i) => (
        <View key={i.placeKey} style={{ flex: 1, overflow: 'hidden' }}>
          <PlacePhoto place={photoSubject(i)} id={i.placeKey} height={height} />
        </View>
      ))}
    </View>
  );
}

/** A saved trip's own cover (loaded, since covers can change after it was saved). */
function TripPhoto({ resource: r }: { resource: TripResource }) {
  useLoad(() => loadTrip(r.key), r.key);
  const trip = useStore(selectTrip(r.key), r.key);
  return <TripCover trip={trip ?? { id: r.key, coverEmoji: '🧳', coverUrl: r.photoUrl }} height={PHOTO_HEIGHT} style={{ borderRadius: 0 }} />;
}

function DayPhoto({ resource: r, height = PHOTO_HEIGHT }: { resource: TripResource; height?: number }) {
  const src = sampleDaySource(r.key);
  const tripId = src?.tripId ?? '';
  useLoad(() => (tripId ? loadTrip(tripId) : Promise.resolve()), tripId);
  const stops = useStore(selectItems(tripId), tripId).filter((i) => i.day === src?.day);
  const city = r.location ?? '';
  // A stop with a photo of its own first (a surf school with none would leave the card blank).
  const withPlace = stops.map((i) => dayStop(i, city)).filter((s) => s.place);
  const stop = withPlace.find((s) => s.place?.photoUrl?.startsWith('https://')) ?? withPlace[0];
  if (!stop) return <Photo id={r.key} icon="☀️" height={height} />;
  return (
    <View style={StyleSheet.absoluteFill}>
      <StopThumb stop={stop} width="100%" height={height} radius={0} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  empty: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three },
  card: { width: CARD, gap: Spacing.one },
  photo: { width: CARD, height: 120, borderRadius: 14, overflow: 'hidden' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kind: { fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' },
  remove: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  fareActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: Spacing.one, marginTop: 2 },
  copy: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2, marginTop: 2 },
});

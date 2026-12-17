import { Image } from '@/components/image';
import { Link, type Href } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { addItem, deleteItem, loadTrip } from '@/lib/api';
import { useAreaPlaces, useCityAreas } from '@/lib/areas';
import { formatDay } from '@/lib/dates';
import { factsFor } from '@/lib/country-facts';
import { useCountry } from '@/lib/country-pages';
import { useGuide } from '@/lib/guides';
import { cityKeyFromParam, cityKeyOf, type Place } from '@/lib/discover';
import { dayStop } from '@/lib/day-stops';
import { subtypeOf } from '@/lib/item-types';
import { isCityItem, isWholeItem, loadList, type ListItem } from '@/lib/lists';
import { formatTime } from '@/lib/prefs';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import { selectItems, selectTrip, selectUser, useStore, type NewItem } from '@/lib/store';
import { takeablePlan } from '@/lib/take-plan';
import { RESOURCE_LABEL, resourceHref, sampleDaySource, type TripResource } from '@/lib/trip-resources';
import type { ItineraryItem } from '@/lib/types';

import { DayPicker } from './day-picker';
import { useGuidePlaces } from './guide-ui';
import { ItemSheet } from './item-sheet';
import type { LookCard } from './ask-quick-look';
import { HeartButton } from './heart-button';
import { useLookPush } from './look-push';
import { cityHref, hasPlacePage } from './place-card';
import { LineIcon } from './line-icon';
import { photoSubject } from './list-ui';
import { RouteEntries } from './route-resource';
import { HoverHint } from './hover-hint';
import { ThemedText } from './themed-text';
import { TripCover } from './trip-cover';
import { openTripPicker } from './trip-pick-state';

/** One place in a saved guide, neighbourhood, city or sample day, ready to go onto the trip. */
type Entry = {
  id: string;
  name: string;
  /** One grey line: what it is, where, or the guide's note. */
  line?: string;
  /** What to look a photo up for; none for a loose plan. Without a photo the row shows its kind's icon. */
  photo?: PhotoSubject | null;
  /** A heading the entry sits under ("Day 1 · Fri, Jan 15"), for trips. */
  group?: string;
  /** The plan it becomes (its day is picked when it's added). */
  plan: Omit<NewItem, 'day'>;
  /** Its own quick look (a place or city), opened in place inside a quick look. None for a loose plan. */
  look?: Extract<LookCard, { kind: 'place' | 'city' }>;
};

/**
 * A saved guide, neighbourhood, city or sample day opened right on the trip page: its places in a
 * simple list, each with Add to itinerary (the same day picker as moving an idea, with a suggested
 * day) and Undo, so planning never leaves the trip. Sample days can also go in whole. "Open full page"
 * is there for everything else.
 */
export function ResourceSheet({
  resource: r,
  tripId,
  items,
  days,
  editable,
  by,
  onClose,
  onAddWholeDay,
}: {
  resource: TripResource;
  tripId: string;
  items: ItineraryItem[];
  days: string[];
  editable: boolean;
  /** First name of whoever saved it. */
  by?: string;
  onClose: () => void;
  /** Sample days: copy every stop onto one day (the trip page's own flow, with its Undo). */
  onAddWholeDay?: () => void;
}) {
  const theme = useTheme();
  const [picking, setPicking] = useState<Entry | null>(null);
  // What was added from this sheet, by entry: the new plan and its day (for Undo).
  const [added, setAdded] = useState<Record<string, { itemId: string; day: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const add = async (entry: Entry, day: string) => {
    setPicking(null);
    setBusy(entry.id);
    setError(null);
    try {
      const itemId = await addItem(tripId, { ...entry.plan, day });
      setAdded((a) => ({ ...a, [entry.id]: { itemId, day } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const undo = async (entry: Entry) => {
    const was = added[entry.id];
    if (!was) return;
    setAdded(({ [entry.id]: _gone, ...rest }) => rest);
    try {
      await deleteItem(tripId, was.itemId);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const dayName = (day: string) => (days.includes(day) ? `Day ${days.indexOf(day) + 1}` : formatDay(day));

  // Already on the trip (same name), so it isn't added twice by mistake.
  const onTrip = (name: string) => {
    const n = name.trim().toLowerCase();
    return items.find((i) => i.title.trim().toLowerCase() === n || i.details.placeName?.trim().toLowerCase() === n);
  };

  if (picking) {
    return (
      <DayPicker
        idea={{ ...picking.plan, id: 'pick', tripId, day: null, time: picking.plan.time ?? null, createdBy: '' }}
        items={items}
        days={days}
        note={`Adding ${picking.name} to the itinerary${picking.plan.time ? `, at ${formatTime(picking.plan.time)}` : ''}.`}
        action="Add to itinerary"
        onPick={(day) => void add(picking, day)}
        onClose={() => setPicking(null)}
      />
    );
  }

  const renderEntries = (entries: Entry[] | null, empty: string) => {
    if (!entries) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          Loading its places…
        </ThemedText>
      );
    }
    if (!entries.length) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      );
    }
    return (
      <View>
        {entries.map((e, index) => {
          const done = added[e.id];
          const already = done ? undefined : onTrip(e.name);
          const head = e.group && e.group !== entries[index - 1]?.group ? e.group : null;
          const status = done
            ? `Added to ${dayName(done.day)}`
            : already
              ? already.day
                ? `On ${dayName(already.day)}`
                : 'In your ideas'
              : null;
          return (
            <View key={e.id}>
              {head ? (
                <ThemedText type="small" style={[styles.group, index > 0 && { marginTop: Spacing.three }]}>
                  {head}
                </ThemedText>
              ) : null}
              <View style={[styles.row, !head && index > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
                <EntryThumb entry={e} />
                <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {e.name}
                  </ThemedText>
                  {e.line || status ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {[e.line, status].filter(Boolean).join(' · ')}
                    </ThemedText>
                  ) : null}
                </View>
                {done ? (
                  <Pressable onPress={() => void undo(e)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Undo adding ${e.name}`}>
                    <ThemedText type="small" style={{ fontWeight: '600' }}>
                      Undo
                    </ThemedText>
                  </Pressable>
                ) : editable ? (
                  <HoverHint label={already ? 'Add again' : 'Add to itinerary'} align="right">
                    <Pressable
                      onPress={() => busy !== e.id && setPicking(e)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`${already ? 'Add again' : 'Add to itinerary'}: ${e.name}`}
                      style={({ pressed }) => [
                        styles.add,
                        { borderColor: theme.backgroundSelected },
                        pressed && { backgroundColor: theme.backgroundElement },
                      ]}>
                      {busy === e.id ? (
                        <ThemedText type="small" themeColor="textSecondary">
                          …
                        </ThemedText>
                      ) : (
                        <LineIcon name="plus" color={theme.text} size={16} />
                      )}
                    </Pressable>
                  </HoverHint>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 620, backgroundColor: theme.background }}>
      <View style={styles.panel}>
        <View style={styles.head}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.kind}>
              {RESOURCE_LABEL[r.kind]}
              {r.location && r.kind !== 'city' ? ` · ${r.location}` : ''}
            </ThemedText>
            <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }} numberOfLines={2}>
              {r.name}
            </ThemedText>
            {by ? (
              <ThemedText type="small" themeColor="textSecondary">
                Saved by {by}
              </ThemedText>
            ) : null}
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <LineIcon name="x" color={theme.textSecondary} size={20} />
          </Pressable>
        </View>

        {r.kind === 'list' ? <ListEntries resource={r} render={renderEntries} /> : null}
        {r.kind === 'area' ? <AreaEntries resource={r} render={renderEntries} /> : null}
        {r.kind === 'city' ? <CityEntries resource={r} render={renderEntries} /> : null}
        {r.kind === 'country' ? <CountryEntries resource={r} /> : null}
        {r.kind === 'route' ? <RouteEntries resource={r} tripId={tripId} items={items} days={days} editable={editable} /> : null}
        {r.kind === 'guide' ? <GuideEntries resource={r} render={renderEntries} /> : null}
        {r.kind === 'trip' ? <TripEntries resource={r} render={renderEntries} /> : null}
        {r.kind === 'day' ? <DayEntries resource={r} render={renderEntries} editable={editable} onAddWholeDay={onAddWholeDay} /> : null}

        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}

        <Link href={resourceHref(r) as Href} asChild>
          <Pressable hitSlop={8} accessibilityRole="link" style={{ alignSelf: 'flex-start' }}>
            <ThemedText type="small" themeColor="textSecondary">
              {r.kind === 'trip' ? 'Open full trip ↗' : 'Open full page ↗'}
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </ItemSheet>
  );
}

type Render = (entries: Entry[] | null, empty: string) => ReactNode;

/**
 * A guide, list, neighbourhood, city, trip or sample day as a quick read-only list of its places (Ask AI's
 * quick look): the same loading as the sheet above, without the add buttons or day picker.
 */
/**
 * A quick look's + for one entry: that one place or plan into a trip of yours, through the shared
 * Add to trip picker (signed-out visitors get the sign-up sheet first).
 */
function PreviewAdd({ entry: e }: { entry: Entry }) {
  const theme = useTheme();
  return (
    <HoverHint label="Add to trip" align="right">
      <Pressable
        onPress={() => openTripPicker({ name: e.name, where: e.plan.details.location ?? e.plan.details.to, items: [{ ...e.plan, day: null }] })}
        accessibilityRole="button"
        accessibilityLabel={`Add ${e.name} to a trip`}
        hitSlop={8}
        style={({ pressed }) => [styles.previewAdd, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
        <LineIcon name="plus" color={Accent} size={15} />
      </Pressable>
    </HoverHint>
  );
}

/**
 * A row's photo and name. Inside a quick look, a real place (or city) opens its own quick look in the same
 * fly-out, with a back arrow (look-push.ts); loose plans and rows outside a quick look just sit there.
 */
function PreviewOpen({ entry: e }: { entry: Entry }) {
  const push = useLookPush();
  const look = e.look;
  const body = (hovered?: boolean) => (
    <>
      <EntryThumb entry={e} />
      <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1} style={hovered ? { color: Accent } : undefined}>
          {e.name}
        </ThemedText>
        {e.line ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {e.line}
          </ThemedText>
        ) : null}
      </View>
    </>
  );
  if (!push || !look) return <View style={styles.open}>{body()}</View>;
  return (
    <Pressable
      onPress={() => push(look)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${e.name}`}
      style={({ pressed }) => [styles.open, pressed && { opacity: 0.7 }]}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => body(hovered)}
    </Pressable>
  );
}

/** Save beside + on a row that's a real place or city (loose plans have nothing to save). */
function PreviewSave({ entry: e }: { entry: Entry }) {
  const look = e.look;
  if (!look) return null;
  const thing =
    look.kind === 'city'
      ? { kind: 'city' as const, key: look.key, name: look.name, location: look.country, photoUrl: look.photo }
      : {
          kind: 'place' as const,
          key: `${look.cityKey}/${look.slug}`,
          name: look.name,
          category: look.category as 'stay' | 'activity',
          subtype: look.subtype ?? 'other',
          location: look.location,
          photoUrl: look.photo,
        };
  return <HeartButton thing={thing} look="text" showCount={false} />;
}

export function ResourcePreview({ resource: r }: { resource: TripResource }) {
  const theme = useTheme();
  const render: Render = (entries, empty) => {
    if (!entries) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          Loading its places…
        </ThemedText>
      );
    }
    if (!entries.length) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      );
    }
    return (
      <View>
        {entries.slice(0, 40).map((e, index) => {
          const head = e.group && e.group !== entries[index - 1]?.group ? e.group : null;
          return (
            <View key={e.id}>
              {head ? (
                <ThemedText type="small" style={[styles.group, index > 0 && { marginTop: Spacing.three }]}>
                  {head}
                </ThemedText>
              ) : null}
              <View style={[styles.row, !head && index > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
                <PreviewOpen entry={e} />
                <PreviewSave entry={e} />
                <PreviewAdd entry={e} />
              </View>
            </View>
          );
        })}
      </View>
    );
  };
  return (
    <>
      {r.kind === 'list' ? <ListEntries resource={r} render={render} /> : null}
      {r.kind === 'area' ? <AreaEntries resource={r} render={render} /> : null}
      {r.kind === 'city' ? <CityEntries resource={r} render={render} /> : null}
      {r.kind === 'country' ? <CountryEntries resource={r} /> : null}
      {r.kind === 'guide' ? <GuideEntries resource={r} render={render} /> : null}
      {r.kind === 'trip' ? <TripEntries resource={r} render={render} preview /> : null}
      {r.kind === 'day' ? <DayEntries resource={r} render={render} editable={false} /> : null}
    </>
  );
}

const THUMB = 44;
/** A place's photo, or its kind's icon when there's none (a loose plan gets a dashed circle). */
function EntryThumb({ entry: e }: { entry: Entry }) {
  const theme = useTheme();
  const photo = usePlacePhotoFor(e.photo ?? null);
  if (photo) return <Image source={{ uri: photo.url }} style={[styles.thumb, { backgroundColor: theme.backgroundElement }]} contentFit="cover" transition={150} />;
  const icon = subtypeOf(e.plan.category, e.plan.subtype ?? 'other').icon;
  return (
    <View
      style={[
        styles.thumb,
        styles.icon,
        e.photo ? { backgroundColor: theme.backgroundElement } : { borderWidth: 1, borderStyle: 'dashed', borderColor: theme.backgroundSelected },
      ]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>{icon}</ThemedText>
    </View>
  );
}
/** "Brunch · Little Italy": what kind of place, and where. */
const kindLine = (category: ItineraryItem['category'], subtype: string | undefined, where?: string) =>
  [subtypeOf(category, subtype ?? 'other').label, where].filter(Boolean).join(' · ');
const planFor = (p: { title: string; category?: ItineraryItem['category']; subtype?: string; location?: string; photoUrl?: string }): Entry['plan'] => ({
  category: p.category ?? 'activity',
  subtype: p.subtype ?? 'sight',
  title: p.title,
  time: null,
  details: { location: p.location, photoUrl: p.photoUrl },
});
const placeLook = (p: { name: string; cityKey: string; slug: string; category: string; subtype?: string; location?: string; photo?: string }): Entry['look'] => ({
  kind: 'place',
  ...p,
});
const placeEntry = (p: Place): Entry => ({
  id: p.key,
  name: p.title,
  line: kindLine(p.category, p.subtype, p.area),
  photo: p,
  plan: planFor(p),
  look: placeLook({ name: p.title, cityKey: p.cityKey, slug: p.key, category: p.category, subtype: p.subtype, location: p.location, photo: p.photoUrl }),
});
/** A stop on someone's trip or sample day: its place's quick look, when it's a real place with a page. */
const stopLook = (i: ItineraryItem, name: string, placeKey: string | undefined, city: string | undefined): Entry['look'] => {
  const cityKey = cityKeyOf(i.details.location) ?? (city ? cityKeyOf(city) ?? city : undefined);
  if (!placeKey || !cityKey || !hasPlacePage(i)) return undefined;
  return placeLook({ name, cityKey, slug: placeKey, category: i.category, subtype: i.subtype, location: i.details.location, photo: i.details.photoUrl });
};
/** A list item's quick look: a place, or a whole city on a list of cities (countries have no look). */
const listLook = (i: ListItem): Entry['look'] => {
  if (isCityItem(i)) return { kind: 'city', key: i.placeKey.slice('city:'.length), name: i.name, country: i.location, photo: i.photoUrl, trips: 0, things: 0, styles: [] };
  if (isWholeItem(i)) return undefined;
  const bar = i.placeKey.indexOf('/');
  if (bar < 0) return undefined;
  return placeLook({ name: i.name, cityKey: i.placeKey.slice(0, bar), slug: i.placeKey.slice(bar + 1), category: i.category ?? 'activity', subtype: i.subtype, location: i.location, photo: i.photoUrl });
};

function ListEntries({ resource: r, render }: { resource: TripResource; render: Render }) {
  const [items, setItems] = useState<ListItem[] | null>(null);
  const [intro, setIntro] = useState<string | undefined>();
  useEffect(() => {
    let live = true;
    void loadList(r.key).then((list) => {
      if (!live) return;
      setItems(list?.items ?? []);
      setIntro(list?.intro);
    });
    return () => {
      live = false;
    };
  }, [r.key]);
  const entries = items?.map(
    (i): Entry => ({
      id: i.placeKey,
      name: i.name,
      line: i.note || kindLine(i.category ?? 'activity', i.subtype, i.location?.split(',')[0]),
      photo: photoSubject(i),
      plan: planFor({ ...i, title: i.name }),
      look: listLook(i),
    }),
  );
  return (
    <>
      {intro ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {intro}
        </ThemedText>
      ) : null}
      {render(entries ?? null, "This guide is empty, or it's private now.")}
    </>
  );
}

/** A city, loaded the way its own page loads it (the public trips that went there). */
function useCityByKey(key: string) {
  const { cities, loading } = useCityTrips(key);
  const city = cities.find((c) => c.key === cityKeyFromParam(key, cities));
  return { city, loading };
}

function AreaEntries({ resource: r, render }: { resource: TripResource; render: Render }) {
  const bar = r.key.indexOf('|');
  const { city, loading } = useCityByKey(r.key.slice(0, bar));
  const areas = useCityAreas(city);
  const area = areas.find((a) => a.key === r.key.slice(bar + 1));
  const { places, pending } = useAreaPlaces(city, areas, area);
  const entries = useMemo(() => places.slice(0, 30).map(placeEntry), [places]);
  return (
    <>
      {area?.blurb ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {area.blurb}
        </ThemedText>
      ) : null}
      {render(loading || (!entries.length && pending) ? null : entries, `No places in ${r.name} yet.`)}
    </>
  );
}

function CityEntries({ resource: r, render }: { resource: TripResource; render: Render }) {
  const { city, loading } = useCityByKey(r.key);
  const [more, setMore] = useState(false);
  const all = useMemo(() => (city?.places ?? []).filter((p) => !p.dayTrip && !p.operator), [city]);
  const entries = all.slice(0, more ? 40 : 12).map(placeEntry);
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        The places travellers add most here.
      </ThemedText>
      {render(loading ? null : entries, `Nothing planned in ${r.name} yet.`)}
      {!more && all.length > 12 ? (
        <Pressable onPress={() => setMore(true)} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" style={{ fontWeight: '600' }}>
            Show more
          </ThemedText>
        </Pressable>
      ) : null}
    </>
  );
}

/**
 * A country saved to a trip: its short blurb and the cities travellers go to most there, each opening its
 * city page (where places can be added). A country has no places of its own to add.
 */
function CountryEntries({ resource: r }: { resource: TripResource }) {
  const { entry, loading } = useCountry(r.key);
  const blurb = factsFor(r.key)?.blurb;
  const cities = entry?.cities.slice(0, 8) ?? [];
  return (
    <>
      {blurb ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {blurb}
        </ThemedText>
      ) : null}
      <ThemedText type="small" style={{ fontWeight: '700' }}>
        {loading ? 'Loading cities…' : cities.length ? 'Cities travellers go to most' : `No city guides for ${r.name} yet.`}
      </ThemedText>
      <View style={{ gap: Spacing.two }}>
        {cities.map((c) => (
          <Link key={c.key} href={cityHref(c)} asChild>
            <Pressable hitSlop={4} accessibilityRole="link" style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two }}>
              <ThemedText style={{ fontWeight: '600' }} numberOfLines={1}>
                {c.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {c.tripCount ? `${c.tripCount} ${c.tripCount === 1 ? 'trip' : 'trips'}` : ''} ↗
              </ThemedText>
            </Pressable>
          </Link>
        ))}
      </View>
    </>
  );
}

/** One of our written guides: the places it names, in the order it names them. */
function GuideEntries({ resource: r, render }: { resource: TripResource; render: Render }) {
  const bar = r.key.indexOf('|');
  const cityKey = bar < 0 ? r.key : r.key.slice(0, bar);
  const areaKey = bar < 0 ? undefined : r.key.slice(bar + 1);
  const { city, loading } = useCityByKey(cityKey);
  const areas = useCityAreas(city);
  const guide = useGuide(r.key, r.name);
  const places = useGuidePlaces(guide, city, areas, areaKey);
  const entries = useMemo(() => places.map(placeEntry), [places]);
  return (
    <>
      {guide ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {guide.dek}
        </ThemedText>
      ) : null}
      {render(loading && !entries.length ? null : entries, 'This guide names no places we have pages for yet.')}
    </>
  );
}

/** The plan copied from an item: the plan itself (place, kind, time and length), never the other traveller's notes, bookings or group. */
const planOf = (i: ItineraryItem): Entry['plan'] => {
  const { day: _day, ...plan } = takeablePlan(i);
  return plan;
};

/**
 * Someone else's public trip kept with yours: its plans day by day (then its loose ideas), each ready to
 * go onto your itinerary. Flights, transport and stays are theirs to book, so only things to do are listed.
 */
function TripEntries({ resource: r, render, preview }: { resource: TripResource; render: Render; preview?: boolean }) {
  const { loading } = useLoad(() => loadTrip(r.key), r.key);
  const trip = useStore(selectTrip(r.key), r.key);
  const owner = useStore(selectUser(trip?.ownerId ?? ''), trip?.ownerId ?? '');
  const all = useStore(selectItems(r.key), r.key);
  const days = [...new Set(all.map((i) => i.day).filter((d): d is string => !!d))].sort();
  const plans = all
    .filter((i) => i.category === 'activity' || i.category === 'other')
    .sort((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999') || (a.time ?? '99').localeCompare(b.time ?? '99'));
  const entries = plans.map((i): Entry => {
    const stop = dayStop(i, i.details.location ?? r.location ?? '');
    return {
      id: i.id,
      name: stop.idea ? i.title : stop.name,
      line: [i.time ? formatTime(i.time) : null, stop.doing ?? (stop.idea ? 'Loose plan' : stop.label)].filter(Boolean).join(' · '),
      photo: stop.place,
      group: i.day ? `Day ${days.indexOf(i.day) + 1} · ${formatDay(i.day)}` : 'Ideas, no day yet',
      plan: planOf(i),
      look: stop.idea ? undefined : stopLook(i, stop.name, stop.placeKey, r.location),
    };
  });
  return (
    <>
      {trip ? (
        <TripCover trip={trip} height={120} style={{ borderRadius: 14 }}>
          <View style={styles.coverText}>
            <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '600' }} numberOfLines={1}>
              {[owner ? `By ${owner.name}` : null, days.length ? `${days.length} ${days.length === 1 ? 'day' : 'days'}` : null].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
        </TripCover>
      ) : null}
      {preview ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          Tap + on any plan to put it on one of your days.
        </ThemedText>
      )}
      {render(loading && !all.length ? null : entries, "This trip isn't public any more, or has nothing to do in it yet.")}
    </>
  );
}

function DayEntries({ resource: r, render, editable, onAddWholeDay }: { resource: TripResource; render: Render; editable: boolean; onAddWholeDay?: () => void }) {
  const theme = useTheme();
  const src = sampleDaySource(r.key);
  const tripId = src?.tripId ?? '';
  const { loading } = useLoad(() => (tripId ? loadTrip(tripId) : Promise.resolve()), tripId);
  const all = useStore(selectItems(tripId), tripId);
  const stops = all
    .filter((i) => i.day === src?.day && (i.category === 'activity' || i.category === 'other'))
    .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
  const city = r.location ?? '';
  const entries = stops.map((i): Entry => {
    const stop = dayStop(i, city);
    return {
      id: i.id,
      name: stop.idea ? i.title : stop.name,
      line: [i.time ? formatTime(i.time) : null, stop.doing ?? (stop.idea ? 'Loose plan' : stop.label)].filter(Boolean).join(' · '),
      photo: stop.place,
      // The plan itself, at its time: not the other traveller's notes, bookings or group.
      plan: planOf(i),
      look: stop.idea ? undefined : stopLook(i, stop.name, stop.placeKey, city),
    };
  });
  return (
    <>
      {editable && onAddWholeDay && stops.length > 1 ? (
        <Pressable
          onPress={onAddWholeDay}
          accessibilityRole="button"
          style={({ pressed }) => [styles.whole, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name="calendarPlus" color={theme.text} size={16} />
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold">Add whole day</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              All {stops.length} stops onto one day, with their times.
            </ThemedText>
          </View>
        </Pressable>
      ) : null}
      {render(loading && !stops.length ? null : entries, "This day isn't public any more.")}
    </>
  );
}

const styles = StyleSheet.create({
  open: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  previewAdd: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { gap: Spacing.three, padding: Spacing.two },
  group: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase', paddingTop: Spacing.one },
  add: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  coverText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, backgroundColor: 'rgba(0,0,0,0.25)' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  kind: { fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two + 2 },
  thumb: { width: THUMB, height: THUMB, borderRadius: 10, overflow: 'hidden' },
  whole: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three },
});

import { Image } from '@/components/image';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { addItem, deleteItem, searchCatalog, updateItem, type CatalogPlace } from '@/lib/api';
import { askTripAssistant } from '@/lib/ask-bubble';
import { setItemCost } from '@/lib/budget';
import { eventCityOf, nextOccurrence, occurrencesBetween, rangeLabel, useEventsFor, type CityEvent, type Occurrence } from '@/lib/city-events';
import { formatDay } from '@/lib/dates';
import { cityKeyFromParam, cityKeyOf, type City, type Place } from '@/lib/discover';
import { findAirport } from '@/lib/flight-times';
import { airportWhere, placeOf, resolvePlace, searchPlaces, type Place as GeoPlace } from '@/lib/geo';
import { CABIN_LABELS, legItem, searchUseNote, useFlightSearch, type RouteSearch, type SearchFlight } from '@/lib/flight-search';
import { guideFor, guideKey } from '@/lib/guides';
import { useHotelSearch, type HotelResult } from '@/lib/hotel-search';
import { subtypeOf } from '@/lib/item-types';
import { suggestDay } from '@/lib/suggest-day';
import { localToday } from '@/lib/local-today';
import { openNights } from '@/lib/open-nights';
import { addDays, dayDiff } from '@/lib/idea-date';
import { loadCityLists, type TravelList } from '@/lib/lists';
import { formatTime } from '@/lib/prefs';
import { cityStays } from '@/lib/stays';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import { standInFor } from '@/lib/stock-photos';
import { kindOf } from '@/lib/thing-kinds';
import { addTripResource, removeTripResource, type ResourceKind, type TripResource, type TripSaveable } from '@/lib/trip-resources';
import type { ItineraryItem, Trip } from '@/lib/types';

import { AirportField } from './airport-field';
import { dayHeart } from './city-ui';
import { DateField } from './date-field';
import { DayPicker } from './day-picker';
import { eventAsPlan } from './event-ui';
import { SearchBox } from './explore-ui';
import { HScroll } from './hscroll';
import { LineIcon } from './line-icon';
import { PlaceInfoSheet } from './place-info-sheet';
import { Photo } from './place-card';
import { ResourceSheet } from './resource-sheet';
import { ThemedText } from './themed-text';
import { cityStretches } from './trip-events';
import { Button, Chip } from './ui';
import '@/lib/geo-now';

/**
 * "Find things" in a trip's Add sheet (Mark, 2026-12-17): the rest of the site, cut down to this trip. The
 * trip's own cities and dates pick what shows: hotels and flights for those nights, places to see and eat,
 * experiences, events on while you're there, and guides and sample days. One tap adds a thing to the trip's
 * Ideas (or straight onto the day the sheet was opened from), with "Pick a day" and Undo on the row.
 * Guides and sample days are saved to the trip's Resources, and open on top to add their places.
 * Judgment questions go to the trip assistant (the Ask AI bubble), not a second AI here.
 */

type Kind = 'top' | 'stays' | 'flights' | 'do' | 'eat' | 'experiences' | 'events' | 'guides';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'top', label: 'Top picks' },
  { value: 'stays', label: '🏨 Stays' },
  { value: 'flights', label: '✈️ Flights' },
  { value: 'do', label: '📍 See & do' },
  { value: 'eat', label: '🍽️ Eat & drink' },
  { value: 'experiences', label: '🎟️ Experiences' },
  { value: 'events', label: '🎉 Events' },
  { value: 'guides', label: '📖 Guides & days' },
];

/** One thing that can go into the trip. */
type Entry = {
  id: string;
  name: string;
  line?: string;
  /** A photo to look up (places), or a ready photo (events, live hotels). */
  photo?: PhotoSubject;
  photoUrl?: string;
  icon: string;
  /** Plans it becomes. Without `day` they go to Ideas (or the sheet's day). */
  plans?: NewItem[];
  /** A price for the first plan (a flight's fare). */
  cost?: { amount: number; currency: string; perPerson: boolean };
  /** Guides, lists and sample days: kept with the trip (Resources), and opened to add their places. */
  resource?: TripSaveable & { kind: ResourceKind };
};

/** A city the trip spends time in, with its days when known. */
type TripCity = { key: string; name: string; from?: string; to?: string };

/** The trip's cities, in the order it visits them: where it sleeps and plans things, then the destination. */
export function tripCities(trip: Trip, items: ItineraryItem[]): TripCity[] {
  const names = new Map<string, string>();
  const nameFrom = (w?: string | null) => {
    const k = cityKeyOf(w ?? undefined);
    if (k && !names.has(k)) names.set(k, w!.split(',')[0].trim());
    return k;
  };
  for (const i of items) if (i.category !== 'travel') nameFrom(i.details.location);
  nameFrom(trip.destination);
  const out: TripCity[] = [...cityStretches(trip, items).entries()]
    .sort((a, b) => a[1].from.localeCompare(b[1].from))
    .map(([key, s]) => ({ key, name: names.get(key) ?? key, from: s.from, to: s.to }));
  const have = (k: string) => out.some((c) => c.key === k);
  const dest = eventCityOf(trip.destination ?? undefined);
  if (dest && !have(dest)) out.push({ key: dest, name: names.get(dest) ?? dest });
  // Ideas and undated plans still say where the trip is going.
  for (const i of items) {
    if (i.day || i.category === 'travel') continue;
    const k = cityKeyOf(i.details.location);
    if (k && !have(k)) out.push({ key: k, name: names.get(k) ?? k });
  }
  return out.slice(0, 8).map((c) => ({ ...c, name: c.name.replace(/\b\w/g, (x) => x.toUpperCase()) }));
}

export function TripFinder({
  trip,
  items,
  days,
  ideasOnly,
  people,
  startDay,
  focus,
  onClose,
}: {
  /**
   * The Add wizard's answer to "what kind?" (Mark, 2026-12-17): travel shows flights only, stay shows
   * stays only, activity shows things to see, eat, book and read. The wizard already asked where it goes,
   * so there's no "Add to" row.
   */
  focus?: 'travel' | 'stay' | 'activity';
  trip: Trip;
  items: ItineraryItem[];
  days: string[];
  /** Contributors: things go to Ideas only (no days, no flights). */
  ideasOnly?: boolean;
  /** How many are going (hotel and flight prices). */
  people: number;
  /** Opened from a day's +: things go straight onto that day. */
  startDay?: string | null;
  /** Closes the Add sheet (before the assistant opens). */
  onClose: () => void;
}) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  // Cities picked here ("Where to?" on a brand new trip, or "+ City"), remembered for this trip on this device.
  const [extra, setExtra] = useState<TripCity[]>(() => readPicked(trip.id));
  const cities = useMemo(() => {
    const own = tripCities(trip, items);
    return [...own, ...extra.filter((c) => !own.some((o) => o.key === c.key))];
  }, [trip, items, extra]);
  const [choosing, setChoosing] = useState(false);
  const pickCity = (c: TripCity) => {
    const next = [...extra.filter((x) => x.key !== c.key), c];
    setExtra(next);
    writePicked(trip.id, next);
    setCityKey(c.key);
    setChoosing(false);
  };
  const [cityKey, setCityKey] = useState<string>(cities[0]?.key ?? '');
  const here = cities.find((c) => c.key === cityKey) ?? cities[0];
  const [kind, setKind] = useState<Kind>(focus === 'travel' ? 'flights' : focus === 'stay' ? 'stays' : 'top');
  const [query, setQuery] = useState('');
  const [toDay, setToDay] = useState<string | null>(!ideasOnly && startDay && days.includes(startDay) ? startDay : null);
  // What was added from here, by entry: the new plans and where they went (for Pick a day and Undo).
  const [added, setAdded] = useState<Record<string, { ids: string[]; plans: NewItem[]; day: string | null; saved?: boolean }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState<Entry | null>(null);
  // Picking a day for a thing not added yet ("+ Itinerary" with no day chosen).
  const [placing, setPlacing] = useState<Entry | null>(null);
  // A thing opened for a closer look, inside the sheet.
  const [looking, setLooking] = useState<Entry | null>(null);
  const [opened, setOpened] = useState<TripResource | null>(null);

  const { cities: loaded, loading } = useCityTrips(here?.key);
  const city = here ? loaded.find((c) => c.key === cityKeyFromParam(here.key, loaded)) : undefined;
  const { events } = useEventsFor(here ? [here.key] : []);
  const [lists, setLists] = useState<{ key: string; lists: TravelList[] } | null>(null);
  useEffect(() => {
    if (!here || (kind !== 'guides' && kind !== 'top')) return;
    if (lists?.key === here.key) return;
    let live = true;
    void loadCityLists(here.key, user?.id)
      .then((l) => live && setLists({ key: here.key, lists: l.filter((x) => x.visibility === 'public' || x.ownerId === user?.id) }))
      .catch(() => live && setLists({ key: here.key, lists: [] }));
    return () => {
      live = false;
    };
  }, [here, kind, lists, user?.id]);

  const sections = useMemo(() => buildSections(city, here, events, lists && here && lists.key === here.key ? lists.lists : [], trip, days), [city, here, events, lists, trip, days]);

  // Search: what's loaded for this city first, then our catalog in this trip's places only (Mark, 2026-12-18:
  // "museum" on a Spain trip showed Salzburg and Bogotá). A city tab keeps that city; a country or region tab
  // (the trip's destination) keeps the trip's own cities and anywhere inside that country.
  const [catalog, setCatalog] = useState<{ q: string; key: string; hits: CatalogPlace[] } | null>(null);
  const q = query.trim();
  const scope = useMemo(() => searchScope(here, cities), [here, cities]);
  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const category = focus === 'stay' || focus === 'activity' ? focus : undefined;
    const t = setTimeout(() => {
      void Promise.all(scope.near.map((near) => searchCatalog(q, { near: near || undefined, limit: 10, category }))).then((all) => {
        if (!live) return;
        const seen = new Set<string>();
        const hits = all.flat().filter((h) => scope.fits(h) && !seen.has(h.placeKey) && seen.add(h.placeKey));
        setCatalog({ q, key: scope.key, hits });
      });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, scope, focus]);
  const searched = useMemo(() => {
    if (q.length < 2) return null;
    const words = q.toLowerCase().split(/\s+/);
    const fits = (e: Entry) => words.every((w) => `${e.name} ${e.line ?? ''}`.toLowerCase().includes(w));
    const seen = new Set<string>();
    const local = (focus === 'stay' ? [sections.stays] : Object.entries(sections).filter(([k]) => focus !== 'activity' || k !== 'stays').map(([, v]) => v))
      .flat()
      .filter((e) => fits(e) && !seen.has(e.name.toLowerCase()) && seen.add(e.name.toLowerCase()));
    const more = (catalog?.q === q && catalog.key === scope.key ? catalog.hits : []).filter((c) => !seen.has(c.name.toLowerCase())).map(catalogEntry);
    return [...local, ...more].slice(0, 30);
  }, [q, sections, catalog, focus, scope.key]);

  // Already on the trip (same name), so it isn't added twice by mistake.
  const onTrip = (name: string) => {
    const n = name.trim().toLowerCase();
    return items.find((i) => i.title.trim().toLowerCase() === n || i.details.placeName?.trim().toLowerCase() === n);
  };
  const dayName = (day: string) => (days.includes(day) ? `Day ${days.indexOf(day) + 1}` : formatDay(day));
  // "Day 7", or a stay's nights "Apr 3–7".
  const addedWhen = (d: { day: string | null; plans: NewItem[] }) => {
    const end = d.plans[0]?.category === 'stay' ? d.plans[0].details.endDay : undefined;
    return end && d.day && end > d.day ? shortRange(d.day, end) : dayName(d.day!);
  };

  // Which day "+ Day N" puts a thing on (Mark, 2026-12-18: it said Day 11 on every town). The day picked in
  // the "Add to" row wins; otherwise a day the trip spends in that thing's town (or the picked tab's town),
  // the lightest free one still ahead, and the day the sheet was opened on only when it's one of those.
  const [rowPicked, setRowPicked] = useState(false);
  const today = localToday();
  // The trip's days in one town (empty when the trip has no days there, or the "town" is the whole trip).
  const stopOf = (c: TripCity | undefined) => {
    if (!c?.from) return [];
    const stop = days.filter((d) => d >= c.from! && d <= (c.to ?? c.from!));
    return stop.length < days.length || cities.length === 1 ? stop : [];
  };
  const townStop = (e: Entry) => {
    const town = cityKeyOf(e.plans?.[0]?.details.location ?? undefined);
    const own = stopOf(cities.find((c) => c.key === town));
    if (own.length) return own;
    const tab = stopOf(here);
    // One town on a trip with dates but no plans yet: every day of the trip is in it.
    return tab.length || cities.length > 1 ? tab : days;
  };
  // A stay goes on for its nights: the first nights in that town with nowhere to sleep yet, else the
  // town's whole stretch (switching hotels). Not a one-night stay on whatever day the sheet opened on.
  const nightsFor = (e: Entry): { day: string; endDay: string } | null => {
    if (e.plans?.[0]?.category !== 'stay' || rowPicked) return null;
    const stop = townStop(e);
    // A trip with dates but no towns yet: its first open nights, from today on during the trip.
    if (stop.length < 2) return days.length > 1 ? openNights(items, days, { from: days.includes(today) ? today : undefined }) : null;
    return openNights(items, days, { from: stop[0], to: stop[stop.length - 1] }) ?? { day: stop[0], endDay: stop[stop.length - 1] };
  };
  const dayFor = (e: Entry): string | null => {
    if (rowPicked) return toDay;
    const plan = e.plans?.[0];
    const stop = townStop(e);
    if (!stop.length) return toDay;
    if (toDay && stop.includes(toDay)) return toDay;
    const ahead = stop.filter((d) => d >= today);
    const pool = ahead.length ? ahead : stop;
    const idea = { ...(plan ?? { category: 'activity', title: e.name, details: {} }), id: 'find', tripId: trip.id, day: null, time: null, createdBy: '' } as ItineraryItem;
    return suggestDay(idea, items, pool) ?? pool[0] ?? null;
  };

  const add = async (e: Entry, day?: string | null) => {
    setBusy(e.id);
    setError(null);
    try {
      if (e.resource) {
        await addTripResource(trip.id, e.resource);
        setAdded((a) => ({ ...a, [e.id]: { ids: [], plans: [], day: null, saved: true } }));
        return;
      }
      const ids: string[] = [];
      const plans: NewItem[] = [];
      for (const [n, p] of (e.plans ?? []).entries()) {
        // Dated things (flights) keep their day; the rest go to the day picked above, or Ideas.
        const nights = n === 0 && day === undefined && !ideasOnly && !p.day ? nightsFor(e) : null;
        const plan = ideasOnly
          ? { ...p, day: null }
          : p.day
            ? p
            : nights
              ? { ...p, day: nights.day, details: { ...p.details, endDay: nights.endDay } }
              : { ...p, day: day === undefined ? dayFor(e) : day };
        const id = await addItem(trip.id, plan);
        ids.push(id);
        plans.push(plan);
        if (n === 0 && e.cost) await setItemCost(trip.id, id, e.cost).catch(() => undefined);
      }
      setAdded((a) => ({ ...a, [e.id]: { ids, plans, day: plans[0]?.day ?? null } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const undo = async (e: Entry) => {
    const was = added[e.id];
    if (!was) return;
    setAdded(({ [e.id]: _gone, ...rest }) => rest);
    try {
      if (was.saved && e.resource) await removeTripResource({ tripId: trip.id, kind: e.resource.kind, key: e.resource.key });
      for (const id of was.ids) await deleteItem(trip.id, id);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  const moveTo = async (e: Entry, day: string) => {
    setPicking(null);
    const was = added[e.id];
    if (!was?.ids[0]) return;
    try {
      const first = was.plans[0];
      // A stay keeps its number of nights.
      const end = first.details.endDay && first.day ? addDays(first.details.endDay, dayDiff(first.day, day)) : first.details.endDay;
      const plan = { ...first, day, details: { ...first.details, endDay: end } };
      await updateItem(trip.id, was.ids[0], plan);
      setAdded((a) => ({ ...a, [e.id]: { ...was, plans: [plan, ...was.plans.slice(1)], day } }));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (placing?.plans?.[0]) {
    const plan = placing.plans[0];
    return (
      <DayPicker
        idea={{ ...plan, id: 'place', tripId: trip.id, day: null, time: plan.time ?? null, createdBy: '' }}
        items={items}
        days={days}
        note={`Putting ${placing.name} on the itinerary.`}
        action="Put on this day"
        onPick={(day) => {
          const e = placing;
          setPlacing(null);
          void add(e, day);
        }}
        onClose={() => setPlacing(null)}
      />
    );
  }

  if (picking) {
    const plan = added[picking.id]?.plans[0] ?? picking.plans?.[0];
    if (plan) {
      return (
        <DayPicker
          idea={{ ...plan, id: 'pick', tripId: trip.id, day: null, time: plan.time ?? null, createdBy: '' }}
          items={items}
          days={days}
          note={`Putting ${picking.name} on the itinerary.`}
          action="Put on this day"
          onPick={(day) => void moveTo(picking, day)}
          onClose={() => setPicking(null)}
        />
      );
    }
  }

  const row = (e: Entry, index: number) => {
    const done = added[e.id];
    const already = done || e.resource ? undefined : onTrip(e.name);
    const status = done
      ? done.saved
        ? 'Saved to Resources'
        : done.day
          ? `Added to ${addedWhen(done)}`
          : 'Added to Ideas'
      : already
        ? already.day
          ? `On ${dayName(already.day)}`
          : 'In your ideas'
        : null;
    const canPickDay = done && !done.saved && !ideasOnly && done.ids.length === 1 && !e.plans?.[0]?.day;
    return (
      <View key={e.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
        <Pressable
          onPress={e.resource ? () => setOpened(asResource(trip.id, e.resource!, user?.id ?? '')) : undefined}
          disabled={!e.resource}
          accessibilityRole={e.resource ? 'button' : undefined}
          style={styles.rowMain}>
          <Thumb entry={e} />
          <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {e.name}
            </ThemedText>
            {e.line ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {e.line}
              </ThemedText>
            ) : null}
            {status ? (
              <ThemedText type="small" numberOfLines={1} style={{ color: done ? Accent : theme.textSecondary, fontWeight: done ? '600' : undefined }}>
                {done ? '✓ ' : ''}
                {status}
                {canPickDay ? (
                  <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} onPress={() => setPicking(e)}>
                    {done?.day ? '  ·  Change day' : '  ·  Pick a day'}
                  </ThemedText>
                ) : null}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        {done ? (
          <Pressable onPress={() => void undo(e)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Undo adding ${e.name}`}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              Undo
            </ThemedText>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => busy !== e.id && void add(e)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${e.resource ? 'Save to the trip' : 'Add to the trip'}: ${e.name}`}
            style={({ pressed }) => [styles.add, { borderColor: Accent, backgroundColor: pressed ? AccentTint : theme.background }]}>
            {busy === e.id ? (
              <ThemedText type="small" themeColor="textSecondary">
                …
              </ThemedText>
            ) : (
              <LineIcon name={e.resource ? 'bookmark' : 'plus'} color={Accent} size={16} />
            )}
          </Pressable>
        )}
      </View>
    );
  };

  // "+ Itinerary" (the day the sheet was opened on, else pick a day) and "Ideas"; or Save for guides.
  const actions = (e: Entry, big?: boolean) => {
    const done = added[e.id];
    const size = big ? undefined : ('sm' as const);
    if (done)
      return (
        <View style={styles.doneRow}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>
            ✓ {done.saved ? 'Saved to Resources' : done.day ? `Added to ${addedWhen(done)}` : 'Added to Ideas'}
          </ThemedText>
          {!done.saved && !ideasOnly && done.ids.length === 1 && !e.plans?.[0]?.day ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} onPress={() => setPicking(e)}>
              {done.day ? '· Change day' : '· Pick a day'}
            </ThemedText>
          ) : null}
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => void undo(e)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Undo adding ${e.name}`}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              Undo
            </ThemedText>
          </Pressable>
        </View>
      );
    if (busy === e.id)
      return (
        <ThemedText type="small" themeColor="textSecondary">
          Adding…
        </ThemedText>
      );
    if (e.resource) return <Button label="Save to this trip" size={size} variant="secondary" onPress={() => void add(e)} />;
    const dated = e.plans?.[0]?.day;
    const nights = dated || ideasOnly ? null : nightsFor(e);
    const best = dated || ideasOnly ? null : (nights?.day ?? dayFor(e));
    return (
      <View style={styles.actRow}>
        {ideasOnly ? null : (
          <Button
            label={dated ? 'Add to itinerary' : nights ? `+ ${shortRange(nights.day, nights.endDay)}` : best ? `+ ${dayName(best)}` : '+ Itinerary'}
            size={size}
            onPress={() => (dated || nights ? void add(e) : best ? void add(e, best) : days.length ? setPlacing(e) : void add(e, null))}
          />
        )}
        {dated ? null : <Button label="💡 Ideas" size={size} variant="secondary" onPress={() => void add(e, null)} />}
      </View>
    );
  };

  // Places, stays, experiences, events, guides: a card with its photo. Tap it for a closer look.
  const card = (e: Entry) => {
    const already = added[e.id] || e.resource ? undefined : onTrip(e.name);
    const open = () => (e.resource ? setOpened(asResource(trip.id, e.resource, user?.id ?? '')) : setLooking(e));
    return (
      <View key={e.id} style={[styles.card, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`Look at ${e.name}`}>
          <CardPhoto entry={e} />
          <View style={styles.cardText}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {e.name}
            </ThemedText>
            {e.line ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {e.line}
              </ThemedText>
            ) : null}
            {already ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {already.day ? `On ${dayName(already.day)}` : 'In your ideas'}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        <View style={styles.cardActs}>{actions(e)}</View>
      </View>
    );
  };

  const list = (entries: Entry[], empty: string) =>
    entries.length ? (
      <View style={styles.cards}>{entries.map(card)}</View>
    ) : (
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : empty}
      </ThemedText>
    );

  const askRow = (
    <Pressable
      onPress={() => {
        const where = here ? ` in ${here.name}` : '';
        const ask = q ? `${q}${where}: suggest some for this trip.` : `What should we add to this trip${where}? Suggest a few things that fit our days.`;
        onClose();
        askTripAssistant(trip.id, ask);
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.ask, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundElement : theme.background }]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>✨</ThemedText>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold">Ask the trip assistant</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {q ? `“${q}”${here ? ` in ${here.name}` : ''}` : 'For ideas that fit your days'}
        </ThemedText>
      </View>
      <ThemedText themeColor="textSecondary">›</ThemedText>
    </Pressable>
  );

  const kinds = KINDS.filter((k) => !(ideasOnly && k.value === 'flights') && !(focus === 'activity' && (k.value === 'stays' || k.value === 'flights')));
  const top: { kind: Exclude<Kind, 'top' | 'flights'>; title: string; n: number }[] = [
    ...(focus === 'activity' ? [] : [{ kind: 'stays' as const, title: 'Where to stay', n: 3 }]),
    { kind: 'do', title: 'See & do', n: 4 },
    { kind: 'eat', title: 'Eat & drink', n: 3 },
    { kind: 'experiences', title: 'Experiences', n: 2 },
    { kind: 'events', title: trip.startDate ? 'On while you’re there' : 'Events', n: 2 },
    { kind: 'guides', title: 'Guides & sample days', n: 2 },
  ];

  // A closer look at one thing, inside the sheet: photo, what it is, votes, facts. Then add it from here.
  if (looking) {
    const plan = looking.plans?.[0];
    return (
      <View style={{ gap: Spacing.three }}>
        <Pressable onPress={() => setLooking(null)} hitSlop={8} accessibilityRole="button" style={styles.lookBack}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            ‹ All results
          </ThemedText>
        </Pressable>
        {plan ? (
          <PlaceInfoSheet
            item={{ ...plan, id: `look-${looking.id}`, tripId: trip.id, day: null, time: null, createdBy: '' } as ItineraryItem}
            photoUrl={looking.photoUrl?.startsWith('https://') ? looking.photoUrl : undefined}
            onClose={() => setLooking(null)}
            embedded
          />
        ) : null}
        {/* Only a live price line is new here; the kind and town are already above. */}
        {looking.line?.includes('/night') ? (
          <ThemedText type="small" themeColor="textSecondary">
            {looking.line}
          </ThemedText>
        ) : null}
        {actions(looking, true)}
      </View>
    );
  }

  // Travel in the wizard: just the flight search.
  if (focus === 'travel')
    return (
      <View style={{ gap: Spacing.two }}>
        <FlightFinder trip={trip} cities={cities} people={people} home={user?.homeAirport || user?.homeCity || ''} row={row} />
      </View>
    );
  const what = focus === 'stay' ? 'hotels and stays' : focus === 'activity' ? 'sights, food, tours' : 'hotels, food, sights';

  return (
    <View style={{ gap: Spacing.two }}>
      <SearchBox value={query} onChange={setQuery} placeholder={here ? `Search ${here.name}: ${what}…` : `Search ${what}…`} />
      {cities.length ? (
        <HScroll contentContainerStyle={{ gap: Spacing.one }}>
          {cities.map((c) => (
            <Chip key={c.key} label={c.from ? `${c.name} · ${shortRange(c.from, c.to)}` : c.name} selected={!choosing && c.key === here?.key} onPress={() => { setCityKey(c.key); setChoosing(false); }} />
          ))}
          <Chip label="+ City" selected={choosing} onPress={() => setChoosing(!choosing)} />
        </HScroll>
      ) : null}
      {searched || !here || focus === 'stay' ? null : (
        <HScroll contentContainerStyle={{ gap: Spacing.one }}>
          {kinds.map((k) => (
            <Chip key={k.value} label={k.label} selected={k.value === kind} onPress={() => setKind(k.value)} />
          ))}
        </HScroll>
      )}
      {!focus && !ideasOnly && days.length && (here || searched) && (kind !== 'flights' || searched) ? (
        <View style={styles.toRow}>
          <ThemedText type="small" themeColor="textSecondary">
            Add to
          </ThemedText>
          <HScroll style={{ flex: 1 }} contentContainerStyle={{ gap: Spacing.one }}>
            <Chip label="✨ Best day" selected={!rowPicked} onPress={() => setRowPicked(false)} />
            <Chip label="💡 Ideas" selected={rowPicked && !toDay} onPress={() => { setToDay(null); setRowPicked(true); }} />
            {days.map((d, n) => (
              <Chip key={d} label={`Day ${n + 1} · ${shortRange(d)}`} selected={rowPicked && d === toDay} onPress={() => { setToDay(d); setRowPicked(true); }} />
            ))}
          </HScroll>
        </View>
      ) : null}

      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}

      {(choosing || !here) && (kind !== 'flights' || !here) && !searched ? (
        <WhereTo
          first={!here}
          dreams={user?.dreamDestinations ?? []}
          taken={cities.map((c) => c.key)}
          onPick={pickCity}
          onCancel={here ? () => setChoosing(false) : undefined}
        />
      ) : searched ? (
        <>
          {list(searched, catalog?.q === q && catalog.key === scope.key ? `Nothing called “${q}” near ${here?.name ?? 'here'} yet.` : 'Searching…')}
          {askRow}
        </>
      ) : kind === 'top' ? (
        <View style={{ gap: Spacing.three }}>
          {top.map((t) => {
            const entries = sections[t.kind].slice(0, t.n);
            if (!entries.length) return null;
            return (
              <View key={t.kind} style={{ gap: 2 }}>
                <View style={styles.sectionHead}>
                  <ThemedText type="smallBold">{t.title}</ThemedText>
                  {sections[t.kind].length > t.n ? (
                    <Pressable onPress={() => setKind(t.kind)} hitSlop={8} accessibilityRole="button">
                      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                        View all
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.cards}>{entries.map(card)}</View>
              </View>
            );
          })}
          {!loading && top.every((t) => !sections[t.kind].length) ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nothing listed in {here?.name} yet. Search above, or ask the assistant.
            </ThemedText>
          ) : null}
          {askRow}
        </View>
      ) : kind === 'flights' ? (
        <FlightFinder trip={trip} cities={cities} people={people} home={user?.homeAirport || user?.homeCity || ''} row={row} />
      ) : kind === 'stays' ? (
        <>
          <LiveHotels where={here?.name} from={here?.from ?? trip.startDate ?? undefined} to={here?.to ?? trip.endDate ?? undefined} adults={people} row={card} />
          {sections.stays.length ? (
            <ThemedText type="smallBold" style={{ marginTop: Spacing.one }}>
              Where travellers stay
            </ThemedText>
          ) : null}
          {list(sections.stays, `No hotels listed in ${here?.name} yet. Search above, or add your own.`)}
        </>
      ) : (
        <>
          {list(sections[kind as keyof typeof EMPTY], EMPTY[kind as keyof typeof EMPTY](here?.name ?? 'here'))}
          {askRow}
        </>
      )}

      {opened ? (
        <ResourceSheet
          resource={opened}
          tripId={trip.id}
          items={items}
          days={days}
          editable={!ideasOnly}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </View>
  );
}

/**
 * Where a search in the finder may look: the picked city, or for a country/region tab (a trip to "Spain")
 * the trip's own cities plus anything our map puts inside that country. Catalog hits from anywhere else
 * are dropped.
 */
function searchScope(here: TripCity | undefined, cities: TripCity[]): { key: string; near: string[]; fits: (h: CatalogPlace) => boolean } {
  // No town picked yet (a brand new trip): search everywhere, as before.
  if (!here) return { key: '', near: [''], fits: () => true };
  const cityOfHit = (h: CatalogPlace) => h.placeKey.slice(0, h.placeKey.indexOf('/'));
  const wide = resolvePlace(here.name, { gazetteer: false });
  if (!wide || wide.kind === 'city' || wide.kind === 'airport')
    return { key: here.key, near: [here.name], fits: (h) => cityOfHit(h) === here.key };
  const own = cities.filter((c) => c.key !== here.key);
  const ownKeys = new Set(own.map((c) => c.key));
  return {
    key: here.key,
    near: [here.name, ...own.map((c) => c.name)].slice(0, 6),
    fits: (h) => ownKeys.has(cityOfHit(h)) || !!placeOf(h.location ?? cityOfHit(h))?.keys.includes(wide.key),
  };
}

const PICKED = (tripId: string) => `gmt.findCities.${tripId}`;
function readPicked(tripId: string): TripCity[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PICKED(tripId)) : null;
    const list = raw ? (JSON.parse(raw) as TripCity[]) : [];
    return Array.isArray(list) ? list.filter((c) => c && typeof c.key === 'string' && typeof c.name === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}
function writePicked(tripId: string, list: TripCity[]) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PICKED(tripId), JSON.stringify(list.map(({ key, name }) => ({ key, name }))));
  } catch {
    // Private mode: it just won't be remembered.
  }
}

/** A city from what's typed: cities, and an airport's city ("NRT" → Tokyo). */
function cityHits(typed: string): GeoPlace[] {
  const out: GeoPlace[] = [];
  for (const p of searchPlaces(typed, { limit: 20 })) {
    const city = p.kind === 'city' ? p : p.kind === 'airport' ? cityOfAirport(p.key.slice(2)) : undefined;
    if (city && !out.some((c) => c.key === city.key)) out.push(city);
    if (out.length >= 6) break;
  }
  return out;
}
function cityOfAirport(code: string): GeoPlace | undefined {
  const w = airportWhere(code);
  const p = w ? resolvePlace([w.city, w.region, w.country].filter(Boolean).join(', '), { gazetteer: false }) : undefined;
  return p?.kind === 'city' ? p : undefined;
}
const asTripCity = (p: GeoPlace): TripCity => ({ key: cityKeyOf(p.label) ?? p.name.toLowerCase(), name: p.name });

/**
 * "Where to?": a brand new trip has no towns yet, so Find starts by asking. Type a city (or an airport code);
 * your dream destinations are one tap. Picking one fills Find with its hotels, sights, food and events.
 */
function WhereTo({ first, dreams, taken, onPick, onCancel }: { first: boolean; dreams: string[]; taken: string[]; onPick: (c: TripCity) => void; onCancel?: () => void }) {
  const theme = useTheme();
  const [typed, setTyped] = useState('');
  const hits = useMemo(() => (typed.trim() ? cityHits(typed) : []), [typed]);
  const dreamCities = useMemo(
    () =>
      dreams
        .map((d) => cityHits(d)[0])
        .filter((p): p is GeoPlace => !!p && !taken.includes(asTripCity(p).key))
        .slice(0, 6),
    [dreams, taken],
  );
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {first ? 'Where to?' : 'Another city'}
        </ThemedText>
        {onCancel ? (
          <Pressable onPress={onCancel} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Cancel
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {first ? (
        <ThemedText type="small" themeColor="textSecondary">
          Pick a city to see its hotels, things to do, food and events.
        </ThemedText>
      ) : null}
      <TextInput
        value={typed}
        onChangeText={setTyped}
        placeholder="Tokyo, Lisbon, Cancún…"
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoComplete="off"
        autoFocus={!first}
        accessibilityLabel="City"
        style={[styles.cityInput, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      {hits.length ? (
        <View>
          {hits.map((p, n) => (
            <Pressable
              key={p.key}
              onPress={() => onPick(asTripCity(p))}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cityRow, n > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }, pressed && { opacity: 0.7 }]}>
              <LineIcon name="pin" color={theme.textSecondary} size={18} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {p.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {p.detail}
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </View>
      ) : typed.trim() ? (
        <ThemedText type="small" themeColor="textSecondary">
          No city called “{typed.trim()}”. Try its English name or an airport code.
        </ThemedText>
      ) : dreamCities.length ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            From your dream list
          </ThemedText>
          <View style={styles.chipWrap}>
            {dreamCities.map((p) => (
              <Chip key={p.key} label={p.name} onPress={() => onPick(asTripCity(p))} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const EMPTY: Record<Exclude<Kind, 'top' | 'flights' | 'stays'>, (city: string) => string> = {
  do: (c) => `Nothing to see listed in ${c} yet.`,
  eat: (c) => `No places to eat listed in ${c} yet.`,
  experiences: (c) => `No tours or experiences listed in ${c} yet.`,
  events: (c) => `No big events in ${c} while you’re there.`,
  guides: (c) => `No guides or sample days for ${c} yet.`,
};

/** "Jan 15–18" */
function shortRange(from: string, to?: string) {
  const m = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  if (!to || to === from) return m(from);
  return from.slice(5, 7) === to.slice(5, 7) ? `${m(from)}–${Number(to.slice(8, 10))}` : `${m(from)} – ${m(to)}`;
}

const kindLine = (category: ItineraryItem['category'], subtype: string | undefined, where?: string) =>
  [subtypeOf(category, subtype ?? 'other').label, where].filter(Boolean).join(' · ');

const placeEntry = (p: Place, line?: string): Entry => ({
  id: `p:${p.cityKey}/${p.key}`,
  name: p.title,
  line: line ?? kindLine(p.category, p.subtype, p.area),
  photo: p,
  icon: subtypeOf(p.category, p.subtype).icon,
  plans: [{ category: p.category, subtype: p.subtype, title: p.title, day: null, time: null, details: { location: p.location, photoUrl: p.photoUrl } }],
});

const catalogEntry = (c: CatalogPlace): Entry => {
  const p: PhotoSubject = { title: c.name, category: c.category, subtype: c.subtype ?? (c.category === 'stay' ? 'hotel' : 'sight'), location: c.location };
  return {
    id: `c:${c.placeKey}`,
    name: c.name,
    line: kindLine(p.category, p.subtype, c.location?.split(',')[0]),
    photo: p,
    icon: subtypeOf(p.category, p.subtype).icon,
    plans: [{ category: p.category, subtype: p.subtype, title: c.name, day: null, time: null, details: { location: c.location, googlePlaceId: c.googlePlaceId } }],
  };
};

function buildSections(
  city: City | undefined,
  here: TripCity | undefined,
  events: CityEvent[],
  lists: TravelList[],
  trip: Trip,
  days: string[],
): Record<Exclude<Kind, 'top' | 'flights'>, Entry[]> {
  const places = (city?.places ?? []).filter((p) => !p.dayTrip && !p.operator);
  const groups = new Map(places.map((p) => [p.key, kindOf(p)]));
  const by = (g: 'do' | 'eat') => places.filter((p) => groups.get(p.key)!.group === g).map((p) => placeEntry(p, [groups.get(p.key)!.label, p.area].filter(Boolean).join(' · ')));
  const cityName = here?.name ?? city?.name ?? '';

  const experiences: Entry[] = (city?.experiences ?? []).map((x) => ({
    id: `x:${city!.key}/${x.key}`,
    name: x.name,
    line: [x.places[0]?.title, `${x.trips.length} ${x.trips.length === 1 ? 'trip' : 'trips'}`].filter(Boolean).join(' · '),
    photo: x.places[0] ?? { title: x.name, category: 'activity', subtype: 'tour', location: cityName },
    icon: '🎟️',
    plans: [{ category: 'activity', subtype: x.ideas[0]?.subtype ?? 'tour', title: x.places[0] && x.places.length === 1 ? x.places[0].title : x.name, day: null, time: null, details: { location: cityName } }],
  }));

  const stays: Entry[] = city ? cityStays(city).map((p) => placeEntry(p, [subtypeOf('stay', p.subtype).label, p.area, p.pick].filter(Boolean).join(' · '))) : [];

  // Events: the ones on while the trip is in town (or coming up, for a trip with no dates yet).
  const from = here?.from ?? trip.startDate;
  const to = here?.to ?? trip.endDate;
  const evs: Entry[] = [];
  for (const e of events) {
    const o: Occurrence | undefined = from && to ? occurrencesBetween(e, from, to)[0] : nextOccurrence(e);
    if (!o) continue;
    const { place, tip } = eventAsPlan(e, cityName, o);
    const ideaDay = days.includes(o.start) ? o.start : from && o.start < from && o.end >= from ? from : undefined;
    evs.push({
      id: `e:${e.id}`,
      name: e.name,
      line: [rangeLabel(o), e.area ?? e.venue].filter(Boolean).join(' · '),
      photoUrl: e.photoUrl,
      photo: place,
      icon: '🎉',
      plans: [{ category: place.category, subtype: place.subtype, title: place.title, day: null, time: null, details: { location: place.location, photoUrl: place.photoUrl, notes: tip, ideaDay } }],
    });
  }
  evs.sort((a, b) => (a.line ?? '').localeCompare(b.line ?? ''));

  const guides: Entry[] = [];
  if (city) {
    const g = guideFor(guideKey(city.key), city.name);
    if (g) guides.push({ id: `g:${g.key}`, name: g.title, line: 'Travel guide', icon: '📖', resource: { kind: 'guide', key: g.key, name: g.title, location: city.name, photoUrl: city.photoUrl } });
    for (const d of (city.sampleDays.length ? city.sampleDays : city.days).slice(0, 6)) {
      const h = dayHeart(d);
      guides.push({
        id: `d:${h.key}`,
        name: d.title,
        line: `Sample day · ${d.items.length} ${d.items.length === 1 ? 'stop' : 'stops'}`,
        photoUrl: h.photoUrl,
        icon: '🗓️',
        resource: { ...h, kind: 'day' },
      });
    }
  }
  for (const l of lists.slice(0, 8)) {
    guides.push({
      id: `l:${l.id}`,
      name: l.title,
      line: `List · ${l.items.length} ${l.items.length === 1 ? 'place' : 'places'}`,
      photoUrl: l.items.find((i) => i.photoUrl?.startsWith('https://'))?.photoUrl,
      icon: '📋',
      resource: { kind: 'list', key: l.id, name: l.title, location: cityName },
    });
  }

  return { do: by('do'), eat: by('eat'), experiences, stays, events: evs, guides };
}

const asResource = (tripId: string, r: TripSaveable & { kind: ResourceKind }, by: string): TripResource => ({
  tripId,
  kind: r.kind,
  key: r.key,
  name: r.name,
  location: r.location,
  photoUrl: r.photoUrl,
  addedBy: by,
  createdAt: new Date().toISOString(),
});

const THUMB = 44;
function Thumb({ entry: e }: { entry: Entry }) {
  const theme = useTheme();
  const found = usePlacePhotoFor(e.photoUrl ? null : (e.photo ?? null));
  const url = e.photoUrl ?? found?.url;
  if (url) return <Image source={{ uri: url }} style={[styles.thumb, { backgroundColor: theme.backgroundElement }]} contentFit="cover" transition={150} />;
  return (
    <View style={[styles.thumb, styles.icon, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>{e.icon}</ThemedText>
    </View>
  );
}

/** A card's photo: the thing's own, else a stock photo of its kind (never the same one twice in a row). */
function CardPhoto({ entry: e }: { entry: Entry }) {
  const found = usePlacePhotoFor(e.photoUrl ? null : (e.photo ?? null));
  const url = e.photoUrl?.startsWith('https://') ? e.photoUrl : found?.url;
  const p = e.plans?.[0];
  return <Photo id={e.id} url={url} icon={e.icon} height={130} alt={e.name} standIn={p ? standInFor(p.category, p.subtype, e.name) : undefined} now={!e.photo} tag={false} />;
}

type RowFn = (e: Entry, index: number) => React.ReactNode;

/** Live hotel prices for the nights in this city (Stay22), when the server has a key. Quiet otherwise. */
function LiveHotels({ where, from, to, adults, row }: { where?: string; from?: string; to?: string; adults: number; row: RowFn }) {
  const checkout = to && from && to > from ? to : undefined;
  const { loading, answer } = useHotelSearch(where && from && checkout ? { where, checkin: from, checkout, adults: Math.max(1, adults) } : null);
  if (!where || !from || !checkout) return null;
  if (loading)
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Checking hotel prices for your nights…
      </ThemedText>
    );
  if (!answer?.configured || !answer.hotels.length) return null;
  const nights = answer.nights ?? 1;
  const entries = answer.hotels.slice(0, 8).map((h: HotelResult): Entry => ({
    id: `h:${h.id}`,
    name: h.name,
    line: [h.nightly ? `$${Math.round(h.nightly)}/night` : null, h.rating ? `${h.rating.toFixed(1)}★` : null, h.freeCancellation ? 'Free cancellation' : null].filter(Boolean).join(' · '),
    photoUrl: h.photo,
    icon: '🏨',
    plans: [
      {
        category: 'stay',
        subtype: 'hotel',
        title: h.name,
        day: null,
        time: null,
        details: { location: where, address: h.address, photoUrl: h.photo?.startsWith('https://') ? h.photo : undefined, ideaDay: from, ideaEndDay: checkout },
      },
    ],
  }));
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="smallBold">
        Prices for your {nights} {nights === 1 ? 'night' : 'nights'}
      </ThemedText>
      <View style={styles.cards}>{entries.map((e, n) => row(e, n))}</View>
    </View>
  );
}

/**
 * Flights for the trip: from home to the first city on the first day, back on the last. Nothing is searched
 * until asked (live searches use the plan's allowance), and a picked flight goes straight onto its day with
 * its fare in the budget.
 */
function FlightFinder({ trip, cities, people, home, row }: { trip: Trip; cities: TripCity[]; people: number; home: string; row: RowFn }) {
  const firstCity = cities[0]?.name ?? trip.destination ?? '';
  const [from, setFrom] = useState(findAirport(home)?.code ?? '');
  const [to, setTo] = useState(findAirport(firstCity)?.code ?? '');
  const [depart, setDepart] = useState(trip.startDate ?? '');
  const [ret, setRet] = useState(trip.endDate ?? '');
  const [search, setSearch] = useState<RouteSearch | null>(null);
  const { loading, answer } = useFlightSearch(search);
  const go = () => {
    const f = findAirport(from)?.code ?? from.trim().toUpperCase();
    const t = findAirport(to)?.code ?? to.trim().toUpperCase();
    if (!f || !t || !depart) return;
    setSearch({ from: f, to: t, depart, ret: ret && ret > depart ? ret : undefined, adults: Math.max(1, people) });
  };
  const flights = (answer?.flights ?? []).slice().sort((a, b) => a.price - b.price).slice(0, 10);
  const note = searchUseNote(answer);
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.flightRow}>
        <AirportField label="From" value={from} onChange={setFrom} placeholder="SAN" style={styles.flightField} />
        <AirportField label="To" value={to} onChange={setTo} placeholder="NRT" style={styles.flightField} />
      </View>
      <View style={styles.flightRow}>
        <DateField label="Departure date" value={depart} onChange={setDepart} />
        <DateField label="Return date (optional)" value={ret} onChange={setRet} />
      </View>
      <Button block label={loading && search ? 'Searching…' : 'Search flights'} onPress={go} disabled={!from || !to || !depart || (loading && !!search)} />
      {search && !loading && answer ? (
        flights.length ? (
          <View>
            {flights.map((f, n) => row(flightEntry(f, people), n))}
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {answer.error === 'sign-in' ? 'Sign in to search flights.' : 'No flights found for those dates. Try another day or airport.'}
          </ThemedText>
        )
      ) : null}
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
      {search && answer?.cabin ? null : (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {CABIN_LABELS.economy}, {Math.max(1, people)} {people > 1 ? 'travellers' : 'traveller'}. A picked flight goes on its day with the fare in your budget.
        </ThemedText>
      )}
    </View>
  );
}

function flightEntry(f: SearchFlight, people: number): Entry {
  const legLine = (l: SearchFlight['out']) =>
    `${formatTime(l.depart.slice(11, 16))}${l.arrive ? `–${formatTime(l.arrive.slice(11, 16))}` : ''} · ${l.stops ? `${l.stops} ${l.stops === 1 ? 'stop' : 'stops'}` : 'Nonstop'}`;
  return {
    id: `f:${f.id}`,
    name: `${f.airline || 'Flight'} · $${Math.round(f.price).toLocaleString('en-US')}${f.back ? ' round trip' : ''}`,
    line: [`${f.out.from}→${f.out.to} ${legLine(f.out)}`, f.back ? `back ${legLine(f.back)}` : null].filter(Boolean).join(' · '),
    icon: '✈️',
    plans: [legItem(f.out, f.airline), ...(f.back ? [legItem(f.back, f.airline)] : [])],
    cost: { amount: f.price, currency: f.currency || 'USD', perPerson: false },
  };
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minWidth: 0 },
  thumb: { width: THUMB, height: THUMB, borderRadius: 10 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  add: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.two + 2 },
  toRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  cityInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, fontSize: 16 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flightRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  flightField: { flexGrow: 1, flexBasis: 140, flexShrink: 1 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { flexGrow: 1, flexShrink: 1, flexBasis: 260, borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  cardText: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: 1 },
  cardActs: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.three },
  actRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: 32 },
  lookBack: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, alignSelf: 'flex-start' },
});

import { Image } from '@/components/image';
import { Link, router } from 'expo-router';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setItemCost } from '@/lib/budget';
import { addItem, createTrip, deleteItem, deleteTrip, loadItemsFor, loadMyTrips, PlanLimitError, updateItem } from '@/lib/api';
import { daysBetween, daysUntil, formatDay, monthLabel } from '@/lib/dates';
import { slug } from '@/lib/discover';
import { canEditTrip, canSuggestTrip, getState, selectCurrentUser, selectMyTrips, useStore, type NewItem, type State } from '@/lib/store';
import { scheduleOn } from '@/lib/suggest-day';
import { addTripResource, removeTripResource, RESOURCE_LABEL, tripsWith, type ResourceKind, type TripSaveable } from '@/lib/trip-resources';
import type { ItineraryItem, Trip } from '@/lib/types';
import { askToJoin } from '@/lib/join-prompt';

import { useTabBarSpace } from './main-nav';
import { DayPicker } from './day-picker';
import { ItemSheet } from './itinerary-views';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * The one "Add to trip" picker, used everywhere something can go into a trip: place cards, place pages,
 * lists, lounges, deals, and the "Saved · Add to a trip" bar. A calm sheet with your best-fit trips on
 * top (ones already going to this city, then the soonest and the ones you used last), a handful of
 * rows, Show all and a search for people with lots of trips, and "New trip to <city>". Picking a trip
 * closes it and leaves a small note at the bottom with Undo (and Pick a day, when the trip has dates).
 */

/** What's being added, and where it's from. Either `items` (places, plans) or a saved `resource`. */
export type TripPick = {
  /** "Hash House A Go Go", or "5 places" when adding several. */
  name: string;
  /** The city it's in: picks the suggested trips and names a new trip. */
  where?: string;
  items?: NewItem[];
  /**
   * A price for the first item, saved to the trip's budget when it's added (a searched fare: the whole
   * round trip goes on the flight out). Skipped quietly if the budget tables aren't there yet.
   */
  cost?: { amount: number; currency: string; perPerson: boolean };
  /** A guide, neighbourhood, city, sample day or fare, kept with the trip. */
  resource?: TripSaveable & { kind: ResourceKind };
  /** Name for a trip started from here (default "<where> trip"). */
  newTripTitle?: string;
  /** Dates for a trip started from here (flights: first take-off to last landing). */
  newTripDates?: { start: string; end: string };
  /** Told when it lands in a trip, and again if that's undone. */
  onAdded?: (trip: { id: string; title: string }) => void;
  onUndone?: () => void;
};

type Added = {
  trip: { id: string; title: string };
  pick: TripPick;
  itemIds: string[];
  newTrip: boolean;
  /** Set once it's been put on a day from the note. */
  day?: string;
};

// ---------- Shared state: the open picker and the note after adding ----------

let request: TripPick | null = null;
let added: Added | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Opens the trip picker. Signed-out visitors get the sign-up sheet; the picker opens once they're in. */
export function openTripPicker(pick: TripPick) {
  if (!selectCurrentUser(getState())) {
    askToJoin({ reason: 'add', name: pick.name, resume: () => openTripPicker(pick) });
    return;
  }
  request = pick;
  added = null;
  emit();
}

const closePicker = () => {
  request = null;
  emit();
};
const setAdded = (a: Added | null) => {
  added = a;
  emit();
};

// The trips you added to last, so they come up first next time.
const RECENT_KEY = 'gmt.recentTrips';
let recent: string[] = [];
try {
  if (typeof localStorage !== 'undefined') recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[];
} catch {
  recent = [];
}
function rememberTrip(id: string) {
  recent = [id, ...recent.filter((r) => r !== id)].slice(0, 10);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // Private mode: fine, just no memory.
  }
}

// ---------- Ranking ----------

const isPast = (t: Trip) => !!t.endDate && daysUntil(t.endDate) === null;

/** The city part of a location: "La Jolla, San Diego" → "la jolla". */
const cityOf = (where?: string) => (where ?? '').split(',')[0].trim().toLowerCase();

/**
 * Your trips in the order the picker shows them:
 * - suggested: trips still to come that already go to this city (by destination, title or plans);
 * - others: the rest still to come, on now and soonest first, then undated ones you used or made last;
 * - past: trips that have ended, latest first (only under Show all or a search).
 */
export function rankTrips(trips: Trip[], items: ItineraryItem[], where: string | undefined) {
  const city = cityOf(where);
  const goesThere = (t: Trip) =>
    !!city &&
    [t.title, t.destination ?? '', ...items.filter((i) => i.tripId === t.id).map((i) => `${i.details.location ?? ''} ${i.details.to ?? ''}`)]
      .join(' ')
      .toLowerCase()
      .includes(city);
  const used = (t: Trip) => {
    const i = recent.indexOf(t.id);
    return i < 0 ? 99 : i;
  };
  const order = (a: Trip, b: Trip) => {
    // Dated trips first (on now, then soonest), then undated by last used, then newest.
    const sa = a.startDate ? Date.parse(a.startDate) : Infinity;
    const sb = b.startDate ? Date.parse(b.startDate) : Infinity;
    if (sa !== sb) return sa - sb;
    return used(a) - used(b) || b.createdAt.localeCompare(a.createdAt);
  };
  const live = trips.filter((t) => !isPast(t)).sort(order);
  const suggested = live.filter(goesThere).slice(0, 3);
  const others = live.filter((t) => !suggested.includes(t));
  const past = trips.filter(isPast).sort((a, b) => (b.endDate ?? '').localeCompare(a.endDate ?? ''));
  return { suggested, others, past };
}

/** "In 12 days · San Diego", "On now", "No dates yet", "May 2026". */
function whenLine(t: Trip): string {
  const where = t.destination?.trim();
  let when: string;
  if (isPast(t)) when = new Date(`${t.startDate}T00:00:00Z`).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  else if (!t.startDate) when = t.roughMonth ? `Around ${monthLabel(t.roughMonth)}` : 'No dates yet';
  else {
    const n = daysUntil(t.startDate);
    when = n === null || n === 0 ? 'On now' : n === 1 ? 'Tomorrow' : `In ${n} days`;
  }
  return where ? `${when} · ${where}` : when;
}

// ---------- Host: mounted once in the root layout ----------

/** The picker sheet, the note after adding, and the day picker from that note. */
export function TripPickerHost() {
  const pick = useSyncExternalStore(subscribe, () => request, () => null);
  const note = useSyncExternalStore(subscribe, () => added, () => null);
  const [choosingDay, setChoosingDay] = useState(false);

  // The note stays 8 seconds (paused while a day is being picked).
  useEffect(() => {
    if (!note || choosingDay) return;
    const t = setTimeout(() => {
      if (added === note) setAdded(null);
    }, 8000);
    return () => clearTimeout(t);
  }, [note, choosingDay]);

  return (
    <>
      {pick ? <TripPicker pick={pick} onClose={closePicker} /> : null}
      {note && !choosingDay ? <AddedNote note={note} onPickDay={() => setChoosingDay(true)} /> : null}
      {note && choosingDay ? <DayStep note={note} onDone={() => setChoosingDay(false)} /> : null}
    </>
  );
}

// ---------- The picker ----------

const selectAllItems = (s: State) => s.items;
const FIRST_ROWS = 5;
const SEARCH_FROM = 7;

function TripPicker({ pick, onClose }: { pick: TripPick; onClose: () => void }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const allTrips = useStore(selectMyTrips);
  const items = useStore(selectAllItems);
  // Trips you plan, plus (for plans, not saved guides) trips where you're a contributor: those get ideas.
  const mine = useMemo(
    () =>
      allTrips.filter(
        (t) =>
          // A trip can't be kept inside itself.
          !(pick.resource?.kind === 'trip' && pick.resource.key === t.id) &&
          (canEditTrip(t, user?.id ?? null) || (!pick.resource && canSuggestTrip(t, user?.id ?? null))),
      ),
    [allTrips, user?.id, pick.resource],
  );
  const ideasOnly = (t: Pick<Trip, 'id'>) => {
    const trip = allTrips.find((x) => x.id === t.id);
    return !!trip && !canEditTrip(trip, user?.id ?? null);
  };
  const { suggested, others, past } = useMemo(() => rankTrips(mine, items, pick.where), [mine, items, pick.where]);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const [savedIn, setSavedIn] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resource = pick.resource;
  const list = pick.items ?? [];
  const dated = list.some((i) => i.day);
  const city = pick.where?.split(',')[0].trim();

  // Fresh trips and their plans (for "already in it" and suggestions).
  useEffect(() => {
    if (!user) return;
    void loadMyTrips().then(() => loadItemsFor(selectMyTrips(getState()).map((t) => t.id)).catch(() => undefined));
  }, [user]);

  const tripIds = mine.map((t) => t.id).join(',');
  useEffect(() => {
    if (!resource) return;
    let live = true;
    void tripsWith(resource.kind, resource.key, tripIds ? tripIds.split(',') : []).then((s) => live && setSavedIn(s));
    return () => {
      live = false;
    };
  }, [resource, tripIds]);

  const has = (tripId: string) =>
    resource ? savedIn.has(tripId) : list.length > 0 && list.every((p) => items.some((i) => i.tripId === tripId && slug(i.title) === slug(p.title)));

  const put = async (tripId: string): Promise<string[]> => {
    if (resource) {
      await addTripResource(tripId, resource);
      return [];
    }
    const ids: string[] = [];
    const inTrip = getState().items.filter((i) => i.tripId === tripId);
    // Contributors can only add ideas: dated plans go in without their day.
    const asIdeas = ideasOnly({ id: tripId });
    for (const [n, p] of list.entries()) {
      if (inTrip.some((i) => slug(i.title) === slug(p.title))) continue;
      const id = await addItem(tripId, asIdeas ? { ...p, day: null } : p);
      ids.push(id);
      if (n === 0 && pick.cost) await setItemCost(tripId, id, pick.cost).catch(() => undefined);
    }
    return ids;
  };

  const done = (trip: { id: string; title: string }, itemIds: string[], newTrip: boolean) => {
    rememberTrip(trip.id);
    onClose();
    setAdded({ trip, pick, itemIds, newTrip });
    pick.onAdded?.(trip);
  };

  const save = async (trip: Trip) => {
    setBusy(trip.id);
    setError(null);
    try {
      done({ id: trip.id, title: trip.title }, await put(trip.id), false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const startTrip = async () => {
    setBusy('new');
    setError(null);
    try {
      const title = pick.newTripTitle ?? (city ? `${city} trip` : 'New trip');
      const trip = await createTrip({
        title,
        visibility: 'private',
        coverEmoji: '✈️',
        destination: city,
        ...(pick.newTripDates ? { plannedStart: pick.newTripDates.start, plannedEnd: pick.newTripDates.end } : {}),
      });
      done({ id: trip.id, title: trip.title }, await put(trip.id), true);
    } catch (e) {
      if (e instanceof PlanLimitError) {
        onClose();
        router.push('/pricing');
      } else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const total = suggested.length + others.length + past.length;
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const matches = searching
    ? [...suggested, ...others, ...past].filter((t) => `${t.title} ${t.destination ?? ''}`.toLowerCase().includes(q))
    : [];
  const firstOthers = showAll ? others : others.slice(0, Math.max(2, FIRST_ROWS - suggested.length));
  const hidden = total - suggested.length - firstOthers.length - (showAll ? past.length : 0);

  const sub = resource
    ? `Keeps this ${RESOURCE_LABEL[resource.kind].toLowerCase()} with the trip, under its Resources.`
    : dated
      ? 'It goes onto the trip’s days.'
      : 'It goes into the trip’s Ideas, ready to put on a day.';

  const row = (t: Trip, first: boolean) => {
    const already = has(t.id);
    return (
      <Pressable
        key={t.id}
        disabled={already || !!busy}
        onPress={() => save(t)}
        accessibilityRole="button"
        accessibilityLabel={already ? `${t.title}, already in it` : `Add to ${t.title}`}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.row,
          !first && { borderTopWidth: 1, borderColor: theme.backgroundSelected },
          (hovered || pressed) && !already && { backgroundColor: theme.backgroundElement },
        ]}>
        <View style={[styles.thumb, { backgroundColor: theme.backgroundElement }]}>
          {t.coverUrl ? (
            <Image source={{ uri: t.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <ThemedText style={styles.emoji}>{t.coverEmoji || '✈️'}</ThemedText>
          )}
        </View>
        <View style={{ flex: 1, gap: 1, opacity: already ? 0.55 : 1 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {t.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {ideasOnly(t) ? `${whenLine(t)} · As an idea` : whenLine(t)}
          </ThemedText>
        </View>
        {already ? (
          <View style={styles.inIt}>
            <LineIcon name="check" color={theme.textSecondary} size={14} />
            <ThemedText type="small" themeColor="textSecondary">
              In it
            </ThemedText>
          </View>
        ) : busy === t.id ? (
          <ThemedText type="small" themeColor="textSecondary">
            Adding…
          </ThemedText>
        ) : null}
      </Pressable>
    );
  };

  const group = (label: string | null, trips: Trip[]) =>
    trips.length ? (
      <View key={label ?? 'trips'} style={{ gap: Spacing.one }}>
        {label ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
            {label}
          </ThemedText>
        ) : null}
        <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>{trips.map((t, i) => row(t, i === 0))}</View>
      </View>
    ) : null;

  return (
    <ItemSheet onClose={onClose}>
      <View style={[styles.panel, { backgroundColor: theme.background }]}>
        <View style={styles.head}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
              Add to a trip
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              <ThemedText type="smallBold">{pick.name}</ThemedText>. {sub}
            </ThemedText>
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
            <LineIcon name="x" color={theme.textSecondary} size={18} />
          </Pressable>
        </View>

        {total >= SEARCH_FROM ? (
          <View style={[styles.search, { borderColor: theme.backgroundSelected }]}>
            <LineIcon name="search" color={theme.textSecondary} size={15} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={`Search your ${total} trips`}
              placeholderTextColor={theme.textSecondary}
              maxLength={60}
              style={[styles.searchInput, { color: theme.text }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
            />
            {searching ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
                <LineIcon name="x" color={theme.textSecondary} size={14} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {searching ? (
          matches.length ? (
            group(null, matches)
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              No trips called “{query.trim()}”.
            </ThemedText>
          )
        ) : (
          <>
            {group(suggested.length ? 'Suggested' : null, suggested)}
            {group(suggested.length ? 'Your other trips' : null, firstOthers)}
            {showAll ? group('Past trips', past) : null}
            {hidden > 0 ? (
              <Pressable onPress={() => setShowAll(true)} hitSlop={6} accessibilityRole="button" style={styles.more}>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
                  Show all {total} trips
                </ThemedText>
              </Pressable>
            ) : null}
          </>
        )}

        <Pressable
          disabled={!!busy}
          onPress={startTrip}
          accessibilityRole="button"
          style={({ pressed }) => [styles.newTrip, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name="plus" color={Accent} size={16} />
          <ThemedText type="smallBold" style={{ color: Accent, flex: 1 }}>
            {busy === 'new' ? 'Starting it…' : city ? `New trip to ${city}` : 'New trip'}
          </ThemedText>
        </Pressable>

        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    </ItemSheet>
  );
}

// ---------- The note after adding ----------

/** The one item added, if it's an undated idea that could go on one of the trip's days. */
function schedulable(note: Added): { idea: ItineraryItem; days: string[] } | null {
  if (note.itemIds.length !== 1 || note.day) return null;
  const s = getState();
  const trip = s.trips.find((t) => t.id === note.trip.id);
  const idea = s.items.find((i) => i.id === note.itemIds[0]);
  if (!trip?.startDate || !trip.endDate || !idea || idea.day) return null;
  // Only planners put ideas on a day.
  if (!canEditTrip(trip, s.currentUserId)) return null;
  return { idea, days: daysBetween(trip.startDate, trip.endDate) };
}

async function undo(note: Added) {
  setAdded(null);
  try {
    if (note.pick.resource) await removeTripResource({ tripId: note.trip.id, kind: note.pick.resource.kind, key: note.pick.resource.key });
    for (const id of note.itemIds) await deleteItem(note.trip.id, id);
    if (note.newTrip) await deleteTrip(note.trip.id);
    note.pick.onUndone?.();
  } catch {
    // Leave it: the trip still shows what's in it.
  }
}

function AddedNote({ note, onPickDay }: { note: Added; onPickDay: () => void }) {
  const theme = useTheme();
  // Clear of the bottom tabs on phones and tablets.
  const tabSpace = useTabBarSpace();
  const bg = theme.background;
  const canPickDay = !!schedulable(note);
  // Each kind lands in its own tab: reading material under Resources, undated plans under Ideas.
  const dated = !!note.day || !!note.pick.items?.some((i) => i.day);
  const tab = note.pick.resource ? 'resources' : dated ? null : 'ideas';
  const what = dated ? (note.day ? `On ${formatDay(note.day)} in` : 'Added to') : note.pick.resource ? 'Added to Resources in' : 'Added to Ideas in';
  return (
    <View style={[styles.noteWrap, tabSpace ? { bottom: Spacing.three + tabSpace } : null]} pointerEvents="box-none">
      <View style={[styles.note, { backgroundColor: theme.text }]} accessibilityLiveRegion="polite">
        <ThemedText type="small" numberOfLines={2} style={{ color: bg, flexShrink: 1 }}>
          {what}{' '}
          <Link href={tab ? `/trips/${note.trip.id}?tab=${tab}` : `/trips/${note.trip.id}`} onPress={() => setAdded(null)}>
            <ThemedText type="small" style={{ color: bg, fontWeight: '700', textDecorationLine: 'underline' }}>
              {note.trip.title}
            </ThemedText>
          </Link>
        </ThemedText>
        {canPickDay ? (
          <Pressable onPress={onPickDay} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: '#7FD8C6', fontWeight: '700' }}>
              Pick a day
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable onPress={() => void undo(note)} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" style={{ color: bg, fontWeight: '700' }}>
            Undo
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

/** "Which day?" for the idea just added, reusing the trip page's day picker. */
function DayStep({ note, onDone }: { note: Added; onDone: () => void }) {
  const fit = schedulable(note);
  const tripItems = useStore((s: State) => s.items).filter((i) => i.tripId === note.trip.id);
  useEffect(() => {
    if (!fit) onDone();
  }, [fit, onDone]);
  if (!fit) return null;
  return (
    <DayPicker
      idea={fit.idea}
      items={tripItems}
      days={fit.days}
      note={`Putting ${fit.idea.title} on a day in ${note.trip.title}.`}
      action="Put it on this day"
      onClose={onDone}
      onPick={(day) => {
        onDone();
        void updateItem(note.trip.id, fit.idea.id, scheduleOn(fit.idea, day))
          .then(() => setAdded({ ...note, day }))
          .catch(() => undefined);
      }}
    />
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.three, borderRadius: 18, padding: Spacing.four },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  close: { padding: 4, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  list: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  thumb: { width: 36, height: 36, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 18, lineHeight: 22 },
  inIt: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  more: { alignSelf: 'flex-start', paddingVertical: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: Spacing.two },
  newTrip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4 },
  noteWrap: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing.four,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    zIndex: 60,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    borderRadius: 14,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    maxWidth: 520,
    boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
  },
});

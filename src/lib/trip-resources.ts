/**
 * Saved for this trip: guides (lists), neighbourhoods, cities, sample days, flight fares and other
 * travellers' trips kept with a trip while
 * it's being planned (trip-resources.sql). They sit on the trip's Resources tab. Places and
 * experiences go into the trip as ideas instead (SaveToTrip), so they never land here.
 *
 * Only people on the trip see them; planners add and remove them. Same kind/key as hearts, so a saved
 * thing links back to its page with heartHref().
 */
import { useEffect, useSyncExternalStore } from 'react';

import type { FlightDeal } from './deals';
import { heartHref, type Heartable, type HeartKind } from './hearts';
import * as store from './store';
import { watchChannel } from './live-channels';
import { liveOr } from './live';
import { isSupabaseConfigured, supabase } from './supabase';

/** 'trip': someone else's public trip, kept to borrow from (key: its id). */
export type ResourceKind = Extract<HeartKind, 'city' | 'area' | 'list' | 'day' | 'guide' | 'country' | 'route'> | 'flight' | 'trip';
export const RESOURCE_KINDS: ResourceKind[] = ['flight', 'route', 'trip', 'guide', 'list', 'area', 'day', 'city', 'country'];
export const isResourceKind = (k: string): k is ResourceKind => (RESOURCE_KINDS as string[]).includes(k);

/**
 * Something that can be saved to a trip: anything with a Save bookmark (places go in as ideas), or a
 * flight fare. A fare keeps a snapshot of what was seen in `fare`, since live prices change.
 */
export type TripSaveable = Omit<Heartable, 'kind'> & { kind: HeartKind | 'flight' | 'trip'; fare?: SavedFare };

/** A flight fare as it was when saved: the deal itself, and when its price was seen. */
export type SavedFare = FlightDeal & { seenAt: string };

/** A trip save's key for a fare: route and dates (the same fare saved twice is one save). */
export const fareKey = (d: FlightDeal) => [d.from, d.to, d.depart, d.return || 'oneway'].join('-');

export type TripResource = {
  tripId: string;
  kind: ResourceKind;
  key: string;
  name: string;
  location?: string;
  photoUrl?: string;
  /** Flights: the fare as it was seen. */
  fare?: SavedFare;
  addedBy: string;
  createdAt: string;
};

/** What a trip save is called on its card. */
export const RESOURCE_LABEL: Record<ResourceKind, string> = { flight: 'Flight', trip: 'Trip', list: 'Guide', area: 'Neighbourhood', day: 'Sample day', city: 'City', guide: 'Travel guide', country: 'Country', route: 'Route' };

/** A saved thing's own page. */
export const resourceHref = (r: Pick<TripResource, 'kind' | 'key'>): string =>
  r.kind === 'trip' ? `/trips/${r.key}` : heartHref({ kind: r.kind as HeartKind, key: r.key });

const NEEDS_GUIDES = 'Saving travel guides to a trip needs a quick database update first: run guide-saves.sql in Supabase.';
const NEEDS_TRIPS = 'Saving trips to a trip needs a quick database update first: run trip-resource-trips.sql in Supabase.';
const NEEDS_COUNTRIES = 'Saving countries to a trip needs a quick database update first: run trip-resource-countries.sql in Supabase.';
const NEEDS_ROUTES = 'Saving routes to a trip needs a quick database update first: run trip-resource-routes.sql in Supabase.';
const NEEDS_FLIGHTS = 'Saving flights to a trip needs a quick database update first: run trip-resource-flights.sql in Supabase.';
export const NEEDS_TRIP_RESOURCES = 'Saving to a trip needs a quick database update first: run trip-resources.sql in Supabase.';

type Row = {
  trip_id: string;
  kind: ResourceKind;
  key: string;
  name: string;
  location: string | null;
  photo_url: string | null;
  details?: SavedFare | null;
  added_by: string;
  created_at: string;
};

const toResource = (r: Row): TripResource => ({
  tripId: r.trip_id,
  kind: r.kind,
  key: r.key,
  name: r.name,
  location: r.location ?? undefined,
  photoUrl: r.photo_url ?? undefined,
  fare: r.kind === 'flight' && r.details ? r.details : undefined,
  addedBy: r.added_by,
  createdAt: r.created_at,
});

// ---------- Cache: one list per trip ----------

const EMPTY: TripResource[] = [];
const byTrip = new Map<string, TripResource[]>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const put = (tripId: string, list: TripResource[]) => {
  byTrip.set(tripId, list);
  listeners.forEach((fn) => fn());
};
const same = (a: Pick<TripResource, 'kind' | 'key'>, b: Pick<TripResource, 'kind' | 'key'>) => a.kind === b.kind && a.key === b.key;

/** Loads what's saved for a trip (oldest first). Quietly empty before trip-resources.sql has been run. */
export async function loadTripResources(tripId: string) {
  if (!supabase) return;
  const { data, error } = await supabase.from('trip_resources').select('*').eq('trip_id', tripId).order('created_at');
  if (error) return;
  put(tripId, ((data ?? []) as Row[]).map(toResource));
}

/**
 * A trip's saves, for the people on it: pass enabled = false for everyone else and nothing is fetched.
 * Loads once, then follows co-planners' changes while the trip is open.
 */
export function useTripResources(tripId: string, enabled: boolean): TripResource[] {
  useEffect(() => {
    if (!enabled || !supabase) return;
    void loadTripResources(tripId);
    const reload = () => void loadTripResources(tripId);
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    return liveOr(
      `trip-members:${tripId}`,
      (c) => c.table === 'trip_resources' && reload(),
      () =>
        watchChannel(`trip-resources:${tripId}`, (client) =>
          client
            .channel(`trip-resources:${tripId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_resources', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_resources' }, reload)
            .subscribe(),
        ),
    );
  }, [tripId, enabled]);
  const list = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? list : EMPTY;
}

/** Which of these trips already have this thing saved (for "Already saved" in the trip picker). */
export async function tripsWith(kind: ResourceKind, key: string, tripIds: string[]): Promise<Set<string>> {
  const known = new Set(tripIds.filter((id) => byTrip.get(id)?.some((r) => same(r, { kind, key }))));
  if (!supabase || !tripIds.length) return known;
  const { data, error } = await supabase.from('trip_resources').select('trip_id').eq('kind', kind).eq('key', key).in('trip_id', tripIds);
  if (error) return known;
  for (const r of (data ?? []) as { trip_id: string }[]) known.add(r.trip_id);
  return known;
}

/** Keeps a guide, neighbourhood, city or sample day with a trip. Saving it again does nothing. */
export async function addTripResource(tripId: string, thing: TripSaveable & { kind: ResourceKind }): Promise<void> {
  const user = store.selectCurrentUser(store.getState());
  if (!user) throw new Error('Sign in first.');
  const resource: TripResource = {
    tripId,
    kind: thing.kind,
    key: thing.key,
    name: thing.name.trim().slice(0, 160) || 'Saved',
    location: thing.location?.trim().slice(0, 120) || undefined,
    // Only web photos travel, as with hearts.
    photoUrl: thing.photoUrl?.startsWith('https://') && thing.photoUrl.length <= 800 ? thing.photoUrl : undefined,
    fare: thing.kind === 'flight' ? thing.fare : undefined,
    addedBy: user.id,
    createdAt: new Date().toISOString(),
  };
  const before = byTrip.get(tripId) ?? EMPTY;
  if (before.some((r) => same(r, resource))) return;
  put(tripId, [...before, resource]);
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from('trip_resources').upsert(
    {
      trip_id: tripId,
      kind: resource.kind,
      key: resource.key,
      name: resource.name,
      location: resource.location ?? null,
      photo_url: resource.photoUrl ?? null,
      // Only sent for fares, so saving a guide or day still works before trip-resource-flights.sql is run.
      ...(resource.fare ? { details: resource.fare } : {}),
      added_by: user.id,
    },
    { onConflict: 'trip_id,kind,key', ignoreDuplicates: true },
  );
  if (error) {
    put(tripId, before);
    if (resource.kind === 'guide' && /kind_check/i.test(error.message)) throw new Error(NEEDS_GUIDES);
    if (resource.kind === 'trip' && /kind_check/i.test(error.message)) throw new Error(NEEDS_TRIPS);
    if (resource.kind === 'country' && /kind_check/i.test(error.message)) throw new Error(NEEDS_COUNTRIES);
    if (resource.kind === 'route' && /kind_check/i.test(error.message)) throw new Error(NEEDS_ROUTES);
    if (resource.kind === 'flight' && /details|kind_check|schema cache/i.test(error.message)) throw new Error(NEEDS_FLIGHTS);
    if (/relation|schema cache|does not exist/i.test(error.message)) throw new Error(NEEDS_TRIP_RESOURCES);
    throw new Error(error.message);
  }
}

/** Takes a save off a trip. */
export async function removeTripResource(r: Pick<TripResource, 'tripId' | 'kind' | 'key'>): Promise<void> {
  const before = byTrip.get(r.tripId) ?? EMPTY;
  put(
    r.tripId,
    before.filter((x) => !same(x, r)),
  );
  if (!supabase) return;
  const { error } = await supabase.from('trip_resources').delete().eq('trip_id', r.tripId).eq('kind', r.kind).eq('key', r.key);
  if (error) {
    put(r.tripId, before);
    throw new Error(error.message);
  }
}

/** A saved sample day's source: the public trip and date it came from ("<city key>|<date>~<trip id>"). */
export function sampleDaySource(key: string): { cityKey: string; day: string; tripId: string } | null {
  const bar = key.indexOf('|');
  if (bar < 0) return null;
  const id = key.slice(bar + 1);
  const tilde = id.indexOf('~');
  if (tilde < 0) return null;
  return { cityKey: key.slice(0, bar), day: id.slice(0, tilde), tripId: id.slice(tilde + 1) };
}

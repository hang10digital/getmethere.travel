/**
 * Saved for this trip: guides (lists), neighbourhoods, cities and sample days kept with a trip while
 * it's being planned (trip-resources.sql). They sit at the top of the trip's Ideas tab. Places and
 * experiences go into the trip as ideas instead (SaveToTrip), so they never land here.
 *
 * Only people on the trip see them; planners add and remove them. Same kind/key as hearts, so a saved
 * thing links back to its page with heartHref().
 */
import { useEffect, useSyncExternalStore } from 'react';

import type { Heartable, HeartKind } from './hearts';
import * as store from './store';
import { isSupabaseConfigured, supabase } from './supabase';

export type ResourceKind = Extract<HeartKind, 'city' | 'area' | 'list' | 'day'>;
export const RESOURCE_KINDS: ResourceKind[] = ['list', 'area', 'day', 'city'];
export const isResourceKind = (k: HeartKind): k is ResourceKind => (RESOURCE_KINDS as HeartKind[]).includes(k);

export type TripResource = {
  tripId: string;
  kind: ResourceKind;
  key: string;
  name: string;
  location?: string;
  photoUrl?: string;
  addedBy: string;
  createdAt: string;
};

/** What a trip save is called on its card. */
export const RESOURCE_LABEL: Record<ResourceKind, string> = { list: 'Guide', area: 'Neighbourhood', day: 'Sample day', city: 'City' };

export const NEEDS_TRIP_RESOURCES = 'Saving to a trip needs a quick database update first: run trip-resources.sql in Supabase.';

type Row = {
  trip_id: string;
  kind: ResourceKind;
  key: string;
  name: string;
  location: string | null;
  photo_url: string | null;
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
    const client = supabase;
    void loadTripResources(tripId);
    const reload = () => void loadTripResources(tripId);
    const channel = client
      .channel(`trip-resources:${tripId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_resources', filter: `trip_id=eq.${tripId}` }, reload)
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_resources' }, reload)
      .subscribe();
    return () => void client.removeChannel(channel);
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
export async function addTripResource(tripId: string, thing: Heartable & { kind: ResourceKind }): Promise<void> {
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
      added_by: user.id,
    },
    { onConflict: 'trip_id,kind,key', ignoreDuplicates: true },
  );
  if (error) {
    put(tripId, before);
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

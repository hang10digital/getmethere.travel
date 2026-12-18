import { useEffect, useSyncExternalStore } from 'react';

import { watchChannel } from './live-channels';
import { liveOr } from './live';
import { supabase } from './supabase';

/**
 * 👍 / 👎 on the plans and ideas of a trip, so a big group can show what they'd like without changing
 * anything. Everyone on the trip sees the votes; planners and contributors cast them, one each per plan
 * (tap again to take it back). Lives in trip_item_votes (trip-contributors.sql). Demo mode keeps them
 * in memory only.
 */
export type TripVote = { itemId: string; userId: string; vote: 1 | -1; /** When it was cast (ISO). */ at?: string };

type Entry = { votes: TripVote[]; missingTable?: boolean };
const byTrip = new Map<string, Entry>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { votes: [] };

function setTrip(tripId: string, entry: Entry) {
  byTrip.set(tripId, entry);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

type Row = { item_id: string; user_id: string; vote: number; created_at?: string };

async function load(tripId: string) {
  if (!supabase) return;
  const { data, error } = await supabase.from('trip_item_votes').select('item_id, user_id, vote, created_at').eq('trip_id', tripId);
  // Before trip-contributors.sql has been run the table doesn't exist: no votes, and no vote buttons.
  if (error) return setTrip(tripId, { votes: [], missingTable: true });
  setTrip(tripId, { votes: (data as Row[]).map((r) => ({ itemId: r.item_id, userId: r.user_id, vote: r.vote === -1 ? -1 : 1, at: r.created_at })) });
}

/** A trip's votes, for the people on it (pass enabled = false for anyone else). Stays live while open. */
export function useTripVotes(tripId: string, enabled: boolean): Entry {
  useEffect(() => {
    if (!enabled || !supabase) return;
    void load(tripId);
    const reload = () => void load(tripId);
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    return liveOr(
      `trip-members:${tripId}`,
      (c) => c.table === 'trip_item_votes' && reload(),
      () =>
        watchChannel(`votes:${tripId}`, (client) =>
          client
            .channel(`votes:${tripId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_item_votes', filter: `trip_id=eq.${tripId}` }, reload)
            // Deletes can't be filtered by trip, so this hears every taken-back vote on the site: reload only
            // for one of ours (its old row carries the primary key: item and user).
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_item_votes' }, (payload) => {
              const old = payload.old as { item_id?: string; user_id?: string } | undefined;
              const mine = byTrip.get(tripId)?.votes ?? [];
              if (!old?.item_id || mine.some((v) => v.itemId === old.item_id && v.userId === old.user_id)) reload();
            })
            .subscribe(),
        ),
    );
  }, [tripId, enabled]);
  const entry = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? entry : EMPTY;
}

/** Your vote on one plan: 1, -1, or null to take it back. Shows straight away, then saves. */
export async function setTripVote(tripId: string, itemId: string, userId: string, vote: 1 | -1 | null) {
  const before = byTrip.get(tripId) ?? EMPTY;
  const others = before.votes.filter((v) => !(v.itemId === itemId && v.userId === userId));
  setTrip(tripId, { ...before, votes: vote ? [...others, { itemId, userId, vote, at: new Date().toISOString() }] : others });
  if (!supabase) return;
  const { error } = vote
    ? await supabase.from('trip_item_votes').upsert({ item_id: itemId, trip_id: tripId, user_id: userId, vote, created_at: new Date().toISOString() })
    : await supabase.from('trip_item_votes').delete().eq('item_id', itemId).eq('user_id', userId);
  if (error) {
    setTrip(tripId, before);
    throw new Error(/trip_item_votes|schema cache/.test(error.message) ? 'Votes need a database update first: run trip-contributors.sql.' : error.message);
  }
}

/**
 * A poll's votes: one 👍 per person, on the option they backed last. Plans that each had someone's 👍 before
 * they were joined into a poll would otherwise count that person twice.
 */
export function pollVotes(set: { id: string }[], votes: TripVote[]): Map<string, TripVote> {
  const ids = new Set(set.map((i) => i.id));
  const byUser = new Map<string, TripVote>();
  for (const v of votes) {
    if (v.vote !== 1 || !ids.has(v.itemId)) continue;
    const had = byUser.get(v.userId);
    if (!had || (v.at ?? '') > (had.at ?? '')) byUser.set(v.userId, v);
  }
  return byUser;
}

/**
 * Numbers for the Plan & billing page (/account/billing): this month's free uses and how full your trips are.
 * Everything here reads functions that already exist (usage-allowance.sql, trip-storage-limits.sql,
 * trip-people-cap.sql), so the page needs no SQL of its own. Each read fails soft: the page just leaves that line out.
 */
import { tripPeople } from './api';
import type { MeteredUse } from './plans';
import { supabase } from './supabase';
import type { Trip } from './types';

/** Free uses you've had this calendar month (UTC), by kind. Demo mode has none. */
export async function myMonthUsage(): Promise<Record<MeteredUse, number> | null> {
  if (!supabase) return { flight_lookup: 0, flight_search: 0 };
  const { data, error } = await supabase.rpc('my_usage');
  if (error || !data) return null;
  const d = data as Partial<Record<MeteredUse, number>>;
  return { flight_lookup: d.flight_lookup ?? 0, flight_search: d.flight_search ?? 0 };
}

/** Bytes stored in one trip's Files. Null when it can't be read (demo mode, or not a planner on the trip). */
async function tripStorageBytes(tripId: string): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('trip_storage_used', { trip: tripId });
  if (error || data === null || data === undefined) return null;
  return Number(data);
}

export type TripFill = { trip: Trip; people: number; peopleCap: number | null; bytes: number | null };

/**
 * People and file space for your own trips that are still ahead (or undated), newest first, at most `max`.
 * Past and archived trips can't grow, so they're left out.
 */
export async function tripFill(trips: Trip[], max = 8): Promise<TripFill[]> {
  const today = new Date().toISOString().slice(0, 10);
  const live = trips.filter((t) => !t.archived && (!t.endDate || t.endDate >= today)).slice(0, max);
  return Promise.all(
    live.map(async (trip) => {
      const [people, bytes] = await Promise.all([tripPeople(trip).catch(() => ({ count: 1, cap: null })), tripStorageBytes(trip.id).catch(() => null)]);
      return { trip, people: people.count, peopleCap: people.cap, bytes };
    }),
  );
}

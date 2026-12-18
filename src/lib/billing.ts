/**
 * Numbers for Plan & billing (/settings/account) and Travel credits (/credits): this month's free uses, your
 * Travel credit balance and how full your trips are. Each read fails soft: the page just leaves that line out.
 * File space needs my-trip-storage.sql; everything else reads functions that already exist.
 */
import { useEffect, useState } from 'react';

import { getAiCredits, onCreditsChange, type AiCredits } from './ai-trip';
import { tripPeople } from './api';
import type { MeteredUse } from './plans';
import { supabase } from './supabase';
import type { PlanId, Trip } from './types';

/** Free uses you've had this calendar month (UTC), by kind. Demo mode has none. */
export async function myMonthUsage(): Promise<Record<MeteredUse, number> | null> {
  if (!supabase) return { flight_lookup: 0, flight_search: 0, flight_watch: 0, voice: 0 };
  const { data, error } = await supabase.rpc('my_usage');
  if (error || !data) return null;
  const d = data as Partial<Record<MeteredUse, number>>;
  return { flight_lookup: d.flight_lookup ?? 0, flight_search: d.flight_search ?? 0, flight_watch: d.flight_watch ?? 0, voice: d.voice ?? 0 };
}

/** Bytes stored in each of your own trips' Files (my-trip-storage.sql). Empty when it can't be read. */
async function myTripStorage(ids: string[]): Promise<Map<string, number>> {
  if (!supabase || !ids.length) return new Map();
  const { data, error } = await supabase.rpc('my_trip_storage', { p_trips: ids });
  if (error || !data) return new Map();
  return new Map((data as { trip_id: string; bytes: number }[]).map((r) => [r.trip_id, Number(r.bytes)]));
}

export type TripFill = { trip: Trip; people: number; peopleCap: number | null; bytes: number | null };

/**
 * People and file space for your own trips that are still ahead (or undated), at most `max`.
 * Past and archived trips can't grow, so they're left out.
 */
export async function tripFill(trips: Trip[], max = 8): Promise<TripFill[]> {
  const today = new Date().toISOString().slice(0, 10);
  const live = trips.filter((t) => !t.archived && (!t.endDate || t.endDate >= today)).slice(0, max);
  const [storage, people] = await Promise.all([
    myTripStorage(live.map((t) => t.id)).catch(() => new Map<string, number>()),
    Promise.all(live.map((t) => tripPeople(t).catch(() => ({ count: 1, cap: null as number | null })))),
  ]);
  return live.map((trip, i) => ({ trip, people: people[i].count, peopleCap: people[i].cap, bytes: storage.get(trip.id) ?? null }));
}

/** Your Travel credit balance, kept in step with the top nav pill. undefined = loading, null = can't be read. */
export function useTravelCredits(plan: PlanId | null | undefined): AiCredits | null | undefined {
  const [c, setC] = useState<AiCredits | null | undefined>(undefined);
  useEffect(() => {
    if (!plan) return;
    let live = true;
    const off = onCreditsChange((n) => live && setC(n));
    getAiCredits(plan)
      .then((n) => live && setC(n))
      .catch(() => live && setC(null));
    return () => {
      live = false;
      off();
    };
  }, [plan]);
  return plan ? c : null;
}

/**
 * Welcome credits held back for this account (free-credit-guard.sql): they wait until the email is confirmed,
 * and for accounts from a busy network until the account is a week old and has a trip or list. Null when
 * nothing is waiting (or before the SQL has run).
 */
export function useWaitingWelcomeCredits(signedIn: boolean): { pending: number; confirmed: boolean; held: boolean } | null {
  const [w, setW] = useState<{ pending: number; confirmed: boolean; held: boolean } | null>(null);
  useEffect(() => {
    if (!signedIn || !supabase) return;
    let live = true;
    void supabase.rpc('my_trial_status').then(({ data, error }) => {
      if (!live || error || !data) return;
      const d = data as { pending?: number; confirmed?: boolean; held?: boolean };
      setW((d.pending ?? 0) > 0 ? { pending: d.pending ?? 0, confirmed: !!d.confirmed, held: !!d.held } : null);
    });
    return () => {
      live = false;
    };
  }, [signedIn]);
  return signedIn ? w : null;
}

import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';

/** yes = I can go that day, maybe = I could probably make it, no = I can't. No row = not answered yet. */
export type Avail = 'yes' | 'maybe' | 'no';
export type AvailRow = { userId: string; day: string; status: Avail };

const NEEDS_SQL = 'Picking dates needs a database update first: run group-trip-tools.sql.';

/** Everyone's days for a trip (people on the trip only), and a way to change your own. */
export function useTripAvailability(tripId: string, me: string | undefined, enabled: boolean) {
  const [rows, setRows] = useState<AvailRow[]>([]);
  const [missing, setMissing] = useState(false);

  const fetchRows = useCallback(async (): Promise<AvailRow[] | 'missing' | null> => {
    if (!supabase || !enabled) return null;
    const { data, error } = await supabase.from('trip_availability').select('user_id, day, status').eq('trip_id', tripId).limit(5000);
    if (error) return 'missing';
    return (data ?? []).map((r) => ({ userId: r.user_id as string, day: r.day as string, status: r.status as Avail }));
  }, [tripId, enabled]);
  const load = useCallback(async () => {
    const got = await fetchRows();
    if (got === 'missing') setMissing(true);
    else if (got) setRows(got);
  }, [fetchRows]);
  useEffect(() => {
    let live = true;
    void fetchRows().then((got) => {
      if (!live) return;
      if (got === 'missing') setMissing(true);
      else if (got) setRows(got);
    });
    return () => {
      live = false;
    };
  }, [fetchRows]);

  /** Set (or clear, with null) your answer for several days at once. */
  const set = useCallback(
    async (days: string[], status: Avail | null) => {
      if (!me || !days.length) return;
      const keep = rows.filter((r) => !(r.userId === me && days.includes(r.day)));
      setRows(status ? [...keep, ...days.map((day) => ({ userId: me, day, status }))] : keep);
      if (!supabase) return;
      const q = status
        ? supabase.from('trip_availability').upsert(days.map((day) => ({ trip_id: tripId, user_id: me, day, status })), { onConflict: 'trip_id,user_id,day' })
        : supabase.from('trip_availability').delete().eq('trip_id', tripId).eq('user_id', me).in('day', days);
      const { error } = await q;
      if (error) {
        void load();
        throw new Error(/trip_availability|schema cache/.test(error.message) ? NEEDS_SQL : error.message);
      }
    },
    [rows, me, tripId, load],
  );

  return { rows, missing, set, reload: load };
}

const DAY = 86_400_000;
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

export type Window = { start: string; end: string; days: number; /** People free every day of it. */ everyone: string[]; /** Of those, how many only said maybe on some day. */ maybes: number };

/**
 * The best stretches of days of at least `minDays` where the most people can go (counting maybes), best first.
 * A stretch is a run of days where the same people are all free; a window is the longest run for each group size.
 */
export function bestWindows(rows: AvailRow[], people: string[], minDays: number, limit = 3): Window[] {
  const byDay = new Map<string, Map<string, Avail>>();
  for (const r of rows) {
    if (!people.includes(r.userId) || r.status === 'no') continue;
    const m = byDay.get(r.day) ?? new Map<string, Avail>();
    m.set(r.userId, r.status);
    byDay.set(r.day, m);
  }
  const days = [...byDay.keys()].sort();
  if (!days.length || !people.length) return [];
  const found: Window[] = [];
  // For every start day, grow the window while at least `need` people stay free on every day. Try each group size.
  for (let need = people.length; need >= Math.max(2, Math.ceil(people.length / 2)); need--) {
    let i = 0;
    while (i < days.length) {
      let free: string[] | null = null;
      let j = i;
      let last = days[i];
      for (; j < days.length; j++) {
        if (j > i && days[j] !== addDays(last, 1)) break;
        const here = [...(byDay.get(days[j])?.keys() ?? [])];
        const next: string[] = free ? free.filter((p) => here.includes(p)) : here;
        if (next.length < need) break;
        free = next;
        last = days[j];
      }
      const len = j - i;
      if (free && len >= minDays && free.length >= need) {
        const maybes = free.filter((p) => days.slice(i, j).some((d) => byDay.get(d)?.get(p) === 'maybe')).length;
        found.push({ start: days[i], end: days[j - 1], days: len, everyone: free, maybes });
        i = j;
      } else i++;
    }
  }
  const seen = new Set<string>();
  return found
    .filter((w) => (seen.has(`${w.start}|${w.end}|${w.everyone.length}`) ? false : (seen.add(`${w.start}|${w.end}|${w.everyone.length}`), true)))
    .sort((a, b) => b.everyone.length - a.everyone.length || a.maybes - b.maybes || b.days - a.days || a.start.localeCompare(b.start))
    .slice(0, limit);
}

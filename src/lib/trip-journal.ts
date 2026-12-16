import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { supabase } from './supabase';

/**
 * The journal on a trip's recap (trip-journal.sql): each person on the trip writes their own notes, one
 * for the whole trip and one per day. Notes stay with the people on the trip unless the writer shows them
 * on the trip (shared), which only matters when the trip itself is public or link-shared.
 */

/** Longest note (the database checks the same number). */
export const JOURNAL_LIMIT = 2000;
/** The whole-trip note's key; day notes use the day (YYYY-MM-DD). */
export const WHOLE_TRIP = 'trip';

export type JournalEntry = { tripId: string; userId: string; entry: string; body: string; shared: boolean; updatedAt: string };

type Row = { trip_id: string; user_id: string; entry: string; body: string; shared: boolean; updated_at: string };
const fromRow = (r: Row): JournalEntry => ({ tripId: r.trip_id, userId: r.user_id, entry: r.entry, body: r.body, shared: r.shared, updatedAt: r.updated_at });

// Demo mode (no database): notes are kept in this browser.
const DEMO_KEY = 'getmethere-journal-v1';
function demoAll(): JournalEntry[] {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return demoMemory;
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) ?? '[]') as JournalEntry[];
  } catch {
    return [];
  }
}
let demoMemory: JournalEntry[] = [];
function demoSave(all: JournalEntry[]) {
  demoMemory = all;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(DEMO_KEY, JSON.stringify(all));
}

const friendly = (message: string) =>
  /trip_journal|schema cache/.test(message) ? 'The journal needs a database update first: run trip-journal.sql.' : message;

/**
 * A trip's journal: everyone's notes the viewer may read, and save/remove for the viewer's own.
 * `missingTable` is true before trip-journal.sql has run (the journal then hides itself).
 */
export function useTripJournal(tripId: string, me: string | undefined) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [missingTable, setMissingTable] = useState(false);

  useEffect(() => {
    let live = true;
    if (!supabase) {
      void Promise.resolve().then(() => {
        if (!live) return;
        setEntries(demoAll().filter((e) => e.tripId === tripId));
        setLoaded(true);
      });
      return () => {
        live = false;
      };
    }
    supabase
      .from('trip_journal')
      .select('trip_id,user_id,entry,body,shared,updated_at')
      .eq('trip_id', tripId)
      .order('updated_at', { ascending: true })
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setMissingTable(true);
        else setEntries(((data ?? []) as Row[]).map(fromRow));
        setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, [tripId, me]);

  /** Saves the viewer's note for `entry` (an empty body removes it). Keeps the sharing choice they made. */
  const save = useCallback(
    async (entry: string, text: string, shared?: boolean) => {
      if (!me) throw new Error('Sign in to write in the journal.');
      const body = text.trim().slice(0, JOURNAL_LIMIT);
      const mine = entries.filter((e) => e.userId === me);
      const share = shared ?? mine.find((e) => e.entry === entry)?.shared ?? mine[0]?.shared ?? false;
      const now = new Date().toISOString();
      const next = (list: JournalEntry[]) => {
        const rest = list.filter((e) => !(e.tripId === tripId && e.userId === me && e.entry === entry));
        return body ? [...rest, { tripId, userId: me, entry, body, shared: share, updatedAt: now }] : rest;
      };
      if (!supabase) {
        demoSave(next(demoAll()));
        setEntries((list) => next(list));
        return;
      }
      const { error } = body
        ? await supabase.from('trip_journal').upsert({ trip_id: tripId, user_id: me, entry, body, shared: share, updated_at: now })
        : await supabase.from('trip_journal').delete().eq('trip_id', tripId).eq('user_id', me).eq('entry', entry);
      if (error) throw new Error(friendly(error.message));
      setEntries((list) => next(list));
    },
    [entries, me, tripId],
  );

  /** Shows (or stops showing) all of the viewer's notes to anyone who can see the trip. */
  const setShared = useCallback(
    async (shared: boolean) => {
      if (!me) return;
      const flip = (list: JournalEntry[]) => list.map((e) => (e.tripId === tripId && e.userId === me ? { ...e, shared } : e));
      if (!supabase) {
        demoSave(flip(demoAll()));
        setEntries(flip);
        return;
      }
      const { error } = await supabase.from('trip_journal').update({ shared }).eq('trip_id', tripId).eq('user_id', me);
      if (error) throw new Error(friendly(error.message));
      setEntries(flip);
    },
    [me, tripId],
  );

  return { entries, loaded, missingTable, save, setShared };
}

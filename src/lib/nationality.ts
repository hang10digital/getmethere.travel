import { useEffect, useSyncExternalStore } from 'react';

import { cleanNationalities } from './entry-check';
import { getState, selectCurrentUser, useStore } from './store';
import { supabase } from './supabase';
import { useTravelDocs } from './travel-docs-api';

/**
 * Your nationality (citizenship), kept private: a row in traveller_private (nationality.sql) that only you can
 * read or change. Never on your profile, never shown to anyone else, never copied with a trip. Free on every
 * plan. Used for visa and entry notices on trips abroad, the visa checker, country pages and Ask AI.
 *
 * Kept in memory per signed-in person. Demo mode (no database) keeps it in this browser's storage.
 */

const NEEDS_SQL = 'Saving your nationality needs a database update first: run nationality.sql in the Supabase SQL Editor.';

type Entry = { userId: string; codes: string[]; loaded: boolean; error?: string };
let entry: Entry | null = null;
const listeners = new Set<() => void>();
const set = (next: Entry) => {
  entry = next;
  listeners.forEach((l) => l());
};
const inflight = new Map<string, Promise<void>>();

const DEMO_KEY = 'gmt-demo-nationality';
function demoRead(userId: string): string[] {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    return cleanNationalities(all[userId]);
  } catch {
    return [];
  }
}
function demoWrite(userId: string, codes: string[]) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    all[userId] = codes;
    globalThis.localStorage?.setItem(DEMO_KEY, JSON.stringify(all));
  } catch {
    // No storage: kept for this visit only.
  }
}

const missingTable = (m: string) => /relation|schema cache|does not exist|traveller_private/i.test(m);

async function load(userId: string) {
  if (!supabase) {
    set({ userId, codes: demoRead(userId), loaded: true });
    return;
  }
  const { data, error } = await supabase.from('traveller_private').select('nationalities').eq('user_id', userId).maybeSingle();
  if (error) {
    set({ userId, codes: [], loaded: true, error: missingTable(error.message) ? NEEDS_SQL : error.message });
    return;
  }
  set({ userId, codes: cleanNationalities((data as { nationalities?: unknown } | null)?.nationalities), loaded: true });
}

function ensure(userId: string) {
  if (entry?.userId === userId && entry.loaded) return;
  if (!inflight.has(userId)) inflight.set(userId, load(userId).finally(() => inflight.delete(userId)));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/**
 * The signed-in person's nationalities, as saved. `codes` is empty until they add one.
 */
export function useSavedNationalities(): { codes: string[]; loaded: boolean; error?: string } {
  const user = useStore(selectCurrentUser);
  const snap = useSyncExternalStore(subscribe, () => entry, () => entry);
  useEffect(() => {
    if (user) ensure(user.id);
  }, [user]);
  if (!user || snap?.userId !== user.id) return { codes: [], loaded: !user };
  return snap;
}

/**
 * The passports to check entry rules with: your saved nationalities, else the countries of passports in your
 * travel documents (`fromDocs`). Empty when neither is set (or signed out).
 */
export function usePassports(): { codes: string[]; loaded: boolean; fromDocs: boolean } {
  const saved = useSavedNationalities();
  const { docs, loaded: docsLoaded } = useTravelDocs();
  if (saved.codes.length) return { codes: saved.codes, loaded: true, fromDocs: false };
  const fromDocs = cleanNationalities(docs.passports.map((p) => p.country));
  return { codes: fromDocs, loaded: saved.loaded && docsLoaded, fromDocs: fromDocs.length > 0 };
}

/** Save your nationalities (an empty list clears them). */
export async function saveNationalities(codes: string[]): Promise<string[]> {
  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  const clean = cleanNationalities(codes);
  if (!supabase) {
    demoWrite(user.id, clean);
    set({ userId: user.id, codes: clean, loaded: true });
    return clean;
  }
  const { error } = await supabase
    .from('traveller_private')
    .upsert({ user_id: user.id, nationalities: clean, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(missingTable(error.message) ? NEEDS_SQL : error.message);
  set({ userId: user.id, codes: clean, loaded: true });
  return clean;
}

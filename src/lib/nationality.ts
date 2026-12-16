import { useEffect, useSyncExternalStore } from 'react';

import { cleanNationalities } from './entry-check';
import { getState, selectCurrentUser, useStore } from './store';
import { supabase } from './supabase';
import { useTravelDocs } from './travel-docs-api';

/**
 * Your nationality (citizenship), driving licence country and languages, kept private: a row in traveller_private (nationality.sql) that only you can
 * read or change. Never on your profile, never shown to anyone else, never copied with a trip. Free on every
 * plan. Used for visa and entry notices on trips abroad, the visa checker, country pages and Ask AI.
 *
 * Kept in memory per signed-in person. Demo mode (no database) keeps it in this browser's storage.
 */

const NEEDS_SQL = 'Saving your nationality needs a database update first: run nationality.sql in the Supabase SQL Editor.';

/** Everything in your private row: nationalities, the country your driving licence is from, languages you speak. */
export type PrivateFacts = { nationalities: string[]; licence?: string; languages: string[] };
const EMPTY: PrivateFacts = { nationalities: [], languages: [] };

type Entry = { userId: string; codes: string[]; facts: PrivateFacts; loaded: boolean; error?: string };
let entry: Entry | null = null;
const listeners = new Set<() => void>();
const set = (next: Entry) => {
  entry = next;
  listeners.forEach((l) => l());
};
const inflight = new Map<string, Promise<void>>();

const DEMO_KEY = 'gmt-demo-nationality';
function demoRead(userId: string): PrivateFacts {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    const v = all[userId];
    return Array.isArray(v) ? { ...EMPTY, nationalities: cleanNationalities(v) } : cleanFacts(v);
  } catch {
    return EMPTY;
  }
}
function demoWrite(userId: string, codes: PrivateFacts) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    all[userId] = codes;
    globalThis.localStorage?.setItem(DEMO_KEY, JSON.stringify(all));
  } catch {
    // No storage: kept for this visit only.
  }
}

/** The most languages one person can list. */
export const MAX_LANGUAGES = 6;

function cleanFacts(raw: unknown): PrivateFacts {
  const r = (raw ?? {}) as { nationalities?: unknown; licence?: unknown; languages?: unknown };
  const licence = typeof r.licence === 'string' && /^[A-Z]{2}$/.test(r.licence) ? r.licence : undefined;
  const languages = Array.isArray(r.languages)
    ? [...new Set(r.languages.filter((l): l is string => typeof l === 'string').map((l) => l.trim().slice(0, 30)).filter(Boolean))].slice(0, MAX_LANGUAGES)
    : [];
  return { nationalities: cleanNationalities(r.nationalities), licence, languages };
}

const missingTable = (m: string) => /relation|schema cache|does not exist|traveller_private/i.test(m);

async function load(userId: string) {
  if (!supabase) {
    const facts = demoRead(userId);
    set({ userId, codes: facts.nationalities, facts, loaded: true });
    return;
  }
  const { data, error } = await supabase.from('traveller_private').select('nationalities, licence, languages').eq('user_id', userId).maybeSingle();
  if (error) {
    set({ userId, codes: [], facts: EMPTY, loaded: true, error: missingTable(error.message) ? NEEDS_SQL : error.message });
    return;
  }
  const facts = cleanFacts(data);
  set({ userId, codes: facts.nationalities, facts, loaded: true });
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
  const { facts, loaded, error } = usePrivateFacts();
  return { codes: facts.nationalities, loaded, error };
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

/** All your private facts (nationalities, licence country, languages). */
export function usePrivateFacts(): { facts: PrivateFacts; loaded: boolean; error?: string } {
  const user = useStore(selectCurrentUser);
  const snap = useSyncExternalStore(subscribe, () => entry, () => entry);
  useEffect(() => {
    if (user) ensure(user.id);
  }, [user]);
  if (!user || snap?.userId !== user.id) return { facts: EMPTY, loaded: !user };
  return { facts: snap.facts, loaded: snap.loaded, error: snap.error };
}

/** Change some of your private facts (the rest stay as they are). */
export async function savePrivateFacts(patch: Partial<PrivateFacts>): Promise<PrivateFacts> {
  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  const before = entry?.userId === user.id ? entry.facts : EMPTY;
  const next = cleanFacts({ ...before, ...patch });
  if (!supabase) {
    demoWrite(user.id, next);
    set({ userId: user.id, codes: next.nationalities, facts: next, loaded: true });
    return next;
  }
  const { error } = await supabase
    .from('traveller_private')
    .upsert({ user_id: user.id, nationalities: next.nationalities, licence: next.licence ?? null, languages: next.languages, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(missingTable(error.message) ? NEEDS_SQL : error.message);
  set({ userId: user.id, codes: next.nationalities, facts: next, loaded: true });
  return next;
}

/** Save your nationalities (an empty list clears them). */
export async function saveNationalities(codes: string[]): Promise<string[]> {
  return (await savePrivateFacts({ nationalities: codes })).nationalities;
}

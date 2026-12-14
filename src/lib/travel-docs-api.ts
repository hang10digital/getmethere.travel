import { useEffect, useSyncExternalStore } from 'react';

import { useIsAdmin } from './admin';
import { DOCS_PLANS } from './plans';
import { getState, selectCurrentUser, useStore } from './store';
import { supabase } from './supabase';
import { cleanDocs, EMPTY_DOCS, type TravelDocs } from './travel-docs';

/**
 * Loading and saving your travel documents through the travel-documents.sql functions (the table itself
 * can't be read from the app). Kept in memory only, per signed-in person: never in local storage.
 * Demo mode (no database) keeps them in this browser's storage.
 */

const NEEDS_SQL = 'Travel documents need a database update first: run travel-documents.sql in the Supabase SQL Editor.';

type Entry = { userId: string; docs: TravelDocs; loaded: boolean; error?: string };
let entry: Entry | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (next: Entry) => {
  entry = next;
  emit();
};
const inflight = new Map<string, Promise<void>>();

// Demo mode only (no database): kept in this browser so the demo survives a reload.
const DEMO_KEY = 'gmt-demo-travel-docs';
function demoRead(userId: string): TravelDocs {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    return all[userId] ? cleanDocs(all[userId]) : EMPTY_DOCS;
  } catch {
    return EMPTY_DOCS;
  }
}
function demoWrite(userId: string, docs: TravelDocs) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DEMO_KEY) ?? '{}') as Record<string, unknown>;
    all[userId] = docs;
    globalThis.localStorage?.setItem(DEMO_KEY, JSON.stringify(all));
  } catch {
    // No storage: the demo keeps them for this visit only.
  }
}

async function load(userId: string) {
  if (!supabase) {
    set({ userId, docs: entry?.userId === userId ? entry.docs : demoRead(userId), loaded: true });
    return;
  }
  const { data, error } = await supabase.rpc('my_travel_documents');
  if (error) {
    const missing = /function|schema cache|does not exist/i.test(error.message);
    set({ userId, docs: EMPTY_DOCS, loaded: true, error: missing ? NEEDS_SQL : error.message });
    return;
  }
  set({ userId, docs: data ? cleanDocs(data) : EMPTY_DOCS, loaded: true });
}

function ensure(userId: string) {
  if (entry?.userId === userId && entry.loaded) return;
  if (!inflight.has(userId)) inflight.set(userId, load(userId).finally(() => inflight.delete(userId)));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The signed-in person's travel documents. `loaded` is false until the first answer. */
export function useTravelDocs(): { docs: TravelDocs; loaded: boolean; error?: string } {
  const user = useStore(selectCurrentUser);
  const snap = useSyncExternalStore(subscribe, () => entry, () => entry);
  useEffect(() => {
    if (user) ensure(user.id);
  }, [user]);
  if (!user || snap?.userId !== user.id) return { docs: EMPTY_DOCS, loaded: !user };
  return snap;
}

/** Saves (replaces) your travel documents. Throws with a readable message. */
export async function saveTravelDocs(next: TravelDocs): Promise<void> {
  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  const docs = cleanDocs(next);
  if (supabase) {
    const { updatedAt: _drop, ...doc } = docs;
    const { error } = await supabase.rpc('save_travel_documents', { doc });
    if (error) {
      if (error.message.includes('PAID_DOCS')) throw new Error('Travel documents come with a paid plan.');
      if (/function|schema cache|does not exist/i.test(error.message)) throw new Error(NEEDS_SQL);
      throw new Error(error.message);
    }
  } else demoWrite(user.id, docs);
  set({ userId: user.id, docs: { ...docs, updatedAt: new Date().toISOString() }, loaded: true });
}

/** Deletes everything stored. Always allowed, whatever the plan. */
export async function deleteTravelDocs(): Promise<void> {
  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  if (supabase) {
    const { error } = await supabase.rpc('delete_travel_documents');
    if (error) throw new Error(/function|schema cache|does not exist/i.test(error.message) ? NEEDS_SQL : error.message);
  } else demoWrite(user.id, EMPTY_DOCS);
  set({ userId: user.id, docs: EMPTY_DOCS, loaded: true });
}

/** Can the signed-in person save travel documents? Any paid plan; admins always. null while checking. */
export function useDocsAccess(): boolean | null {
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  if (!user) return false;
  if (DOCS_PLANS.includes(user.plan)) return true;
  return admin;
}

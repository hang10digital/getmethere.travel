import { useSyncExternalStore } from 'react';

import { supabase } from './supabase';

/**
 * Accounts whose votes don't count toward public scores yet (account-trust.sql): new accounts until
 * they're a week old with some activity of their own, and ones held for looking fake. Their votes are
 * kept and shown to themselves, but the vote line on a page leaves them out, as the server's scores do.
 */
let held = new Set<string>();
const checked = new Set<string>();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The accounts known to be held back, as a Set (stable until it changes). */
export function useHeldVoters(): Set<string> {
  return useSyncExternalStore(subscribe, () => held, () => held);
}

/**
 * Asks which of these accounts are held back, once per account per visit. Quietly does nothing until
 * account-trust.sql has been run (everyone counts, as before).
 */
export async function checkHeldVoters(ids: string[], fresh = false): Promise<void> {
  if (!supabase) return;
  const ask = [...new Set(ids.filter((id) => id && (fresh || !checked.has(id))))].slice(0, 500);
  if (!ask.length) return;
  ask.forEach((id) => checked.add(id));
  const { data, error } = await supabase.rpc('held_voters', { p_ids: ask });
  if (error) return;
  const out = new Set(((data ?? []) as { user_id: string }[]).map((r) => r.user_id));
  const next = new Set([...held].filter((id) => !ask.includes(id)));
  out.forEach((id) => next.add(id));
  if (next.size !== held.size || [...next].some((id) => !held.has(id))) {
    held = next;
    emit();
  }
}

/**
 * Notes the network this account was first seen on and, once it passes the new-account rules, that it
 * counts (account-trust.sql). Then checks whether your own votes count yet.
 */
export async function noteAccount(userId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('note_account').then(undefined, () => undefined);
  await checkHeldVoters([userId], true);
}

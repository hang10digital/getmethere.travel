import { watchChannel } from './live-channels';
import { supabase } from './supabase';

/**
 * Live updates through Realtime Broadcast (live-broadcast.sql, speed audit 2026-12-18).
 *
 * The database sends one small message per change to a private channel (trip-view:<trip>,
 * trip-members:<trip>, trip-planners:<trip>, dm:<thread>, user:<you>), and Realtime checks once, when you
 * join, that you may listen. Before that SQL has run the app keeps the old Postgres Changes listeners, which
 * made the database re-check every change for every open page (its biggest load).
 *
 * Which way to listen is decided when a page starts listening: from this browser's last answer straight
 * away, refreshed from the database once per visit (live_mode()).
 */
export type LiveChange = {
  table: string;
  op: 'insert' | 'update' | 'delete';
  /** The changed rows' ids (item_id for votes), up to 200. */
  ids?: (string | null)[];
  /** The changed rows' user_id, where the table has one. */
  users?: (string | null)[];
  /** New chat and direct messages carry their row. */
  new?: Record<string, unknown>;
};

const CACHE_KEY = 'gmt-live-mode';
let broadcast = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(CACHE_KEY) === 'broadcast';
  } catch {
    return false;
  }
})();
let checked = false;

/** Asks the database once per visit whether Broadcast is set up, for the next pages that start listening. */
function checkMode() {
  if (checked || !supabase) return;
  checked = true;
  void Promise.resolve(supabase.rpc('live_mode')).then(
    ({ data, error }) => {
      broadcast = !error && data === 'broadcast';
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(CACHE_KEY, broadcast ? 'broadcast' : 'changes');
      } catch {
        // Storage unavailable: asked again next visit.
      }
    },
    () => undefined,
  );
}

/** True when changes arrive by Broadcast (so the old Postgres Changes listeners should be left out). */
export function liveBroadcast(): boolean {
  checkMode();
  return broadcast && !!supabase;
}

const handlers = new Map<string, Set<(c: LiveChange) => void>>();

/**
 * Listens on one private Broadcast channel; every page watching the same topic shares one channel. Returns
 * a function that stops listening. Does nothing (returns a no-op) when Broadcast isn't set up.
 */
export function onLive(topic: string, handler: (c: LiveChange) => void): () => void {
  if (!liveBroadcast()) return () => {};
  const set = handlers.get(topic) ?? handlers.set(topic, new Set()).get(topic)!;
  set.add(handler);
  const stop = watchChannel(topic, (client) =>
    client
      .channel(topic, { config: { private: true } })
      .on('broadcast', { event: 'change' }, ({ payload }) => {
        handlers.get(topic)?.forEach((h) => {
          try {
            h(payload as LiveChange);
          } catch (e) {
            console.warn(`[live] ${topic}`, e);
          }
        });
      })
      .subscribe(),
  );
  return () => {
    set.delete(handler);
    if (!set.size) handlers.delete(topic);
    stop();
  };
}

/** Broadcast when it's set up, otherwise the old way (`fallback` opens the Postgres Changes channel). */
export function liveOr(topic: string, handler: (c: LiveChange) => void, fallback: () => () => void): () => void {
  return liveBroadcast() ? onLive(topic, handler) : fallback();
}

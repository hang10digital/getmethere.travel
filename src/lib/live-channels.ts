import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

import { supabase } from './supabase';

/**
 * Live (realtime) channels, one per topic, shared by every screen that watches it.
 *
 * Supabase hands back the *same* channel when you ask for a topic that is already open, and adding
 * listeners to a channel that has already subscribed throws. That happens on the web whenever a trip
 * is opened twice in one visit (trip → Home → My travel → the same trip): the first trip page is still
 * mounted underneath, its channel still open. The throw crashed the new trip page, and the crash reset
 * the whole app to the front page. So each topic is opened once, counted, and closed when its last
 * watcher stops. A topic that is still closing is reopened only once that has finished.
 *
 * `build` sets up the channel (listeners, then `.subscribe()`); its handlers must suit every watcher,
 * so they should update shared state (the store) rather than one screen. Live updates are a bonus:
 * if Supabase refuses the channel, the page carries on without them instead of crashing.
 */
type Entry = { users: number; channel?: RealtimeChannel };

const open = new Map<string, Entry>();
const closing = new Map<string, Promise<unknown>>();

export function watchChannel(topic: string, build: (client: SupabaseClient) => RealtimeChannel): () => void {
  const client = supabase;
  if (!client) return () => {};
  let entry = open.get(topic);
  if (!entry) {
    const fresh: Entry = { users: 0 };
    open.set(topic, fresh);
    const start = () => {
      // Everyone stopped watching while the old channel was still closing.
      if (open.get(topic) !== fresh) return;
      try {
        fresh.channel = build(client);
      } catch (e) {
        console.warn(`[live] ${topic}: no live updates`, e);
      }
    };
    const pending = closing.get(topic);
    if (pending) void pending.then(start, start);
    else start();
    entry = fresh;
  }
  const mine = entry;
  mine.users += 1;
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    mine.users -= 1;
    if (mine.users > 0) return;
    open.delete(topic);
    const channel = mine.channel;
    if (!channel) return;
    const done: Promise<unknown> = client
      .removeChannel(channel)
      .catch(() => undefined)
      .finally(() => {
        if (closing.get(topic) === done) closing.delete(topic);
      });
    closing.set(topic, done);
  };
}

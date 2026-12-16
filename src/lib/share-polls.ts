import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { pollName } from './options';
import { siteUrl } from './share';
import { getState } from './store';
import { supabase } from './supabase';
import type { ItineraryItem } from './types';

/**
 * "Help us pick" (share-polls.sql): one of a trip's open polls, shared outside the trip. Friends open
 * /pick/<id>, see only the question and the options, and vote once they have an account. People on the
 * trip see the friends' votes beside their own poll.
 */

export type SharePollOption = { key: string; title: string; sub?: string; photo?: string };
export type SharePoll = {
  id: string;
  question: string;
  options: SharePollOption[];
  counts: Record<string, number>;
  total: number;
  mine: string | null;
  askedBy?: string;
  /** Only when a visitor could open the trip anyway (not private, or they're on it). */
  tripId?: string;
  tripTitle?: string;
  onTrip: boolean;
  decided: boolean;
};
/** Friends' votes on a trip's shared polls, by option set (details.choice). */
export type FriendVotes = Map<string, { id: string; counts: Record<string, number>; total: number }>;

export const pickUrl = (id: string) => siteUrl(`/pick/${id}`);
export const pickLabel = (id: string) => `getmethere.travel/pick/${id.slice(0, 8)}`;

const missing = (m: string) => /share_poll|function|schema cache|does not exist/i.test(m);

/** The question and options for a poll on the trip. */
export function sharePollInput(set: ItineraryItem[], photoOf: (i: ItineraryItem) => string | null | undefined): { question: string; options: SharePollOption[] } {
  const name = pollName(set);
  return {
    question: `${name}: which one?`,
    options: set.slice(0, 4).map((i) => ({
      key: i.id,
      title: i.details.placeName ?? i.title,
      sub: i.details.location?.split(',')[0].trim() || undefined,
      photo: photoOf(i) ?? undefined,
    })),
  };
}

// ---------- Demo mode (no database): polls live in this browser ----------
const DEMO = 'getmethere-share-polls-v1';
type DemoPoll = Omit<SharePoll, 'counts' | 'total' | 'mine' | 'onTrip' | 'decided'> & { tripIdAlways: string; choice: string; votes: Record<string, string>; by?: string };
function demoRead(): Record<string, DemoPoll> {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(DEMO) ?? '{}');
  } catch {
    return {};
  }
}
const demoWrite = (all: Record<string, DemoPoll>) => {
  try {
    localStorage.setItem(DEMO, JSON.stringify(all));
  } catch {
    // ignore
  }
};
const demoView = (p: DemoPoll, me?: string): SharePoll => {
  const counts: Record<string, number> = {};
  for (const k of Object.values(p.votes)) counts[k] = (counts[k] ?? 0) + 1;
  return { ...p, counts, total: Object.keys(p.votes).length, mine: (me && p.votes[me]) || null, onTrip: !!me && me === p.by, decided: false };
};

/** Makes (or refreshes) the share poll for an option set and returns its id. */
export async function makeSharePoll(tripId: string, choice: string, question: string, options: SharePollOption[]): Promise<string> {
  if (!supabase) {
    const all = demoRead();
    const old = Object.values(all).find((p) => p.tripIdAlways === tripId && p.choice === choice);
    const id = old?.id ?? `${crypto.randomUUID?.() ?? Date.now().toString(16)}`;
    const st = getState();
    const me = st.users.find((u) => u.id === st.currentUserId);
    all[id] = { id, question, options, askedBy: me?.name.split(' ')[0], by: me?.id, tripId, tripIdAlways: tripId, choice, votes: old?.votes ?? {} };
    demoWrite(all);
    return id;
  }
  const { data, error } = await supabase.rpc('make_share_poll', { p_trip: tripId, p_choice: choice, p_question: question, p_options: options });
  if (error) throw new Error(missing(error.message) ? 'Sharing polls needs one more database update (share-polls.sql).' : error.message);
  return data as string;
}

type Raw = {
  id: string;
  question: string;
  options: SharePollOption[];
  counts: Record<string, number>;
  total: number;
  mine: string | null;
  asked_by?: string;
  trip_id?: string | null;
  trip_title?: string | null;
  on_trip: boolean;
  decided: boolean;
};

export async function loadSharePoll(id: string, me?: string): Promise<SharePoll | null> {
  if (!supabase) {
    const p = demoRead()[id];
    return p ? demoView(p, me) : null;
  }
  const { data, error } = await supabase.rpc('share_poll', { p_id: id });
  if (error) throw new Error(missing(error.message) ? 'This poll isn’t available yet.' : error.message);
  const r = data as Raw | null;
  if (!r) return null;
  return {
    id: r.id,
    question: r.question,
    options: r.options ?? [],
    counts: r.counts ?? {},
    total: Number(r.total) || 0,
    mine: r.mine,
    askedBy: r.asked_by ?? undefined,
    tripId: r.trip_id ?? undefined,
    tripTitle: r.trip_title ?? undefined,
    onTrip: !!r.on_trip,
    decided: !!r.decided,
  };
}

export async function voteSharePoll(id: string, option: string, me: string): Promise<void> {
  if (!supabase) {
    const all = demoRead();
    if (all[id]) {
      all[id].votes[me] = option;
      demoWrite(all);
    }
    return;
  }
  const { error } = await supabase.rpc('vote_share_poll', { p_id: id, p_option: option });
  if (error) throw new Error(error.message);
}

/** Friends' votes on this trip's shared polls (people on the trip). Empty until share-polls.sql has run. */
export function useFriendVotes(tripId: string | undefined, enabled: boolean, bump = 0): FriendVotes {
  const [votes, setVotes] = useState<FriendVotes>(new Map());
  useEffect(() => {
    if (!tripId || !enabled) return;
    let live = true;
    (async () => {
      const out: FriendVotes = new Map();
      if (!supabase) {
        for (const p of Object.values(demoRead())) {
          if (p.tripIdAlways !== tripId) continue;
          const v = demoView(p, p.by);
          out.set(p.choice, { id: p.id, counts: v.counts, total: v.total });
        }
      } else {
        const { data, error } = await supabase.rpc('trip_share_polls', { p_trip: tripId });
        if (error) return;
        for (const r of (data ?? []) as { id: string; choice: string; counts: Record<string, number>; total: number }[]) {
          out.set(r.choice, { id: r.id, counts: r.counts ?? {}, total: Number(r.total) || 0 });
        }
      }
      if (live) setVotes(out);
    })();
    return () => {
      live = false;
    };
  }, [tripId, enabled, bump]);
  return votes;
}

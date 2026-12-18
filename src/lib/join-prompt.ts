/**
 * "Create a free account to save this": the friendly sign-up sheet that signed-out visitors see when they tap
 * something only an account can do (Save, + Add to trip, Plan this trip, Copy trip, votes, follow...).
 *
 * Pages stay readable signed-out (that is what search engines and AI crawlers index); only actions ask for an
 * account. After they sign up or sign in, the action they tapped finishes on its own:
 * - in the same tab, from the `resume` function kept in memory (the app never reloads on the way through
 *   /sign-in and back);
 * - after an email-confirmation link opens a new tab, from `persist`, a plain description of the action kept
 *   on this device (like pending-invite.ts does for invites). JoinSheetHost runs it once they're signed in
 *   and back on the same page.
 */
import { Platform } from 'react-native';

import type { Heartable } from './hearts';
import type { TripSaveable } from './trip-resources';

/** What they tapped: picks the sheet's heading and line. */
export type JoinReason = 'save' | 'add' | 'plan' | 'copy' | 'vote' | 'follow' | 'alert' | 'map' | 'calendar' | 'search' | 'ask' | 'qanda' | 'more' | 'trips';

/** An action that can finish in another tab (only plain data, no functions). */
export type PersistedAction = { kind: 'save'; thing: Heartable } | { kind: 'pick'; thing: TripSaveable } | { kind: 'copy-trip'; tripId: string } | { kind: 'take-plan'; tripId: string; itemId: string } | { kind: 'ask'; q: string } | { kind: 'poll-vote'; pollId: string; option: string };

export type JoinAsk = {
  reason: JoinReason;
  /** The thing's name, for "Save Balboa Park". */
  name?: string;
  /** Runs once they're signed in and back on this page (same tab). */
  resume?: () => void;
  persist?: PersistedAction;
};

type Pending = { path: string; at: number; resume?: () => void; persist?: PersistedAction };

const KEY = 'getmethere-pending-action';
/** Long enough to read the confirmation email; short enough that a stale tap never surprises anyone. */
const MAX_AGE = 2 * 60 * 60 * 1000;

let ask: JoinAsk | null = null;
let pending: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const subscribeJoin = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const currentJoinAsk = () => ask;

const storage = () => (Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage : null);
const herePath = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/');

/** Opens the sign-up sheet. Call it where a signed-out tap used to go straight to /sign-in. */
export function askToJoin(a: JoinAsk) {
  ask = a;
  emit();
}

export function closeJoinSheet() {
  ask = null;
  emit();
}

/**
 * They chose Create account or Sign in on the sheet: keep the action for when they come back, then go to
 * /sign-in with this page as `next`.
 */
export function rememberAndGo(a: JoinAsk): string {
  const path = herePath();
  pending = { path, at: Date.now(), resume: a.resume, persist: a.persist };
  try {
    if (a.persist) storage()?.setItem(KEY, JSON.stringify({ path, at: pending.at, persist: a.persist }));
    else storage()?.removeItem(KEY);
  } catch {
    // Private mode or storage full: it still finishes in this tab.
  }
  ask = null;
  emit();
  return path;
}

/** The action waiting for this page, if any (taken: it runs once). */
export function takePendingAction(path: string): Pending | null {
  const now = Date.now();
  if (pending && now - pending.at < MAX_AGE && samePath(pending.path, path)) {
    const p = pending;
    pending = null;
    forgetStored();
    return p;
  }
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Pending;
    if (!p.at || now - p.at > MAX_AGE || !p.persist) {
      forgetStored();
      return null;
    }
    if (!samePath(p.path, path)) return null;
    forgetStored();
    return { path: p.path, at: p.at, persist: p.persist };
  } catch {
    return null;
  }
}

function forgetStored() {
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}

const samePath = (a: string, b: string) => a.split('?')[0].replace(/\/$/, '') === b.split('?')[0].replace(/\/$/, '');

/** Headings for the sheet. */
export function joinCopy(a: JoinAsk): { title: string; line: string; icon: 'bookmark' | 'plus' | 'plane' | 'copy' | 'heart' | 'users' | 'clock' | 'luggage' | 'pin' | 'calendar' | 'chat' } {
  const n = a.name?.trim();
  switch (a.reason) {
    case 'save':
      return { title: n ? `Save ${n}` : 'Save it for later', line: 'Create a free account to keep places, guides and trips you like in one spot.', icon: 'bookmark' };
    case 'add':
      return { title: n ? `Add ${n} to a trip` : 'Add it to a trip', line: 'Create a free account to start a trip and drop this straight in.', icon: 'plus' };
    case 'plan':
      return { title: 'Plan this trip', line: 'Create a free account and we’ll set up the trip with these plans in it.', icon: 'plane' };
    case 'copy':
      return { title: n ? `Copy ${n}` : 'Copy this trip', line: 'Create a free account to make this itinerary your own and change anything.', icon: 'copy' };
    case 'vote':
      return { title: 'Have your say', line: 'Create a free account to vote and help other travellers find the good stuff.', icon: 'heart' };
    case 'follow':
      return { title: n ? `Follow ${n}` : 'Follow travellers', line: 'Create a free account to follow travellers and see their next trips.', icon: 'users' };
    case 'map':
      return { title: 'See the trip on a map', line: 'Create a free account to open the full route map, day by day.', icon: 'pin' };
    case 'calendar':
      return { title: 'See the trip as a calendar', line: 'Create a free account to open the calendar view and plan your own days.', icon: 'calendar' };
    case 'search':
      return { title: 'Search every flight', line: 'Create a free account to search flights, compare times and prices, and start a trip with the ones you pick.', icon: 'plane' };
    case 'ask':
      return { title: 'Ask AI anything about travel', line: 'Create a free account to ask. Answers use trips real travellers saved, live flight and hotel prices, and your own plans.', icon: 'chat' };
    case 'qanda':
      return { title: 'Ask travellers who’ve been', line: 'Create an account to ask questions and answer them. Asking is for verified members, which keeps it free of bots.', icon: 'chat' };
    case 'trips':
      return { title: 'Your trips live here', line: 'Create a free account to plan trips, keep flights, stays and tickets together, and go with friends.', icon: 'luggage' };
    case 'alert':
      return { title: 'Get price alerts', line: 'Create a free account to hear when fares drop.', icon: 'clock' };
    default:
      return { title: 'See the whole trip', line: 'Create a free account to open maps, budgets and the full planner.', icon: 'luggage' };
  }
}

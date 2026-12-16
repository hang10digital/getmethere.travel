/**
 * The first-run welcome (src/app/welcome.tsx): three quick, skippable steps for new accounts (home, dream
 * places, travel style), an optional picture, then a clear next step (plan a trip, explore, Discover).
 *
 * Who sees it: accounts made in the last WELCOME_DAYS days that haven't finished or skipped it. Older accounts
 * never do. Whether it's done is kept in profiles.preferences.welcome (no new SQL), so it shows once per
 * account, not once per device; this device keeps a copy too, so it never flashes back while loading.
 *
 * - status null: not seen yet. WelcomeHost opens it once, when a new account lands on Home or My travel
 *   (never over a page they signed up from, so the action they tapped finishes first: see join-prompt.ts).
 * - 'skipped': they tapped Skip. Home and My travel show a small "Finish setting up" card to resume it.
 * - 'hidden': they closed that card. 'done': they reached the end.
 */
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import type { User } from './types';

export type WelcomeStatus = 'done' | 'skipped' | 'hidden';
export type WelcomeState = { status: WelcomeStatus | null; at?: string };

/** How long after signing up an account counts as new. */
export const WELCOME_DAYS = 14;

const KEY = 'getmethere-welcome';

let userId: string | null = null;
let joinedAt: string | null = null;
let state: WelcomeState = { status: null };
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  listeners.forEach((l) => l());
};

const storage = () => (Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage : null);

function readLocal(id: string): WelcomeState | null {
  try {
    const raw = storage()?.getItem(`${KEY}:${id}`);
    return raw ? clean(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function clean(raw: unknown): WelcomeState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const status = r.status === 'done' || r.status === 'skipped' || r.status === 'hidden' ? r.status : null;
  return { status, at: typeof r.at === 'string' ? r.at : undefined };
}

/**
 * Called when a session starts: who is signed in, when the account was made (Supabase's auth user), and the
 * `welcome` part of their saved preferences. The furthest-along of profile and device wins.
 */
export function adoptWelcome(id: string | null, created: string | null | undefined, fromProfile?: unknown) {
  if (!id) {
    userId = null;
    joinedAt = null;
    state = { status: null };
    return emit();
  }
  const local = readLocal(id);
  const saved = fromProfile ? clean(fromProfile) : null;
  const rank = (s: WelcomeState | null) => (s?.status === 'done' || s?.status === 'hidden' ? 2 : s?.status === 'skipped' ? 1 : 0);
  userId = id;
  joinedAt = created ?? joinedAt;
  state = rank(saved) >= rank(local) ? (saved ?? { status: null }) : local!;
  emit();
}

/** A brand-new account made on this device (sign up): counts as new straight away. */
export function noteJustJoined(id?: string) {
  joinedAt = new Date().toISOString();
  if (id) userId = id;
  state = { status: null };
  emit();
}

/** Sets the status here (the caller saves it on the profile: api.saveWelcome). */
export function setWelcomeLocal(status: WelcomeStatus) {
  state = { status, at: new Date().toISOString() };
  try {
    if (userId) storage()?.setItem(`${KEY}:${userId}`, JSON.stringify(state));
  } catch {
    // Private mode: the profile still has it.
  }
  emit();
}

/** What goes into profiles.preferences.welcome. */
export const welcomeForProfile = (): WelcomeState | undefined => (state.status ? state : undefined);

export function isNewAccount(now = Date.now()): boolean {
  if (!joinedAt) return false;
  const t = Date.parse(joinedAt);
  return Number.isFinite(t) && now - t < WELCOME_DAYS * 86_400_000;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export type WelcomeView = {
  status: WelcomeStatus | null;
  /** New account, never seen: open it on its own (once). */
  autoOpen: boolean;
  /** Show the "Finish setting up" card (Home, My travel). */
  showCard: boolean;
};

let cached: { v: number; view: WelcomeView } | null = null;
const snapshot = (): WelcomeView => {
  if (cached?.v === version) return cached.view;
  const fresh = isNewAccount();
  const view = {
    status: state.status,
    autoOpen: fresh && state.status === null,
    showCard: fresh && (state.status === null || state.status === 'skipped'),
  };
  cached = { v: version, view };
  return view;
};

export const useWelcome = (): WelcomeView => useSyncExternalStore(subscribe, snapshot, snapshot);

/** The steps, in order. `you` (passport, family) and `photo` are optional. */
export const WELCOME_STEPS = ['home', 'dreams', 'style', 'you', 'photo'] as const;
export type WelcomeStep = (typeof WELCOME_STEPS)[number];

/** Which steps already have something in them (so resuming starts at the first empty one). */
export function stepsFilled(user: Pick<User, 'homeCity' | 'homeAirport' | 'dreamDestinations' | 'travelStyles' | 'avatarUrl'>): Record<WelcomeStep, boolean> {
  return {
    home: !!(user.homeCity?.trim() || user.homeAirport?.trim()),
    dreams: !!user.dreamDestinations?.length,
    style: !!user.travelStyles?.length,
    // Passport and family live in their own private tables and save as you go: never counted as missing.
    you: true,
    photo: !!user.avatarUrl,
  };
}

/** Emoji for each travel style on the welcome chips (profile chips stay plain). */
export const STYLE_EMOJI: Record<string, string> = {
  Adventure: '🧗',
  Outdoors: '🥾',
  Beach: '🏖️',
  Food: '🍜',
  Culture: '🏛️',
  'City breaks': '🏙️',
  Nightlife: '🍸',
  'Road trips': '🚗',
  Camping: '⛺',
  Backpacking: '🎒',
  'Slow travel': '🐢',
  Luxury: '🥂',
  Budget: '💸',
  Wellness: '🧘',
  Family: '👨‍👩‍👧',
  Solo: '🧭',
};

/**
 * Dream tiles: well-known places with a hand-picked cover photo (city-covers-data.ts), each photo of the place
 * it names. Keys are city keys.
 */
export const DREAM_TILES = [
  'kyoto',
  'paris',
  'santorini',
  'bali',
  'rome',
  'new york',
  'cape town',
  'machu picchu',
  'lisbon',
  'queenstown',
  'marrakech',
  'tokyo',
  'banff',
  'positano',
  'buenos aires',
  'sydney',
  'london',
  'barcelona',
  'istanbul',
  'seoul',
  'rio de janeiro',
  'mexico city',
  'amsterdam',
  'hanoi',
  'dubrovnik',
  'prague',
  'florence',
  'maui',
  'tulum',
  'zanzibar',
  'lake como',
  'hallstatt',
  'singapore',
  'cappadocia',
  'iguazu',
  'havana',
  'venice',
  'cusco',
  'hoi an',
  'zermatt',
];

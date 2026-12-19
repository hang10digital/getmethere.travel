/**
 * Client-side store. Screens read from it with `useStore`.
 *
 * - Demo mode (no Supabase keys): this store is the whole backend, seeded with sample trips and
 *   saved in the browser. The mutation functions below are the demo backend.
 * - Supabase mode: this store is only a cache. `src/lib/api.ts` talks to Supabase and writes the
 *   results in here with the `cache*` functions. Screens should call `api`, not the mutations below.
 */
import { useRef, useSyncExternalStore } from 'react';

import { DEMO_FOLLOWS, DEMO_FRIENDSHIPS, DEMO_ITEMS, DEMO_TRIPS, DEMO_USERS } from './demo-data';
import { SAMPLE_LOUNGE_REVIEWS } from './sample-lounge-reviews';
import { tripDates } from './item-types';
import { canCreateTrip } from './plans';
import { isSupabaseConfigured } from './supabase';
import type { ItineraryItem, LoungeReview, PlaceReview, PlanId, ProfilePatch, Rsvp, Trip, TripComment, TripMember, TripRole, User, Visibility } from './types';
import { canSuggestOn, isPlannerOf, membersOf } from './group';
import type { Wallet } from './wallet';
import { thingId, type Heart, type HeartKind, type ThingStats } from './hearts';
import { itemPlaceKey } from './discover';

export type FollowEdge = { follower: string; followee: string };
/** A travel friend request (pending) or friendship (accepted). `from` asked `to`. */
export type Friendship = { from: string; to: string; status: 'pending' | 'accepted' };

export type State = {
  users: User[];
  trips: Trip[];
  items: ItineraryItem[];
  currentUserId: string | null;
  likedTripIds: string[];
  /** When each liked (saved) trip was saved, for "Recently saved" on All saved. Missing = unknown. */
  likedTripAt?: Record<string, string>;
  /** People the signed-in person follows. */
  followingIds?: string[];
  /** Who follows whom, for the people we've looked at. Demo mode keeps the whole graph here. */
  followEdges?: FollowEdge[];
  /** Follower and following counts by user id, from the database (people page), so it needn't load every follow. */
  followCounts?: Record<string, { followers: number; following: number }>;
  /** Travel cards, loyalty programs and memberships, by user id. Only ever the signed-in person's in Supabase mode. */
  wallets?: Record<string, Wallet>;
  /** Lounge ratings we've loaded (demo mode: all of them), by lounge id. */
  loungeReviews?: Record<string, LoungeReview[]>;
  /** Place ratings we've loaded, by place key ("coronado/hotel-del-coronado"). */
  placeReviews?: Record<string, PlaceReview[]>;
  /** Rows of the shared places table we've loaded, by place key. Null means "looked, not there". */
  placeRows?: Record<string, PlaceRecord | null>;
  /** One stored photo per place (places.photo_url), by place key. */
  placePhotos?: Record<string, PlacePhoto>;
  /** True once placePhotos has been loaded, so cards know whether to look photos up themselves. */
  placePhotosLoaded?: boolean;
  /**
   * Places and lounges hearted, newest last. Supabase mode: only the signed-in person's.
   * Demo mode: everyone's (it's the whole backend), each tagged with who hearted it.
   */
  hearts?: (Heart & { userId: string })[];
  /** Hearts, trips and ratings totals from the database (Supabase mode), by thingId(kind, key). */
  thingStats?: Record<string, ThingStats>;
  /** Travel friends and requests. Supabase mode: only the signed-in person's. */
  friendships?: Friendship[];
  /** Trip chat messages we've loaded (demo mode: all of them), by trip id, oldest first. */
  comments?: Record<string, TripComment[]>;
  /** When the signed-in person last read each trip's chat (demo mode: by "userId|tripId"). */
  commentReads?: Record<string, string>;
  /** Supabase mode: unread chat messages per trip, from the server. */
  unreadComments?: Record<string, number>;
  /** Supabase mode: unread messages that @mention you, by trip (until the chat itself is loaded). */
  unreadMentions?: Record<string, number>;
  /** Demo mode only: email invites waiting for someone to sign up with that address. */
  emailInvites?: { code: string; email: string; from: string; tripId?: string; role: TripRole }[];
  /** Demo mode only: invite codes by trip id. Supabase keeps these server-side. */
  invites?: Record<string, string>;
  /** Demo mode: what each trip's invite link makes people (planner when missing). */
  inviteRoles?: Record<string, TripRole>;
  /** False until we know whether someone is signed in (Supabase mode loads the session async). */
  authReady: boolean;
};

/** A place in the shared places table (places.sql). */
export type PlacePhoto = { url: string; credit?: string; link?: string };

export type PlaceRecord = {
  name: string;
  category?: string;
  subtype?: string;
  location?: string;
  googlePlaceId?: string;
  /** Wikidata id ("Q243"): finds the place's written guide (place-guides.ts). */
  wikidataId?: string;
  /** Stored details from free sources (OpenStreetMap, Wikipedia): see StoredPlaceInfo in place-info.ts. */
  info?: unknown;
};

const STORAGE_KEY = 'getmethere-demo-v6';

/** Sets a trip's start and end date from its items (the database does this with a trigger). */
function withDates(trip: Trip, items: ItineraryItem[]): Trip {
  const { start, end } = tripDates(items.filter((i) => i.tripId === trip.id));
  // Dates picked on the trip itself count too (trip-stages.sql does the same in the database).
  const days = [start, end, trip.plannedStart, trip.plannedEnd].filter((d): d is string => !!d).sort();
  return { ...trip, startDate: days[0] ?? null, endDate: days[days.length - 1] ?? null };
}

/** Demo mode: the sample lounge ratings, spread over the demo travellers. */
function demoLoungeReviews(): Record<string, LoungeReview[]> {
  const byHome: Record<string, string> = { LIS: 'u-ana', KIX: 'u-kenji', DEN: 'u-sam' };
  const people = ['u-ana', 'u-kenji', 'u-sam'];
  const out: Record<string, LoungeReview[]> = {};
  SAMPLE_LOUNGE_REVIEWS.forEach((r, i) => {
    const userId = byHome[r.who] ?? people[i % people.length];
    if ((out[r.lounge] ?? []).some((x) => x.userId === userId)) return;
    const createdAt = new Date(Date.now() - r.daysAgo * 86400000).toISOString();
    (out[r.lounge] ??= []).push({ loungeId: r.lounge, userId, rating: r.rating, note: r.note, createdAt });
  });
  return out;
}

function initialState(): State {
  if (isSupabaseConfigured) return { users: [], trips: [], items: [], currentUserId: null, likedTripIds: [], authReady: false };
  const trips = DEMO_TRIPS.map((t) => withDates(t, DEMO_ITEMS));
  return { users: DEMO_USERS, trips, items: DEMO_ITEMS, currentUserId: null, likedTripIds: [], followEdges: DEMO_FOLLOWS, friendships: DEMO_FRIENDSHIPS, loungeReviews: demoLoungeReviews(), authReady: true };
}

function load(): State {
  if (isSupabaseConfigured) return initialState();
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as State;
        return { ...saved, friendships: saved.friendships ?? DEMO_FRIENDSHIPS, loungeReviews: saved.loungeReviews ?? demoLoungeReviews(), authReady: true };
      }
    }
  } catch {
    // ignore corrupt storage and start fresh
  }
  return initialState();
}

let state: State = load();
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  try {
    if (!isSupabaseConfigured && typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable; keep in memory
  }
  listeners.forEach((l) => l());
}

export function getState(): State {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Subscribe a component to part of the store. The selector's result is cached per state
 * snapshot so selectors that build new arrays don't cause render loops. Pass `key` (for example
 * a trip id) when the selector depends on a value other than the store.
 */
export function useStore<T>(selector: (s: State) => T, key = ''): T {
  const cache = useRef<{ state: State; key: string; value: T } | null>(null);
  const get = () => {
    const c = cache.current;
    if (c && c.state === state && c.key === key) return c.value;
    const value = selector(state);
    cache.current = { state, key, value };
    return value;
  };
  return useSyncExternalStore(subscribe, get, get);
}

const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

// ---------- Auth (demo) ----------

export function signIn(name: string, email: string): User {
  const normalized = email.trim().toLowerCase();
  let user = state.users.find((u) => u.email === normalized);
  if (!user) {
    user = { id: newId('u'), name: name.trim() || normalized.split('@')[0], email: normalized, plan: 'free' };
    setState({ ...state, users: [...state.users, user], currentUserId: user.id });
    claimEmailInvites();
  } else {
    const id = user.id;
    const followingIds = (state.followEdges ?? []).filter((e) => e.follower === id).map((e) => e.followee);
    setState({ ...state, currentUserId: id, followingIds });
  }
  return user;
}

export function signOut() {
  setState({ ...state, currentUserId: null, followingIds: [] });
}

export function setPlan(plan: PlanId) {
  const id = state.currentUserId;
  if (!id) return;
  setState({ ...state, users: state.users.map((u) => (u.id === id ? { ...u, plan } : u)) });
}

/** Demo mode: edit the signed-in person's profile. */
export function updateProfile(patch: ProfilePatch) {
  const id = state.currentUserId;
  if (!id) throw new Error('Sign in first.');
  setState({ ...state, users: mergeUsers(state.users, [{ ...patch, id } as User]) });
}

/** Saves the signed-in person's wallet (demo backend and Supabase cache). */
export function cacheWallet(userId: string, wallet: Wallet) {
  setState({ ...state, wallets: { ...(state.wallets ?? {}), [userId]: wallet } });
}

/** Replaces the cached reviews of these lounges. */
export function cacheLoungeReviews(loungeIds: string[], reviews: LoungeReview[]) {
  const next = { ...(state.loungeReviews ?? {}) };
  for (const id of loungeIds) next[id] = reviews.filter((r) => r.loungeId === id);
  setState({ ...state, loungeReviews: next });
}

/** Adds or replaces the signed-in person's review of a lounge (demo backend and Supabase cache). */
export function putLoungeReview(review: LoungeReview) {
  const list = (state.loungeReviews?.[review.loungeId] ?? []).filter((r) => r.userId !== review.userId);
  setState({ ...state, loungeReviews: { ...(state.loungeReviews ?? {}), [review.loungeId]: [review, ...list] } });
}

export function removeLoungeReview(loungeId: string, userId: string) {
  const list = (state.loungeReviews?.[loungeId] ?? []).filter((r) => r.userId !== userId);
  setState({ ...state, loungeReviews: { ...(state.loungeReviews ?? {}), [loungeId]: list } });
}

/** Replaces the cached ratings of a place. */
export function cachePlaceReviews(placeKey: string, reviews: PlaceReview[]) {
  setState({ ...state, placeReviews: { ...(state.placeReviews ?? {}), [placeKey]: reviews } });
}

export function putPlaceReview(review: PlaceReview) {
  const list = (state.placeReviews?.[review.placeKey] ?? []).filter((r) => r.userId !== review.userId);
  setState({ ...state, placeReviews: { ...(state.placeReviews ?? {}), [review.placeKey]: [review, ...list] } });
}

export function removePlaceReview(placeKey: string, userId: string) {
  const list = (state.placeReviews?.[placeKey] ?? []).filter((r) => r.userId !== userId);
  setState({ ...state, placeReviews: { ...(state.placeReviews ?? {}), [placeKey]: list } });
}

/** `all`: these are every stored photo (admin tools wait for that), not just some places' photos. */
export function cachePlacePhotos(photos: Record<string, PlacePhoto>, all = true) {
  setState({ ...state, placePhotos: { ...(state.placePhotos ?? {}), ...photos }, placePhotosLoaded: all || state.placePhotosLoaded });
}

/** Sets or forgets one place's stored photo (an admin's change). */
export function setPlacePhoto(placeKey: string, photo: PlacePhoto | null) {
  const next = { ...(state.placePhotos ?? {}) };
  if (photo) next[placeKey] = photo;
  else delete next[placeKey];
  setState({ ...state, placePhotos: next });
}

export function cachePlaceRow(placeKey: string, row: PlaceRecord | null) {
  setState({ ...state, placeRows: { ...(state.placeRows ?? {}), [placeKey]: row } });
}

/** Adds or removes a heart (demo backend and Supabase cache). Keeps the cached totals in step. */
export function setHeart(userId: string, heart: Heart, on: boolean) {
  const others = (state.hearts ?? []).filter((h) => !(h.userId === userId && h.kind === heart.kind && h.key === heart.key));
  const was = others.length !== (state.hearts ?? []).length;
  const id = thingId(heart.kind, heart.key);
  const stats = state.thingStats?.[id];
  const thingStats =
    stats && was !== on ? { ...state.thingStats, [id]: { ...stats, hearts: Math.max(0, stats.hearts + (on ? 1 : -1)) } } : state.thingStats;
  setState({ ...state, hearts: on ? [...others, { ...heart, userId }] : others, thingStats });
}

export function cacheHearts(userId: string, hearts: Heart[]) {
  setState({ ...state, hearts: hearts.map((h) => ({ ...h, userId })) });
}

export function cacheThingStats(stats: Record<string, ThingStats>) {
  setState({ ...state, thingStats: { ...(state.thingStats ?? {}), ...stats } });
}

export function resetDemo() {
  setState(initialState());
}

// ---------- Selectors ----------

const NO_WALLET: Wallet | null = null;
/** The signed-in person's wallet, or null if they're signed out or haven't added anything. */
export const selectMyWallet = (s: State) => (s.currentUserId ? (s.wallets?.[s.currentUserId] ?? NO_WALLET) : NO_WALLET);
const NO_REVIEWS: LoungeReview[] = [];
export const selectLoungeReviews = (loungeId: string) => (s: State) => s.loungeReviews?.[loungeId] ?? NO_REVIEWS;
const NO_PLACE_REVIEWS: PlaceReview[] = [];
export const selectPlaceReviews = (placeKey: string) => (s: State) => s.placeReviews?.[placeKey] ?? NO_PLACE_REVIEWS;
export const selectPlacePhoto = (placeKey: string) => (s: State) => s.placePhotos?.[placeKey];
export const selectPlaceRow = (placeKey: string) => (s: State) => s.placeRows?.[placeKey];
export const selectAllLoungeReviews = (s: State) => s.loungeReviews;
export const selectAuthReady = (s: State) => s.authReady;
export const selectCurrentUser = (s: State) => s.users.find((u) => u.id === s.currentUserId) ?? null;
export const selectUser = (id: string) => (s: State) => s.users.find((u) => u.id === id) ?? null;
export const selectUsers = (s: State) => s.users;
export const selectPublicTrips = (s: State) =>
  s.trips.filter((t) => t.visibility === 'public').sort((a, b) => b.likes + b.copies * 3 - (a.likes + a.copies * 3));
/** Every trip you're on, archived ones included. Only My travel's Archived section wants these: archived trips are
 * locked (trip-archive-lock.sql), so they never count in profile numbers, badges or the trip cap. */
export const selectMyTripsAll = (s: State) =>
  s.trips.filter((t) => t.ownerId === s.currentUserId || (s.currentUserId && t.memberIds.includes(s.currentUserId)));
/** Trips you're on that aren't archived: the shelves, Home, trip pickers, profile numbers and badges. */
export const selectMyTrips = (s: State) => selectMyTripsAll(s).filter((t) => !t.archived);
/** Trips counted against your plan's cap: the ones you own, past ones too, archived ones not. */
export const selectOwnedTripCount = (s: State) => s.trips.filter((t) => t.ownerId === s.currentUserId && !t.archived).length;
export const selectTrip = (id: string) => (s: State) => s.trips.find((t) => t.id === id) ?? null;
export const selectItems = (tripId: string) => (s: State) => s.items.filter((i) => i.tripId === tripId);
export const selectLiked = (tripId: string) => (s: State) => s.likedTripIds.includes(tripId);
const NO_HEARTS: Heart[] = [];
/** Everything the signed-in person has hearted (not trips), newest first. */
export const selectMyHearts = (s: State) => {
  if (!s.currentUserId || !s.hearts?.length) return NO_HEARTS;
  return s.hearts.filter((h) => h.userId === s.currentUserId).reverse();
};
export const selectHearted = (kind: HeartKind, key: string) => (s: State) =>
  !!s.currentUserId && !!s.hearts?.some((h) => h.userId === s.currentUserId && h.kind === kind && h.key === key);

/**
 * A place's or lounge's totals. Supabase mode: what thing_stats() returned (undefined until loaded).
 * Demo mode: worked out from the demo store.
 */
export const selectThingStats = (kind: HeartKind, key: string) => (s: State): ThingStats | undefined => {
  if (isSupabaseConfigured) return s.thingStats?.[thingId(kind, key)];
  const hearts = (s.hearts ?? []).filter((h) => h.kind === kind && h.key === key).length;
  if (kind !== 'place' && kind !== 'lounge') return { hearts, trips: 0, ratings: 0, ups: 0, downs: 0 };
  const inTrip =
    kind === 'lounge'
      ? (i: ItineraryItem) => i.details.loungeId === key
      : (i: ItineraryItem) => (i.category === 'stay' || i.category === 'activity') && itemPlaceKey(i) === key;
  const trips = new Set(s.items.filter(inTrip).map((i) => i.tripId)).size;
  const reviews: { rating: number; vote?: 1 | -1 }[] = (kind === 'lounge' ? s.loungeReviews?.[key] : s.placeReviews?.[key]) ?? [];
  const rated = reviews.filter((r) => r.rating > 0);
  const rating = rated.length ? Math.round((rated.reduce((a, r) => a + r.rating, 0) / rated.length) * 10) / 10 : undefined;
  // Demo reviews may only have stars: 4-5 count as up, 1-2 as down (as votes.sql did).
  const vote = (r: { rating: number; vote?: 1 | -1 }) => r.vote ?? (r.rating >= 4 ? 1 : r.rating && r.rating <= 2 ? -1 : 0);
  const ups = reviews.filter((r) => vote(r) === 1).length;
  const downs = reviews.filter((r) => vote(r) === -1).length;
  return { hearts, trips, rating, ratings: rated.length, ups, downs };
};

const NO_ONE: string[] = [];
export const selectFollowingIds = (s: State) => s.followingIds ?? NO_ONE;
/** Other people's trips you've hearted (and we have loaded), most recent first. A heart is also a save. */
export const selectLikedTrips = (s: State) =>
  [...s.likedTripIds]
    .reverse()
    .map((id) => s.trips.find((t) => t.id === id))
    .filter((t): t is Trip => !!t && t.ownerId !== s.currentUserId && !(s.currentUserId && t.memberIds.includes(s.currentUserId)));
const NO_TIMES: Record<string, string> = {};
export const selectLikedTripAt = (s: State) => s.likedTripAt ?? NO_TIMES;
export const selectFollows = (userId: string) => (s: State) => (s.followingIds ?? NO_ONE).includes(userId);
const NO_EDGES: FollowEdge[] = [];
export const selectFollowEdges = (s: State) => s.followEdges ?? NO_EDGES;

/** Followers, following and friends (people who follow each other) of one person. */
export function followGraph(edges: FollowEdge[], userId: string) {
  const followers = [...new Set(edges.filter((e) => e.followee === userId).map((e) => e.follower))];
  const following = [...new Set(edges.filter((e) => e.follower === userId).map((e) => e.followee))];
  const friends = following.filter((id) => followers.includes(id));
  return { followers, following, friends };
}

function withMyFollows(edges: FollowEdge[], me: string | null, followingIds: string[]): FollowEdge[] {
  if (!me) return edges;
  return [...edges.filter((e) => e.follower !== me), ...followingIds.map((followee) => ({ follower: me, followee }))];
}

/** Owner or a planner (viewers on the trip can only look). */
export function canEditTrip(trip: Trip, userId: string | null) {
  return isPlannerOf(trip, userId);
}

/** Can add ideas and vote on plans: planners and contributors. */
export function canSuggestTrip(trip: Trip, userId: string | null) {
  return canSuggestOn(trip, userId);
}

// ---------- Trips ----------

export class PlanLimitError extends Error {
  constructor() {
    super('Your plan has reached its trip limit. Upgrade to plan more trips.');
  }
}

function requireUser(): User {
  const user = selectCurrentUser(state);
  if (!user) throw new Error('Sign in first.');
  return user;
}

export type NewTrip = {
  title: string;
  visibility: Visibility;
  coverEmoji?: string;
  coverUrl?: string;
  destination?: string;
  stage?: Trip['stage'];
  plannedStart?: string;
  plannedEnd?: string;
  roughMonth?: string;
  clientId?: string;
};
export type TripPatch = Partial<Pick<Trip, 'title' | 'visibility' | 'coverEmoji' | 'coverUrl' | 'isTemplate' | 'archived' | 'stage' | 'plannedStart' | 'plannedEnd' | 'roughMonth' | 'clientId'>>;

export function createTrip(input: NewTrip): Trip {
  const user = requireUser();
  if (!canCreateTrip(user.plan, selectOwnedTripCount(state))) throw new PlanLimitError();
  const trip: Trip = {
    id: newId('t'),
    ownerId: user.id,
    title: input.title.trim(),
    coverEmoji: input.coverEmoji ?? '✈️',
    coverUrl: input.coverUrl || undefined,
    destination: input.destination?.trim() || undefined,
    visibility: input.visibility,
    memberIds: [],
    members: [],
    stage: input.stage,
    plannedStart: input.plannedStart,
    plannedEnd: input.plannedStart ? (input.plannedEnd ?? input.plannedStart) : undefined,
    roughMonth: input.plannedStart ? undefined : input.roughMonth,
    clientId: input.clientId,
    startDate: input.plannedStart ?? null,
    endDate: input.plannedStart ? (input.plannedEnd ?? input.plannedStart) : null,
    likes: 0,
    copies: 0,
    createdAt: new Date().toISOString(),
  };
  setState({ ...state, trips: [trip, ...state.trips] });
  return trip;
}

export function updateTrip(id: string, patch: TripPatch) {
  // Unarchiving needs room under the cap (guard_archived_trip in trip-archive-lock.sql).
  const before = selectTrip(id)(state);
  if (before?.archived && patch.archived === false && !canCreateTrip(requireUser().plan, selectOwnedTripCount(state))) throw new PlanLimitError();
  setState({ ...state, trips: state.trips.map((t) => (t.id === id ? withDates({ ...t, ...patch }, state.items) : t)) });
}

export function deleteTrip(id: string) {
  setState({ ...state, trips: state.trips.filter((t) => t.id !== id), items: state.items.filter((i) => i.tripId !== id) });
}

/** Demo version of use_template (pro-planners.sql): a private copy with new dates, no booking codes. */
export function startFromTemplate(sourceId: string, title: string, startOn: string | null): Trip {
  const user = requireUser();
  const source = selectTrip(sourceId)(state);
  if (!source) throw new Error('Trip not found.');
  if (!canCreateTrip(user.plan, selectOwnedTripCount(state))) throw new PlanLimitError();
  const shiftDays = startOn && source.startDate ? Math.round((Date.parse(startOn) - Date.parse(source.startDate)) / 86400000) : 0;
  const move = (d: string | null | undefined) => (d ? new Date(Date.parse(d) + shiftDays * 86400000).toISOString().slice(0, 10) : d);
  const trip: Trip = {
    ...source,
    id: newId('t'),
    ownerId: user.id,
    title: title.trim() || source.title,
    visibility: 'private',
    memberIds: [],
    members: [],
    copiedFromId: source.id,
    isTemplate: false,
    startDate: move(source.startDate) ?? null,
    endDate: move(source.endDate) ?? null,
    likes: 0,
    copies: 0,
    createdAt: new Date().toISOString(),
  };
  const items = selectItems(source.id)(state).map((i) => {
    const { confirmation: _c, who: _w, ...details } = i.details;
    return {
      ...i,
      id: newId('i'),
      tripId: trip.id,
      createdBy: user.id,
      day: move(i.day) ?? null,
      details: {
        ...details,
        endDay: move(details.endDay) ?? undefined,
        legs: details.legs?.map((l) => ({ ...l, day: move(l.day) ?? undefined, endDay: move(l.endDay) ?? undefined })),
      },
    };
  });
  setState({ ...state, trips: [trip, ...state.trips], items: [...state.items, ...items] });
  return trip;
}

/** "Copy to my trips": duplicates a public trip and its itinerary into the current user's account. */
export function copyTrip(sourceId: string): Trip {
  const user = requireUser();
  const source = selectTrip(sourceId)(state);
  if (!source) throw new Error('Trip not found.');
  if (!canCreateTrip(user.plan, selectOwnedTripCount(state))) throw new PlanLimitError();
  const trip: Trip = {
    ...source,
    id: newId('t'),
    ownerId: user.id,
    title: `${source.title} (my copy)`,
    visibility: 'private',
    memberIds: [],
    members: [],
    copiedFromId: source.id,
    likes: 0,
    copies: 0,
    createdAt: new Date().toISOString(),
  };
  const items = selectItems(source.id)(state).map((i) => ({ ...i, id: newId('i'), tripId: trip.id, createdBy: user.id }));
  setState({
    ...state,
    trips: [trip, ...state.trips.map((t) => (t.id === source.id ? { ...t, copies: t.copies + 1 } : t))],
    items: [...state.items, ...items],
  });
  return trip;
}

export function toggleLike(tripId: string) {
  const liked = state.likedTripIds.includes(tripId);
  setState({
    ...state,
    likedTripIds: liked ? state.likedTripIds.filter((id) => id !== tripId) : [...state.likedTripIds, tripId],
    likedTripAt: liked ? state.likedTripAt : { ...state.likedTripAt, [tripId]: new Date().toISOString() },
    trips: state.trips.map((t) => (t.id === tripId ? { ...t, likes: t.likes + (liked ? -1 : 1) } : t)),
  });
}

/** Demo mode: follow or unfollow someone. Also how Supabase mode updates the cache. */
export function setFollowing(userId: string, follow: boolean) {
  const ids = state.followingIds ?? [];
  if (ids.includes(userId) === follow) return;
  const followingIds = follow ? [...ids, userId] : ids.filter((id) => id !== userId);
  setState({ ...state, followingIds, followEdges: withMyFollows(state.followEdges ?? [], state.currentUserId, followingIds) });
}

/** Supabase mode: what we loaded about who follows `userId` and whom they follow. */
export function cacheFollows(userId: string, followers: string[], following: string[]) {
  const others = (state.followEdges ?? []).filter((e) => e.follower !== userId && e.followee !== userId);
  const edges = [
    ...others,
    ...followers.map((follower) => ({ follower, followee: userId })),
    ...following.map((followee) => ({ follower: userId, followee })),
  ];
  setState({ ...state, followEdges: withMyFollows(edges, state.currentUserId, state.followingIds ?? []) });
}

/** Supabase mode: more follows we now know about (added to the ones we have). */
export function cacheFollowEdges(edges: FollowEdge[]) {
  const have = new Set((state.followEdges ?? []).map((e) => `${e.follower}>${e.followee}`));
  const add = edges.filter((e) => !have.has(`${e.follower}>${e.followee}`));
  if (!add.length) return;
  setState({ ...state, followEdges: withMyFollows([...(state.followEdges ?? []), ...add], state.currentUserId, state.followingIds ?? []) });
}

/** Supabase mode: follower / following counts for these people. */
export function cacheFollowCounts(counts: Record<string, { followers: number; following: number }>) {
  setState({ ...state, followCounts: { ...(state.followCounts ?? {}), ...counts } });
}
export const selectFollowCounts = (s: State) => s.followCounts ?? NO_COUNTS;
const NO_COUNTS: Record<string, { followers: number; following: number }> = {};

// ---------- Co-planners ----------

function withMember(t: Trip, m: TripMember): Trip {
  if (t.ownerId === m.userId) return t;
  const members = membersOf(t);
  if (members.some((x) => x.userId === m.userId)) return t;
  return { ...t, memberIds: [...t.memberIds, m.userId], members: [...members, m] };
}

function changeMember(tripId: string, userId: string, patch: Partial<TripMember>) {
  setState({
    ...state,
    trips: state.trips.map((t) =>
      t.id === tripId ? { ...t, members: membersOf(t).map((m) => (m.userId === userId ? { ...m, ...patch } : m)) } : t,
    ),
  });
}

/** Demo mode: adds people (by id) to a trip as invited, with the given role. */
export function addPeople(tripId: string, userIds: string[], role: TripRole = 'planner') {
  const me = requireUser();
  setState({
    ...state,
    trips: state.trips.map((t) =>
      t.id === tripId ? userIds.reduce((acc, id) => withMember(acc, { userId: id, role, rsvp: 'invited', invitedBy: me.id }), t) : t,
    ),
  });
}

/** Adds someone by email as invited. In demo mode, an unknown email creates a placeholder account. */
export function inviteMember(tripId: string, email: string, role: TripRole = 'planner'): User {
  const me = requireUser();
  const normalized = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(normalized)) throw new Error('Enter a valid email address.');
  let users = state.users;
  let member = users.find((u) => u.email === normalized);
  if (!member) {
    member = { id: newId('u'), name: normalized.split('@')[0], email: normalized, plan: 'free' };
    users = [...users, member];
  }
  const m: TripMember = { userId: member.id, role, rsvp: 'invited', invitedBy: me.id };
  setState({ ...state, users, trips: state.trips.map((t) => (t.id === tripId ? withMember(t, m) : t)) });
  return member;
}

/** Demo mode: your answer to a trip invite. */
export function setRsvp(tripId: string, rsvp: Rsvp) {
  changeMember(tripId, requireUser().id, { rsvp });
}

/** Demo mode: make someone a planner or a viewer. */
export function setMemberRole(tripId: string, userId: string, role: TripRole) {
  changeMember(tripId, userId, { role });
}

/** Demo mode: the trip's invite code, creating one (or a fresh one) if needed. */
export function inviteCode(tripId: string, reset = false): string {
  const invites = state.invites ?? {};
  if (invites[tripId] && !reset) return invites[tripId];
  const code = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  setState({ ...state, invites: { ...invites, [tripId]: code } });
  return code;
}

export function inviteRole(tripId: string): TripRole {
  return state.inviteRoles?.[tripId] ?? 'planner';
}

export function setInviteRole(tripId: string, role: TripRole) {
  setState({ ...state, inviteRoles: { ...(state.inviteRoles ?? {}), [tripId]: role } });
}

export function tripIdForInvite(code: string): string | null {
  const entry = Object.entries(state.invites ?? {}).find(([, c]) => c === code);
  return entry ? entry[0] : null;
}

/** Demo mode: join the trip behind an invite code, in the link's role, as going (or say yes, if already invited). */
export function joinTrip(code: string): string {
  const user = requireUser();
  const tripId = tripIdForInvite(code);
  if (!tripId) throw new Error('This invite link is no longer valid. Ask for a new one.');
  setState({
    ...state,
    trips: state.trips.map((t) => {
      if (t.id !== tripId) return t;
      if (t.memberIds.includes(user.id)) {
        return { ...t, members: membersOf(t).map((m) => (m.userId === user.id ? { ...m, rsvp: 'going' as Rsvp } : m)) };
      }
      return withMember(t, { userId: user.id, role: inviteRole(tripId), rsvp: 'going' });
    }),
  });
  return tripId;
}

export function removeMember(tripId: string, userId: string) {
  setState({
    ...state,
    trips: state.trips.map((t) =>
      t.id === tripId
        ? { ...t, memberIds: t.memberIds.filter((m) => m !== userId), members: membersOf(t).filter((m) => m.userId !== userId) }
        : t,
    ),
  });
}

// ---------- Travel friends ----------

const NO_FRIENDSHIPS: Friendship[] = [];
export const selectFriendships = (s: State) => s.friendships ?? NO_FRIENDSHIPS;

/** Your travel friends, requests sent to you, and requests you've sent, as user ids. */
export function friendLists(friendships: Friendship[], me: string | null) {
  const friends: string[] = [];
  const incoming: string[] = [];
  const outgoing: string[] = [];
  if (!me) return { friends, incoming, outgoing };
  for (const f of friendships) {
    if (f.from !== me && f.to !== me) continue;
    const other = f.from === me ? f.to : f.from;
    if (f.status === 'accepted') friends.push(other);
    else if (f.to === me) incoming.push(other);
    else outgoing.push(other);
  }
  return { friends: [...new Set(friends)], incoming, outgoing };
}

/** Where you stand with someone: friends, they asked you, you asked them, or nothing yet. */
export function friendStatus(friendships: Friendship[], me: string | null, other: string): 'friends' | 'incoming' | 'outgoing' | 'none' {
  const f = friendships.find((x) => (x.from === me && x.to === other) || (x.from === other && x.to === me));
  if (!f) return 'none';
  if (f.status === 'accepted') return 'friends';
  return f.to === me ? 'incoming' : 'outgoing';
}

export function cacheFriendships(list: Friendship[]) {
  setState({ ...state, friendships: list });
}

/** Demo mode: ask someone to be travel friends (or accept, if they already asked). */
export function requestFriend(other: string): 'pending' | 'accepted' {
  const me = requireUser().id;
  const list = state.friendships ?? [];
  const theirs = list.find((f) => f.from === other && f.to === me);
  if (theirs) {
    setState({ ...state, friendships: list.map((f) => (f === theirs ? { ...f, status: 'accepted' } : f)) });
    return 'accepted';
  }
  const mine = list.find((f) => f.from === me && f.to === other);
  if (mine) return mine.status;
  setState({ ...state, friendships: [...list, { from: me, to: other, status: 'pending' }] });
  return 'pending';
}

/** Demo mode: accept or decline someone's request. */
export function respondFriend(other: string, accept: boolean) {
  const me = requireUser().id;
  const list = state.friendships ?? [];
  setState({
    ...state,
    friendships: accept
      ? list.map((f) => (f.from === other && f.to === me ? { ...f, status: 'accepted' as const } : f))
      : list.filter((f) => !(f.from === other && f.to === me && f.status === 'pending')),
  });
}

/** Demo mode: unfriend, cancel a request you sent, or make friends straight away (an accepted invite). */
export function removeFriend(other: string) {
  const me = requireUser().id;
  setState({
    ...state,
    friendships: (state.friendships ?? []).filter((f) => !((f.from === me && f.to === other) || (f.from === other && f.to === me))),
  });
}
export function befriend(a: string, b: string) {
  if (a === b) return;
  const list = (state.friendships ?? []).filter((f) => !((f.from === a && f.to === b) || (f.from === b && f.to === a)));
  setState({ ...state, friendships: [...list, { from: a, to: b, status: 'accepted' }] });
}

/** Demo mode: invite someone by email, optionally to a trip. Mirrors invite_by_email() in travel-friends.sql. */
export function inviteByEmail(email: string, tripId?: string, role: TripRole = 'planner'): { status: 'existing' | 'invited'; code?: string } {
  const me = requireUser();
  const addr = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(addr)) throw new Error('Enter a valid email address.');
  if (addr === me.email) throw new Error("That's your own email.");
  const someone = state.users.find((u) => u.email === addr);
  if (someone) {
    requestFriend(someone.id);
    if (tripId) addPeople(tripId, [someone.id], role);
    return { status: 'existing' };
  }
  const list = state.emailInvites ?? [];
  const found = list.find((i) => i.email === addr && i.from === me.id && i.tripId === tripId);
  if (found) return { status: 'invited', code: found.code };
  const code = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  setState({ ...state, emailInvites: [...list, { code, email: addr, from: me.id, tripId, role }] });
  return { status: 'invited', code };
}

/** Demo mode: your personal travel friend link code. */
export function friendLinkCode(reset = false): string {
  const me = requireUser();
  const list = state.emailInvites ?? [];
  const mine = list.find((i) => i.from === me.id && !i.email && !i.tripId);
  if (mine && !reset) return mine.code;
  const code = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  setState({ ...state, emailInvites: [...list.filter((i) => i !== mine), { code, email: '', from: me.id, role: 'planner' }] });
  return code;
}

export function friendInviteFor(code: string) {
  return (state.emailInvites ?? []).find((i) => i.code === code) ?? null;
}

/** Demo mode: accept an invite link: become friends with whoever sent it and join their trip. */
export function acceptFriendInvite(code: string): string | null {
  const me = requireUser();
  const inv = friendInviteFor(code);
  if (!inv) throw new Error('This invite is no longer valid. Ask for a new one.');
  if (inv.from === me.id) return inv.tripId ?? null;
  befriend(inv.from, me.id);
  if (inv.tripId) {
    const m: TripMember = { userId: me.id, role: inv.role, rsvp: 'going', invitedBy: inv.from };
    setState({ ...state, trips: state.trips.map((t) => (t.id === inv.tripId ? withMember(t, m) : t)) });
  }
  if (inv.email) setState({ ...state, emailInvites: (state.emailInvites ?? []).filter((i) => i.code !== code) });
  return inv.tripId ?? null;
}

/** Demo mode: invites sent to the signed-in person's email connect them on sign-up. */
export function claimEmailInvites() {
  const me = selectCurrentUser(state);
  if (!me) return;
  const mine = (state.emailInvites ?? []).filter((i) => i.email && i.email === me.email);
  for (const inv of mine) {
    befriend(inv.from, me.id);
    if (inv.tripId) {
      const m: TripMember = { userId: me.id, role: inv.role, rsvp: 'invited', invitedBy: inv.from };
      setState({ ...state, trips: state.trips.map((t) => (t.id === inv.tripId ? withMember(t, m) : t)) });
    }
  }
  if (mine.length) setState({ ...state, emailInvites: (state.emailInvites ?? []).filter((i) => !mine.includes(i)) });
}

// ---------- Trip chat ----------

const NO_COMMENTS: TripComment[] = [];
export const selectComments = (tripId: string) => (s: State) => s.comments?.[tripId] ?? NO_COMMENTS;

export function cacheComments(tripId: string, list: TripComment[]) {
  setState({ ...state, comments: { ...(state.comments ?? {}), [tripId]: list } });
}

export function cacheUnread(counts: Record<string, number>, mentions: Record<string, number> = {}) {
  setState({ ...state, unreadComments: counts, unreadMentions: mentions });
}

/** Demo mode: post a message (also how Supabase mode adds one to the cache). */
export function putComment(c: TripComment) {
  const list = (state.comments?.[c.tripId] ?? []).filter((x) => x.id !== c.id);
  cacheComments(c.tripId, [...list, c].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
}

export function addComment(tripId: string, body: string, itemId?: string, parentId?: string): TripComment {
  const me = requireUser();
  // Same rule as the database: a reply to a reply joins the top message's thread, about the same plan.
  const list = state.comments?.[tripId] ?? [];
  let parent = parentId ? list.find((c) => c.id === parentId) : undefined;
  if (parent?.parentId) parent = list.find((c) => c.id === parent!.parentId);
  const c: TripComment = {
    id: newId('c'),
    tripId,
    itemId: parent ? parent.itemId : itemId,
    parentId: parent?.id,
    userId: me.id,
    body: body.trim(),
    createdAt: new Date().toISOString(),
  };
  putComment(c);
  return c;
}

export function removeComment(tripId: string, id: string) {
  // Deleting a message takes its replies with it (as the database does).
  cacheComments(tripId, (state.comments?.[tripId] ?? []).filter((c) => c.id !== id && c.parentId !== id));
}

/** Supabase mode: when you last read this chat, unless we already know a later time. */
export function cacheCommentRead(tripId: string, at: string) {
  const me = state.currentUserId;
  if (!me) return;
  const key = `${me}|${tripId}`;
  if ((state.commentReads?.[key] ?? '') >= at) return;
  setState({ ...state, commentReads: { ...(state.commentReads ?? {}), [key]: at } });
}

/** Marks a trip's chat as read now. */
export function markCommentsRead(tripId: string) {
  const me = state.currentUserId;
  if (!me) return;
  setState({
    ...state,
    commentReads: { ...(state.commentReads ?? {}), [`${me}|${tripId}`]: new Date().toISOString() },
    unreadComments: { ...(state.unreadComments ?? {}), [tripId]: 0 },
    unreadMentions: { ...(state.unreadMentions ?? {}), [tripId]: 0 },
  });
}

/** Other people's messages since you last read the chat. */
export const selectUnread = (tripId: string) => (s: State): number => {
  const me = s.currentUserId;
  if (!me) return 0;
  const list = s.comments?.[tripId];
  if (!list) return s.unreadComments?.[tripId] ?? 0;
  const read = s.commentReads?.[`${me}|${tripId}`] ?? '';
  return list.filter((c) => c.userId !== me && c.createdAt > read).length;
};

/** Unread messages for you: ones that @mention you, and replies in a thread you started. */
export const selectUnreadMentions = (tripId: string) => (s: State): number => {
  const me = s.currentUserId;
  if (!me) return 0;
  const list = s.comments?.[tripId];
  if (!list) return s.unreadMentions?.[tripId] ?? 0;
  const read = s.commentReads?.[`${me}|${tripId}`] ?? '';
  const mine = new Set(list.filter((c) => c.userId === me && !c.parentId).map((c) => c.id));
  return list.filter((c) => c.userId !== me && c.createdAt > read && (c.body.includes(`<@${me}>`) || (!!c.parentId && mine.has(c.parentId)))).length;
};

/** All unread @mentions across your trips, for the header badge. */
export const selectAllUnreadMentions = (s: State): number => {
  const me = s.currentUserId;
  if (!me) return 0;
  const ids = new Set([...Object.keys(s.unreadMentions ?? {}), ...Object.keys(s.comments ?? {})]);
  let n = 0;
  for (const id of ids) n += selectUnreadMentions(id)(s);
  return n;
};

// ---------- Itinerary ----------

export type NewItem = Omit<ItineraryItem, 'id' | 'tripId' | 'createdBy'>;

function setItems(items: ItineraryItem[], tripId: string) {
  setState({ ...state, items, trips: state.trips.map((t) => (t.id === tripId ? withDates(t, items) : t)) });
}

export function addItem(tripId: string, input: NewItem): ItineraryItem {
  const user = requireUser();
  const item: ItineraryItem = { ...input, id: newId('i'), tripId, title: input.title.trim(), createdBy: user.id };
  setItems([...state.items, item], tripId);
  return item;
}

export function updateItem(id: string, input: NewItem) {
  const existing = state.items.find((i) => i.id === id);
  if (!existing) return;
  setItems(state.items.map((i) => (i.id === id ? { ...i, ...input, title: input.title.trim() } : i)), existing.tripId);
}

export function deleteItem(id: string) {
  const existing = state.items.find((i) => i.id === id);
  if (!existing) return;
  setItems(state.items.filter((i) => i.id !== id), existing.tripId);
}

// ---------- Cache writers (Supabase mode) ----------

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const byId = new Map(existing.map((x) => [x.id, x]));
  incoming.forEach((x) => byId.set(x.id, x));
  return [...byId.values()];
}

/**
 * Merges users field by field: a partial row (e.g. a trip's owner, which only has the basic fields,
 * or a profile without an email) doesn't wipe what the cache already knows.
 */
function mergeUsers(existing: User[], incoming: User[]): User[] {
  const byId = new Map(existing.map((u) => [u.id, u]));
  for (const u of incoming) {
    const known = Object.fromEntries(Object.entries(u).filter(([k, v]) => v !== undefined && !(k === 'email' && !v)));
    byId.set(u.id, { ...byId.get(u.id), ...known } as User);
  }
  return [...byId.values()];
}

export function cacheUsers(users: User[]) {
  setState({ ...state, users: mergeUsers(state.users, users) });
}

export function cacheTrips(trips: Trip[]) {
  setState({ ...state, trips: mergeById(state.trips, trips) });
}

/** Replaces every cached item of the given trip with `items`. */
export function cacheTripItems(tripId: string, items: ItineraryItem[]) {
  setState({ ...state, items: [...state.items.filter((i) => i.tripId !== tripId), ...items] });
}

export function uncacheTrip(tripId: string) {
  setState({ ...state, trips: state.trips.filter((t) => t.id !== tripId), items: state.items.filter((i) => i.tripId !== tripId) });
}

export function uncacheItem(itemId: string) {
  setState({ ...state, items: state.items.filter((i) => i.id !== itemId) });
}

export function cacheSession(user: User | null, likedTripIds: string[] = [], followingIds: string[] = [], likedTripAt: Record<string, string> = {}) {
  setState({
    ...state,
    likedTripAt,
    users: user ? mergeUsers(state.users, [user]) : state.users,
    currentUserId: user?.id ?? null,
    wallets: user ? state.wallets : {},
    likedTripIds,
    followingIds,
    followEdges: withMyFollows(state.followEdges ?? [], user?.id ?? null, followingIds),
    authReady: true,
  });
}

export function cacheLike(tripId: string, liked: boolean) {
  const was = state.likedTripIds.includes(tripId);
  if (was === liked) return;
  setState({
    ...state,
    likedTripIds: liked ? [...state.likedTripIds, tripId] : state.likedTripIds.filter((id) => id !== tripId),
    likedTripAt: liked ? { ...state.likedTripAt, [tripId]: new Date().toISOString() } : state.likedTripAt,
    trips: state.trips.map((t) => (t.id === tripId ? { ...t, likes: t.likes + (liked ? 1 : -1) } : t)),
  });
}

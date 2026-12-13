import { Platform } from 'react-native';

import { addItem, createTrip } from './api';
import { clip, LIMITS } from './limits';
import { supabase } from './supabase';
import type { Category, ItemDetails, ItineraryItem, PlanId } from './types';

/** Plans that include AI trip drafts (keep in step with AI_PLANS in api/plan-trip.ts). */
export const AI_PLANS: PlanId[] = ['explorer', 'planner'];
export const AI_PROMPT_MAX = 1000;

/**
 * AI credits: 1 credit = 1/100 of a US cent of what Claude costs us; a trip draft uses about 2,000.
 * Plans include a few on purpose; packs are the upsell. Every price leaves a 60% margin after Apple's 30%.
 * Monthly allowance per plan: keep in step with ai_monthly_allowance in the ai_credits SQL.
 */
export const AI_MONTHLY: Record<PlanId, number> = { free: 0, traveller: 1500, explorer: 4000, planner: 10000 };
export const AI_TRIAL_CREDITS = 2500;
/** Credits needed to start a draft (keep in step with MIN_CREDITS in api/plan-trip.ts). */
export const AI_MIN_CREDITS = 1000;
export const AI_DRAFT_ESTIMATE = '2,000';
export const AI_CREDITS_PER_DRAFT = 2000;
/**
 * Credit packs. Sized so that after Apple's 30% the AI cost is at most 28% of the price (a 60% margin on what
 * we receive); on the web, with card fees instead, the margin is about 65%. Not on sale until payments are connected.
 */
export const AI_TOPUPS = [
  { price: 5, credits: 12000 },
  { price: 10, credits: 25000 },
  { price: 20, credits: 52000 },
  { price: 50, credits: 135000 },
];
/** Custom amounts (web only: Apple's in-app purchases have fixed prices). */
export const AI_CUSTOM = { creditsPerDollar: 2400, minDollars: 5, maxDollars: 500 };

/** "12,000" */
export const formatCredits = (n: number) => n.toLocaleString('en-US');

/** Trip details the traveller sets on the AI page; sent with the prompt. Empty values are left to the AI. */
export type TripDetails = {
  /** Airport code or city they leave from. Starts as the profile's home airport. */
  from: string;
  adults: number;
  kids: number;
  tripType: '' | 'solo' | 'couple' | 'family' | 'friends' | 'business';
  budget: '' | 'shoestring' | 'midrange' | 'comfort' | 'luxury';
  pace: 'relaxed' | 'balanced' | 'packed';
  /** From the profile's travel styles, editable here. */
  styles: string[];
  /** Cities, regions or countries they want to go to (from our place list, or typed). */
  destinations: string[];
  /** Specific places or things they want to do or see (from our catalog, or typed). */
  mustDo: string[];
  /** YYYY-MM-DD, or '' to let the AI pick. */
  startDate: string;
  /** Days, or 0 to let the AI (or the prompt) decide. */
  days: number;
};

export const TRIP_TYPES: { value: TripDetails['tripType']; label: string }[] = [
  { value: 'solo', label: 'Solo' },
  { value: 'couple', label: 'Couple' },
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
  { value: 'business', label: 'Work trip' },
];
export const BUDGETS: { value: TripDetails['budget']; label: string; hint: string }[] = [
  { value: 'shoestring', label: '$', hint: 'Hostels, street food, public transport' },
  { value: 'midrange', label: '$$', hint: 'Good 3-star hotels, casual restaurants' },
  { value: 'comfort', label: '$$$', hint: '4-star hotels, a few special meals' },
  { value: 'luxury', label: '$$$$', hint: 'Best hotels, fine dining, private tours' },
];
export const PACES: { value: TripDetails['pace']; label: string }[] = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'packed', label: 'See it all' },
];

const DETAILS_KEY = 'getmethere-ai-details';

/** Last details used in this browser, with the profile's home airport and styles as the starting point. */
export function initialDetails(profile: { homeAirport?: string; travelStyles?: string[] }): TripDetails {
  const base: TripDetails = {
    from: profile.homeAirport ?? '',
    adults: 1,
    kids: 0,
    tripType: '',
    budget: '',
    pace: 'balanced',
    styles: profile.travelStyles ?? [],
    destinations: [],
    mustDo: [],
    startDate: '',
    days: 0,
  };
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return base;
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? 'null') as Partial<TripDetails> | null;
    // Dates, places and must-dos are per trip, so they don't carry over.
    return saved ? { ...base, ...saved, startDate: '', days: 0, destinations: [], mustDo: [] } : base;
  } catch {
    return base;
  }
}

export function rememberDetails(details: TripDetails) {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(DETAILS_KEY, JSON.stringify(details));
}

export type AiCredits = { monthlyLeft: number; extra: number; monthlyAllowance: number; total: number };

/** The signed-in traveller's AI credits. Null when they can't be read (e.g. ai-credits.sql hasn't run). */
export async function getAiCredits(plan: PlanId): Promise<AiCredits | null> {
  if (!supabase) {
    // Demo: what a fresh account on this plan would have.
    const monthly = AI_MONTHLY[plan];
    return { monthlyLeft: monthly, extra: AI_TRIAL_CREDITS, monthlyAllowance: monthly, total: monthly + AI_TRIAL_CREDITS };
  }
  const { data, error } = await supabase.rpc('ai_credits_get');
  const row = (data as { monthly_left: number; extra: number; monthly_allowance: number }[] | null)?.[0];
  if (error || !row) return null;
  return { monthlyLeft: row.monthly_left, extra: row.extra, monthlyAllowance: row.monthly_allowance, total: row.monthly_left + row.extra };
}

/** One item as the planner returns it (api/plan-trip.ts). "" means not set. */
export type DraftItem = {
  category: Category;
  subtype: string;
  title: string;
  day: string;
  time: string;
  from: string;
  to: string;
  location: string;
  endDay: string;
  endTime: string;
  notes: string;
  /** Matched to a place in our catalog by the server: links the plan to that place's page. */
  placeName?: string;
  googlePlaceId?: string;
};

export type TripDraft = {
  title: string;
  summary: string;
  items: DraftItem[];
  /** Its id in ai_drafts (Recent drafts), when saved there. */
  id?: string;
  /** What this draft cost and what's left. left is null when credits aren't set up yet. */
  credits?: { used: number; left: number | null };
};

export class AiPlanError extends Error {
  constructor(
    message: string,
    readonly upgrade = false,
  ) {
    super(message);
  }
}

export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Asks the server to draft a trip. Takes up to a minute or two. */
export async function draftTrip(prompt: string, details?: TripDetails): Promise<TripDraft> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  let res: Response;
  try {
    res = await fetch('/api/plan-trip', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ prompt, today: localToday(), details }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach the planner. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<TripDraft> & { error?: string; upgrade?: boolean };
  if (!res.ok || !body.items) throw new AiPlanError(body.error ?? 'The planner hit a problem. Please try again.', !!body.upgrade);
  return { title: body.title ?? 'My trip', summary: body.summary ?? '', items: body.items, id: body.id, credits: body.credits };
}

const ok = (s: string) => (s && s.trim() ? s.trim() : undefined);

function itemDetails(d: DraftItem): ItemDetails {
  const details: ItemDetails = {
    from: ok(d.from) && clip(d.from.trim(), LIMITS.itemPlace),
    to: ok(d.to) && clip(d.to.trim(), LIMITS.itemPlace),
    location: ok(d.location) && clip(d.location.trim(), LIMITS.itemPlace),
    endDay: ok(d.endDay),
    endTime: ok(d.endTime),
    notes: ok(d.notes) && clip(d.notes.trim(), LIMITS.itemNotes),
    placeName: d.placeName && d.placeName !== d.title ? clip(d.placeName, LIMITS.itemPlace) : undefined,
    googlePlaceId: d.googlePlaceId || undefined,
    // Loose plans ("Dinner in Old Town") stay ideas rather than places of their own.
    idea: d.category === 'activity' && !d.day ? true : undefined,
  };
  return Object.fromEntries(Object.entries(details).filter(([, v]) => v !== undefined)) as ItemDetails;
}

/** A draft's items in the app's own shape, so the preview can use the trip page's photo tiles. */
export function draftItems(draft: TripDraft, userId: string): ItineraryItem[] {
  return draft.items
    .filter((d) => d.title.trim())
    .map((d, n) => ({
      id: `draft-${n}`,
      tripId: 'draft',
      category: d.category,
      subtype: d.subtype || 'other',
      title: d.title.trim(),
      day: ok(d.day) ?? null,
      time: ok(d.time) ?? null,
      details: itemDetails(d),
      createdBy: userId,
    }));
}

/** The main place of a draft: where the traveller sleeps most nights. */
export function mainPlace(draft: TripDraft): string | undefined {
  const nights = new Map<string, number>();
  for (const i of draft.items) {
    if (i.category !== 'stay' || !i.location) continue;
    const n = i.day && i.endDay ? Math.max(1, (Date.parse(i.endDay) - Date.parse(i.day)) / 864e5) : 1;
    nights.set(i.location, (nights.get(i.location) ?? 0) + n);
  }
  return [...nights.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Saves a draft as a normal private trip the traveller can edit. Returns the new trip's id. */
export async function saveDraft(draft: TripDraft, coverUrl?: string): Promise<string> {
  const trip = await createTrip({ title: clip(draft.title, LIMITS.tripTitle), visibility: 'private', coverEmoji: '✨', coverUrl, destination: mainPlace(draft) });
  for (const d of draft.items) {
    if (!d.title.trim()) continue;
    await addItem(trip.id, draftInput(d));
  }
  return trip.id;
}

/** One AI plan in the shape addItem takes. */
export function draftInput(d: DraftItem) {
  return {
    category: d.category,
    subtype: d.subtype || 'other',
    title: clip(d.title.trim(), LIMITS.itemTitle),
    day: ok(d.day) ?? null,
    time: ok(d.time) ?? null,
    details: itemDetails(d),
  };
}

/** A draft from the last 90 days (ai_drafts, ai-assistant.sql). The server keeps the last 20. */
export type SavedDraft = { id: string; prompt: string; details: TripDetails | null; draft: TripDraft; createdAt: string };

/** The traveller's recent drafts, newest first. Empty when the table isn't set up yet or in demo mode. */
export async function recentDrafts(): Promise<SavedDraft[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('ai_drafts').select('id,prompt,details,draft,created_at').order('created_at', { ascending: false }).limit(20);
  if (error || !data) return [];
  return (data as { id: string; prompt: string; details: TripDetails | null; draft: TripDraft; created_at: string }[])
    .filter((r) => r.draft && Array.isArray(r.draft.items))
    .map((r) => ({ id: r.id, prompt: r.prompt, details: r.details, draft: r.draft, createdAt: r.created_at }));
}

export async function deleteDraft(id: string) {
  if (supabase) await supabase.from('ai_drafts').delete().eq('id', id);
}

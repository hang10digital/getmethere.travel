import { addItem, addTripPeople, createTrip } from './api';
import { clip, LIMITS } from './limits';
import { aiSettings, draftCredits, type AiSettings } from './ai-settings';
import { setItemCost, type ItemCost } from './budget';
import { addFamilyToTrip, type FamilyMember } from './family';
import { liveSession, SIGN_IN_TROUBLE, storedSignIn, supabase } from './supabase';
import type { Category, FlightLeg, ItemDetails, ItineraryItem, PlanId } from './types';

/** Plans that include AI trip drafts (keep in step with AI_PLANS in api/plan-trip.ts). */
export const AI_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
export const AI_PROMPT_MAX = 1000;

/** Credits needed to start a draft: half a typical draft on the model in use (keep in step with api/_ai.ts). */
export const minDraftCredits = (s: AiSettings) => Math.round(draftCredits(s) / 2);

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
  /** Travel friends coming along (user ids): the planner takes their travel styles into account. */
  friends: string[];
  /** Family members coming (ids from the traveller's own family, lib/family.ts): ages, pets and needs shape the plan. Added to the trip when it's saved. */
  family: string[];
  /** Flight preferences: '' = any. */
  stops: '' | 'nonstop' | 'one';
  cabin: '' | 'economy' | 'premium' | 'business' | 'first';
  /** Preferred airline or alliance, typed. */
  airline: string;
  /** How they say when: any time, an exact start date, a month, or a season. */
  when: '' | 'date' | 'month' | 'season';
  /** YYYY-MM-DD (when = 'date'). */
  startDate: string;
  /** YYYY-MM (when = 'month'). */
  month: string;
  /** when = 'season'. */
  season: '' | 'spring' | 'summer' | 'fall' | 'winter';
  /** Rough length, or 'exact' to use days. '' = flexible (the AI or the prompt decides). */
  length: '' | 'weekend' | 'short' | 'week' | 'long' | 'exact';
  /** Exact days door to door (length = 'exact'). */
  days: number;
};

export const STOPS: { value: TripDetails['stops']; label: string }[] = [
  { value: '', label: 'Any' },
  { value: 'one', label: 'Up to 1 stop' },
  { value: 'nonstop', label: 'Nonstop only' },
];
export const CABINS: { value: TripDetails['cabin']; label: string }[] = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium', label: 'Premium economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
];

export const LENGTHS: { value: TripDetails['length']; label: string }[] = [
  { value: '', label: 'Flexible' },
  { value: 'weekend', label: 'Weekend' },
  { value: 'short', label: 'Short · 3–5 days' },
  { value: 'week', label: 'A week' },
  { value: 'long', label: 'Long · 2+ weeks' },
  { value: 'exact', label: 'Exact days' },
];

export const WHENS: { value: TripDetails['when']; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'date', label: 'On a date' },
  { value: 'month', label: 'In a month' },
  { value: 'season', label: 'In a season' },
];

export const SEASONS: { value: Exclude<TripDetails['season'], ''>; label: string }[] = [
  { value: 'spring', label: 'Spring' },
  { value: 'summer', label: 'Summer' },
  { value: 'fall', label: 'Fall' },
  { value: 'winter', label: 'Winter' },
];

/** The next 12 months from this one, as YYYY-MM with a short label ("Jan 2027"). */
export function nextMonths(from = new Date()): { value: string; label: string }[] {
  return Array.from({ length: 12 }, (_, n) => {
    const d = new Date(from.getFullYear(), from.getMonth() + n, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };
  });
}

/** Details saved before When and How long existed (a start date and days only) in today's shape. */
export function withDetails(base: TripDetails, saved: Partial<TripDetails>): TripDetails {
  const d = { ...base, ...saved, friends: Array.isArray(saved.friends) ? saved.friends : [], family: Array.isArray(saved.family) ? saved.family : [] };
  if (!('when' in saved)) d.when = saved.startDate ? 'date' : base.when;
  if (!('length' in saved)) d.length = saved.days ? 'exact' : base.length;
  return d;
}

/** Short words for the when and how long choices, e.g. "Mar 2027 · a week". '' when both are open. */
export function whenSummary(d: TripDetails): string {
  const when =
    d.when === 'date' && d.startDate
      ? `from ${d.startDate}`
      : d.when === 'month' && d.month
        ? (nextMonths().find((m) => m.value === d.month)?.label ?? d.month)
        : d.when === 'season' && d.season
          ? (SEASONS.find((s) => s.value === d.season)?.label ?? '')
          : '';
  const length = d.length === 'exact' ? (d.days ? `${d.days} days` : '') : d.length ? LENGTHS.find((l) => l.value === d.length)!.label.split(' · ')[0].toLowerCase() : '';
  return [when, length].filter(Boolean).join(' · ');
}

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

/** Trip details from the traveller's profile alone (home airport and styles): where every new chat starts. */
export function profileDetails(profile: { homeAirport?: string; travelStyles?: string[] }): TripDetails {
  return {
    from: profile.homeAirport ?? '',
    adults: 1,
    kids: 0,
    tripType: '',
    budget: '',
    pace: 'balanced',
    styles: profile.travelStyles ?? [],
    destinations: [],
    mustDo: [],
    friends: [],
    family: [],
    stops: '',
    cabin: '',
    airline: '',
    when: '',
    startDate: '',
    month: '',
    season: '',
    length: '',
    days: 0,
  };}

/**
 * monthlyLeft = all plan credits left (last month's rollover + this month's). rollover is the part that
 * expires at the end of this month. extra = trial, packs and grants, which never expire.
 * Credits are spent in that order: rollover, this month's, then extra.
 */
export type AiCredits = { monthlyLeft: number; rollover: number; extra: number; monthlyAllowance: number; total: number };

/** The balance after spending, given the new total from the server (same order as ai_credits_spend). */
export function afterSpend(c: AiCredits, left: number): AiCredits {
  const spent = Math.max(0, c.total - left);
  const fromPlan = Math.min(c.monthlyLeft, spent);
  return publishCredits({ ...c, monthlyLeft: c.monthlyLeft - fromPlan, rollover: Math.max(0, c.rollover - spent), extra: left - (c.monthlyLeft - fromPlan), total: left });
}

// The latest balance we know, shared so the top nav pill stays in step with every AI feature.
let latestCredits: AiCredits | null = null;
const creditListeners = new Set<(c: AiCredits | null) => void>();
export function publishCredits(c: AiCredits | null): AiCredits {
  latestCredits = c;
  creditListeners.forEach((fn) => fn(c));
  return c as AiCredits;
}
export const latestAiCredits = () => latestCredits;
export function onCreditsChange(fn: (c: AiCredits | null) => void) {
  creditListeners.add(fn);
  return () => {
    creditListeners.delete(fn);
  };
}

/** A short balance for tight spots: 840, 1.5k, 14.5k, 135k. */
export function shortCredits(n: number): string {
  if (n < 1000) return String(Math.max(0, Math.round(n)));
  const k = n / 1000;
  return `${k >= 100 ? Math.round(k) : (Math.round(k * 10) / 10).toString()}k`;
}

/** The signed-in traveller's Travel credits. Null when they can't be read (e.g. ai-credits.sql hasn't run). */
export async function getAiCredits(plan: PlanId): Promise<AiCredits | null> {
  if (!supabase) {
    // Demo: what a fresh account on this plan would have.
    const { monthly: all, trial } = aiSettings();
    const monthly = all[plan];
    return publishCredits({ monthlyLeft: monthly, rollover: 0, extra: trial, monthlyAllowance: monthly, total: monthly + trial });
  }
  const { data, error } = await supabase.rpc('ai_credits_get');
  const row = (data as { monthly_left: number; extra: number; monthly_allowance: number; rollover_left?: number }[] | null)?.[0];
  if (error || !row) return null;
  return publishCredits({
    monthlyLeft: row.monthly_left,
    rollover: row.rollover_left ?? 0,
    extra: row.extra,
    monthlyAllowance: row.monthly_allowance,
    total: row.monthly_left + row.extra,
  });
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
  /** Flights: the real flight the server picked from live fares (api/_draft-flights.ts). */
  flight?: DraftFlight;
  /** Flights with no live fares to pick from: the times are the planner's guess. */
  flightTbd?: boolean;
  /** Details the server knows for certain: a flight looked up by its number, or a place's address. */
  extra?: Partial<Pick<ItemDetails, (typeof EXTRA_KEYS)[number]>>;
  /** The trip assistant: a poll this plan is an option in (its name); options with the same name share one poll. */
  poll?: string;
  /** Hotel stays: today's price for these nights from Stay22 (api/_draft-stays.ts), when the hotel was found. */
  stayPrice?: { total: number; currency: string; nights: number; link: string; checkedAt: string };
};

/** The only keys a DraftItem's `extra` may set on the saved plan. */
const EXTRA_KEYS = ['airline', 'flightNumber', 'fromCode', 'toCode', 'fromTerminal', 'toTerminal', 'fromAddress', 'toAddress', 'legs', 'address'] as const;

/** A real flight on a draft's flight plan, with its fare for the whole party. */
export type DraftFlight = {
  details: { airline?: string; flightNumber?: string; fromCode?: string; toCode?: string; legs?: FlightLeg[]; endDay?: string; endTime?: string };
  price: number;
  currency: string;
  adults: number;
  cabin: string;
  stops: number;
  bookId?: string;
  link: string;
  checkedAt?: string;
};

export type TripDraft = {
  title: string;
  summary: string;
  items: DraftItem[];
  /** The chat that shaped this draft, oldest first (saved with it). */
  chat?: { role: 'user' | 'assistant'; content: string }[];
  /** The model that wrote it (for feedback). */
  model?: string;
  /** Changes to tap and ask for next (latest answer only). */
  followups?: string[];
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
/** A new draft, or with revise, the current draft changed as they asked (the chat beside the draft). */
export async function draftTrip(prompt: string, details?: TripDetails, revise?: { draft: TripDraft; message: string }): Promise<TripDraft> {
  const session = await liveSession();
  if (!session && (await storedSignIn())) throw new AiPlanError(SIGN_IN_TROUBLE);
  let res: Response;
  try {
    res = await fetch('/api/plan-trip', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({
        prompt,
        today: localToday(),
        details,
        revise: revise && { message: revise.message, draft: { title: revise.draft.title, summary: revise.draft.summary, items: revise.draft.items, chat: revise.draft.chat } },
      }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach the planner. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<TripDraft> & { error?: string; upgrade?: boolean };
  if (!res.ok || !body.items) throw new AiPlanError(body.error ?? 'The planner hit a problem. Please try again.', !!body.upgrade);
  return {
    title: body.title ?? 'My trip',
    summary: body.summary ?? '',
    items: body.items,
    chat: body.chat ?? [],
    followups: body.followups ?? [],
    model: body.model,
    id: body.id,
    credits: body.credits,
  };
}

const ok = (s: string) => (s && s.trim() ? s.trim() : undefined);

function itemDetails(d: DraftItem): ItemDetails {
  const flight = d.category === 'travel' && d.subtype === 'flight';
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
    // Flights: the real flight picked from live fares, or "not picked yet". Either way it still needs booking.
    ...(flight && d.flight ? d.flight.details : {}),
    flightTbd: flight && d.flightTbd ? true : undefined,
    // Trains, buses and ferries: the planner knows the route but not this date's timetable.
    timesTypical: d.category === 'travel' && !flight && d.subtype !== 'car' && !!d.day ? true : undefined,
    toBook: d.category === 'travel' && d.subtype !== 'car' && !!d.day ? true : undefined,
  };
  // A flight looked up by its number is real: not "not picked yet", and its times are the airline's.
  if (d.extra) {
    for (const k of EXTRA_KEYS) if (d.extra[k] !== undefined) (details as Record<string, unknown>)[k] = d.extra[k];
    if (flight && d.extra.flightNumber) details.flightTbd = undefined;
  }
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

/** The fares of a draft's real flights, by draftItems id, so the preview shows them like the trip page. */
export function draftCosts(draft: TripDraft): Map<string, ItemCost> {
  const out = new Map<string, ItemCost>();
  draft.items
    .filter((d) => d.title.trim())
    .forEach((d, n) => {
      if (d.flight) out.set(`draft-${n}`, { itemId: `draft-${n}`, tripId: 'draft', amount: d.flight.price, currency: d.flight.currency, perPerson: false });
      else if (d.stayPrice) out.set(`draft-${n}`, { itemId: `draft-${n}`, tripId: 'draft', amount: d.stayPrice.total, currency: d.stayPrice.currency, perPerson: false });
    });
  return out;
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
export async function saveDraft(
  draft: TripDraft,
  coverUrl?: string,
  family: Pick<FamilyMember, 'id' | 'ownerId'>[] = [],
  /** Travel friends picked under Travelling with: they're invited to the new trip (they answer Going or not). */
  friends: string[] = [],
  /** What they asked the planner for, so the trip assistant starts with the conversation. */
  prompt = '',
): Promise<string> {
  const trip = await createTrip({ title: clip(draft.title, LIMITS.tripTitle), visibility: 'private', coverEmoji: '✨', coverUrl, destination: mainPlace(draft) });
  for (const d of draft.items) {
    if (!d.title.trim()) continue;
    const id = await addItem(trip.id, draftInput(d));
    // A real flight's fare goes in the trip budget, like + Add to trip from Flights → Search.
    if (d.flight && id) await setItemCost(trip.id, id, { amount: d.flight.price, currency: d.flight.currency, perPerson: false }).catch(() => undefined);
    // Today's hotel price (Stay22) goes in the budget too, as a starting figure.
    else if (d.stayPrice && id) await setItemCost(trip.id, id, { amount: d.stayPrice.total, currency: d.stayPrice.currency, perPerson: false }).catch(() => undefined);
  }
  // The family members picked in Trip details come along on the new trip.
  await addFamilyToTrip(trip.id, family);
  // Friends come along as planners, like New trip's "Who's coming?". Adding people needs a paid planner on the
  // trip: on Free this quietly does nothing and they can still be invited from the trip page.
  if (friends.length) await addTripPeople(trip.id, friends, 'planner').catch(() => undefined);
  // Mark it as made with AI (Trips you made with AI) and take the draft out of the drafts in progress.
  // Both need ai-trips.sql; before it's run they quietly do nothing.
  if (supabase) {
    await supabase.from('trips').update({ made_with_ai: true }).eq('id', trip.id).then(() => undefined, () => undefined);
    if (draft.id) await supabase.from('ai_drafts').update({ trip_id: trip.id }).eq('id', draft.id).then(() => undefined, () => undefined);
    await carryChat(trip.id, prompt, draft.chat ?? []).catch(() => undefined);
  }
  return trip.id;
}

/**
 * The planner conversation goes with the trip: the request and the last turns of its chat become the first
 * messages of the trip assistant (trip_ai_messages), so "Crystal hates early mornings" doesn't need saying again.
 * One at a time, so they keep their order.
 */
async function carryChat(tripId: string, prompt: string, chat: { role: 'user' | 'assistant'; content: string }[]) {
  if (!supabase) return;
  const me = (await supabase.auth.getUser()).data.user?.id;
  if (!me) return;
  const turns = [
    ...(prompt.trim() ? [{ role: 'user' as const, content: prompt.trim() }] : []),
    ...chat.filter((t) => t.content?.trim()).slice(-10),
  ];
  if (!turns.length) return;
  for (const t of turns) {
    const { error } = await supabase
      .from('trip_ai_messages')
      .insert({ trip_id: tripId, role: t.role, content: t.content.trim().slice(0, 1500), user_id: t.role === 'user' ? me : null, suggestions: [] });
    if (error) return;
  }
  await supabase.from('trip_ai_messages').insert({
    trip_id: tripId,
    role: 'assistant',
    content: 'That’s our planning chat so far, and I’ll keep it in mind. Ask me anything about this trip, or tell me what to change.',
    user_id: null,
    suggestions: [],
  });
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
  // Only drafts still in progress: one saved as a trip shows under Trips you made with AI instead.
  const query = (inProgress: boolean) => {
    const q = supabase!.from('ai_drafts').select('id,prompt,details,draft,created_at').order('created_at', { ascending: false }).limit(20);
    return inProgress ? q.is('trip_id', null) : q;
  };
  let { data, error } = await query(true);
  // Before ai-trips.sql there is no trip_id column: show every draft, as before.
  if (error) ({ data, error } = await query(false));
  if (error || !data) return [];
  return (data as { id: string; prompt: string; details: TripDetails | null; draft: TripDraft; created_at: string }[])
    .filter((r) => r.draft && Array.isArray(r.draft.items))
    .map((r) => ({ id: r.id, prompt: r.prompt, details: r.details, draft: r.draft, createdAt: r.created_at }));
}

export async function deleteDraft(id: string) {
  if (supabase) await supabase.from('ai_drafts').delete().eq('id', id);
}

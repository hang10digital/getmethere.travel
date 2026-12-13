import { addItem, createTrip } from './api';
import { clip, LIMITS } from './limits';
import { supabase } from './supabase';
import type { Category, ItemDetails, PlanId } from './types';

/** Plans that include AI trip drafts (keep in step with AI_PLANS in api/plan-trip.ts). */
export const AI_PLANS: PlanId[] = ['explorer', 'planner'];
export const AI_PROMPT_MAX = 1000;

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
};

export type TripDraft = { title: string; summary: string; items: DraftItem[] };

export class AiPlanError extends Error {
  constructor(
    message: string,
    readonly upgrade = false,
  ) {
    super(message);
  }
}

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Asks the server to draft a trip. Takes up to a minute or two. */
export async function draftTrip(prompt: string): Promise<TripDraft> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  let res: Response;
  try {
    res = await fetch('/api/plan-trip', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ prompt, today: localToday() }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach the planner. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<TripDraft> & { error?: string; upgrade?: boolean };
  if (!res.ok || !body.items) throw new AiPlanError(body.error ?? 'The planner hit a problem. Please try again.', !!body.upgrade);
  return { title: body.title ?? 'My trip', summary: body.summary ?? '', items: body.items };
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
    // Loose plans ("Dinner in Old Town") stay ideas rather than places of their own.
    idea: d.category === 'activity' && !d.day ? true : undefined,
  };
  return Object.fromEntries(Object.entries(details).filter(([, v]) => v !== undefined)) as ItemDetails;
}

/** The main place of a draft: where the traveller sleeps most nights. */
function mainPlace(draft: TripDraft): string | undefined {
  const nights = new Map<string, number>();
  for (const i of draft.items) {
    if (i.category !== 'stay' || !i.location) continue;
    const n = i.day && i.endDay ? Math.max(1, (Date.parse(i.endDay) - Date.parse(i.day)) / 864e5) : 1;
    nights.set(i.location, (nights.get(i.location) ?? 0) + n);
  }
  return [...nights.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Saves a draft as a normal private trip the traveller can edit. Returns the new trip's id. */
export async function saveDraft(draft: TripDraft): Promise<string> {
  const trip = await createTrip({ title: clip(draft.title, LIMITS.tripTitle), visibility: 'private', coverEmoji: '✨', destination: mainPlace(draft) });
  for (const d of draft.items) {
    if (!d.title.trim()) continue;
    await addItem(trip.id, {
      category: d.category,
      subtype: d.subtype || 'other',
      title: clip(d.title.trim(), LIMITS.itemTitle),
      day: ok(d.day) ?? null,
      time: ok(d.time) ?? null,
      details: itemDetails(d),
    });
  }
  return trip.id;
}

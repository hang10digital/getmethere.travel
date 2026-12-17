/**
 * The route builder's two jobs that reach the server: ✨ asking AI for a route (api/plan-route.ts), and turning
 * a route into a trip: one stay per city (dated one after another from a start date, or, without dates, as
 * ideas the traveller moves onto days later) and a journey between each pair of stops.
 */
import { AiPlanError } from './ai-trip';
import { addItem, createTrip } from './api';
import { clip, LIMITS } from './limits';
import { localToday } from './local-today';
import type { NewItem } from './store';
import type { RouteMode } from './route-facts';
import { totalNights, type PlanStop } from './route-plan';
import { supabase } from './supabase';

/** Getting there from home (arrive) or home again (depart): "✈️ San Diego (SAN) · ~11h flight". */
export type RouteEnd = { mode: RouteMode; place: string; note: string };

export type AiRoute = {
  arrive: RouteEnd | null;
  depart: RouteEnd | null;
  title: string;
  summary: string;
  stops: (PlanStop & { why?: string })[];
  modes: RouteMode[];
  /** "2h fast train" per leg. */
  legNotes: string[];
  reply: string;
  followups: string[];
  credits?: { used: number; left: number };
};

/** `earlier`: what they asked before in this chat, oldest first (the first is their brief). */
export async function planRouteWithAi(prompt: string, current: PlanStop[] = [], earlier: string[] = [], details: string[] = []): Promise<AiRoute> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  let res: Response;
  try {
    res = await fetch('/api/plan-route', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ prompt, today: localToday(), stops: current.map((s) => ({ name: s.name, country: s.country ?? '', nights: s.nights })), earlier: earlier.slice(-6), details }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach the planner. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    upgrade?: boolean;
    title?: string;
    summary?: string;
    stops?: { name: string; country: string; nights: number; why: string }[];
    legs?: { mode: string; note: string }[];
    arrive?: RouteEnd | null;
    depart?: RouteEnd | null;
    reply?: string;
    followups?: string[];
    credits?: { used: number; left: number };
  };
  if (!res.ok || !body.stops?.length) throw new AiPlanError(body.error ?? 'The route planner hit a problem. Please try again.', !!body.upgrade);
  return {
    title: body.title ?? 'My route',
    summary: body.summary ?? '',
    stops: body.stops.map((s) => ({ key: s.name.split(',')[0].trim().toLowerCase(), name: s.name, country: s.country || undefined, nights: s.nights, why: s.why || undefined })),
    modes: (body.legs ?? []).map((l) => l.mode as RouteMode),
    legNotes: (body.legs ?? []).map((l) => l.note),
    arrive: body.arrive ?? null,
    depart: body.depart ?? null,
    reply: body.reply ?? '',
    followups: body.followups ?? [],
    credits: body.credits,
  };
}

const DAY = 864e5;
const plusDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const where = (s: PlanStop) => (s.country ? `${s.name}, ${s.country}` : s.name);
const TRAVEL_TITLE: Record<Exclude<RouteMode, ''>, string> = { flight: 'Fly', train: 'Train', bus: 'Bus', car: 'Drive', ferry: 'Ferry', other: 'Travel' };

/** A name for a trip from its route: "Rome, Florence & Venice", "Japan: Tokyo to Osaka". */
export function routeTripTitle(stops: PlanStop[]): string {
  const names = stops.map((s) => s.name);
  if (names.length <= 3) return names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : (names[0] ?? 'My trip');
  const countries = [...new Set(stops.map((s) => s.country).filter(Boolean))];
  return countries.length === 1 ? `${countries[0]}: ${names[0]} to ${names[names.length - 1]}` : `${names[0]} to ${names[names.length - 1]}`;
}

/**
 * A route's stops as plans. With `start` (YYYY-MM-DD): a stay from each check-in to the next stop's, and a
 * journey on each moving day. Without: one undated stay idea per stop ("Stay in Rome · 3 nights").
 */
export function routePlans(stops: PlanStop[], start: string | null, modes?: RouteMode[]): NewItem[] {
  const out: NewItem[] = [];
  let day = start;
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    const n = Math.max(s.nights, 0);
    if (day && i > 0) {
      const mode = modes?.[i - 1];
      out.push({
        category: 'travel',
        subtype: mode || 'other',
        title: `${mode ? TRAVEL_TITLE[mode] : 'Travel'} to ${s.name}`,
        day,
        time: null,
        details: { from: where(stops[i - 1]), to: where(s) },
      });
    }
    if (n > 0 || !day) {
      out.push({
        category: 'stay',
        subtype: 'other',
        title: day ? `Stay in ${s.name}` : n > 0 ? `Stay in ${s.name} · ${n} ${n === 1 ? 'night' : 'nights'}` : `Stop in ${s.name}`,
        day,
        time: null,
        details: { location: where(s), ...(day ? { endDay: plusDays(day, n) } : {}) },
      });
    }
    if (day) day = plusDays(day, n);
  }
  return out;
}

/**
 * Makes a private trip from a route. With `start` (YYYY-MM-DD), each stop becomes a stay from its check-in to
 * the next stop's, with a journey on each moving day; without, stays are ideas ("Stay in Rome · 3 nights") and
 * the trip keeps the rough month if given. Returns the new trip's id.
 */
export async function createRouteTrip(
  stops: PlanStop[],
  opts: { title?: string; start?: string; roughMonth?: string; modes?: RouteMode[]; arrive?: RouteEnd | null; depart?: RouteEnd | null },
): Promise<string> {
  const dated = !!opts.start;
  const nights = totalNights(stops);
  const end = dated ? plusDays(opts.start!, Math.max(nights, 1)) : undefined;
  const trip = await createTrip({
    title: clip((opts.title?.trim() || routeTripTitle(stops)).trim(), LIMITS.tripTitle),
    visibility: 'private',
    coverEmoji: '🧭',
    destination: stops.length ? where(stops[0]) : undefined,
    ...(dated ? { plannedStart: opts.start, plannedEnd: end } : opts.roughMonth ? { roughMonth: opts.roughMonth } : {}),
  });
  let day = opts.start ?? null;
  const endItem = async (e: RouteEnd, from: string, to: string, toName: string, on: string | null) =>
    addItem(trip.id, {
      category: 'travel',
      subtype: e.mode || 'other',
      title: `${e.mode ? TRAVEL_TITLE[e.mode] : 'Travel'} to ${toName}`,
      day: dated ? on : null,
      time: null,
      details: { from, to },
    });
  if (opts.arrive && stops.length) await endItem(opts.arrive, opts.arrive.place, where(stops[0]), stops[0].name, day);
  for (const plan of routePlans(stops, dated ? day : null, opts.modes)) await addItem(trip.id, plan);
  if (dated && day) day = plusDays(day, totalNights(stops));
  const last = stops[stops.length - 1];
  if (opts.depart && last) await endItem(opts.depart, where(last), opts.depart.place, opts.depart.place.replace(/\s*\([A-Z]{3}\)$/, '') || 'home', day);
  return trip.id;
}

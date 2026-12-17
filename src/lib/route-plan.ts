/**
 * A route the traveller is building (route builder, ✨ Build a route): cities in order with nights in each.
 * Kept in links as ?stops=Rome~Italy~3;Florence~Italy~2 so any route page, the AI planner and New trip can
 * hand a route over. Pure: the AI planner's server code can use it too.
 */
import type { NewItem } from './store';

export type PlanStop = { key: string; name: string; country?: string; nights: number };

export const MAX_PLAN_STOPS = 12;
export const MAX_STOP_NIGHTS = 30;

const clean = (s: string) => s.replace(/[~;]/g, ' ').trim();
export const stopKey = (name: string) => name.split(',')[0].trim().toLowerCase();

export function encodeStops(stops: PlanStop[]): string {
  return stops.map((s) => [clean(s.name), clean(s.country ?? ''), String(s.nights)].join('~')).join(';');
}

export function decodeStops(raw: string | undefined | null): PlanStop[] {
  if (!raw) return [];
  const out: PlanStop[] = [];
  for (const part of raw.split(';').slice(0, MAX_PLAN_STOPS)) {
    const [name, country, nights] = part.split('~');
    if (!name?.trim()) continue;
    out.push({ key: stopKey(name), name: name.trim().slice(0, 80), country: country?.trim() || undefined, nights: clampNights(Number(nights)) });
  }
  return out;
}

export const clampNights = (n: number) => (Number.isFinite(n) ? Math.min(MAX_STOP_NIGHTS, Math.max(0, Math.round(n))) : 2);
export const totalNights = (stops: PlanStop[]) => stops.reduce((a, s) => a + s.nights, 0);
export const buildHref = (stops: PlanStop[]) => (stops.length ? `/routes/build?stops=${encodeURIComponent(encodeStops(stops))}` : '/routes/build');

/**
 * A route as ideas for a trip ("Stay in Rome · 3 nights", one per city), for + Add to trip on route cards and
 * pages: they land in the trip's Ideas, ready to put on days.
 */
export function routeStayIdeas(stops: PlanStop[]): NewItem[] {
  return stops.map((s) => ({
    category: 'stay' as const,
    subtype: 'other',
    title: s.nights > 0 ? `Stay in ${s.name} · ${s.nights} ${s.nights === 1 ? 'night' : 'nights'}` : `Stop in ${s.name}`,
    day: null,
    time: null,
    details: { location: s.country ? `${s.name}, ${s.country}` : s.name },
  }));
}


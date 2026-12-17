/**
 * Route details for ✨ Build a route (like Trip details for Plan a trip): where they leave from, when, how long,
 * how they like to get around, pace, and where the route starts and ends. Sent to the route planner as firm
 * rules (detailLines) and shown as chips in the prompt box (detailChips). Pure.
 */
export type RoutePace = '' | 'relaxed' | 'balanced' | 'packed';
export type RouteTravel = 'train' | 'car' | 'bus' | 'flight' | 'ferry';

export type RouteDetails = {
  /** Home airport or city: "SAN" or "San Diego". Empty = no flights in and home. */
  from: string;
  /** YYYY-MM or ''. */
  month: string;
  /** Whole trip length in days, 0 = flexible. */
  days: number;
  travel: RouteTravel[];
  /** Don't use these. */
  avoid: RouteTravel[];
  pace: RoutePace;
  start: string;
  end: string;
  /** End where it starts. */
  loop: boolean;
};

export const NO_ROUTE_DETAILS: RouteDetails = { from: '', month: '', days: 0, travel: [], avoid: [], pace: '', start: '', end: '', loop: false };

export const ROUTE_TRAVEL: { value: RouteTravel; label: string; icon: string }[] = [
  { value: 'train', label: 'Train', icon: '🚆' },
  { value: 'car', label: 'Drive', icon: '🚗' },
  { value: 'bus', label: 'Bus', icon: '🚌' },
  { value: 'flight', label: 'Short flights', icon: '✈️' },
  { value: 'ferry', label: 'Ferry', icon: '⛴️' },
];

export const ROUTE_PACES: { value: Exclude<RoutePace, ''>; label: string; hint: string }[] = [
  { value: 'relaxed', label: 'Slow', hint: '3–5 nights a stop' },
  { value: 'balanced', label: 'Balanced', hint: '2–3 nights a stop' },
  { value: 'packed', label: 'See a lot', hint: '1–2 nights a stop' },
];

const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return y && m ? new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ym;
};

const label = (t: RouteTravel) => ROUTE_TRAVEL.find((x) => x.value === t)?.label.toLowerCase() ?? t;

/** Firm rules for the planner, one per line. */
export function detailLines(d: RouteDetails): string[] {
  const pace = ROUTE_PACES.find((p) => p.value === d.pace);
  return [
    d.from ? `They leave from and return to ${d.from}: plan the journey in from there and home again.` : '',
    d.month ? `Travelling in ${monthLabel(d.month)}.` : '',
    d.days ? `The whole trip is ${d.days} days (about ${Math.max(d.days - 1, 1)} nights in total across the stops).` : '',
    d.travel.length ? `Getting around between stops: prefer ${d.travel.map(label).join(' or ')}.` : '',
    d.avoid.length ? `Don't use ${d.avoid.map(label).join(' or ')} between stops.` : '',
    pace ? `Pace: ${pace.label.toLowerCase()}, ${pace.hint}.` : '',
    d.start ? `Start the route in ${d.start}.` : '',
    d.loop ? 'End back where the route starts (a loop).' : d.end ? `End the route in ${d.end}.` : '',
  ].filter(Boolean);
}

/** Short chips for the prompt box: "from SAN", "Jun 2027", "14 days", "🚆 🚗", "Slow", "Rome → Nice". */
export function detailChips(d: RouteDetails): string[] {
  const pace = ROUTE_PACES.find((p) => p.value === d.pace);
  const ends = d.loop ? `${d.start || 'Loop'} ↺` : d.start || d.end ? `${d.start || '…'} → ${d.end || '…'}` : '';
  return [
    d.from ? `from ${d.from}` : '',
    d.month ? monthLabel(d.month) : '',
    d.days ? `${d.days} days` : '',
    d.travel.length ? d.travel.map((t) => ROUTE_TRAVEL.find((x) => x.value === t)?.icon).join(' ') : '',
    d.avoid.length ? `no ${d.avoid.map(label).join(', ')}` : '',
    pace?.label ?? '',
    ends,
  ].filter(Boolean);
}

export const detailCount = (d: RouteDetails) => detailChips(d).length;

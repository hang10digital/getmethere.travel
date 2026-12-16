/**
 * Trip cost estimator. Starts from our own rough guesses (December 2026): each country sits in one of five
 * price tiers, a few expensive cities sit a tier up, and each tier has typical daily costs in US dollars for a
 * mid-range trip. Clearly an estimate.
 *
 * It gets better on its own: hotel prices from real bookings (fair_price_samples, collected from forwarded
 * booking emails and read confirmations) replace the stay guess for a city once 10 or more match
 * (api/live-info.ts?kind=stay-prices). Only the median is used; no one's booking is shown.
 */

export type CostStyle = 'budget' | 'mid' | 'comfort';
export type Tier = 1 | 2 | 3 | 4 | 5;

/** Mid-range, US dollars: a room for one night (two can share), then per person per day. */
const TIER_COSTS: Record<Tier, { room: number; food: number; transport: number; activities: number }> = {
  1: { room: 45, food: 20, transport: 8, activities: 15 },
  2: { room: 85, food: 35, transport: 12, activities: 25 },
  3: { room: 140, food: 55, transport: 15, activities: 35 },
  4: { room: 210, food: 80, transport: 18, activities: 45 },
  5: { room: 320, food: 110, transport: 22, activities: 55 },
};

const STYLE: Record<CostStyle, { room: number; rest: number; label: string; note: string }> = {
  budget: { room: 0.5, rest: 0.6, label: 'Budget', note: 'Hostels or simple hotels, street food and public transport.' },
  mid: { room: 1, rest: 1, label: 'Mid-range', note: 'Good 3–4 star hotels, sit-down meals, some taxis.' },
  comfort: { room: 2, rest: 1.6, label: 'Comfort', note: 'Upscale hotels, nice restaurants, taxis and tours.' },
};
export const COST_STYLES = (Object.keys(STYLE) as CostStyle[]).map((value) => ({ value, label: STYLE[value].label, note: STYLE[value].note }));

const tiers = (t: Tier, codes: string) => Object.fromEntries(codes.split(' ').map((c) => [c, t]));
const COUNTRY_TIER: Record<string, Tier> = {
  ...tiers(1, 'VN KH LA IN NP BD PK LK BO EG NI HN'),
  ...tiers(2, 'TH ID MX CO PE MA TR GE AM PH MY GT EC AR BR PL HU RO BG RS AL BA MK ZA KE TZ TN JO'),
  ...tiers(3, 'PT ES GR HR CZ SK SI EE LV LT CL CR CN KR TW MT CY PA UY OM DO PR JM MU ZW BW NA FJ CU'),
  ...tiers(4, 'FR IT DE GB IE NL BE AT LU CA US AU NZ JP IL AE QA SG HK FI SE BS BB'),
  ...tiers(5, 'CH NO IS DK MV FO MC PF SC'),
};
/** Cities priced differently from the rest of their country. */
const CITY_TIER: Record<string, Tier> = {
  'new york': 5, 'san francisco': 5, london: 5, paris: 5, zermatt: 5, venice: 5, positano: 5, santorini: 5, mykonos: 5, maui: 5, kauai: 5, 'big island': 5, 'key west': 5, aspen: 5, telluride: 5, 'baa atoll': 5, 'st ives': 4, 'cape town': 3, 'mexico city': 2, tulum: 3, 'los angeles': 4, 'napa': 5, 'whistler': 5, 'banff': 4, 'queenstown': 4, 'niseko': 4, 'hakuba': 4,
};

/** Our mid-range nightly room guess for a tier, US dollars (the guide for real-price outlier checks). */
export const tierRoom = (tier: Tier) => TIER_COSTS[tier].room;

export function tierFor(cityKey: string, countryCode: string | undefined): Tier {
  return CITY_TIER[cityKey] ?? (countryCode ? COUNTRY_TIER[countryCode.toUpperCase()] : undefined) ?? 3;
}

export type CostLine = { key: 'stay' | 'food' | 'transport' | 'activities'; label: string; total: number; note: string };
export type CostEstimate = { lines: CostLine[]; total: number; perPerson: number; perDay: number; stayFromBookings: boolean };

/**
 * The estimate. `realNightly` is the median hotel price per night from real bookings in this city (US dollars),
 * used for the stay line when we have it; it's mid-range by nature, so styles scale it the same way.
 */
export function estimateTrip(opts: { tier: Tier; nights: number; people: number; style: CostStyle; realNightly?: number | null }): CostEstimate {
  const { tier, style } = opts;
  const nights = Math.max(1, Math.round(opts.nights));
  const people = Math.max(1, Math.round(opts.people));
  const days = nights + 1;
  const base = TIER_COSTS[tier];
  const s = STYLE[style];
  const rooms = Math.ceil(people / 2);
  const room = Math.round((opts.realNightly ?? base.room) * s.room);
  const lines: CostLine[] = [
    { key: 'stay', label: 'Places to stay', total: room * rooms * nights, note: `${rooms} room${rooms > 1 ? 's' : ''} × ${nights} night${nights > 1 ? 's' : ''} at about $${room}` },
    { key: 'food', label: 'Food and drink', total: Math.round(base.food * s.rest) * people * days, note: `About $${Math.round(base.food * s.rest)} a person a day` },
    { key: 'transport', label: 'Getting around', total: Math.round(base.transport * s.rest) * people * days, note: 'Local transport and taxis, not flights' },
    { key: 'activities', label: 'Things to do', total: Math.round(base.activities * s.rest) * people * days, note: 'Tickets, tours and entry fees' },
  ];
  const total = lines.reduce((a, l) => a + l.total, 0);
  return { lines, total, perPerson: Math.round(total / people), perDay: Math.round(total / days), stayFromBookings: opts.realNightly != null };
}

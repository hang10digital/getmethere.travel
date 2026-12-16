/**
 * Which few flights to show when there's only room for three (Ask AI's flight card): not just the three
 * cheapest, which on long routes are often 30-hour, two-stop trips. One row each for the cheapest, the
 * cheapest nonstop (when there is one) and the fastest at a fair price, then the best value of the rest.
 * Pure (no app imports) so the server can describe the same rows the card shows.
 */
export type PickLeg = { minutes?: number; stops: number };
export type Pickable = { price: number; out: PickLeg; back?: PickLeg };
export type FlightPick<F> = { f: F; tag?: 'Cheapest' | 'Nonstop' | 'Fastest' };

const hours = (f: Pickable) => ((f.out.minutes ?? 0) + (f.back?.minutes ?? 0)) / 60;
const stops = (f: Pickable) => f.out.stops + (f.back?.stops ?? 0);
const nonstop = (f: Pickable) => stops(f) === 0;
/** Price with time and stops counted as money, roughly how people trade them off. */
const value = (f: Pickable) => f.price + hours(f) * 25 + stops(f) * 40;

export function pickFlights<F extends Pickable>(all: F[], n = 3): FlightPick<F>[] {
  const flights = [...all].filter((f) => f.price > 0).sort((a, b) => a.price - b.price);
  if (!flights.length) return [];
  const out: FlightPick<F>[] = [];
  const add = (f: F | undefined, tag?: FlightPick<F>['tag']) => {
    if (f && out.length < n && !out.some((p) => p.f === f)) out.push({ f, tag });
  };
  const cheapest = flights[0];
  add(cheapest, 'Cheapest');
  add(flights.find(nonstop), 'Nonstop');
  // Fastest that isn't wildly dearer (up to 1.6x the cheapest), and only worth a row if it saves 2+ hours.
  const timed = flights.filter((f) => f.out.minutes && f.price <= cheapest.price * 1.6).sort((a, b) => hours(a) - hours(b));
  const fastest = timed[0];
  if (fastest && (!cheapest.out.minutes || hours(cheapest) - hours(fastest) >= 2)) add(fastest, 'Fastest');
  for (const f of [...flights].sort((a, b) => value(a) - value(b))) add(f);
  // Shown cheapest first, so the prices read in order.
  const tagged = out.length > 1 && out.some((p) => p.tag && p.tag !== 'Cheapest');
  return out.sort((a, b) => a.f.price - b.f.price).map((p) => (tagged ? p : { f: p.f }));
}

/** One line per picked flight, for the AI to describe: "$1,608 · STARLUX · 2 stops · 30h 21m out". */
export function describePicks<F extends Pickable & { airline: string }>(picks: FlightPick<F>[], money: (n: number) => string): string[] {
  const dur = (m?: number) => (m ? `${Math.floor(m / 60)}h ${m % 60}m` : 'time unknown');
  return picks.map(({ f, tag }) => `- ${money(Math.round(f.price))} · ${f.airline || 'mixed airlines'} · ${f.out.stops ? `${f.out.stops} stop${f.out.stops > 1 ? 's' : ''}` : 'nonstop'} · ${dur(f.out.minutes)} out${tag ? ` (${tag.toLowerCase()})` : ''}`);
}

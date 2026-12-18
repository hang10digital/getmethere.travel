// Flight deal search over the From and To boxes. Its own file because it reads places (geo.ts), so the deal
// lists in deals.ts don't bring the place list onto every page that shows a hotel or a deal.
import { type FlightDeal } from './deals';
import { norm, regionNameOf, resolvePlace, type Place } from './geo';
import './geo-now';

const keysMemo = new Map<string, string[]>();
/** Every place an airport is in (SAN → San Diego, California, United States, North America). */
function airportKeys(code: string): string[] {
  let keys = keysMemo.get(code);
  if (!keys) keysMemo.set(code, (keys = resolvePlace(code)?.keys ?? []));
  return keys;
}

/** Flight search: what's in the From and To boxes, worked out once. */
export type FlightQuery = { from?: Place; fromText: string; to?: Place; toText: string };

export function flightQuery(from: string, to: string): FlightQuery {
  return { from: resolvePlace(from), fromText: norm(from), to: resolvePlace(to), toText: norm(to) };
}

/** "SAN", "San Diego", "California", "United States" or "North America" all match a deal leaving SAN. */
export function dealLeavesFrom(d: FlightDeal, q: FlightQuery, key = q.from?.key): boolean {
  if (!q.fromText) return true;
  if (key) return airportKeys(d.from).includes(key);
  return norm(`${d.fromCity} ${d.from}`).includes(q.fromText);
}

/** "Japan", "Asia", "KIX" or "Osaka" match a deal to Osaka; anything else searches the city and country names. */
export function dealGoesTo(d: FlightDeal, q: FlightQuery): boolean {
  if (!q.toText) return true;
  if (q.to) return airportKeys(d.to).includes(q.to.key) || norm(d.toCity).includes(norm(q.to.name));
  return q.toText.split(/[\s,]+/).every((w) => norm(`${d.toCity} ${d.to} ${d.country}`).includes(w));
}

/**
 * When nothing leaves from the exact place typed, the wider places to try, nearest first:
 * San Diego → California → United States.
 */
export function widerFrom(q: FlightQuery): { key: string; name: string }[] {
  const p = q.from;
  if (!p || p.kind === 'country' || p.kind === 'continent') return [];
  const out: { key: string; name: string }[] = [];
  const region = p.keys.find((k) => k.startsWith('r:'));
  const regionName = region && p.kind !== 'region' ? regionNameOf(region.slice(2)) : undefined;
  if (region && regionName) out.push({ key: region, name: regionName });
  const country = p.keys.find((k) => k.startsWith('n:'));
  if (country && p.country) out.push({ key: country, name: p.country });
  return out;
}

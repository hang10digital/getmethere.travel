/**
 * Placing a route's towns on the map when a name means more than one place ("Carmel" is Carmel, Indiana, the
 * biggest one, and Carmel-by-the-Sea, California). Geocoders rank by size, so a California road trip got a stop
 * in Indiana and a line across the country. Here each stop takes the match that fits between its neighbours, and
 * a stop that still makes a wild detour is flagged (and, when its name is ambiguous, left off the map rather
 * than drawn in the wrong state).
 *
 * Pure and server-safe: the app (route-points.ts, trip maps) and the nightly map check (api/map-check.ts) share it.
 */

export type CityHit = {
  lat: number;
  lng: number;
  /** Country name as the source writes it ("United States"). */
  country?: string;
  /** State / province ("California"). */
  region?: string;
  population?: number;
  /** Where the hit came from. */
  source?: 'open-meteo' | 'wikidata' | 'stored';
  /** Display label for Admin ("Carmel-by-the-Sea, California"). */
  label?: string;
};

type P = { lat: number; lng: number };

/** Kilometres between two points (great circle). */
export function kmBetween(a: P, b: P): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Only switch away from the biggest match when another one saves at least half the distance and 150 km. */
const SWITCH_SHARE = 0.5;
const SWITCH_MIN_KM = 150;
/** A best guess this big (New York, Paris) is never second-guessed or dropped, even when it's far off the line. */
const BIG_TOWN = 500_000;
const big = (c: CityHit | undefined) => (c?.population ?? 0) >= BIG_TOWN;
const FAR_MODES = new Set(['flight', 'ferry']);

function nearestPlaced(points: (P | null)[], i: number, dir: -1 | 1): P | null {
  for (let j = i + dir; j >= 0 && j < points.length; j += dir) if (points[j]) return points[j];
  return null;
}

/** Distance a stop adds between its placed neighbours (or to the one neighbour at either end). */
function cost(c: P, prev: P | null, next: P | null): number {
  return (prev ? kmBetween(prev, c) : 0) + (next ? kmBetween(c, next) : 0);
}

/**
 * Which match each stop takes (index into its list, -1 when it has none). Starts from each list's first (the
 * source's best guess, usually the biggest town); only a stop whose best guess is a wild detour (isDetour) moves,
 * to the match that sits much better between its neighbours. A few passes so a fixed stop can help the next one.
 */
export function pickAlong(cands: CityHit[][], fixed: boolean[] = []): number[] {
  const idx: number[] = cands.map((c) => (c.length ? 0 : -1));
  const at = () => idx.map((k, i) => (k >= 0 ? cands[i][k] : null));
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < cands.length; i++) {
      const list = cands[i];
      if (list.length < 2 || big(list[0]) || fixed[i]) continue;
      const pts = at();
      const prev = nearestPlaced(pts, i, -1);
      const next = nearestPlaced(pts, i, 1);
      if (!prev && !next) continue;
      // Leave a stop alone unless its best-known match is a wild detour: real routes don't get second-guessed.
      const withBase = pts.map((x, j) => (j === i ? list[0] : x));
      if (!isDetour(withBase, i)) {
        if (idx[i] !== 0) {
          idx[i] = 0;
          moved = true;
        }
        continue;
      }
      const base = cost(list[0], prev, next);
      let best = 0;
      let bestCost = base;
      list.forEach((c, k) => {
        const v = cost(c, prev, next);
        if (v < bestCost) {
          best = k;
          bestCost = v;
        }
      });
      const want = best !== 0 && bestCost < base * SWITCH_SHARE && base - bestCost > SWITCH_MIN_KM ? best : 0;
      if (want !== idx[i]) {
        idx[i] = want;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return idx;
}

/**
 * Whether stop i is a wild detour: between two neighbours, going via it is more than 3× the direct hop plus
 * 800 km; at either end, its hop is over 1,500 km and more than 5× the route's typical (median) hop.
 * "London → New York → Paris" is a detour too, so callers only drop a stop when its name was ambiguous.
 */
export function isDetour(points: (P | null)[], i: number): boolean {
  const p = points[i];
  if (!p) return false;
  const prev = nearestPlaced(points, i, -1);
  const next = nearestPlaced(points, i, 1);
  // Out and back (home → Paris → home): the hop itself is the trip, so judge it like an end stop.
  if (prev && next && kmBetween(prev, next) >= 50) {
    const via = kmBetween(prev, p) + kmBetween(p, next);
    return via > 3 * kmBetween(prev, next) + 800;
  }
  const one = prev ?? next;
  if (!one) return false;
  const hop = kmBetween(one, p);
  const others: number[] = [];
  const placed = points.filter((x): x is P => !!x);
  for (let k = 1; k < placed.length; k++) if (placed[k - 1] !== p && placed[k] !== p) others.push(kmBetween(placed[k - 1], placed[k]));
  if (!others.length) return false;
  others.sort((a, b) => a - b);
  const median = others[Math.floor(others.length / 2)];
  return hop > 1500 && hop > 5 * Math.max(median, 50);
}

export type Resolved = {
  points: (CityHit | null)[];
  /** Stops still a detour after picking: index and a plain note for Admin. */
  flagged: { i: number; note: string; dropped: boolean; at?: CityHit }[];
};

/**
 * Places every stop of a route. `more(i)` can fetch extra matches for a stop that's still a detour (Wikidata
 * knows "Carmel" = Carmel-by-the-Sea as an alias); they're tried before giving up. A stop whose name matched
 * more than one town and is still a detour is dropped (no pin beats a pin in the wrong state); a stop with only
 * one match is kept but flagged, as people do fly London → New York → Paris.
 */
export async function resolveAlong(cands: CityHit[][], more?: (i: number) => Promise<CityHit[]>, modes: string[] = []): Promise<Resolved> {
  const lists = cands.map((c) => [...c]);
  // A stop flown or sailed to can be far away (Porto → Funchal → Lisbon): its best-known match stands.
  const fixed = lists.map((_, i) => FAR_MODES.has(modes[i - 1] ?? '') || FAR_MODES.has(modes[i] ?? ''));
  let idx = pickAlong(lists, fixed);
  const pts = () => idx.map((k, i) => (k >= 0 ? lists[i][k] : null));
  if (more) {
    for (let i = 0; i < lists.length; i++) {
      if (fixed[i] || !isDetour(pts(), i)) continue;
      const extra = await more(i); // errors propagate: the nightly check retries rather than store a half-checked route
      const fresh = extra.filter((e) => !lists[i].some((c) => kmBetween(c, e) < 5));
      if (!fresh.length) continue;
      lists[i] = [...lists[i], ...fresh];
      idx = pickAlong(lists, fixed);
    }
  }
  const points = pts();
  const flagged: Resolved['flagged'] = [];
  // Ambiguous names first: off the map. Then re-check the rest against what's left.
  const drop = points.map((p, i) => !!p && !fixed[i] && lists[i].length > 1 && !big(p) && isDetour(points, i));
  drop.forEach((d, i) => {
    if (!d) return;
    flagged.push({ i, dropped: true, at: points[i]!, note: `Name matches ${lists[i].length} places and none fits between the stops either side; left off the map.` });
    points[i] = null;
  });
  points.forEach((p, i) => {
    if (p && !fixed[i] && isDetour(points, i)) flagged.push({ i, dropped: false, note: 'Far off the line between the stops either side; check it is the right town.' });
  });
  flagged.sort((a, b) => a.i - b.i);
  return { points, flagged };
}

/** Each stop's country, or its nearest neighbour's when the route didn't say (a "Patras" between Greek stops is in Greece). */
export function fillCountries(countries: (string | undefined)[]): (string | undefined)[] {
  return countries.map((c, i) => {
    if (c) return c;
    for (let d = 1; d < countries.length; d++) {
      const near = countries[i - d] || countries[i + d];
      if (near) return near;
    }
    return undefined;
  });
}

/** The match nearest to any of the anchors (suggested "+" stops near a route). First match when no anchors. */
export function nearestTo(list: CityHit[], anchors: P[]): CityHit | null {
  if (!list.length) return null;
  if (!anchors.length) return list[0];
  const d = (c: P) => Math.min(...anchors.map((a) => kmBetween(a, c)));
  const base = d(list[0]);
  const best = list.reduce((b, c) => (d(c) < d(b) ? c : b), list[0]);
  return best !== list[0] && d(best) < base * SWITCH_SHARE && base - d(best) > SWITCH_MIN_KM ? best : list[0];
}

// ---------- Sources (plain fetch; the app caches, the server job runs them as is) ----------

const lower = (s?: string) => (s ?? '').trim().toLowerCase();

/** GeoNames kinds that are never what a route stop means ("Orange County Airport", a dam, a school). */
const NOT_A_TOWN = new Set(['AIRP', 'AIRF', 'AIRH', 'DAM', 'DAMSB', 'RSV', 'RSVT', 'HTL', 'SCH', 'SCHC', 'CH', 'HSP', 'BLDG', 'MALL', 'RSTN', 'STDM', 'MSTY', 'CMTY', 'PO', 'FRM']);

/** Open-Meteo's free geocoder (GeoNames): up to 10 towns by that name, in that country when one is given. */
export async function openMeteoHits(name: string, country?: string, init?: RequestInit): Promise<CityHit[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&format=json`;
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = (await res.json()) as {
    results?: { name: string; latitude: number; longitude: number; country?: string; admin1?: string; population?: number; feature_code?: string }[];
  };
  const want = lower(country);
  return (data.results ?? [])
    .filter((r) => (!want || lower(r.country) === want) && !NOT_A_TOWN.has(r.feature_code ?? ''))
    .map((r) => ({
      lat: r.latitude,
      lng: r.longitude,
      country: r.country,
      region: r.admin1,
      population: r.population,
      source: 'open-meteo' as const,
      label: [r.name, r.admin1].filter(Boolean).join(', '),
    }));
}

/**
 * Wikidata's search, which knows short names people use ("Carmel" → Carmel-by-the-Sea): items with that label
 * or alias that have coordinates, in that country when one is given. Only the town's name is sent.
 */
export async function wikidataHits(name: string, country?: string, init?: RequestInit): Promise<CityHit[]> {
  type Found = { id: string; label?: string; description?: string; match?: { text?: string } };
  // Wikimedia rate-limits busy addresses: one polite retry after the wait it asks for.
  const get = async (url: string) => {
    const res = await fetch(url, init);
    if (res.status !== 429) return res;
    await new Promise((r) => setTimeout(r, Math.min(Number(res.headers.get('retry-after')) || 3, 10) * 1000));
    const again = await fetch(url, init);
    // Still busy: fail (not "no match"), so nobody stores a wrong pin because Wikidata was busy.
    if (again.status === 429) throw new Error('Wikidata is busy');
    return again;
  };
  const search = async (q: string): Promise<Found[]> => {
    const res = await get(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=en&type=item&limit=15&format=json&origin=*`);
    return res.ok ? (((await res.json()) as { search?: Found[] }).search ?? []) : [];
  };
  // "Zion" on a Utah drive is Zion National Park: try that name too.
  const found = [...(await search(name)), ...(/\bpark$/i.test(name) ? [] : await search(`${name} National Park`))];
  const want = lower(name);
  const ids = found
    .filter((r) => lower(r.match?.text) === want || lower(r.label) === want || lower(r.label).startsWith(`${want}-`) || lower(r.label).startsWith(`${want} `))
    .filter((r) => !/\b(given name|family name|surname|person|player|actor|actress|band|album|song|film|ship|company)\b/i.test(r.description ?? ''))
    .map((r) => r.id)
    .filter((id, k, all) => all.indexOf(id) === k)
    .slice(0, 12);
  if (!ids.length) return [];
  const q = `SELECT ?item ?itemLabel ?coord ?countryLabel WHERE { VALUES ?item { ${ids.map((i) => `wd:${i}`).join(' ')} } ?item wdt:P625 ?coord . OPTIONAL { ?item wdt:P17 ?country } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
  const r2 = await get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);
  if (!r2.ok) return [];
  const rows = ((await r2.json()) as { results?: { bindings?: Record<string, { value: string }>[] } }).results?.bindings ?? [];
  const wantCountry = lower(country);
  const out: CityHit[] = [];
  for (const b of rows) {
    const m = b.coord?.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/);
    if (!m) continue;
    const c = b.countryLabel?.value;
    if (wantCountry && c && lower(c) !== wantCountry) continue;
    out.push({ lat: Number(m[2]), lng: Number(m[1]), country: c, source: 'wikidata', label: b.itemLabel?.value });
  }
  return out;
}

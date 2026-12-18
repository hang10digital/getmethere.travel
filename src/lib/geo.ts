/**
 * Understands places people type into From and To: airport codes (SAN), cities, states and provinces,
 * countries and continents. Built on a bundled list of about 4,000 airports with scheduled flights
 * (airports-data.ts, from OurAirports), so it works offline and costs nothing per search.
 *
 * Every place gets a key, and a list of keys for everything it sits inside. SAN is inside San Diego,
 * which is inside California, the United States and North America; San Diego also counts its airports.
 * A search matches when the searched place's key is in a trip place's list.
 *
 * The list (~45 KB gzip) is loaded on demand so pages that never look up a place don't download it:
 * - Code that runs while a page draws imports '@/lib/geo-now' once (it loads the list with the page).
 * - Async code (api.ts) awaits loadGeo() before its first lookup.
 * Before the list is in, every lookup answers "unknown" and nothing is remembered (see data()).
 */
import { useEffect, useState } from 'react';

import { countryByCode } from './countries';
import { placeInfo, type Continent } from './places';

export type PlaceKind = 'airport' | 'city' | 'region' | 'country' | 'continent';

export type Place = {
  kind: PlaceKind;
  key: string;
  /** This place and everything it is in (and, for a city, its airports). */
  keys: string[];
  /** What the box shows once picked; typing it again finds the same place. */
  label: string;
  /** The grey line under a suggestion: "Airport · California, United States". */
  detail: string;
  name: string;
  country?: string;
  continent?: Continent;
  size: number;
  /** A small tag beside a suggestion, like "Main airport". */
  badge?: string;
  /** An airport listed under its city (indented in the flight search list). */
  child?: boolean;
};

const CONTINENTS: Record<string, Continent> = {
  AF: 'Africa', AS: 'Asia', EU: 'Europe', NA: 'North America', SA: 'South America', OC: 'Oceania', AN: 'Antarctica',
};
const CONTINENT_ALIASES: Record<string, Continent> = {
  america: 'North America', 'n america': 'North America', 's america': 'South America', 'latin america': 'South America',
  australasia: 'Oceania', 'australia and oceania': 'Oceania', 'the americas': 'North America',
};
const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'US', us: 'US', 'united states of america': 'US', america: 'US', uk: 'GB', 'great britain': 'GB', britain: 'GB',
  holland: 'NL', uae: 'AE', 'czech republic': 'CZ', korea: 'KR', 'south korea': 'KR', 'ivory coast': 'CI', burma: 'MM',
  turkiye: 'TR', 'the netherlands': 'NL', 'the bahamas': 'BS',
};
/** Countries where people say which state or province a city is in. */
const STATE_WORD: Record<string, string> = { US: 'State', AU: 'State', MX: 'State', BR: 'State', IN: 'State', CA: 'Province' };

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'.]/g, '')
    .replace(/[-\s]+/g, ' ')
    .trim();

type Country = { code: string; name: string; continent: Continent };
type Region = { code: string; name: string; country: string };
type Airport = { code: string; city: string; region: string; country: string; size: number };
type City = { name: string; country: string; region: string; airports: string[]; size: number };

export type GeoData = { AIRPORTS: string; COUNTRY_NAMES: string; REGIONS: string };
let raw: GeoData | null = null;
let loading: Promise<void> | null = null;
let cache: ReturnType<typeof build> | undefined;
let empty: ReturnType<typeof build> | undefined;
let warned = false;

/** Hands the list over (geo-now.ts, or loadGeo once its chunk is in). */
export function setGeoData(d: GeoData) {
  if (raw) return;
  raw = d;
  placeMemo.clear();
}

/** True once the place list is in. */
export const geoReady = () => raw !== null;

/** Loads the place list once (its own chunk on the web). Await before the first lookup in async code. */
export function loadGeo(): Promise<void> {
  if (raw) return Promise.resolve();
  loading ??= import('./airports-data').then(setGeoData, (e) => {
    loading = null;
    throw e;
  });
  return loading;
}

/**
 * For search boxes: true once the place list is in. Starts loading it when `want` turns true (say, when the
 * box gets focus), so a page with a box nobody types in never downloads it.
 */
export function useGeoReady(want = true): boolean {
  const [ready, setReady] = useState(geoReady);
  useEffect(() => {
    if (ready || !want) return;
    let live = true;
    loadGeo().then(
      () => live && setReady(true),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [ready, want]);
  return ready;
}

const data = () => {
  if (raw) return (cache ??= build(raw));
  // Asked before the list is in: a bug in the caller (it should import geo-now or await loadGeo). Say so once,
  // and answer from an empty list rather than crash.
  if (!warned) {
    warned = true;
    console.warn('[geo] place lookup before the place list loaded; import @/lib/geo-now or await loadGeo()');
  }
  return (empty ??= build({ AIRPORTS: '', COUNTRY_NAMES: '', REGIONS: '' }));
};

function build({ AIRPORTS, COUNTRY_NAMES, REGIONS }: GeoData) {
  const countries = new Map<string, Country>();
  for (const line of COUNTRY_NAMES.split('\n').filter(Boolean)) {
    const [code, name, cont] = line.split('|');
    const known = countryByCode(code);
    if (code !== 'ZZ') countries.set(code, known ?? { code, name, continent: CONTINENTS[cont] });
  }
  const countryNames = new Map<string, Country>();
  for (const c of countries.values()) countryNames.set(norm(c.name), c);
  for (const [alias, code] of Object.entries(COUNTRY_ALIASES)) if (countries.has(code)) countryNames.set(alias, countries.get(code)!);

  const regions = new Map<string, Region>();
  const regionNames = new Map<string, Region[]>();
  for (const line of REGIONS.split('\n').filter(Boolean)) {
    const [code, name] = line.split('|');
    const r = { code, name, country: code.split('-')[0] };
    regions.set(code, r);
    // "Tōkyō Prefecture" is also found as "Tokyo Prefecture"; the city wins plain "Tokyo".
    for (const n of new Set([norm(name), norm(name.replace(/\s+(Prefecture|Province|Region|Governorate|County|District|State)$/i, ''))])) {
      regionNames.set(n, [...(regionNames.get(n) ?? []), r]);
    }
  }

  const airports = new Map<string, Airport>();
  const cities = new Map<string, City>();
  for (const line of AIRPORTS.split('\n').filter(Boolean)) {
    const [s, code, city, region] = line.split('|');
    const country = region.split('-')[0];
    const size = s === 'L' ? 3 : s === 'M' ? 2 : 1;
    airports.set(code, { code, city, region, country, size });
    const id = `${country}:${norm(city)}`;
    const c = cities.get(id);
    if (c) {
      c.airports.push(code);
      c.size = Math.max(c.size, size);
    } else cities.set(id, { name: city, country, region, airports: [code], size });
  }
  for (const c of cities.values()) {
    // A city is as big as its biggest airport, a little more for each extra one (London over Long Beach),
    // and sits in the state most of its airports are in (New York, not New Jersey).
    const list = c.airports.map((a) => airports.get(a)!);
    c.size += Math.min(list.length - 1, 3) / 2;
    const count = new Map<string, number>();
    for (const a of list) count.set(a.region, (count.get(a.region) ?? 0) + a.size);
    c.region = [...count.entries()].sort((x, y) => y[1] - x[1])[0][0];
  }
  const cityNames = new Map<string, City[]>();
  for (const c of cities.values()) cityNames.set(norm(c.name), [...(cityNames.get(norm(c.name)) ?? []), c]);
  for (const list of cityNames.values()) list.sort((a, b) => b.size - a.size || b.airports.length - a.airports.length);

  return { countries, countryNames, regions, regionNames, airports, cities, cityNames };
}

const where = (country?: Country, region?: Region) =>
  [region && STATE_WORD[region.country] ? region.name : '', country?.name ?? ''].filter(Boolean).join(', ');

function continentPlace(c: Continent): Place {
  return { kind: 'continent', key: `k:${c}`, keys: [`k:${c}`], label: c, detail: 'Continent', name: c, continent: c, size: 9 };
}

function countryPlace(c: Country): Place {
  return {
    kind: 'country', key: `n:${c.code}`, keys: [`n:${c.code}`, `k:${c.continent}`], label: c.name, detail: `Country · ${c.continent}`,
    name: c.name, country: c.name, continent: c.continent, size: 8,
  };
}

function regionPlace(r: Region): Place {
  const c = data().countries.get(r.country);
  const unique = data().regionNames.get(norm(r.name))?.length === 1 && !data().countryNames.has(norm(r.name));
  return {
    kind: 'region', key: `r:${r.code}`, keys: [`r:${r.code}`, `n:${r.country}`, ...(c ? [`k:${c.continent}`] : [])],
    label: unique ? r.name : `${r.name}, ${c?.name ?? r.country}`, detail: `${STATE_WORD[r.country] ?? 'Region'} · ${c?.name ?? r.country}`,
    name: r.name, country: c?.name, continent: c?.continent, size: STATE_WORD[r.country] ? 10 : 5,
  };
}

function cityPlace(city: City): Place {
  const { countries, regions, cityNames } = data();
  const c = countries.get(city.country);
  const r = regions.get(city.region);
  const top = cityNames.get(norm(city.name))?.[0] === city;
  return {
    kind: 'city', key: `c:${city.country}:${norm(city.name)}`,
    keys: [`c:${city.country}:${norm(city.name)}`, ...city.airports.map((a) => `a:${a}`), ...(r ? [`r:${r.code}`] : []), `n:${city.country}`, ...(c ? [`k:${c.continent}`] : [])],
    label: top ? city.name : `${city.name}, ${where(c, r) || city.country}`, detail: `City · ${where(c, r)}`,
    name: city.name, country: c?.name, continent: c?.continent, size: city.size,
  };
}

function airportPlace(a: Airport): Place {
  const { countries, regions, cities } = data();
  const city = cities.get(`${a.country}:${norm(a.city)}`)!;
  const c = countries.get(a.country);
  const r = regions.get(a.region);
  return {
    kind: 'airport', key: `a:${a.code}`,
    keys: [`a:${a.code}`, `c:${a.country}:${norm(city.name)}`, ...(r ? [`r:${r.code}`] : []), `n:${a.country}`, ...(c ? [`k:${c.continent}`] : [])],
    label: `${a.city} (${a.code})`, detail: `Airport · ${where(c, r)}`, name: a.city, country: c?.name, continent: c?.continent, size: a.size,
  };
}

/** Does a qualifier ("California", "CA", "United States") describe this region or country? */
function fits(qualifier: string, country: string, region?: string) {
  const q = norm(qualifier);
  const { countries, regions, countryNames } = data();
  if (countryNames.get(q)?.code === country || norm(country) === q) return true;
  if (!region) return false;
  const r = regions.get(region);
  return !!r && (norm(r.name) === q || norm(region.split('-')[1] ?? '') === q || norm(countries.get(country)?.name ?? '') === q);
}

/**
 * The one place a piece of text means: "SAN", "San Diego (SAN)", "san diego", "Paris, France",
 * "California", "Georgia, United States", "Europe". Undefined when it isn't a place we know.
 */
export function resolvePlace(text: string, opts: { gazetteer?: boolean } = {}): Place | undefined {
  const raw = text.trim();
  if (!raw) return;
  const { airports, countryNames, regionNames, cityNames } = data();

  const code = raw.match(/\(([A-Za-z]{3})\)\s*$/)?.[1] ?? (/^[A-Z]{3}$/.test(raw) ? raw : undefined);
  if (code && airports.has(code.toUpperCase())) return airportPlace(airports.get(code.toUpperCase())!);

  const [head, ...rest] = raw.split(',').map((p) => p.trim()).filter(Boolean);
  const name = norm(head.replace(/\b(international\s+)?airport\b/i, ''));
  if (!name) return;
  if (!rest.length) {
    const cont = Object.values(CONTINENTS).find((c) => norm(c) === name) ?? CONTINENT_ALIASES[name];
    if (cont) return continentPlace(cont);
    const country = countryNames.get(name);
    if (country) return countryPlace(country);
  }
  const city = (cityNames.get(name) ?? []).find((c) => rest.every((q) => fits(q, c.country, c.region)));
  const region = (regionNames.get(name) ?? []).find((r) => rest.every((q) => fits(q, r.country, r.code)));
  // A state or province beats a one-airport city of the same name (Ontario, Victoria); New York and
  // Washington stay cities.
  if (city && region && STATE_WORD[region.country] && city.airports.length < 2) return regionPlace(region);
  if (city) return cityPlace(city);
  if (region) return regionPlace(region);
  if (/^[a-z]{3}$/.test(name) && airports.has(name.toUpperCase())) return airportPlace(airports.get(name.toUpperCase())!);

  // Towns without an airport (Positano, Hallstatt): the small gazetteer still knows their country.
  if (opts.gazetteer === false) return;
  const info = placeInfo(raw);
  const country = info.country ? countryNames.get(norm(info.country)) : undefined;
  if (country) {
    const key = `c:${country.code}:${name}`;
    return {
      kind: 'city', key, keys: [key, `n:${country.code}`, `k:${country.continent}`], label: head, detail: `Place · ${country.name}`,
      name: head, country: country.name, continent: country.continent, size: 0,
    };
  }
}

const placeMemo = new Map<string, Place | null>();

/**
 * The place a trip's free-typed location is in. Tries the whole text, then each comma part with the
 * parts after it as qualifiers ("Marienplatz, Munich, Germany" → Munich).
 */
export function placeOf(text?: string): Place | undefined {
  const typed = text?.trim();
  if (!typed) return;
  if (placeMemo.has(typed)) return placeMemo.get(typed) ?? undefined;
  const parts = typed.split(',').map((p) => p.trim()).filter(Boolean);
  let found: Place | undefined;
  for (let i = 0; !found && i < parts.length; i++) found = resolvePlace(parts.slice(i).join(', '), { gazetteer: false });
  found ??= resolvePlace(typed);
  // Only remember answers from the real list.
  if (raw) placeMemo.set(typed, found ?? null);
  return found;
}

/** The main airport of cities with several big ones, so they lead (London → Heathrow, not Gatwick). */
const MAIN_AIRPORTS = new Set(
  'LHR JFK CDG HND MXP ORD IAD FCO SVO IST KIX ICN GRU EZE PVG PEK BKK IAH DFW LAX MIA ARN BER GIG CGK YYZ YUL OSL CPH HEL WAW BUH OTP BOM DEL SJO SAL MEX TXL BSB SSA'.split(' '),
);
/** Secondary airports far from the city that mostly serve budget airlines (Paris Beauvais, London Luton…). */
const BUDGET_AIRPORTS = new Set('BVA LTN STN BGY CIA TSF HHN NYO CRL EIN GRO PSA WMI'.split(' '));
const airportRank = (code: string) => (MAIN_AIRPORTS.has(code) ? 10 : 0) + (data().airports.get(code)?.size ?? 0);

const KIND_ORDER: Record<PlaceKind, number> = { continent: 0, country: 1, city: 2, airport: 3, region: 4 };

/**
 * Places to suggest as someone types, best first. Exact matches lead, then places that have trips
 * (`known` holds keys found in trips), then bigger places. Typing a code ("SAN") puts that airport first.
 */
export function searchPlaces(typed: string, opts: { continents?: boolean; known?: Set<string>; limit?: number; airports?: boolean } = {}): Place[] {
  const q = norm(typed);
  if (!q) return [];
  const { airports, countries, regions, cities } = data();
  const out: { p: Place; score: number }[] = [];
  const add = (p: Place, n: string) => {
    const exact = n === q;
    const start = n.startsWith(q);
    if (!start && !n.includes(` ${q}`)) return;
    // A country typed in full or half-typed ("fran") counts as known, so busy cities (Frankfurt) don't jump it.
    const bigCountry = p.kind === 'country' && start && q.length >= 3 && q.length * 2 >= n.length;
    const score = (exact ? 0 : start ? 100 : 200) + (opts.known?.has(p.key) || bigCountry ? 0 : 50) + KIND_ORDER[p.kind] * 3 - p.size;
    out.push({ p, score });
  };

  // A code typed in capitals ("SAN") leads; in lower case ("mun") it ranks like any other airport.
  const code = typed.trim().toUpperCase();
  if (/^[a-z]{3}$/.test(q) && airports.has(code)) {
    const p = airportPlace(airports.get(code)!);
    const caps = typed.trim() === code || !!opts.airports;
    out.push({ p, score: caps ? -10 : 100 + (opts.known?.has(p.key) ? 0 : 50) + KIND_ORDER.airport * 3 - p.size });
  }
  if (opts.continents) for (const c of Object.values(CONTINENTS)) add(continentPlace(c), norm(c));
  for (const c of countries.values()) add(countryPlace(c), norm(c.name));
  for (const c of cities.values()) {
    // Singapore the city is Singapore the country.
    if (norm(c.name) === norm(countries.get(c.country)?.name ?? '')) continue;
    if (norm(c.name).startsWith(q) || norm(c.name).includes(` ${q}`)) add(cityPlace(c), norm(c.name));
  }
  for (const r of regions.values()) if (norm(r.name).startsWith(q)) add(regionPlace(r), norm(r.name));

  const seen = new Set<string>();
  const ranked = out
    .sort((a, b) => a.score - b.score)
    .map((o) => o.p)
    .filter((p) => !seen.has(p.label) && seen.add(p.label));
  if (!opts.airports) return ranked.slice(0, opts.limit ?? 6);

  // For flights, a city with several airports reads "London · all airports" and is followed by each airport
  // (London (LHR), London (LGW)…), biggest first, so either can be picked.
  const flat: Place[] = [];
  for (const p of ranked) {
    const codes = p.kind === 'city' ? p.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2)) : [];
    if (codes.length < 2) {
      flat.push(p);
      continue;
    }
    codes.sort((x, y) => airportRank(y) - airportRank(x));
    const [main, ...others] = codes;
    flat.push({ ...p, detail: `${p.detail.replace(/^City · /, '')} · all airports, searches ${main} (also ${others.join(', ')})` });
    codes.forEach((c, i) => {
      if (flat.length >= (opts.limit ?? 6) + 4) return;
      const a = airportPlace(airports.get(c)!);
      const where = a.detail.replace(/^Airport · /, '');
      if (i === 0) flat.push({ ...a, child: true, badge: 'Main airport', detail: where });
      else flat.push({ ...a, child: true, detail: `${BUDGET_AIRPORTS.has(c) ? 'Secondary airport, often budget airlines' : 'Secondary airport'} · ${where}` });
    });
  }
  const seen2 = new Set<string>();
  return flat.filter((p) => !seen2.has(p.label) && seen2.add(p.label)).slice(0, opts.limit ?? 6);
}

/** "US-CA" → "California". */
export function regionNameOf(code: string): string | undefined {
  return data().regions.get(code)?.name;
}

/** Every airport in the same city as this one, biggest first, this one included: JFK → JFK, EWR, LGA. */
export function sameCityAirports(code: string): string[] {
  const { airports, cities } = data();
  const a = airports.get(code.toUpperCase());
  if (!a) return [];
  const city = cities.get(`${a.country}:${norm(a.city)}`);
  return [...(city?.airports ?? [a.code])].sort((x, y) => airportRank(y) - airportRank(x));
}

/**
 * The airport a flight from or to this place most likely uses: "Bali (DPS)" → DPS, "London" → LHR, "SAN" → SAN.
 * Undefined for places with no airport we know (countries, regions, small towns).
 */
export function airportCodeFor(text: string): string | undefined {
  const raw = text.trim();
  const { airports } = data();
  const code = raw.match(/\(([A-Za-z]{3})\)/)?.[1]?.toUpperCase() ?? (/^[A-Z]{3}$/.test(raw) ? raw : undefined);
  if (code && airports.has(code)) return code;
  const p = placeOf(raw);
  if (!p) return;
  if (p.kind === 'airport') return p.key.slice(2);
  if (p.kind !== 'city') return;
  const codes = p.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2)).filter((c) => !BUDGET_AIRPORTS.has(c));
  return codes.sort((x, y) => airportRank(y) - airportRank(x))[0];
}

/** The city, state and country an airport is in, by name: SAN → San Diego, California, United States. */
export function airportWhere(code: string): { city: string; region?: string; country?: string; continent?: Continent; size: number } | undefined {
  const { airports, countries, regions } = data();
  const a = airports.get(code.toUpperCase());
  if (!a) return;
  const c = countries.get(a.country);
  return { city: a.city, region: STATE_WORD[a.country] ? regions.get(a.region)?.name : undefined, country: c?.name, continent: c?.continent, size: a.size };
}

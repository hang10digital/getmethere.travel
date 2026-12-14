/**
 * Neighbourhoods: the parts of a city people choose between ("Pacific Beach or Little Italy?").
 *
 * A city's areas come from three places, merged by name:
 * - the built-in list for big cities (areas-data.ts), with a short summary and tags;
 * - admins' changes and additions (site_content, kind 'area', key "<city key>|<area key>");
 * - areas travellers name in their own plans ("Dinner in North Park", "Modern Times in North Park").
 *
 * Places are matched to an area by name first (what the plan said, or the place's own name, like
 * "La Jolla Cove"), and on the area page also by where OpenStreetMap says they are (useAreaPlaces).
 */
import { useMemo } from 'react';

import { AREA_SEEDS } from './areas-data';
import { slug, type City, type IdeaArea, type Place } from './discover';
import { usePlaceCoords } from './place-coords';
import { cityStays } from './stays';
import { contentEdits, useContentVersion } from './site-content';
import type { Trip } from './types';

export const AREA_TAGS = [
  'First visit',
  'Beach',
  'Food',
  'Nightlife',
  'Culture',
  'Historic',
  'Shopping',
  'Outdoors',
  'Views',
  'Family',
  'Local favourite',
  'Walkable',
  'Lively',
  'Laid-back',
  'Quiet',
  'Upscale',
] as const;
export type AreaTag = (typeof AREA_TAGS)[number];

/** What an admin can change about an area (only changed fields are stored). */
export type AreaEdit = {
  name?: string;
  blurb?: string;
  tags?: AreaTag[];
  aliases?: string[];
  photoUrl?: string;
  hidden?: boolean;
  /** A new area an admin added (not in the built-in list or travellers' plans). */
  added?: boolean;
};

export type CityArea = {
  key: string; // url slug, unique within the city
  cityKey: string;
  name: string;
  aliases: string[];
  /** Our summary (built in or an admin's). Areas without one show Wikipedia's on their page. */
  blurb?: string;
  tags: AreaTag[];
  photoUrl?: string;
  /** In the built-in list or added by an admin, rather than only named in travellers' plans. */
  curated: boolean;
  hidden: boolean;
  /** Travellers' loose ideas here ("Dinner", "Drinks"). */
  ideas?: IdeaArea;
  /** Things to do and hotels here, matched by name. The area page adds ones found on the map. */
  places: Place[];
  stays: Place[];
  trips: Trip[];
};

export const areaContentKey = (cityKey: string, areaKey: string) => `${cityKey}|${areaKey}`;

/** Every name an area goes by, as slugs. */
const namesOf = (a: Pick<CityArea, 'name' | 'aliases'>) => [a.name, ...a.aliases].map(slug).filter(Boolean);

/** The area a name points at: "north-park" or "Gaslamp Quarter" → its area, if the city has one. */
export function areaNamed(areas: CityArea[], name: string | undefined): CityArea | undefined {
  if (!name) return undefined;
  const s = slug(name);
  if (!s) return undefined;
  return areas.find((a) => namesOf(a).includes(s));
}

/**
 * The area a place's own name puts it in: "La Jolla Cove" → La Jolla, "Old Town San Diego State Park" →
 * Old Town. Short names ("PB") only match exactly.
 */
export function areaInTitle(areas: CityArea[], title: string): CityArea | undefined {
  const t = `-${slug(title)}-`;
  let best: { a: CityArea; len: number } | undefined;
  for (const a of areas) {
    for (const n of namesOf(a)) {
      if (n.length < 5 || !t.includes(`-${n}-`)) continue;
      if (!best || n.length > best.len) best = { a, len: n.length };
    }
  }
  return best?.a;
}

/** Tags read from what travellers do in an area, for areas with no summary of their own. */
const TAG_OF: Record<string, AreaTag> = { beach: 'Beach', food: 'Food', nightlife: 'Nightlife', museum: 'Culture', tour: 'Culture', hike: 'Outdoors' };

export function tagsFromPlaces(places: { subtype: string }[], ideas: { subtype: string }[] = []): AreaTag[] {
  const counts = new Map<AreaTag, number>();
  for (const p of [...places, ...ideas]) {
    const t = TAG_OF[p.subtype];
    if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
}

/** A city's areas: curated ones in their order, then ones travellers named, busiest first. Hidden ones are left out unless asked. */
export function cityAreas(city: City, opts: { includeHidden?: boolean } = {}): CityArea[] {
  const edits = contentEdits('area');
  const blank = (cityKey: string, name: string): CityArea => ({
    key: slug(name),
    cityKey,
    name,
    aliases: [],
    tags: [],
    curated: false,
    hidden: false,
    places: [],
    stays: [],
    trips: [],
  });
  const areas: CityArea[] = [];
  for (const s of AREA_SEEDS[city.key] ?? []) {
    areas.push({ ...blank(city.key, s.name), aliases: s.aliases ?? [], blurb: s.blurb, tags: s.tags, curated: true });
  }
  // Admins' changes, and areas they added.
  const prefix = `${city.key}|`;
  for (const [k, raw] of Object.entries(edits)) {
    if (!k.startsWith(prefix)) continue;
    const e = raw as AreaEdit;
    const key = k.slice(prefix.length);
    let a = areas.find((x) => x.key === key);
    if (!a) {
      if (!e.added || !e.name) continue;
      areas.push((a = { ...blank(city.key, e.name), key, curated: true }));
    }
    if (e.name) a.name = e.name;
    if (e.blurb !== undefined) a.blurb = e.blurb || undefined;
    if (e.tags) a.tags = e.tags;
    if (e.aliases) a.aliases = e.aliases;
    if (e.photoUrl !== undefined) a.photoUrl = e.photoUrl || undefined;
    if (e.hidden) a.hidden = true;
  }

  // Areas travellers named in their plans join a curated one with the same name, or become their own.
  for (const idea of city.ideas) {
    if (!idea.name) continue;
    let a = areaNamed(areas, idea.name);
    if (!a) areas.push((a = blank(city.key, idea.name)));
    a.ideas = idea;
  }
  const inCity = city.places.filter((p) => !p.dayTrip);
  const named = new Map<string, { name: string; n: number }>();
  for (const p of [...inCity, ...city.stays]) {
    if (!p.area || areaNamed(areas, p.area)) continue;
    const s = slug(p.area);
    named.set(s, { name: named.get(s)?.name ?? p.area, n: (named.get(s)?.n ?? 0) + 1 });
  }
  for (const { name, n } of named.values()) if (n >= 2) areas.push(blank(city.key, name));

  // Places by name: what the plan said, or the place's own name.
  const placeArea = (p: Place) => areaNamed(areas, p.area) ?? areaInTitle(areas, p.title);
  for (const p of inCity) placeArea(p)?.places.push(p);
  for (const p of city.stays) placeArea(p)?.stays.push(p);
  // Real places travellers picked on the same day as an idea in the area, but only places that say
  // nothing about where they are: a day can cover two areas (SeaWorld, then the ferry to Coronado), so a
  // place's own area or name always wins, and a place joins one area this way at most.
  const placed = new Set(areas.flatMap((a) => [...a.places, ...a.stays]).map((p) => p.key));
  for (const a of areas) {
    for (const p of a.ideas?.places ?? []) {
      if (placed.has(p.key) || p.area) continue;
      a.places.push(p);
      placed.add(p.key);
    }
  }
  for (const a of areas) {
    a.trips = [...new Set([...(a.ideas?.trips ?? []), ...a.places.flatMap((p) => p.trips), ...a.stays.flatMap((p) => p.trips)])];
    if (!a.tags.length) a.tags = tagsFromPlaces(a.places, a.ideas?.ideas);
  }

  const curated = areas.filter((a) => a.curated);
  const found = areas.filter((a) => !a.curated && (a.ideas || a.places.length + a.stays.length >= 2)).sort((x, y) => y.trips.length - x.trips.length);
  return [...curated, ...found].filter((a) => opts.includeHidden || !a.hidden);
}

/** The city's areas, recomputed when an admin changes one. */
export function useCityAreas(city: City | undefined, opts: { includeHidden?: boolean } = {}): CityArea[] {
  const version = useContentVersion();
  const hidden = !!opts.includeHidden;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (city ? cityAreas(city, { includeHidden: hidden }) : []), [city, version, hidden]);
}

/**
 * One area's things to do and hotels: the ones matched by name, plus ones OpenStreetMap puts there
 * (looked up a few at a time in the browser, so the list can grow while the page is open).
 * `pending` counts places still being looked up.
 */
export function useAreaPlaces(city: City | undefined, areas: CityArea[], area: CityArea | undefined) {
  const others = useMemo(() => {
    if (!city || !area) return [];
    const matched = new Set(areas.flatMap((a) => [...a.places, ...a.stays]).map((p) => p.key));
    return [...city.places.filter((p) => !p.dayTrip), ...cityStays(city)].filter((p) => !matched.has(p.key)).slice(0, 60);
  }, [city, areas, area]);
  const lookups = useMemo(() => others.map((p) => ({ key: p.key, name: p.title, town: p.location })), [others]);
  const where = usePlaceCoords(lookups, !!area);
  return useMemo(() => {
    if (!area) return { places: [], stays: [], pending: 0, where };
    const extra = others.filter((p) => {
      const names = where[p.key]?.areas ?? (where[p.key]?.area ? [where[p.key]!.area!] : []);
      // The smallest named area that is one of the city's areas decides it.
      for (const n of names) {
        const a = areaNamed(areas, n);
        if (a) return a.key === area.key;
      }
      return false;
    });
    const isStay = (p: Place) => p.category === 'stay';
    return {
      places: [...area.places, ...extra.filter((p) => !isStay(p))],
      stays: [...area.stays, ...extra.filter(isStay)],
      pending: others.filter((p) => where[p.key] === undefined).length,
      where,
    };
  }, [area, areas, others, where]);
}

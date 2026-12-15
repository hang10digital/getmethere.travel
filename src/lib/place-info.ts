import { useEffect, useState } from 'react';

import type { GoogleDetails } from './google-places';
import type { LatLng } from './geocode';
import { wikimediaUrl } from './stored-place-photos';

/**
 * What a place page shows beyond travellers' trips, from free sources first:
 * - Wikipedia: a short description, a photo and map coordinates (no key).
 * - OpenStreetMap (Nominatim): map coordinates when Wikipedia has none (no key, light use only).
 * - No Google calls at all (Mark, 2026-12-12): a Google id we already saved is only used for the free map embed.
 */

export type WikiInfo = { title: string; summary?: string; photo?: string; link: string; at?: LatLng };

const GENERIC = new Set(
  'the a an and of in at on to for with from hotel hostel resort inn lodge camp campground restaurant cafe bar museum park beach tour walk hike day trip visit'.split(' '),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w));

const wikiCache = new Map<string, Promise<WikiInfo | null>>();

/** The Wikipedia article about a place, if there's one whose title shares a real word with the name. */
export function wikiInfo(name: string, town?: string): Promise<WikiInfo | null> {
  const key = `${name}|${town ?? ''}`;
  let job = wikiCache.get(key);
  if (!job) {
    job = (async () => {
      try {
        // "San Diego Zoo" in San Diego: search for the name alone, or the town's own article wins.
        const inName = town && name.toLowerCase().includes(town.toLowerCase());
        const url =
          'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1' +
          `&gsrsearch=${encodeURIComponent(inName ? name : [name, town].filter(Boolean).join(' '))}` +
          '&prop=extracts|pageimages|coordinates&exintro=1&explaintext=1&exsentences=4&piprop=thumbnail&pithumbsize=1600';
        const res = await fetch(url);
        if (!res.ok) return null;
        type Page = { title: string; extract?: string; thumbnail?: { source: string }; coordinates?: { lat: number; lon: number }[] };
        const data = (await res.json()) as { query?: { pages?: Record<string, Page> } };
        const page = data.query?.pages ? Object.values(data.query.pages)[0] : undefined;
        if (!page) return null;
        // The article must share a word of the place's own name, not just the town's ("San Diego" for
        // San Diego Zoo), and must not be the town's own article.
        const townWords = new Set(words(town ?? ''));
        const own = words(name).filter((w) => !townWords.has(w));
        const want = own.length ? own : words(name);
        const got = new Set(words(page.title));
        if (!want.length || !want.some((w) => got.has(w))) return null;
        if (town && page.title.toLowerCase().split(',')[0].trim() === town.toLowerCase()) return null;
        const c = page.coordinates?.[0];
        return {
          title: page.title,
          summary: page.extract?.trim() || undefined,
          photo: wikimediaUrl(page.thumbnail?.source),
          link: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
          at: c ? { lat: c.lat, lng: c.lon } : undefined,
        };
      } catch {
        return null;
      }
    })();
    wikiCache.set(key, job);
  }
  return job;
}

/** What OpenStreetMap knows about a place: where it is, its street address, and tags people added. */
export type OsmInfo = {
  at: LatLng;
  /** "117 Macquarie Street, Sydney NSW 2000" */
  address?: string;
  /** The neighbourhood: "The Rocks", "Shinjuku". */
  area?: string;
  website?: string;
  phone?: string;
  /** Hotel star rating, 1 to 5. */
  stars?: number;
  rooms?: number;
  /** Opening hours as OpenStreetMap writes them: "Mo-Su 09:00-17:00". */
  hours?: string;
  /** "en:InterContinental Sydney": the exact Wikipedia article, when someone linked it. */
  wikipedia?: string;
  wifi?: boolean;
  wheelchair?: boolean;
};

type Address = Record<string, string | undefined>;
function formatAddress(a: Address | undefined): string | undefined {
  if (!a) return undefined;
  const road = a.road ?? a.pedestrian ?? a.footway;
  // Japan and other places without street names number blocks inside a district ("Ōtemachi 1-chōme 9"):
  // the district stands in for the street, so a house number never shows on its own.
  const street = road
    ? [a.house_number, road].filter(Boolean).join(' ')
    : [a.quarter ?? a.neighbourhood, a.quarter ? a.neighbourhood : undefined, a.house_number].filter(Boolean).join(' ') || undefined;
  const town = a.city ?? a.town ?? a.village ?? a.municipality ?? a.city_district;
  // Wards ("Chiyoda") read better with their city or prefecture after them ("Chiyoda, Tokyo").
  const region = !a.city && a.city_district ? (a.state ?? a.province) : undefined;
  const local = [town, a.postcode].filter(Boolean).join(' ');
  const out = [street, a.suburb && a.suburb !== town && !street?.includes(a.suburb) ? a.suburb : undefined, local, region !== town ? region : undefined]
    .filter(Boolean)
    .join(', ');
  return out || undefined;
}

/**
 * A street address worth showing for a place, or undefined: not just the town again, and not a partial one
 * that starts with a bare number ("1, Chiyoda 100-0004", from before addresses were formatted with their
 * district). The plan's Address row, the place pop-up and the place page all use this, so they agree.
 */
export function usableAddress(address: string | undefined | null, townName?: string): string | undefined {
  const a = address?.trim();
  if (!a) return undefined;
  const first = a.split(',')[0].trim();
  if (townName && first.toLowerCase() === townName.trim().toLowerCase()) return undefined;
  if (!/\p{L}/u.test(first)) return undefined;
  return a;
}

const osmCache = new Map<string, Promise<OsmInfo | null>>();

/** OpenStreetMap's search ("Hotel del Coronado, Coronado"): coordinates, address and tags. Free, no key. */
export function osmDetails(query: string): Promise<OsmInfo | null> {
  let job = osmCache.get(query);
  if (!job) {
    job = (async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&extratags=1&q=${encodeURIComponent(query)}`,
        );
        if (!res.ok) return null;
        type Hit = { lat: string; lon: string; address?: Address; extratags?: Record<string, string> };
        const hit = ((await res.json()) as Hit[])[0];
        if (!hit) return null;
        const t = hit.extratags ?? {};
        const a = hit.address;
        const stars = Number(t.stars);
        const rooms = Number(t.rooms);
        return {
          at: { lat: Number(hit.lat), lng: Number(hit.lon) },
          address: formatAddress(a),
          area: a?.suburb ?? a?.quarter ?? a?.neighbourhood ?? a?.city_district,
          website: t.website ?? t['contact:website'],
          phone: t.phone ?? t['contact:phone'],
          stars: stars >= 1 && stars <= 5 ? stars : undefined,
          rooms: rooms > 0 ? rooms : undefined,
          hours: t.opening_hours,
          wikipedia: t.wikipedia,
          wifi: t.internet_access ? t.internet_access !== 'no' : undefined,
          wheelchair: t.wheelchair ? t.wheelchair === 'yes' : undefined,
        };
      } catch {
        return null;
      }
    })();
    osmCache.set(query, job);
  }
  return job;
}

/** Coordinates from OpenStreetMap's search. */
export const osmLocate = (query: string) => osmDetails(query).then((d) => d?.at ?? null);

/** A Wikipedia article by its exact title ("en:InterContinental Sydney"), from an OpenStreetMap link. */
async function wikiByTitle(tag: string): Promise<WikiInfo | null> {
  const [lang, ...rest] = tag.includes(':') ? tag.split(':') : ['en', tag];
  const title = rest.join(':');
  if (lang !== 'en' || !title) return null;
  try {
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1' +
      `&titles=${encodeURIComponent(title)}&prop=extracts|pageimages&exintro=1&explaintext=1&exsentences=4&piprop=thumbnail&pithumbsize=1600`;
    const res = await fetch(url);
    if (!res.ok) return null;
    type Page = { title: string; extract?: string; thumbnail?: { source: string }; missing?: string };
    const data = (await res.json()) as { query?: { pages?: Record<string, Page> } };
    const page = data.query?.pages ? Object.values(data.query.pages)[0] : undefined;
    if (!page || page.missing !== undefined || !page.extract) return null;
    return {
      title: page.title,
      summary: page.extract.trim(),
      photo: wikimediaUrl(page.thumbnail?.source),
      link: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    };
  } catch {
    return null;
  }
}

/** What's saved on the place (places.info): free-source details only, never Google's. */
export type StoredPlaceInfo = { wiki?: WikiInfo; osm?: OsmInfo };

export type PlaceInfo = {
  wiki: WikiInfo | null;
  google: GoogleDetails | null;
  /** Google's id, given or found by name. */
  googleId: string | null;
  /** Where to pin it on the free map (only from free sources: Google's coordinates can't go on other maps). */
  at: LatLng | null;
  /** Address, neighbourhood, stars, website and more from OpenStreetMap. */
  osm: OsmInfo | null;
  loading: boolean;
};

/**
 * Everything we can find about a place by name and town. `googleId` is used when we have it; otherwise,
 * nothing is looked up at Google any more (`_onGoogleId` is kept for callers).
 */
export function usePlaceInfo(
  name: string,
  town: string | undefined,
  knownGoogleId: string | null,
  _onGoogleId?: (id: string) => void,
  stored?: StoredPlaceInfo | null,
  onFound?: (info: StoredPlaceInfo) => void,
): PlaceInfo {
  const key = `${name}|${town ?? ''}|${knownGoogleId ?? ''}|${stored ? 'stored' : ''}`;
  const blank: PlaceInfo = { wiki: null, google: null, googleId: knownGoogleId, at: null, osm: null, loading: true };
  const [state, setState] = useState<{ key: string; info: PlaceInfo }>({ key, info: blank });
  useEffect(() => {
    if (!name) return;
    let live = true;
    const set = (patch: Partial<PlaceInfo>) =>
      live && setState((x) => ({ key, info: { ...(x.key === key ? x.info : { ...blank }), ...patch } }));
    (async () => {
      if (stored) {
        // Saved earlier: no Wikipedia or OpenStreetMap calls on this visit.
        set({ wiki: stored.wiki ?? null, osm: stored.osm ?? null, at: stored.wiki?.at ?? stored.osm?.at ?? null });
        // Catalog imports (Wikidata) store the exact article but not its words: the first visitor reads the
        // summary once and saves it for everyone after.
        if (stored.wiki?.title && !stored.wiki.summary) {
          const exact = await wikiByTitle(`en:${stored.wiki.title}`);
          if (exact?.summary) {
            const wiki = { ...exact, photo: stored.wiki.photo ?? exact.photo, at: stored.wiki.at ?? exact.at };
            set({ wiki });
            onFound?.({ ...stored, wiki });
          }
        }
        set({ loading: false });
        return;
      }
      const wikiJob = wikiInfo(name, town).then((wiki) => {
        set({ wiki });
        return wiki;
      });
      const osmJob = osmDetails(town && !name.toLowerCase().includes(town.toLowerCase()) ? `${name}, ${town}` : name).then((osm) => {
        set({ osm });
        return osm;
      });
      let wiki = await wikiJob;
      const osm = await osmJob;
      // OpenStreetMap often links the exact article, which beats a search when the search found none.
      if (!wiki?.summary && osm?.wikipedia) {
        const exact = await wikiByTitle(osm.wikipedia);
        if (exact) set({ wiki: (wiki = { ...exact, photo: exact.photo ?? wiki?.photo, at: wiki?.at }) });
      }
      set({ at: wiki?.at ?? osm?.at ?? null });
      // Keep what the free sources said, so the next visitor reads it from the database.
      if (wiki || osm) onFound?.({ wiki: wiki ?? undefined, osm: osm ?? undefined });
      set({ loading: false });
    })();
    return () => {
      live = false;
    };
    // The key covers name, town and id; onGoogleId is a callback that may change identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.info : blank;
}

import { useEffect, useState } from 'react';

import { findPlaceId, placeDetails, type GoogleDetails } from './google-places';
import type { LatLng } from './geocode';

/**
 * What a place page shows beyond travellers' trips, from free sources first:
 * - Wikipedia: a short description, a photo and map coordinates (no key).
 * - OpenStreetMap (Nominatim): map coordinates when Wikipedia has none (no key, light use only).
 * - Google Places, when a key is set: hours, phone, website, address and more photos, fetched live.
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
        const url =
          'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1' +
          `&gsrsearch=${encodeURIComponent([name, town].filter(Boolean).join(' '))}` +
          '&prop=extracts|pageimages|coordinates&exintro=1&explaintext=1&exsentences=4&piprop=thumbnail&pithumbsize=1600';
        const res = await fetch(url);
        if (!res.ok) return null;
        type Page = { title: string; extract?: string; thumbnail?: { source: string }; coordinates?: { lat: number; lon: number }[] };
        const data = (await res.json()) as { query?: { pages?: Record<string, Page> } };
        const page = data.query?.pages ? Object.values(data.query.pages)[0] : undefined;
        if (!page) return null;
        const want = words(name);
        const got = new Set(words(page.title));
        if (!want.length || !want.some((w) => got.has(w))) return null;
        const c = page.coordinates?.[0];
        return {
          title: page.title,
          summary: page.extract?.trim() || undefined,
          photo: page.thumbnail?.source,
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

const osmCache = new Map<string, Promise<LatLng | null>>();

/** Coordinates from OpenStreetMap's search ("Hotel del Coronado, Coronado"). */
export function osmLocate(query: string): Promise<LatLng | null> {
  let job = osmCache.get(query);
  if (!job) {
    job = (async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
        if (!res.ok) return null;
        const hit = ((await res.json()) as { lat: string; lon: string }[])[0];
        return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
      } catch {
        return null;
      }
    })();
    osmCache.set(query, job);
  }
  return job;
}

export type PlaceInfo = {
  wiki: WikiInfo | null;
  google: GoogleDetails | null;
  /** Google's id, given or found by name. */
  googleId: string | null;
  /** Where to pin it on the free map (only from free sources: Google's coordinates can't go on other maps). */
  at: LatLng | null;
  loading: boolean;
};

/**
 * Everything we can find about a place by name and town. `googleId` is used when we have it; otherwise,
 * with a key, it's looked up by name once and passed to `onGoogleId` so it can be saved.
 */
export function usePlaceInfo(name: string, town: string | undefined, knownGoogleId: string | null, onGoogleId?: (id: string) => void): PlaceInfo {
  const key = `${name}|${town ?? ''}|${knownGoogleId ?? ''}`;
  const blank: PlaceInfo = { wiki: null, google: null, googleId: knownGoogleId, at: null, loading: true };
  const [state, setState] = useState<{ key: string; info: PlaceInfo }>({ key, info: blank });
  useEffect(() => {
    if (!name) return;
    let live = true;
    const set = (patch: Partial<PlaceInfo>) =>
      live && setState((x) => ({ key, info: { ...(x.key === key ? x.info : { ...blank }), ...patch } }));
    (async () => {
      const wikiJob = wikiInfo(name, town).then((wiki) => {
        set({ wiki });
        return wiki;
      });
      const googleJob = (async () => {
        const id = knownGoogleId ?? (await findPlaceId([name, town].filter(Boolean).join(', ')));
        if (!id) return;
        if (!knownGoogleId) onGoogleId?.(id);
        set({ googleId: id });
        set({ google: await placeDetails(id) });
      })();
      const wiki = await wikiJob;
      const at = wiki?.at ?? (await osmLocate([name, town].filter(Boolean).join(', ')));
      set({ at });
      await googleJob;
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

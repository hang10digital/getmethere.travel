import { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { savePlacePhoto } from './api';
import { googleFirst, googlePhotoFor, hasGoogle } from './google-places';
import { itemPlaceKey, placeKeyOf } from './discover';
import { itemPlaceName } from './plan-kind';
import { getState } from './store';
import { findPlacePhoto, isHandPicked, TYPE_WORDS, placePhotosFor, storedPhotoFor } from './stored-place-photos';
import type { ItineraryItem } from './types';

/**
 * Finds a real photo for an itinerary item that doesn't have one of its own, so a trip reads as places
 * rather than icons. Photos come from Wikipedia's page images (free, no key): first for the item itself
 * ("Fushimi Inari"), then for its town ("Kyoto"). Results are cached in memory and in the browser.
 */

export type AutoPhoto = { url: string; credit: string; link: string };

// v2: town photos found before they had to be real places ("mammoth" gave the animal) are dropped.
const CACHE_KEY = 'getmethere-place-photos-v2';
const memory = new Map<string, AutoPhoto | null>();
const pending = new Map<string, Promise<AutoPhoto | null>>();

if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, AutoPhoto | null>;
    for (const [k, v] of Object.entries(saved)) memory.set(k, v);
  } catch {
    // A bad cache just means looking photos up again.
  }
}

function persist() {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  const entries = [...memory.entries()].slice(-400);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage full: the in-memory cache still works.
  }
}

/**
 * Whether a found article can stand for a search: it must share a name word with it, and a town's article
 * must be pinned on the map (`unpinned` turns it down). Exported for tests.
 */
export function placeArticleFits(search: string, articleTitle: string, unpinned = false): boolean {
  if (unpinned) return false;
  const all = words(search);
  const got = new Set(words(articleTitle));
  // "Museum", "palace" and the like are shared by every place of that kind: the match must be on a name word.
  const want = all.some((w) => !TYPE_WORDS.has(w)) ? all.filter((w) => !TYPE_WORDS.has(w)) : all;
  return !want.length || want.some((w) => got.has(w));
}

/** Words too generic to prove a search result is about this item. */
const GENERIC = new Set(
  'the a an and of in at on to for with from day trip tour walk hike lunch dinner breakfast drinks bar bars hotel hostel stay night nights visit boat ride cruise class market sunset sunrise beach view apartment flat villa house room camping campsite campground'.split(
    ' ',
  ),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !GENERIC.has(w));

/**
 * The lead photo of the top Wikipedia article for a search. `mustMatch`: the article's title must share a
 * word with it. Without it the search is a town's name, so the article must also be pinned on the map:
 * a bare "mammoth" (typed for Mammoth Lakes) finds the animal, which has no pin, and is turned down.
 */
async function wikiImage(search: string, mustMatch?: string): Promise<AutoPhoto | null> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1' +
    `&gsrsearch=${encodeURIComponent(search)}&prop=pageimages|coordinates&piprop=thumbnail&pithumbsize=900`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { query?: { pages?: Record<string, { title: string; thumbnail?: { source: string }; coordinates?: unknown[] }> } };
  const page = data.query?.pages ? Object.values(data.query.pages)[0] : undefined;
  if (!page?.thumbnail?.source) return null;
  if (!placeArticleFits(mustMatch ?? search, page.title, !mustMatch && !page.coordinates?.length)) return null;
  // Skip maps, flags and logos, which make poor travel photos.
  if (/\.(svg|png)/i.test(page.thumbnail.source) && /map|flag|logo|locator|coat/i.test(page.thumbnail.source)) return null;
  return {
    url: page.thumbnail.source,
    credit: `Wikipedia: ${page.title}`,
    link: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
  };
}

/**
 * Several good photos of a place, for picking a trip cover: the place's own lead photo, then photos from
 * articles about it ("Tourism in Portugal", its sights). Only real photos (JPEGs): no maps, flags or logos.
 */
export async function placeImages(name: string, limit = 6): Promise<AutoPhoto[]> {
  const key = `images:${name}`;
  const cached = imageMemory.get(key);
  if (cached) return cached;
  const search = async (q: string, n: number) => {
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search' +
      `&gsrlimit=${n}&gsrsearch=${encodeURIComponent(q)}&prop=pageimages&piprop=thumbnail&pithumbsize=1600`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = (await res.json()) as { query?: { pages?: Record<string, { title: string; index?: number; thumbnail?: { source: string } }> } };
    return Object.values(data.query?.pages ?? {})
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .filter((p) => p.thumbnail?.source && /\.jpe?g/i.test(p.thumbnail.source) && !/map|flag|logo|locator|coat|seal|portrait/i.test(p.thumbnail.source))
      .map((p) => ({
        url: p.thumbnail!.source,
        credit: `Wikipedia: ${p.title}`,
        link: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      }));
  };
  try {
    const lists = await Promise.all([search(name, 3), search(`Tourism in ${name}`, 4), search(`${name} landmark`, 8)]);
    const seen = new Set<string>();
    const out = lists.flat().filter((p) => !seen.has(photoKey(p.url)) && seen.add(photoKey(p.url))).slice(0, limit);
    imageMemory.set(key, out);
    return out;
  } catch {
    return []; // Offline or blocked: covers from other trips still show.
  }
}
const imageMemory = new Map<string, AutoPhoto[]>();

/** The place an item is about, for the town-level fallback. */
function placeOf(item: ItineraryItem): string | undefined {
  return (item.category === 'travel' ? item.details.to : item.details.location)?.trim() || undefined;
}

function lookup(item: ItineraryItem): Promise<AutoPhoto | null> {
  const place = placeOf(item);
  const key = item.category === 'travel' ? `place:${place}` : `item:${item.title}|${place ?? ''}`;
  if (memory.has(key)) return Promise.resolve(memory.get(key) ?? null);
  if (pending.has(key)) return pending.get(key)!;
  const job = (async () => {
    try {
      let photo: AutoPhoto | null = null;
      if (item.category === 'activity' || item.category === 'stay') {
        photo = await wikiImage([item.title, place].filter(Boolean).join(' '), item.title);
      }
      if (!photo && place) {
        const placeKey = `place:${place}`;
        photo = memory.has(placeKey) ? (memory.get(placeKey) ?? null) : await wikiImage(place);
        memory.set(placeKey, photo);
      }
      memory.set(key, photo);
      persist();
      return photo;
    } catch {
      return null; // Offline or blocked: the item just keeps its icon.
    } finally {
      pending.delete(key);
    }
  })();
  pending.set(key, job);
  return job;
}

/** The item's own photo if it has one, otherwise a found photo of the place (or null while looking / if none). */
export function useItemPhoto(item: ItineraryItem): { url: string; auto?: AutoPhoto } | null {
  // Inside a trip, the trip decides, so the same picture never shows twice.
  const trip = useContext(TripPhotosContext);
  const chosen = trip && (item.category === 'stay' || item.category === 'activity') ? trip.get(item.id) : undefined;
  const own = item.details.photoUrl;
  const skip = !!own || item.category === 'other' || !!trip;
  const [auto, setAuto] = useState<AutoPhoto | null>(null);
  const key = `${item.category}|${item.title}|${placeOf(item) ?? ''}`;
  useEffect(() => {
    if (skip) return;
    let live = true;
    void lookup(item).then((p) => live && setAuto(p));
    return () => {
      live = false;
    };
    // The key captures everything the lookup depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, skip]);
  if (trip && (item.category === 'stay' || item.category === 'activity')) return chosen ? { url: chosen } : null;
  if (own) return { url: own };
  return auto ? { url: auto.url, auto } : null;
}

/** A found photo of a place by name ("Patagonia", "Kyoto in spring"), or null while looking / if none. */
export function usePlacePhoto(place: string): AutoPhoto | null {
  const name = place.trim();
  const key = `place:${name}`;
  const [photo, setPhoto] = useState<AutoPhoto | null>(memory.get(key) ?? null);
  useEffect(() => {
    if (!name) return;
    let live = true;
    const job =
      memory.has(key)
        ? Promise.resolve(memory.get(key) ?? null)
        : (pending.get(key) ??
          (async () => {
            try {
              const found = await wikiImage(name);
              memory.set(key, found);
              persist();
              return found;
            } catch {
              return null;
            } finally {
              pending.delete(key);
            }
          })());
    if (!pending.has(key) && !memory.has(key)) pending.set(key, job);
    void job.then((p) => live && setPhoto(p));
    return () => {
      live = false;
    };
  }, [key, name]);
  return photo;
}

// ---------- One photo per item across a whole trip ----------

/**
 * The same picture at any size, crop or host: Unsplash query strings drop away, and a Wikimedia file is
 * known by its name alone, whether it comes as the original (upload.wikimedia.org/…/File.jpg), a thumb on
 * either host ("/thumb/…/File.jpg/900px-File.jpg", "lossy-page1-…", SVGs as ".svg.png"), or a
 * Special:FilePath link, with spaces or underscores and any %-encoding.
 */
export function photoKey(url: string): string {
  const path = url.split(/[?#]/)[0];
  if (!/wiki(media|pedia)\.org/.test(path)) return path;
  let file = path.split('/').pop() ?? path;
  try {
    file = decodeURIComponent(file);
  } catch {
    // Keep it as it is.
  }
  file = file
    .replace(/^(lossy-|lossless-)?(page\d+-)?(qlow-)?\d+px-/, '')
    .replace(/^File:/i, '')
    .replace(/(\.svg|\.tiff?|\.pdf)\.(png|jpg)$/i, '$1')
    .replace(/ /g, '_');
  return `wikimedia:${file.toLowerCase()}`;
}

/** Photos with no picture twice (see photoKey), first one kept: a gallery never repeats its hero. */
export function uniquePhotos<T extends { url: string }>(photos: T[]): T[] {
  const seen = new Set<string>();
  return photos.filter((p) => !seen.has(photoKey(p.url)) && !!seen.add(photoKey(p.url)));
}

function cached(key: string, find: () => Promise<AutoPhoto | null>): Promise<AutoPhoto | null> {
  if (memory.has(key)) return Promise.resolve(memory.get(key) ?? null);
  if (pending.has(key)) return pending.get(key)!;
  const job = (async () => {
    try {
      const photo = await find();
      memory.set(key, photo);
      persist();
      return photo;
    } catch {
      return null;
    } finally {
      pending.delete(key);
    }
  })();
  pending.set(key, job);
  return job;
}

/** A photo of the item itself (not its town), found on Wikipedia. */
/**
 * The names a plan's title might be about, most specific first: "Dinner at the Hofbräuhaus" →
 * Hofbräuhaus, "Last night at the Wiesn: Hacker-Festzelt" → Hacker-Festzelt, "Englischer Garten and
 * the Eisbach surfers" → Englischer Garten, "Neuschwanstein Castle day trip" → Neuschwanstein Castle.
 */
export function nameCandidates(title: string): string[] {
  const out: string[] = [];
  const add = (s: string | undefined) => {
    const t = s?.replace(/\s+/g, ' ').trim();
    if (t && t.length >= 3 && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t);
  };
  const strip = (c: string) =>
    c.replace(/\b(day trips?|tours?|visit|walk(ing)?|tasting|dinner|lunch|breakfast|brunch|drinks|tickets?|beer garden)\b/gi, '');
  add(title);
  const tail = title.includes(':') ? title.slice(title.lastIndexOf(':') + 1) : title;
  const after = tail.match(/\b(?:at|in|to|from|on|inside|around)\s+(?:the\s+)?(.+)$/i)?.[1];
  for (const c of [tail, after]) {
    if (!c) continue;
    add(c.split(/\s+(?:and|&|\+|with|then)\s+/i)[0]);
    add(strip(c));
  }
  add(strip(title.split(/\s+(?:and|&|\+|with|then)\s+/i)[0]));
  return out.slice(0, 4);
}

/**
 * A photo of the plan's place itself (not its town): its stored photo in the shared places table, else
 * one found on Wikipedia for any of its likely names, which is then stored for everyone.
 */
const ownPhoto = (item: ItineraryItem) => {
  const place = placeOf(item);
  const town = place?.split(',')[0].trim();
  return cached(ownKey(item), async () => {
    // "Sunset at Sunset Cliffs": look for Sunset Cliffs.
    const title = itemPlaceName(item) ?? item.title;
    await placePhotosFor([placeKeyOf(title, item.details.location)]);
    const stored = storedPhotoFor(title, item.details.location, getState());
    if (stored) return { url: stored.url, credit: stored.credit ?? '', link: stored.link ?? '' };
    // Tries the likely names on Wikipedia, then Wikimedia Commons, checking the photo is near the town.
    const photo = await findPlacePhoto(title, town, item.category);
    if (!photo) return null;
    const placeKey = itemPlaceKey(item);
    if (placeKey && (item.category === 'stay' || item.category === 'activity')) {
      void savePlacePhoto(
        { placeKey, name: itemPlaceName(item) ?? item.title.trim(), category: item.category, subtype: item.subtype, location: town },
        photo,
      ).catch(() => undefined);
    }
    return { url: photo.url, credit: photo.credit ?? '', link: photo.link ?? '' };
  });
};
const ownKey = (item: ItineraryItem) => `own2:${item.title}|${placeOf(item) ?? ''}`;

/**
 * A live Google photo of the plan's real place, for when no free photo of it was found. Only for real
 * places (never loose ideas like "Dinner in Old Town", where Google would guess a random restaurant).
 * Held in memory for this visit only: Google's terms don't allow keeping its photos.
 */
const googleMemory = new Map<string, AutoPhoto | null>();
const googleKey = (item: ItineraryItem) => `${item.details.googlePlaceId ?? ''}|${item.title}|${placeOf(item) ?? ''}`;
const googleOwnPhoto = (item: ItineraryItem): Promise<AutoPhoto | null> => {
  const key = googleKey(item);
  if (googleMemory.has(key)) return Promise.resolve(googleMemory.get(key) ?? null);
  const name = itemPlaceName(item);
  if (!hasGoogle || !name) {
    googleMemory.set(key, null);
    return Promise.resolve(null);
  }
  // "Neuschwanstein Castle day trip" → Neuschwanstein Castle: the plan words would send Google to a tour company.
  const names = nameCandidates(name);
  const town = placeOf(item)?.split(',')[0].trim();
  return googlePhotoFor(names[1] ?? names[0], town, item.details.googlePlaceId)
    .catch(() => null)
    .then((p) => {
      const photo = p ? { url: p.url, credit: p.credit ?? 'Google Maps', link: p.link ?? '' } : null;
      googleMemory.set(key, photo);
      return photo;
    });
};

const known = (key: string): AutoPhoto | null | undefined => (memory.has(key) ? (memory.get(key) ?? null) : undefined);

/** Item id → its photo URL, or null for "show it without a photo". Ids that are still loading are missing. */
export type TripPhotos = Map<string, string | null>;

const TripPhotosContext = createContext<TripPhotos | null>(null);
export const TripPhotosProvider = TripPhotosContext.Provider;

/**
 * Picks one photo per stay and activity so no picture shows twice on a trip (the cover counts too).
 * In trip order, each item takes its own photo, else a stored or Wikipedia photo of the place itself,
 * else a live Google photo of it (when there's a key), skipping any picture already used. Never the
 * town's photo: it would pass for the place. An item left with nothing shows without one (or a stock photo).
 */
export function useTripPhotos(items: ItineraryItem[], coverUrl?: string): TripPhotos {
  const [, bump] = useState(0);
  const eligible = items
    .filter((i) => i.category === 'stay' || i.category === 'activity')
    .sort((a, b) => `${a.day ?? '9999'}${a.time ?? '99:99'}`.localeCompare(`${b.day ?? '9999'}${b.time ?? '99:99'}`));
  const sig = eligible.map((i) => `${i.id}|${i.title}|${placeOf(i) ?? ''}|${i.details.photoUrl ?? ''}`).join('\n');
  useEffect(() => {
    let live = true;
    const jobs: Promise<unknown>[] = [];
    for (const i of eligible) {
      // Google only when the free search found nothing, so a page costs one Google lookup per bare plan.
      // Hotels ask Google first (their own listing photo, as on their cards and page).
      if (googleFirst(i.category) && !i.details.photoUrl) jobs.push(ownPhoto(i), googleOwnPhoto(i));
      else jobs.push(ownPhoto(i).then((p) => (p || i.details.photoUrl ? null : googleOwnPhoto(i))));
    }
    void Promise.all(jobs).then(() => live && bump((n) => n + 1));
    return () => {
      live = false;
    };
    // sig captures everything the lookups depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  const used = new Set<string>(coverUrl ? [photoKey(coverUrl)] : []);
  const out: TripPhotos = new Map();
  let waiting = false;
  for (const i of eligible) {
    const own = i.details.photoUrl ? null : known(ownKey(i));
    const stayFirst = googleFirst(i.category) && !i.details.photoUrl;
    const google =
      (own && !stayFirst) || i.details.photoUrl ? null : googleMemory.has(googleKey(i)) ? (googleMemory.get(googleKey(i)) ?? null) : undefined;
    // Wait for earlier items first, so when two plans share a photo the first one gets it.
    if (waiting || own === undefined || google === undefined) {
      waiting = true;
      continue;
    }
    // Only photos of the plan's own place: never its town's. A town photo on "Group ski lesson" or a hotel
    // reads as that place (the Mammoth Lakes village looked like the hotel). Plans left with nothing get a
    // stock photo of their kind, marked as one, in the Photos view (see PhotoTile).
    // For hotels: a photo an admin picked, then Google's, then a free one.
    const order = stayFirst
      ? [own && isHandPicked(own.url) ? own.url : undefined, google?.url, own?.url]
      : [i.details.photoUrl, own?.url, google?.url];
    const pick = order.find((u): u is string => !!u && !used.has(photoKey(u))) ?? null;
    if (pick) used.add(photoKey(pick));
    out.set(i.id, pick);
  }
  return out;
}

/** Inside a trip: the photo chosen for this item, null for none, or 'loading'. Undefined outside a trip. */
export function useTripPhotoChoice(item: ItineraryItem): string | null | 'loading' | undefined {
  const trip = useContext(TripPhotosContext);
  if (!trip || (item.category !== 'stay' && item.category !== 'activity')) return undefined;
  return trip.has(item.id) ? (trip.get(item.id) ?? null) : 'loading';
}

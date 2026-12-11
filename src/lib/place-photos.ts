import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { ItineraryItem } from './types';

/**
 * Finds a real photo for an itinerary item that doesn't have one of its own, so a trip reads as places
 * rather than icons. Photos come from Wikipedia's page images (free, no key): first for the item itself
 * ("Fushimi Inari"), then for its town ("Kyoto"). Results are cached in memory and in the browser.
 */

export type AutoPhoto = { url: string; credit: string; link: string };

const CACHE_KEY = 'getmethere-place-photos-v1';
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

async function wikiImage(search: string, mustMatch?: string): Promise<AutoPhoto | null> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1' +
    `&gsrsearch=${encodeURIComponent(search)}&prop=pageimages&piprop=thumbnail&pithumbsize=900`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { query?: { pages?: Record<string, { title: string; thumbnail?: { source: string } }> } };
  const page = data.query?.pages ? Object.values(data.query.pages)[0] : undefined;
  if (!page?.thumbnail?.source) return null;
  if (mustMatch) {
    const want = words(mustMatch);
    const got = new Set(words(page.title));
    if (want.length && !want.some((w) => got.has(w))) return null;
  }
  // Skip maps, flags and logos, which make poor travel photos.
  if (/\.(svg|png)/i.test(page.thumbnail.source) && /map|flag|logo|locator|coat/i.test(page.thumbnail.source)) return null;
  return {
    url: page.thumbnail.source,
    credit: `Wikipedia: ${page.title}`,
    link: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
  };
}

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
  const own = item.details.photoUrl;
  const skip = !!own || item.category === 'other';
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

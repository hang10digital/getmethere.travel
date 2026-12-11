import { useEffect, useState } from 'react';

import { loadPlacePhotos, savePlacePhoto } from './api';
import { cityKeyOf, placeKeyOf } from './discover';
import { selectPlacePhoto, useStore } from './store';
import type { Category } from './types';

/**
 * One photo per place (hotel, sight, restaurant), stored once in the shared places table.
 *
 * Order: the traveller's own photo on the item, then the place's stored photo, then a Wikipedia lookup.
 * A photo found on Wikipedia is saved to the place (place-photos.sql), so the next visitor gets it
 * straight from the database. Only Wikimedia images can be saved, and only where a place has none.
 *
 * Use `usePlacePhotoFor` for any card that shows a place; `storedPhotoFor` for plain lookups.
 */

export type FoundPhoto = { url: string; credit?: string; link?: string };
export type PhotoSubject = { title: string; location?: string; category: Category; subtype: string; photoUrl?: string };

const GENERIC = new Set(
  (
    'the a an and of in at on to for with from day trip tour tours walk walks hike hiking lunch dinner breakfast brunch drinks ' +
    'bar bars hotel hotels hostel resort spa inn suites stay night nights visit boat ride cruise class market sunset sunrise ' +
    'beach view apartment villa house room camping campsite campground morning afternoon evening first last old new great ' +
    'best city centre center downtown local food tasting time seeing early late around through near'
  ).split(' '),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w));

/**
 * Whether a Wikipedia article title is about this place. The name's own words (not the town's) must
 * mostly appear in it, so "Kimpton Alma San Diego" doesn't get the San Diego article.
 */
export function titleMatches(name: string, town: string | undefined, articleTitle: string): boolean {
  const townWords = new Set(words(town ?? ''));
  const own = words(name).filter((w) => !townWords.has(w));
  if (!own.length) return false;
  const got = new Set(words(articleTitle));
  const hits = own.filter((w) => got.has(w)).length;
  return hits >= Math.max(1, Math.ceil(own.length / 2));
}

// A few lookups at a time, so a city page with 20 cards doesn't fire 20 requests at once.
let running = 0;
const queue: (() => void)[] = [];
async function limited<T>(job: () => Promise<T>): Promise<T> {
  if (running >= 3) await new Promise<void>((go) => queue.push(go));
  running++;
  try {
    return await job();
  } finally {
    running--;
    queue.shift()?.();
  }
}

const found = new Map<string, Promise<FoundPhoto | null>>();

async function wikiPhoto(name: string, town?: string): Promise<FoundPhoto | null> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3' +
    `&gsrsearch=${encodeURIComponent([name, town].filter(Boolean).join(' '))}&prop=pageimages&piprop=thumbnail&pithumbsize=1200`;
  const res = await fetch(url);
  if (!res.ok) return null;
  type Page = { title: string; index?: number; thumbnail?: { source: string } };
  const data = (await res.json()) as { query?: { pages?: Record<string, Page> } };
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  for (const p of pages) {
    const src = p.thumbnail?.source;
    if (!src || !titleMatches(name, town, p.title)) continue;
    // Maps, flags and logos make poor travel photos.
    if (/\.svg/i.test(src) || /map|flag|logo|locator|coat_of_arms|seal/i.test(src)) continue;
    return { url: src, credit: `Wikipedia: ${p.title}`, link: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` };
  }
  return null;
}

/** A Wikipedia photo of a place, looked up once per visit. Null if none fits. */
export function findPlacePhoto(name: string, town?: string): Promise<FoundPhoto | null> {
  const key = `${name}|${town ?? ''}`;
  let job = found.get(key);
  if (!job) {
    job = limited(() => wikiPhoto(name, town)).catch(() => null);
    found.set(key, job);
  }
  return job;
}

let loaded: Promise<void> | null = null;
/** Loads the stored place photos once per visit. */
export function ensurePlacePhotos() {
  return loadOnce();
}
function loadOnce() {
  loaded ??= loadPlacePhotos().catch(() => {
    loaded = null;
  });
  return loaded;
}

/**
 * The photo to show for a place: its own, its stored one, or one found on Wikipedia (and then stored).
 * Null while looking, or when there's none.
 */
export function usePlacePhotoFor(p: PhotoSubject | null | undefined): FoundPhoto | null {
  const key = p ? placeKeyOf(p.title, p.location) : '';
  const stored = useStore(selectPlacePhoto(key), key);
  const ready = useStore((s) => s.placePhotosLoaded ?? false);
  const [result, setResult] = useState<{ key: string; photo: FoundPhoto | null } | null>(null);
  const own = p?.photoUrl;
  const town = p?.location?.split(',')[0].trim();

  useEffect(() => {
    void loadOnce();
  }, []);

  useEffect(() => {
    if (!p || own || stored || !ready || !cityKeyOf(p.location)) return;
    let live = true;
    void findPlacePhoto(p.title, town).then((photo) => {
      if (!live) return;
      setResult({ key, photo });
      if (photo && (p.category === 'stay' || p.category === 'activity')) {
        void savePlacePhoto({ placeKey: key, name: p.title.trim(), category: p.category, subtype: p.subtype, location: town }, photo);
      }
    });
    return () => {
      live = false;
    };
    // Everything the lookup depends on is in the key, plus whether a stored photo already exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, own, stored, ready]);

  if (!p) return null;
  if (own) return { url: own };
  if (stored) return stored;
  return result?.key === key ? result.photo : null;
}

/** A place's stored photo, if the photos have been loaded (for helpers outside React). */
export function storedPhotoFor(title: string, location: string | undefined, state: Parameters<ReturnType<typeof selectPlacePhoto>>[0]) {
  return selectPlacePhoto(placeKeyOf(title, location))(state);
}

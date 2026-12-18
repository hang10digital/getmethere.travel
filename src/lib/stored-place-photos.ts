import { useEffect, useState } from 'react';

import { loadPlacePhotos, loadPlacePhotosFor, savePlacePhoto } from './api';
import { cityKeyOf, placeKeyOf } from './discover';
import { geocode } from './geocode';
import { googleFirst, googlePhotoFor } from './google-places';
import { selectPlacePhoto, useStore } from './store';
import { storedPhoto } from './stored-photos';
import { isFreePhoto, setGeocoder, type FoundPhoto, type PhotoSubject } from './photo-finder';

export * from './photo-finder';

setGeocoder(geocode);

/**
 * One photo per place (hotel, sight, restaurant), stored once in the shared places table.
 *
 * Order: the traveller's own photo on the item, then the place's stored photo, then the photo the server
 * looked up once and stored for it (api/photos.ts: Wikipedia, Commons, a Creative Commons photo on Flickr).
 * Browsers never search for photos themselves. Only those free hosts
 * can be saved (free-photo-hosts.sql), and only where a place has none.
 *
 * Use `usePlacePhotoFor` for any card that shows a place; `storedPhotoFor` for plain lookups.
 */

let loadedAll: Promise<void> | null = null;
/**
 * Every stored place photo (admin photo tools only: it pages through the whole table). Pages ask for
 * the photos of the places they show with placePhotosFor instead.
 */
export function ensurePlacePhotos() {
  loadedAll ??= loadPlacePhotos().catch(() => {
    loadedAll = null;
  });
  return loadedAll;
}

// Stored photos asked for by place key, batched: every card on a page costs one request between them.
const askedPhotos = new Map<string, Promise<void>>();
let photoQueue: { keys: Set<string>; done: Promise<void> } | null = null;

/** Loads the stored photos of these places (once per visit per place). Resolves when they're in the store. */
export function placePhotosFor(keys: string[]): Promise<void> {
  const want = keys.filter((k) => k && !askedPhotos.has(k));
  if (want.length) {
    if (!photoQueue) {
      const queue = { keys: new Set<string>(), done: Promise.resolve() };
      queue.done = new Promise<void>((resolve) =>
        setTimeout(() => {
          photoQueue = null;
          loadPlacePhotosFor([...queue.keys])
            .catch(() => [...queue.keys].forEach((k) => askedPhotos.delete(k)))
            .finally(resolve);
        }, 30),
      );
      photoQueue = queue;
    }
    for (const k of want) {
      photoQueue.keys.add(k);
      askedPhotos.set(k, photoQueue.done);
    }
  }
  return Promise.all(keys.map((k) => askedPhotos.get(k))).then(() => undefined);
}

/** A photo an admin picked by hand (anything not from Wikimedia). It always wins. */
export const isHandPicked = (url: string | undefined) => !!url && !isFreePhoto(url);

export { googleFirst };

/**
 * The photo to show for a place on a card: its own, one an admin picked, then its stored one or one
 * found on Wikipedia (and then stored). Cards make no Google calls (each photo would be billed, on every
 * card of every list); only with HOTELS_GOOGLE_FIRST do hotels ask Google first.
 * Null while looking, or when there's none.
 */
export function usePlacePhotoFor(p: PhotoSubject | null | undefined): FoundPhoto | null {
  return usePlacePhotoLookup(p).photo;
}

/** Same as usePlacePhotoFor, plus whether the lookup has finished (so callers can fall back to a stock photo only once nothing was found). */
export function usePlacePhotoLookup(p: PhotoSubject | null | undefined): { photo: FoundPhoto | null; settled: boolean } {
  const key = p ? placeKeyOf(p.title, p.location) : '';
  const stored = useStore(selectPlacePhoto(key), key);
  // Which place's stored photo has been asked for (so a card doesn't look further before the answer is in).
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const ready = !!key && readyKey === key;
  const [result, setResult] = useState<{ key: string; photo: FoundPhoto | null } | null>(null);
  const own = p?.photoUrl;
  const town = p?.location?.split(',')[0].trim();
  const picked = stored && isHandPicked(stored.url) ? stored : null;
  const google = googleFirst(p?.category);

  useEffect(() => {
    if (!key) return;
    let live = true;
    void placePhotosFor([key]).then(() => live && setReadyKey(key));
    return () => {
      live = false;
    };
  }, [key]);

  useEffect(() => {
    if (!p || own || picked || !ready) return;
    let live = true;
    void (async () => {
      const g = google ? await googlePhotoFor(p.title, town).catch(() => null) : null;
      if (g) return live && setResult({ key, photo: g });
      if (stored) return live && setResult({ key, photo: stored });
      if (!cityKeyOf(p.location)) return live && setResult({ key, photo: null });
      // Looked up once on the server and stored (api/photos.ts); none counts as "no photo", so callers
      // can fall back to a stock one.
      const photo = await storedPhoto({ id: `place:${key}`, kind: 'place', title: p.title, town, category: p.category }).catch(() => null);
      if (!live) return;
      if (photo && (p.category === 'stay' || p.category === 'activity')) {
        void savePlacePhoto({ placeKey: key, name: p.title.trim(), category: p.category, subtype: p.subtype, location: town }, photo).catch(() => undefined);
      }
      if (live) setResult({ key, photo });
    })();
    return () => {
      live = false;
    };
    // Everything the lookup depends on is in the key, plus what's already stored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, own, stored?.url, ready]);

  if (!p) return { photo: null, settled: true };
  if (own) return { photo: { url: own }, settled: true };
  if (picked) return { photo: picked, settled: true };
  if (result?.key === key) return { photo: result.photo, settled: true };
  // While Google is asked, a hotel shows nothing rather than a stored photo that may then change.
  return { photo: google ? null : (stored ?? null), settled: false };
}

/** A place's stored photo, if the photos have been loaded (for helpers outside React). */
export function storedPhotoFor(title: string, location: string | undefined, state: Parameters<ReturnType<typeof selectPlacePhoto>>[0]) {
  return selectPlacePhoto(placeKeyOf(title, location))(state);
}

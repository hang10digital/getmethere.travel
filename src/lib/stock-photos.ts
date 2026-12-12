import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Free stock photos (Unsplash, then Pexels) from our /api/stock-photos function, for cities and
 * neighbourhoods only: a stock photo of "Lisbon" is fine, one of a named hotel would be the wrong
 * place. The photos load from Unsplash's and Pexels' own servers, with the photographer's credit, and
 * cost nothing per view. Answers are kept in this browser, so each search runs once.
 */

export type StockPhoto = { url: string; credit: string; link: string; source: 'unsplash' | 'pexels' };

const CACHE = 'gmt-stock-photos-v1';
const saved: Record<string, StockPhoto[]> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? '{}');
  } catch {
    return {};
  }
})();
const jobs = new Map<string, Promise<StockPhoto[]>>();

/** Up to six landscape photos for a search, best first. Empty without keys or on any trouble. */
export function stockPhotos(query: string): Promise<StockPhoto[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2 || Platform.OS !== 'web') return Promise.resolve([]);
  if (saved[q]) return Promise.resolve(saved[q]);
  let job = jobs.get(q);
  if (!job) {
    job = fetch(`/api/stock-photos?q=${encodeURIComponent(q)}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ photos?: StockPhoto[] }>) : { photos: [] }))
      .then(({ photos = [] }) => {
        if (photos.length) {
          saved[q] = photos;
          try {
            localStorage.setItem(CACHE, JSON.stringify(Object.fromEntries(Object.entries(saved).slice(-300))));
          } catch {
            // Storage full: kept in memory for this visit.
          }
        }
        return photos;
      })
      .catch(() => []);
    jobs.set(q, job);
  }
  return job;
}

/** All stock photos for a search (up to six), or none while looking. */
export function useStockPhotos(query: string | null, skip = false): StockPhoto[] {
  const q = skip ? '' : (query ?? '');
  const [state, setState] = useState<{ q: string; list: StockPhoto[] }>({ q: '', list: [] });
  useEffect(() => {
    if (!q) return;
    let live = true;
    void stockPhotos(q).then((list) => live && setState({ q, list }));
    return () => {
      live = false;
    };
  }, [q]);
  return state.q === q && q ? state.list : [];
}

/**
 * Stand-in photos for a kind of place, for cards with no photo of the place itself: a generic beach,
 * museum or hotel room, never passed off as the place (the card says it's a stock photo).
 */
export const STAND_IN: Record<string, string> = {
  hotel: 'hotel room interior',
  hostel: 'hostel bunk room',
  rental: 'apartment living room travel',
  camping: 'campsite tent',
  hike: 'hiking trail',
  tour: 'walking tour old town',
  food: 'restaurant table food',
  beach: 'beach',
  museum: 'museum gallery',
  nightlife: 'cocktail bar',
  lounge: 'airport lounge',
};

/** The first stock photo for a search, or null (while looking too). `skip` avoids the call when not needed. */
export function useStockPhoto(query: string | null, skip = false): StockPhoto | null {
  const q = skip ? '' : (query ?? '');
  const [state, setState] = useState<{ q: string; photo: StockPhoto | null }>({ q: '', photo: null });
  useEffect(() => {
    if (!q) return;
    let live = true;
    void stockPhotos(q).then((list) => live && setState({ q, photo: list[0] ?? null }));
    return () => {
      live = false;
    };
  }, [q]);
  return state.q === q && q ? state.photo : null;
}

import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { BUILT_IN, STAND_IN, type StockPhoto } from './stand-in-searches';
import { kindOf } from './thing-kinds';

/**
 * Free stock photos (Unsplash, then Pexels) from our /api/stock-photos function, for cities and
 * neighbourhoods only: a stock photo of "Lisbon" is fine, one of a named hotel would be the wrong
 * place. The photos load from Unsplash's and Pexels' own servers, with the photographer's credit, and
 * cost nothing per view. Answers are kept in this browser, so each search runs once.
 */

export type { StockPhoto };

// v4: stand-ins also leave out more named cities and waterfronts (api/stock-photos.ts SOMEWHERE), so old answers are dropped.
const CACHE = 'gmt-stock-photos-v4';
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
export function stockPhotos(query: string, n = 6, generic = false): Promise<StockPhoto[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2 || Platform.OS !== 'web') return Promise.resolve([]);
  const id = `${q}${n === 6 ? '' : `#${n}`}${generic ? '#generic' : ''}`;
  if (saved[id]) return Promise.resolve(saved[id]);
  let job = jobs.get(id);
  if (!job) {
    job = fetch(`/api/stock-photos?q=${encodeURIComponent(q)}${n === 6 ? '' : `&n=${n}`}${generic ? '&generic=1&v=4' : ''}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ photos?: StockPhoto[] }>) : { photos: [] }))
      .then(({ photos = [] }) => {
        if (photos.length) {
          saved[id] = photos;
          try {
            localStorage.setItem(CACHE, JSON.stringify(Object.fromEntries(Object.entries(saved).slice(-300))));
          } catch {
            // Storage full: kept in memory for this visit.
          }
        }
        return photos;
      })
      .catch(() => []);
    jobs.set(id, job);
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

export { BUILT_IN, STAND_IN } from './stand-in-searches';

/** The library photos for a kind (all its searches together, each photo once), in a stable order; the built-in ones when the service has none. */
export function standInPool(kind: string): Promise<StockPhoto[]> {
  return Promise.all((STAND_IN[kind] ?? []).map((q) => stockPhotos(q, 30, true))).then((lists) => {
    const seen = new Set<string>();
    const found = lists.flat().filter((p) => !seen.has(p.url) && !!seen.add(p.url));
    return found.length ? found : (BUILT_IN[kind] ?? []);
  });
}

/** The library photos for a kind (all its searches together), or none while loading or when `skip`. */
export function useStandInPool(kind: string | undefined, skip = false): StockPhoto[] {
  const sig = kind && !skip && STAND_IN[kind]?.length ? kind : '';
  const [state, setState] = useState<{ sig: string; list: StockPhoto[] }>({ sig: '', list: [] });
  useEffect(() => {
    if (!sig) return;
    let live = true;
    void standInPool(sig).then((list) => live && setState({ sig, list }));
    return () => {
      live = false;
    };
  }, [sig]);
  return state.sig === sig && sig ? state.list : [];
}

/** The library photos for several kinds at once (kind → photos); a kind is missing while it loads. */
export function useStandInPools(kinds: string[]): Record<string, StockPhoto[]> {
  const sig = [...new Set(kinds.filter((k) => STAND_IN[k]?.length))].sort().join('|');
  const [pools, setPools] = useState<Record<string, StockPhoto[]>>({});
  useEffect(() => {
    if (!sig) return;
    let live = true;
    for (const k of sig.split('|')) void standInPool(k).then((list) => live && setPools((p) => (p[k] === list ? p : { ...p, [k]: list })));
    return () => {
      live = false;
    };
  }, [sig]);
  return pools;
}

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

/** The dish a food place's name gives away ("Pizzeria Luigi" → pizza), for its stand-in photo. */
const DISHES: [RegExp, string][] = [
  [/\bpizz/i, 'pizza'],
  [/\b(tacos?|taquer[ií]a|burritos?|cantina)\b/i, 'tacos'],
  [/\b(burgers?|cheeseburgers?)\b/i, 'burgers'],
  [/\b(bbq|barbecue|smokehouse)\b/i, 'bbq'],
  [/\b(sushi|omakase)\b/i, 'sushi'],
  [/\b(ramen|noodle bar)\b/i, 'ramen'],
  [/\b(seafood|oysters?|lobster|crab|fish (market|house)|clam)\b/i, 'seafood'],
];
const dishFor = (title: string) => DISHES.find(([re]) => re.test(title))?.[1];

/** For plans no kind rule fits: a word in the name picks the photos ("Paddle Lake Mary" → a canoe on a lake). */
const ACTIVITY_WORDS: [RegExp, string][] = [
  [/\b(paddl\w*|canoe\w*|kayak\w*|row(ing)? boat)\b/i, 'canoe'],
  [/\b(spa|massage|hot springs?|onsen|sauna|bath(s|house)?)\b/i, 'spa'],
  [/\b(golf\w*)\b/i, 'golf'],
  [/\b(yoga|pilates|meditation)\b/i, 'yoga'],
  [/\b(horse\w*|riding|ranch)\b/i, 'horses'],
  [/\b(fish(ing)?|angling)\b/i, 'fishing'],
  [/\b(falls|waterfalls?)\b/i, 'waterfall'],
  [/\b(bik(e|es|ing)|cycl\w*|mtb)\b/i, 'bikes'],
  [/\b(climb\w*|boulder\w*|via ferrata)\b/i, 'climbing'],
  [/\b(hik\w*|trail|trek\w*|walk)\b/i, 'hikes'],
  [/\b(lakes?|loch|lagoon|reservoir)\b/i, 'lake'],
  [/\b(beach|surf\w*|swim\w*)\b/i, 'beaches'],
];
const activityFor = (title: string) => ACTIVITY_WORDS.find(([re]) => re.test(title))?.[1];

/**
 * Which part of the stand-in library a place draws from: stays by type, a lounge as a lounge, and sights
 * and places to eat by their kind from the name ("San Diego Zoo" → zoos, "Hodad's" → casual eats).
 */
export function standInFor(category: string | undefined, subtype: string | undefined, title?: string): string | undefined {
  if (category === 'travel') return subtype === 'flight' ? 'flight' : subtype === 'train' ? 'train' : undefined;
  if (category === 'stay') return subtype && STAND_IN[subtype] ? subtype : 'hotel';
  if (subtype === 'lounge') return 'lounge';
  if (category !== 'activity') return undefined;
  if (/\b(stadium|ballpark|petco park)\b/i.test(title ?? '') && STAND_IN.stadium) return 'stadium';
  if (/\b(gondola|cable car|aerial tram(way)?|funicular)\b/i.test(title ?? '')) return 'gondola';
  if (/\b(ski(s|ing)?|snowboard\w*|first chair|chair ?lift|apr[eè]s|snowshoe\w*|sledding|tubing)\b/i.test(title ?? '')) return 'snow';
  const k = kindOf({ title: title ?? '', tips: [], subtype: subtype ?? 'other' });
  // Eating places whose name says the dish get that dish, not any casual food.
  const dish = k.group === 'eat' ? dishFor(title ?? '') : undefined;
  if (dish) return dish;
  const kind = k.value;
  // Nothing in the name fit a kind (the catch-all tours): try plain activity words before a tour group.
  if (kind === 'tours' && subtype !== 'tour') {
    const word = activityFor(title ?? '');
    if (word) return word;
  }
  return STAND_IN[kind] ? kind : subtype === 'food' ? 'restaurants' : subtype === 'nightlife' ? 'bars' : 'tours';
}

import { useEffect, useState } from 'react';

import { loadPlacePhotos, savePlacePhoto } from './api';
import { cityKeyOf, placeKeyOf } from './discover';
import { geocode, type LatLng } from './geocode';
import { googleFirst, googlePhotoFor } from './google-places';
import { selectPlacePhoto, useStore } from './store';
import type { Category } from './types';

/**
 * One photo per place (hotel, sight, restaurant), stored once in the shared places table.
 *
 * Order: the traveller's own photo on the item, then the place's stored photo, then a Wikipedia lookup.
 * A free photo found (Wikipedia, Commons or a Creative Commons photo on Flickr) is saved to the place,
 * so the next visitor gets it straight from the database and nobody pays per view. Only those free hosts
 * can be saved (free-photo-hosts.sql), and only where a place has none.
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
    'best city centre center downtown local food tasting time seeing early late around through near ' +
    // Kinds of venue: "Societe Brewing" must match on "Societe", never on the "Women in brewing" article.
    'brewing brewery breweries brewpub taproom company kitchen cafe coffee restaurant grill tavern pub cantina bistro eatery ' +
    'bakery deli winery wines wine distillery'
  ).split(' '),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w));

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

/** fetch with a time limit, so one slow lookup can't hold up the queue. */
async function getJson<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    return res.ok ? ((await res.json()) as T) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** Kilometres between two points. */
function km(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** How close a photo's place must be to the town: day trips and big metro areas fit inside this. */
const NEAR_KM = 80;

type Strictness = 'loose' | 'half' | 'all';

/** How many words of a name are its own (not generic, not the town's). */
function ownWords(name: string, town?: string): number {
  const townWords = new Set(words(town ?? ''));
  return words(name).filter((w) => !townWords.has(w)).length;
}

/**
 * Whether a page or file title fits a name, at a given strictness:
 * - loose: one of the name's own words (used when the page is pinned near the town),
 * - half: at least half of them,
 * - all: all of them (up to 3 words; one may be missing from longer names).
 * The town's own words never count, so "Kimpton Alma San Diego" can't match the "San Diego" article.
 */
export function wordsFit(name: string, town: string | undefined, title: string, how: Strictness): boolean {
  const townWords = new Set(words(town ?? ''));
  const own = words(name).filter((w) => !townWords.has(w));
  if (!own.length) return false;
  const got = new Set(words(title));
  const hits = own.filter((w) => got.has(w)).length;
  if (how === 'loose') return hits >= 1;
  if (how === 'half') return hits >= Math.max(1, Math.ceil(own.length / 2));
  return hits >= (own.length <= 3 ? own.length : own.length - 1);
}

/**
 * Likely names to search for, best first: "Fish tacos at Oscar's Mexican Seafood" → the whole title,
 * then "Oscar's Mexican Seafood"; "Balboa Park and the Japanese Friendship Garden" → "Balboa Park";
 * "Kayak the La Jolla sea caves" → "La Jolla". Names that are only the town are dropped.
 */
export function searchNames(title: string, town?: string): string[] {
  const out: string[] = [];
  const townWords = new Set(words(town ?? ''));
  const add = (s?: string) => {
    const t = s?.replace(/[,:;]+$/, '').replace(/\s+/g, ' ').trim();
    if (!t || t.length < 3 || out.some((o) => o.toLowerCase() === t.toLowerCase())) return;
    if (!words(t).some((w) => !townWords.has(w))) return; // just the town, or only generic words
    out.push(t);
  };
  const clean = title.replace(/\s+/g, ' ').trim();
  add(clean);
  const tail = clean.includes(':') ? clean.slice(clean.lastIndexOf(':') + 1).trim() : clean;
  add(tail);
  // The part after "at / in / up / to …", when it starts like a name: "dinner at George's at the Cove".
  const after = tail.match(/^.+?\s(?:at|in|on|up|to|from|near|around|along|inside|through)\s+(?:the\s+)?([\p{Lu}0-9][^]*)$/u)?.[1];
  add(after);
  // The first of a pair: "Little Italy and the waterfront" → "Little Italy".
  // Shorter pieces need two words or more, so "Whale" or "Cove" alone never stands for a place.
  const piece = (t?: string) => t && /\s/.test(t.trim()) && add(t);
  for (const c of [tail, after]) {
    const first = c?.split(/\s+(?:and|&|\+|with|then|plus)\s+/i)[0];
    if (first && first !== c) piece(first.replace(/^.+?\s(?:at|in|on|up|to|from|near)\s+(?:the\s+)?(?=[\p{Lu}0-9])/u, ''));
  }
  // Runs of capitalised words: "Kayak the La Jolla sea caves" → "La Jolla", "Modern Times in North Park" → "Modern Times".
  const runs = tail.match(/[\p{Lu}0-9][\p{L}\p{N}'’.-]*(?:\s+(?:(?:de|del|la|le|los|las|di|da|do|dos|of|y|du|des|van|von|am|im)\s+)*[\p{Lu}0-9][\p{L}\p{N}'’.-]*)*/gu) ?? [];
  for (const r of runs) piece(r);
  return out.slice(0, 5);
}

/**
 * Free-licence photo hosts the database stores for anyone: Wikimedia's own image host, and Flickr's for
 * Creative Commons photos found through Openverse. Anything else is a photo an admin picked by hand.
 */
export const isFreePhoto = (url: string | undefined) => !!url && /^https:\/\/(upload\.wikimedia\.org|live\.staticflickr\.com)\//.test(url);
const storable = (url: string) => isFreePhoto(url);

type Hit = { title: string; src: string; at?: LatLng; link: string; credit: string };

const BAD_IMAGE = /map|flag|logo|locator|coat_of_arms|seal|icon|diagram|plan\b|signature/i;

/** Wikipedia articles for a search, best first, with their lead photo and map pin. */
async function wikiHits(query: string): Promise<Hit[]> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4' +
    `&gsrsearch=${encodeURIComponent(query)}&prop=pageimages|coordinates&piprop=thumbnail&pithumbsize=1200&colimit=max`;
  type Page = { title: string; index?: number; thumbnail?: { source: string }; coordinates?: { lat: number; lon: number }[] };
  const data = await getJson<{ query?: { pages?: Record<string, Page> } }>(url);
  return Object.values(data?.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .filter((p) => p.thumbnail?.source && storable(p.thumbnail.source) && !/\.svg/i.test(p.thumbnail.source) && !BAD_IMAGE.test(p.thumbnail.source))
    .map((p) => ({
      title: p.title,
      src: p.thumbnail!.source,
      at: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lng: p.coordinates[0].lon } : undefined,
      link: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      credit: `Wikipedia: ${p.title}`,
    }));
}

/**
 * Photos on Wikimedia Commons, which has pictures of many hotels, restaurants and viewpoints that have
 * no Wikipedia article. Only landscape-ish JPEGs big enough for a card.
 */
async function commonsHits(query: string): Promise<Hit[]> {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=6' +
    `&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo|coordinates&iiprop=url|size|mime&iiurlwidth=1200&colimit=max`;
  type Page = {
    title: string;
    index?: number;
    imageinfo?: { thumburl?: string; width?: number; height?: number; mime?: string }[];
    coordinates?: { lat: number; lon: number }[];
  };
  const data = await getJson<{ query?: { pages?: Record<string, Page> } }>(url);
  return Object.values(data?.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .filter((p) => {
      const i = p.imageinfo?.[0];
      return !!i?.thumburl && storable(i.thumburl) && i.mime === 'image/jpeg' && (i.width ?? 0) >= 800 && (i.height ?? 0) <= (i.width ?? 0) * 1.4 && !BAD_IMAGE.test(p.title);
    })
    .map((p) => {
      const file = p.title.replace(/^File:/, '');
      return {
        title: file.replace(/\.[a-z]+$/i, '').replace(/[_-]+/g, ' '),
        src: p.imageinfo![0].thumburl!,
        at: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lng: p.coordinates[0].lon } : undefined,
        // English Wikipedia shows Commons files too, with their author and licence.
        link: `https://en.wikipedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`,
        credit: 'Wikimedia Commons',
      };
    });
}

// Photos of an event or a detail, not the place: a ribbon cutting, a staff photo, a drink or a menu.
const NOT_THE_PLACE =
  /\b(ribbon|cutting|team|staff|party|wedding|bride|groom|conference|meeting|award|ceremony|portrait|selfie|menu|cocktails?|beers?|drinks?|cheers|plate|dish|burger|pizza|tree|ornament|postcard|detroit publishing|card|sign|logo|map|construction|demolition|protest|rally|car show)\b/i;

const LICENCE: Record<string, string> = { by: 'CC BY', 'by-sa': 'CC BY-SA', cc0: 'CC0', pdm: 'public domain' };
// Openverse lets each browser make about 1,000 searches a day. Once it says "wait", stop asking for this visit.
let openverseResting = false;

/**
 * Creative Commons photos on Flickr (and Commons) through Openverse's free search, for places Wikipedia
 * has no photo of. Only licences that allow use on a site that earns commission and cropping to fit a
 * card (BY, BY-SA, CC0, public domain: no NC, no ND); wide photographs at least 1,000 px across.
 */
async function openverseHits(query: string): Promise<Hit[]> {
  if (openverseResting) return [];
  const url =
    'https://api.openverse.org/v1/images/?license=by,by-sa,cc0,pdm&category=photograph&aspect_ratio=wide&mature=false&page_size=12' +
    `&q=${encodeURIComponent(query)}`;
  type Res = {
    results?: { title?: string; url: string; creator?: string; license: string; foreign_landing_url?: string; source?: string; width?: number }[];
  };
  let data: Res | null = null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 429) openverseResting = true;
    data = res.ok ? ((await res.json()) as Res) : null;
  } finally {
    clearTimeout(timer);
  }
  return (data?.results ?? [])
    .filter((r) => r.title && storable(r.url) && (r.width ?? 0) >= 1000 && !NOT_THE_PLACE.test(r.title) && !BAD_IMAGE.test(r.title))
    .map((r) => ({
      title: r.title!,
      src: r.url,
      link: r.foreign_landing_url ?? r.url,
      credit: `${r.creator ? `${r.creator.slice(0, 80)} on ` : ''}${r.source === 'wikimedia' ? 'Wikimedia Commons' : 'Flickr'} (${LICENCE[r.license] ?? r.license.toUpperCase()})`,
    }));
}

/** Extra words in a title beyond the place's name and town: "Hotel Del Coronado, San Diego" has none. */
function extraWords(name: string, town: string | undefined, title: string): number {
  const known = new Set([...words(name), ...words(town ?? '')]);
  return words(title).filter((w) => !known.has(w)).length;
}

/**
 * The best hit for a name: pinned near the town (any of its own words will do for things to do), or
 * with no pin, a closer word match. Hits pinned far away (another Valencia) are never used.
 */
/** Words that say a page or file is about somewhere to stay, not a person, a silo or the town. */
const LODGING = /\b(hotel|hotels|resort|inn|lodge|suites|hostel|palace|villas?|riad|ryokan|guesthouse|motel|chateau|château|parador|pousada|hacienda|posada|edition|hyatt|hilton|marriott|sheraton|westin|intercontinental|fairmont|kimpton|ritz|conrad|andaz|sofitel|pullman|novotel|mandarin|peninsula|four seasons|rosewood|aman|belmond|hoxton|ace)\b/i;
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Hotels are matched strictly, because a loose match gives portraits ("Casa Antonieta" → a woman called
 * Antonieta), maps, grain silos ("The Silo Hotel") or the town. The title must carry every word of the
 * hotel's own name, and either be the hotel's name exactly or say it's a hotel.
 */
export function stayFits(fullName: string, town: string | undefined, title: string): boolean {
  // "Hotel del Coronado, Curio Collection by Hilton" → Hotel del Coronado.
  const name = fullName.split(',')[0];
  if (!wordsFit(name, town, title, 'all')) return false;
  if (!words(name).filter((w) => !words(town ?? '').includes(w)).every((w) => words(title).includes(w))) return false;
  return plain(title) === plain(name) || plain(title).startsWith(plain(name)) || LODGING.test(title);
}

/** Words that say what kind of place a name is: "Whaley House" is a house, so "Thomas Whaley" (a portrait) isn't it. */
const KIND_WORDS = /\b(house|home|museum|park|garden|gardens|beach|church|cathedral|mission|castle|palace|fort|bridge|tower|market|library|theat(?:re|er)|zoo|aquarium|cove|pier|lighthouse|monument|trail|canyon|falls|lake|island)\b/gi;

/** A name that says what kind of place it is needs a page that says so too. */
function sameKind(name: string, title: string): boolean {
  const kinds = name.toLowerCase().match(KIND_WORDS);
  if (!kinds) return true;
  const t = title.toLowerCase();
  return kinds.some((k) => new RegExp(`\\b${k}\\b`).test(t));
}

function pick(hits: Hit[], name: string, town: string | undefined, near: LatLng | null, stay: boolean): Hit | null {
  for (const h of hits) {
    const dist = h.at && near ? km(h.at, near) : null;
    if (dist !== null && dist > NEAR_KM) continue;
    if (stay) {
      if (stayFits(name, town, h.title)) return h;
      continue;
    }
    // Pinned near the town: one word is enough for a short name ("North Park"), half for longer ones.
    const how: Strictness = dist !== null ? (ownWords(name, town) > 2 ? 'half' : 'loose') : 'half';
    if (wordsFit(name, town, h.title, how) && sameKind(name, h.title)) return h;
  }
  return null;
}

async function lookUp(title: string, town: string | undefined, category: Category | undefined): Promise<FoundPhoto | null> {
  const near = town ? await geocode(town).catch(() => null) : null;
  const stay = category === 'stay';
  // Hotels go by their own name only; a thing to do can be found by the place it happens at.
  const names = stay ? [title.trim()] : searchNames(title, town);
  const q = (n: string) => [n, town && !words(n).some((w) => words(town).includes(w)) ? town : ''].filter(Boolean).join(' ');
  for (const n of names) {
    const hit = pick(await wikiHits(q(n)), n, town, near, stay);
    if (hit) return { url: hit.src, credit: hit.credit, link: hit.link };
  }
  for (const n of names.slice(0, 2)) {
    const hit = pick(await commonsHits(q(n)), n, town, near, stay);
    if (hit) return { url: hit.src, credit: hit.credit, link: hit.link };
  }
  // Openverse photos have no map pin, so the name must fit closely (half its own words, all for hotels),
  // and the title with the fewest extra words wins ("Hotel Del Coronado, San Diego" over "Beach, Hotel…").
  for (const n of names.slice(0, 2)) {
    const hits = (await openverseHits(q(n))).filter((h) => (stay ? stayFits(n, town, h.title) : wordsFit(n, town, h.title, 'half')));
    const best = hits.sort((a, b) => extraWords(n, town, a.title) - extraWords(n, town, b.title))[0];
    if (best && extraWords(n, town, best.title) <= 4) return { url: best.src, credit: best.credit, link: best.link };
  }
  return null;
}

/**
 * A free photo of a place (Wikipedia, then Wikimedia Commons, then Creative Commons photos through
 * Openverse), looked up once per visit. Null if
 * nothing fits. Pass the item's category: hotels are matched more strictly than things to do.
 */
export function findPlacePhoto(name: string, town?: string, category?: Category): Promise<FoundPhoto | null> {
  const key = `${name}|${town ?? ''}|${category ?? ''}`;
  let job = found.get(key);
  if (!job) {
    job = limited(() => lookUp(name, town, category)).catch(() => null);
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

/** A photo an admin picked by hand (anything not from Wikimedia). It always wins. */
export const isHandPicked = (url: string | undefined) => !!url && !storable(url);

export { googleFirst };

/**
 * The photo to show for a place on a card: its own, one an admin picked, then its stored one or one
 * found on Wikipedia (and then stored). Cards make no Google calls (each photo would be billed, on every
 * card of every list); only with HOTELS_GOOGLE_FIRST do hotels ask Google first.
 * Null while looking, or when there's none.
 */
export function usePlacePhotoFor(p: PhotoSubject | null | undefined): FoundPhoto | null {
  const key = p ? placeKeyOf(p.title, p.location) : '';
  const stored = useStore(selectPlacePhoto(key), key);
  const ready = useStore((s) => s.placePhotosLoaded ?? false);
  const [result, setResult] = useState<{ key: string; photo: FoundPhoto | null } | null>(null);
  const own = p?.photoUrl;
  const town = p?.location?.split(',')[0].trim();
  const picked = stored && isHandPicked(stored.url) ? stored : null;
  const google = googleFirst(p?.category);

  useEffect(() => {
    void loadOnce();
  }, []);

  useEffect(() => {
    if (!p || own || picked || !ready) return;
    let live = true;
    void (async () => {
      const g = google ? await googlePhotoFor(p.title, town).catch(() => null) : null;
      if (g) return live && setResult({ key, photo: g });
      if (stored) return live && setResult({ key, photo: stored });
      if (!cityKeyOf(p.location)) return live && setResult({ key, photo: null });
      const photo = await findPlacePhoto(p.title, town, p.category);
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

  if (!p) return null;
  if (own) return { url: own };
  if (picked) return picked;
  if (result?.key === key) return result.photo;
  // While Google is asked, a hotel shows nothing rather than a stored photo that may then change.
  return google ? null : (stored ?? null);
}

/** A place's stored photo, if the photos have been loaded (for helpers outside React). */
export function storedPhotoFor(title: string, location: string | undefined, state: Parameters<ReturnType<typeof selectPlacePhoto>>[0]) {
  return selectPlacePhoto(placeKeyOf(title, location))(state);
}

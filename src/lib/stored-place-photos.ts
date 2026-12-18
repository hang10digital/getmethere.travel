import { useEffect, useState } from 'react';

import { loadPlacePhotos, loadPlacePhotosFor, savePlacePhoto } from './api';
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

/**
 * Lookups of one admin check: how many got no proper answer (timed out, network error, an error page,
 * Openverse's daily limit) and how many did. Counted per check, not page-wide: the tools run three places at
 * once, and one place's failed search used to leave the other two unmarked as well.
 */
type Track = { failed: number; answered: number };

/** fetch with a time limit, so one slow lookup can't hold up the queue. */
async function getJson<T>(url: string, track?: Track): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (track) track[res.ok ? 'answered' : 'failed']++;
    return res.ok ? ((await res.json()) as T) : null;
  } catch (e) {
    if (track) track.failed++;
    throw e;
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
  const all = words(name).filter((w) => !townWords.has(w));
  if (!all.length) return false;
  const got = new Set(words(title));
  // Kind words ("museum", "palace", "art") are shared by every place of that kind, so they never prove a
  // match: "Prado Museum" is not "Thyssen-Bornemisza Museum". Only the name's own words count.
  const own = all.filter((w) => !TYPE_WORDS.has(w));
  if (!own.length) {
    // A name made only of kind words ("Cleveland Museum of Art", town set aside) must be the title's
    // words exactly, so "Museum of Contemporary Art Cleveland" doesn't pass for it.
    const extra = [...got].filter((w) => !townWords.has(w) && !all.includes(w)).length;
    return all.every((w) => got.has(w)) && extra === 0;
  }
  const hits = own.filter((w) => got.has(w)).length;
  if (how === 'loose') return hits >= 1;
  if (how === 'half') return hits >= Math.max(1, Math.ceil(own.length / 2));
  return hits >= (own.length <= 3 ? own.length : own.length - 1);
}

/** Words that say what kind of place it is, not which one. Exported for place-photos.ts. */
export const TYPE_WORDS = new Set(
  (
    'museum museums musee museo gallery galleries art arts park parks garden gardens palace palaces castle castles ' +
    'cathedral church chapel basilica temple shrine mosque synagogue monastery abbey tower towers bridge square plaza ' +
    'fort fortress library theatre theater opera hall zoo aquarium national history historical natural science modern ' +
    'contemporary memorial monument complex olympic children childrens'
  ).split(' '),
);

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
export const isFreePhoto = (url: string | undefined) => !!url && /^https:\/\/(upload\.wikimedia\.org|live\.staticflickr\.com)\//.test(wikimediaUrl(url));
const storable = (url: string) => isFreePhoto(url);

/**
 * Wikimedia's APIs now hand out thumbnails on thumb.wikimedia.org with tracking parameters. The same
 * file is served from upload.wikimedia.org, which is what the database stores (and accepts), so every
 * Wikimedia link is written that way. Without this, every Wikipedia photo was turned down and places fell
 * back to Flickr photos (Balboa Park, December 2026).
 */
export function wikimediaUrl(url: string): string;
export function wikimediaUrl(url: string | undefined): string | undefined;
export function wikimediaUrl(url: string | undefined) {
  if (!url || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)) return url;
  return url.replace(/^https:\/\/thumb\.wikimedia\.org\//, 'https://upload.wikimedia.org/').replace(/[?#].*$/, '');
}

type Hit = { title: string; src: string; at?: LatLng; link: string; credit: string };

const BAD_IMAGE = /map|flag|logo|locator|coat_of_arms|seal|icon|diagram|plan\b|signature/i;

/**
 * Whether an article's lead image works as a place's main photo: a photograph (no SVG maps, flags or
 * logos), and not much taller than wide, since tall shots are usually portraits, towers or posters.
 */
export function goodLeadPhoto(t: { source: string; width?: number; height?: number }): boolean {
  if (/\.svg/i.test(t.source) || BAD_IMAGE.test(t.source.split('/').pop() ?? t.source)) return false;
  if (/\.(png|gif|tiff?)(\/|$|\.)/i.test(t.source.split('/').pop() ?? '')) return false;
  if (t.width && t.height && (t.height > t.width * 1.4 || t.width < 500)) return false;
  return true;
}

/** Wikipedia articles for a search, best first, with their lead photo and map pin. */
async function wikiHits(query: string, track?: Track): Promise<Hit[]> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4' +
    `&gsrsearch=${encodeURIComponent(query)}&prop=pageimages|coordinates&piprop=thumbnail&pithumbsize=1280&pilicense=free&colimit=max`;
  type Page = { title: string; index?: number; thumbnail?: { source: string; width?: number; height?: number }; coordinates?: { lat: number; lon: number }[] };
  const data = await getJson<{ query?: { pages?: Record<string, Page> } }>(url, track);
  return Object.values(data?.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .filter((p) => p.thumbnail?.source && storable(p.thumbnail.source) && goodLeadPhoto(p.thumbnail))
    .map((p) => ({
      title: p.title,
      src: wikimediaUrl(p.thumbnail!.source),
      at: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lng: p.coordinates[0].lon } : undefined,
      link: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      credit: `Wikipedia: ${p.title}`,
    }));
}

/**
 * Photos on Wikimedia Commons, which has pictures of many hotels, restaurants and viewpoints that have
 * no Wikipedia article. Only landscape-ish JPEGs big enough for a card.
 */
async function commonsHits(query: string, limit = 6, track?: Track): Promise<Hit[]> {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=${limit}` +
    `&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo|coordinates&iiprop=url|size|mime&iiurlwidth=1200&colimit=max`;
  type Page = {
    title: string;
    index?: number;
    imageinfo?: { thumburl?: string; width?: number; height?: number; mime?: string }[];
    coordinates?: { lat: number; lon: number }[];
  };
  const data = await getJson<{ query?: { pages?: Record<string, Page> } }>(url, track);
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
        src: wikimediaUrl(p.imageinfo![0].thumburl!),
        at: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lng: p.coordinates[0].lon } : undefined,
        // English Wikipedia shows Commons files too, with their author and licence.
        link: `https://en.wikipedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`,
        credit: 'Wikimedia Commons',
      };
    });
}

// Photos of an event or a detail, not the place: a ribbon cutting, a staff photo, a drink or a menu.
const NOT_THE_PLACE =
  /\b(ribbon|cutting|team|staff|party|wedding|bride|groom|conference|meeting|award|ceremony|portrait|selfie|menu|cocktails?|beers?|drinks?|cheers|plate|dish|burger|pizza|tree|ornament|postcard|detroit publishing|card|sign|logo|map|construction|demolition|protest|rally|car show|people|couple|family|friends|guests?|singer|concert|band|gig|performance|interview|celebrity)\b/i;

const LICENCE: Record<string, string> = { by: 'CC BY', 'by-sa': 'CC BY-SA', cc0: 'CC0', pdm: 'public domain' };
// Openverse lets each browser make about 1,000 searches a day. Once it says "wait", stop asking for this visit.
let openverseResting = false;

/**
 * Creative Commons photos on Flickr (and Commons) through Openverse's free search, for places Wikipedia
 * has no photo of. Only licences that allow use on a site that earns commission and cropping to fit a
 * card (BY, BY-SA, CC0, public domain: no NC, no ND); wide photographs at least 1,000 px across.
 */
async function openverseHits(query: string, track?: Track): Promise<Hit[]> {
  if (openverseResting) {
    if (track) track.failed++; // Not asked.
    return [];
  }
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
    if (track) track[res.ok ? 'answered' : 'failed']++;
    data = res.ok ? ((await res.json()) as Res) : null;
  } catch (e) {
    if (track) track.failed++;
    throw e;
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
  if (someoneAt(name, title)) return false;
  if (!words(name).filter((w) => !words(town ?? '').includes(w)).every((w) => words(title).includes(w))) return false;
  return plain(title) === plain(name) || plain(title).startsWith(plain(name)) || LODGING.test(title);
}

/**
 * Words that can come before a hotel's name in a photo's title while the photo is still of the hotel:
 * a part of it ("Lobby, Park Hyatt Tokyo", "Palm Court, Grove Park Inn") or a view of it.
 */
const PART_OF_STAY = new Set(
  (
    'the a an of at in from on by view views lobby entrance facade front exterior outside inside interior pool pools rooftop ' +
    'roof terrace garden gardens courtyard bar restaurant room rooms suite suites bedroom bathroom spa gym hall great grand ' +
    'palm court atrium lounge library tower building wing main new old north south east west night day dusk sunset sunrise ' +
    'morning evening aerial floor ground hotel hotels resort beach'
  ).split(' '),
);

/**
 * Whether a photo's title is about something (usually someone) at a hotel, not the hotel itself:
 * "KENNY G at Park Hyatt, Tokyo" is a portrait, so every word before the hotel's name must be a part of
 * the hotel or a view of it (or a number, like a year or a room). Titles that start with the name pass.
 */
export function someoneAt(name: string, title: string): boolean {
  const own = new Set(plain(name).split(' ').filter((w) => w.length >= 3 && w !== 'the' && w !== 'and'));
  const got = plain(title).split(' ').filter(Boolean);
  const start = got.findIndex((w) => own.has(w));
  if (start <= 0) return false;
  return got.slice(0, start).some((w) => !PART_OF_STAY.has(w) && !/^\d+$/.test(w));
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

/**
 * A hotel's page or photo for something that isn't a hotel: "Ski Lake Louise" must not take the Chateau
 * Lake Louise, nor a ski lesson the resort it starts from. Things to do never match on a lodging title
 * unless their own name says lodging too ("Palace of Fine Arts", "Hotel del Coronado tour").
 */
export function lodgingForNonStay(name: string, title: string): boolean {
  return LODGING.test(title) && !LODGING.test(name);
}

function pick(hits: Hit[], name: string, town: string | undefined, near: LatLng | null, stay: boolean): Hit | null {
  for (const h of hits) {
    const dist = h.at && near ? km(h.at, near) : null;
    if (dist !== null && dist > NEAR_KM) continue;
    if (stay) {
      if (stayFits(name, town, h.title)) return h;
      continue;
    }
    if (lodgingForNonStay(name, h.title)) continue;
    // Pinned near the town: one word is enough for a short name ("North Park"), half for longer ones.
    const how: Strictness = dist !== null ? (ownWords(name, town) > 2 ? 'half' : 'loose') : 'half';
    if (wordsFit(name, town, h.title, how) && sameKind(name, h.title)) return h;
  }
  return null;
}

/**
 * Whether a Wikipedia article is the place's OWN article, not one that merely shares a word with it:
 * "Balboa Park (San Diego)" and "La Jolla, San Diego" are, "Jonas Salk" (for Salk Institute) and
 * "Thomas Whaley" (for Whaley House) aren't. The bracketed part and anything after a comma are set aside;
 * what's left must carry every word of the name's own and add at most two more, in the same order start.
 */
export function ownArticleFits(name: string, town: string | undefined, articleTitle: string): boolean {
  const core = articleTitle.replace(/\s*\([^)]*\)\s*/g, ' ').split(',')[0].trim();
  const n = plain(name.split(',')[0]);
  const t = plain(core);
  if (!n || !t) return false;
  if (t === n) return true;
  // The town's own article is never a place's own ("San Diego" for "San Diego Zoo" is caught above anyway).
  if (town && t === plain(town)) return false;
  const townWords = new Set(words(town ?? ''));
  const own = words(name.split(',')[0]).filter((w) => !townWords.has(w));
  const got = words(core);
  if (!own.length || !own.every((w) => got.includes(w))) return false;
  const extra = got.filter((w) => !own.includes(w) && !townWords.has(w)).length;
  return extra <= 2 && (t.startsWith(n) || n.startsWith(t) || extra === 0) && sameKind(name, core);
}

/**
 * Names that could be a place's own article, the place it's named for first: the title as typed, then
 * the names in it in the order they appear, so "Birch Aquarium in La Jolla" is Birch Aquarium and
 * "Belmont Park in Mission Beach" is Belmont Park, never the neighbourhood.
 */
export function ownNames(title: string, town?: string): string[] {
  const all = searchNames(title, town);
  const at = (n: string) => {
    const i = title.indexOf(n);
    return i < 0 ? title.length : i;
  };
  return all
    .map((n, i) => ({ n, i }))
    .sort((a, b) => at(a.n) - at(b.n) || b.n.length - a.n.length || a.i - b.i)
    .map((x) => x.n)
    .slice(0, 3);
}

/** Lead photos of a place's own article, looked up once per visit. */
const ownFound = new Map<string, Promise<FoundPhoto | null>>();

/**
 * The lead photo of the place's own Wikipedia article: the article must be the place's own
 * (ownArticleFits), pinned on the map within reach of the town, and its lead image a good photo. This
 * is the best automatic photo a place can have, so it's tried first and replaces Commons or Flickr ones.
 */
export function ownWikiPhoto(title: string, town?: string, category?: Category, whole = false): Promise<FoundPhoto | null> {
  return limited(() => ownWikiPhotoNow(title, town, category, whole));
}

/** An article title without its bracketed part or what follows a comma, in plain lower case. */
const coreOf = (t: string) => plain(t.replace(/\s*\([^)]*\)\s*/g, ' ').split(',')[0]);

/**
 * ownWikiPhoto without waiting for a turn (for lookups that already have one). With `whole`, only an
 * article for the whole title counts (when replacing a photo: "Point Loma tide pools" keeps its own photo
 * rather than taking Point Loma's).
 */
function ownWikiPhotoNow(title: string, town?: string, category?: Category, whole = false): Promise<FoundPhoto | null> {
  const key = `${title}|${town ?? ''}|${category ?? ''}|${whole ? 'whole' : ''}`;
  let job = ownFound.get(key);
  if (!job) {
    job = ownWikiLookup(title, town, category, whole).catch(() => null);
    ownFound.set(key, job);
  }
  return job;
}

/**
 * What an admin photo check came to: the photo found, if any, and whether the place was looked up at all
 * (at least one search got an answer). A place that was looked up leaves "new" for good, even when a site
 * didn't answer or Openverse had hit its daily limit: re-checks try it again later, oldest first. Only a
 * check where nothing answered (offline, every site down) leaves it new.
 */
export type PhotoCheck = { photo: FoundPhoto | null; looked: boolean };

async function check(job: (track: Track) => Promise<FoundPhoto | null>): Promise<PhotoCheck> {
  const track: Track = { failed: 0, answered: 0 };
  try {
    const photo = await limited(() => job(track));
    return { photo, looked: !!photo || track.answered > 0 };
  } catch {
    return { photo: null, looked: track.answered > 0 };
  }
}

/** Admin photo tool (Use Wikipedia photos): a fresh look for the place's own article's lead photo, whole title only. */
export function checkOwnWikiPhoto(title: string, town?: string, category?: Category): Promise<PhotoCheck> {
  return check((track) => ownWikiLookup(title, town, category, true, track));
}

async function ownWikiLookup(title: string, town: string | undefined, category: Category | undefined, whole: boolean, track?: Track): Promise<FoundPhoto | null> {
  const near = town ? await geocode(town).catch(() => null) : null;
  const stay = category === 'stay';
  const names = stay || whole ? [title.trim()] : ownNames(title, town);
  for (const n of names) {
    const inName = town && words(n).some((w) => words(town).includes(w));
    const hits = (await wikiHits(inName || !town ? n : `${n} ${town}`, track)).filter(
      (h) =>
        !(h.at && near && km(h.at, near) > NEAR_KM) &&
        ownArticleFits(n, town, h.title) &&
        (stay ? stayFits(n, town, h.title) : !lodgingForNonStay(n, h.title)),
    );
    // The article named exactly so wins ("San Diego Zoo" over "San Diego Zoo Safari Park"), even when
    // Wikipedia has no pin for it; a near match must be pinned near the town.
    const hit = hits.find((h) => coreOf(h.title) === plain(n.split(',')[0])) ?? hits.find((h) => h.at);
    if (hit) return { url: hit.src, credit: hit.credit, link: hit.link };
  }
  return null;
}

/** Credits the site writes itself when it finds a free photo (so an admin's own credit is never one). */
const AUTO_CREDIT = /^(Wikipedia: |Wikimedia Commons)| on (Flickr|Wikimedia Commons) \(/;

/**
 * Whether a stored photo is one the site found itself that its own Wikipedia lead photo should replace:
 * a Commons or Flickr photo, or a Wikipedia photo from another article ("Wikipedia: Jonas Salk").
 * Admin picks and photos travellers sent never are.
 */
export function canUpgrade(stored: FoundPhoto | null | undefined, name: string, town: string | undefined): boolean {
  if (!stored?.url || !isFreePhoto(stored.url) || !stored.credit || !AUTO_CREDIT.test(stored.credit)) return false;
  const article = stored.credit.match(/^Wikipedia: (.+)$/)?.[1];
  return !article || !searchNames(name, town).some((n) => ownArticleFits(n, town, article));
}

async function lookUp(title: string, town: string | undefined, category: Category | undefined, track?: Track): Promise<FoundPhoto | null> {
  // Best of all: the lead photo of the place's own Wikipedia article (asked afresh for an admin check, so a
  // failed search earlier in the visit can't pass for "no article").
  const own = track ? await ownWikiLookup(title, town, category, false, track) : await ownWikiPhotoNow(title, town, category);
  if (own) return own;
  const near = town ? await geocode(town).catch(() => null) : null;
  const stay = category === 'stay';
  // Hotels go by their own name only; a thing to do can be found by the place it happens at.
  const names = stay ? [title.trim()] : searchNames(title, town);
  const q = (n: string) => [n, town && !words(n).some((w) => words(town).includes(w)) ? town : ''].filter(Boolean).join(' ');
  for (const n of names) {
    const hit = pick(await wikiHits(q(n), track), n, town, near, stay);
    if (hit) return { url: hit.src, credit: hit.credit, link: hit.link };
  }
  for (const n of names.slice(0, 2)) {
    const hit = pick(await commonsHits(q(n), 6, track), n, town, near, stay);
    if (hit) return { url: hit.src, credit: hit.credit, link: hit.link };
  }
  // Openverse photos have no map pin, so the name must fit closely (half its own words, all for hotels),
  // and the title with the fewest extra words wins ("Hotel Del Coronado, San Diego" over "Beach, Hotel…").
  for (const n of names.slice(0, 2)) {
    const hits = (await openverseHits(q(n), track)).filter((h) =>
      stay ? stayFits(n, town, h.title) : wordsFit(n, town, h.title, 'half') && !lodgingForNonStay(n, h.title),
    );
    const best = hits.sort((a, b) => extraWords(n, town, a.title) - extraWords(n, town, b.title))[0];
    if (best && extraWords(n, town, best.title) <= 4) return { url: best.src, credit: best.credit, link: best.link };
  }
  return null;
}

/** Photo choices per place, looked up once per visit. */
const choicesFound = new Map<string, Promise<FoundPhoto[]>>();

/**
 * Several free photos of one place for a person to choose from (a list's place photo): the lead photo of
 * its own Wikipedia article, then other Wikipedia, Commons and Openverse photos whose titles name it. The
 * same rules as the automatic photo keep out other towns, portraits and hotels for things to do, but a
 * person looks at every one, so any match counts, not just the best. Best first, about `limit` once the page drops repeats.
 */
export function placePhotoChoices(title: string, town?: string, category?: Category, limit = 12): Promise<FoundPhoto[]> {
  const key = `${title}|${town ?? ''}|${category ?? ''}`;
  let job = choicesFound.get(key);
  if (!job) {
    job = limited(() => lookUpChoices(title, town, category, limit)).catch(() => []);
    choicesFound.set(key, job);
  }
  return job;
}

async function lookUpChoices(title: string, town: string | undefined, category: Category | undefined, limit: number): Promise<FoundPhoto[]> {
  const near = town ? await geocode(town).catch(() => null) : null;
  const stay = category === 'stay';
  const names = (stay ? [title.trim()] : searchNames(title, town)).slice(0, 2);
  const q = (n: string) => [n, town && !words(n).some((w) => words(town).includes(w)) ? town : ''].filter(Boolean).join(' ');
  const fits = (h: Hit, n: string, how: Strictness) => {
    if (h.at && near && km(h.at, near) > NEAR_KM) return false;
    if (stay) return stayFits(n, town, h.title) && !someoneAt(n, h.title);
    return wordsFit(n, town, h.title, how) && !lodgingForNonStay(n, h.title) && !NOT_THE_PLACE.test(h.title);
  };
  const own = await ownWikiPhotoNow(title, town, category).catch(() => null);
  const batches = await Promise.all(
    names.map(async (n) => {
      const [wiki, commons, open] = await Promise.all([
        wikiHits(q(n)).catch(() => []),
        commonsHits(q(n), 12).catch(() => []),
        openverseHits(q(n)).catch(() => []),
      ]);
      return [
        ...wiki.filter((h) => fits(h, n, h.at ? 'loose' : 'half') && sameKind(n, h.title)),
        ...commons.filter((h) => fits(h, n, 'loose')),
        ...open.filter((h) => fits(h, n, 'half')),
      ];
    }),
  );
  const out: FoundPhoto[] = own ? [own] : [];
  for (const h of batches.flat()) out.push({ url: h.src, credit: h.credit, link: h.link });
  // The page shows them through uniquePhotos (place-photos.ts), which also spots one file at two sizes.
  const seen = new Set<string>();
  return out.filter((p) => !seen.has(wikimediaUrl(p.url)) && seen.add(wikimediaUrl(p.url))).slice(0, limit * 2);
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

/** Whether Openverse has said "enough for today" in this visit (admin photo tool shows it). */
export const openverseLimitReached = () => openverseResting;

/** Admin photo tool (Find photos): a fresh lookup on Wikipedia, Commons, then Openverse. */
export function checkPlacePhoto(name: string, town?: string, category?: Category): Promise<PhotoCheck> {
  return check((track) => lookUp(name, town, category, track));
}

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
export const isHandPicked = (url: string | undefined) => !!url && !storable(url);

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
      // A failed lookup counts as "no photo", so callers can fall back to a stock one.
      const photo = await findPlacePhoto(p.title, town, p.category).catch(() => null);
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

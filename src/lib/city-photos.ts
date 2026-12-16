/**
 * Each city's cover photo: the picture on its Discover card and at the top of its page.
 *
 * In order:
 * 1. an admin's pick (site_content, kind 'city', key = the city key), so any photo can be changed live;
 * 2. a hand-picked photo of the city's best-known sight, from Wikimedia Commons (city-covers-data.ts),
 *    credited to its photographer: the Eiffel Tower for Paris, the Opera House for Sydney (~200 cities);
 * 3. for every other city, the lead photo of the city's own Wikipedia article, looked up in the browser
 *    and cached (no maps, flags, montages or portrait shots);
 * 4. last, the cover of a trip there, the way every city used to get its photo.
 *
 * No two cities show the same photo: hand-picked ones are unique (checked by scripts/check-city-covers.js),
 * and a found or borrowed photo another city is already showing is skipped.
 */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { CITY_COVERS } from './city-covers-data';
import { COUNTRY_COVERS } from './country-covers-data';
import { contentEdits, useContentVersion } from './site-content';
import { stockPhotos, type StockPhoto } from './stock-photos';

export type CityCover = { url: string; credit?: string; link?: string; source: 'admin' | 'curated' | 'wikipedia' | 'stock' | 'trip' };

/** What an admin saved for a city (site_content kind 'city'). */
export type CityCoverEdit = { photoUrl?: string; credit?: string; link?: string };

type City = { key: string; name: string; country?: string; photoUrl?: string };

/** The Commons thumbnail width to load; one of Wikimedia's standard sizes, so it's cached on their side. */
const WIDTH = 1280;

export const commonsName = (file: string) => encodeURIComponent(file.replace(/ /g, '_'));

/** A Commons file's thumbnail. PNGs and JPEGs keep their type; anything else is served as a JPEG. */
export const commonsThumb = (file: string, path: string, width = WIDTH) => {
  const f = commonsName(file);
  const ext = /\.(jpe?g|png)$/i.test(file) ? '' : '.jpg';
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${f}/${width}px-${f}${ext}`;
};

/** The hand-picked photo for a city, if it has one. */
export function curatedCover(key: string): CityCover | null {
  const c = CITY_COVERS[key];
  if (!c) return null;
  return {
    url: commonsThumb(c.file, c.path),
    credit: `${c.artist ? `${c.artist}, ` : ''}${c.license} via Wikimedia Commons`,
    link: `https://commons.wikimedia.org/wiki/File:${commonsName(c.file)}`,
    source: 'curated',
  };
}

export function adminCover(key: string): CityCover | null {
  const e = contentEdits('city')[key] as CityCoverEdit | undefined;
  if (!e?.photoUrl) return null;
  return { url: e.photoUrl, credit: e.credit || undefined, link: e.link || undefined, source: 'admin' };
}

// ---- Photos other cities already show, so two cards never repeat one -------------------------------

/** Found and borrowed photos, by URL, to the city showing each. */
const shownBy = new Map<string, string>();
// Country covers count too: a country's photo never turns up as one of its cities' covers.
const curatedUrls = new Set([...Object.values(CITY_COVERS), ...Object.values(COUNTRY_COVERS)].map((c) => commonsThumb(c.file, c.path)));

/** Claims a photo for a city. False when it's a hand-picked photo of another city, or another city got it first. */
function claim(url: string, key: string): boolean {
  if (curatedUrls.has(url)) return false;
  const owner = shownBy.get(url);
  if (owner && owner !== key) return false;
  shownBy.set(url, key);
  return true;
}

// ---- The city's own Wikipedia photo, for cities without a hand-picked one --------------------------

const CACHE_KEY = 'gmt-city-photos-v1';
type Found = { url: string; credit: string; link: string } | null;
const found = new Map<string, Found>();
const pending = new Map<string, Promise<Found>>();

if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
  try {
    for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Found>)) found.set(k, v);
  } catch {
    // A bad cache just means looking the photos up again.
  }
}

function persist() {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries([...found.entries()].slice(-800))));
  } catch {
    // Storage full: the in-memory cache still works.
  }
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** File names that are not a view of the place: maps, flags, seals, collages of several photos. */
const NOT_A_VIEW = /map|flag|coat.of.arms|wappen|escudo|seal|logo|emblem|locator|location|montage|collage|mosaic|collection|composite|infobox|banner|\.svg|\.png|\.gif|\.tif/i;

/**
 * Whether a Wikipedia page is the city's own article: its title is the city's name, maybe followed by a
 * comma and a region ("Split, Croatia"), or "<name> (city)".
 */
export function isCityArticle(title: string, name: string): boolean {
  const head = title.replace(/\s*\(.*\)$/, '').split(',')[0];
  return plain(head) === plain(name);
}

type WikiPage = {
  title: string;
  index?: number;
  pageprops?: { disambiguation?: string };
  pageimage?: string;
  thumbnail?: { source: string; width: number; height: number };
};

async function lookUp(city: City): Promise<Found> {
  const search = city.country && plain(city.country) !== plain(city.name) ? `${city.name} ${city.country}` : city.name;
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4' +
    `&gsrsearch=${encodeURIComponent(search)}&prop=pageimages|pageprops&piprop=thumbnail|name&pithumbsize=${WIDTH}&pilicense=free`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const page = pages.find((p) => !p.pageprops?.disambiguation && isCityArticle(p.title, city.name));
  const t = page?.thumbnail;
  if (!page || !t || !page.pageimage) return null;
  if (NOT_A_VIEW.test(page.pageimage) || !/\.jpe?g$/i.test(page.pageimage)) return null;
  // A cover is wide: a tall photo crops to a strip of sky or street.
  if (t.width < t.height * 1.2) return null;
  return {
    url: t.source,
    credit: `Wikipedia (${page.title})`,
    link: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(page.pageimage)}`,
  };
}

// Stock photos (Unsplash, Pexels) for cities whose Wikipedia article has no usable photo.
const stockFound = new Map<string, StockPhoto[]>();

function stockCover(city: City): Promise<void> {
  const q = `${city.name}${city.country && plain(city.country) !== plain(city.name) ? ` ${city.country}` : ''} city`;
  return stockPhotos(q).then((list) => {
    stockFound.set(city.key, list);
  });
}

function wikiCover(city: City): Promise<unknown> {
  if (found.has(city.key)) return found.get(city.key) || stockFound.has(city.key) ? Promise.resolve() : stockCover(city);
  const running = pending.get(city.key);
  if (running) return running;
  const job = lookUp(city)
    .then(async (photo) => {
      found.set(city.key, photo);
      persist();
      if (!photo) await stockCover(city);
      return photo;
    })
    .catch(() => null) // Offline or blocked: not cached, so it's tried again next visit.
    .finally(() => pending.delete(city.key));
  pending.set(city.key, job);
  return job;
}

/** The cover to show right now, without waiting for a lookup. `undefined` means still looking. */
function coverNow(city: City): CityCover | null | undefined {
  const fixed = adminCover(city.key) ?? curatedCover(city.key);
  if (fixed) return fixed;
  if (!found.has(city.key)) return undefined;
  const wiki = found.get(city.key);
  if (wiki && claim(wiki.url, city.key)) return { ...wiki, source: 'wikipedia' };
  if (!wiki && !stockFound.has(city.key)) return undefined;
  for (const s of stockFound.get(city.key) ?? []) if (claim(s.url, city.key)) return { url: s.url, credit: s.credit, link: s.link, source: 'stock' };
  if (city.photoUrl && claim(city.photoUrl, city.key)) return { url: city.photoUrl, source: 'trip' };
  return null;
}

/**
 * A city's cover photo (see the top of this file). While the city's Wikipedia photo is being looked up
 * the card shows its plain coloured background rather than a trip photo that would then be swapped out.
 */
export function useCityCover(city: City | null | undefined): CityCover | null {
  useContentVersion();
  const [, setTick] = useState(0);
  const now = city ? coverNow(city) : null;
  const key = city?.key;
  useEffect(() => {
    if (!city || now !== undefined) return;
    let live = true;
    wikiCover(city).then(() => live && setTick((n) => n + 1));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, now === undefined]);
  return now ?? null;
}

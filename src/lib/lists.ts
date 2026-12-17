/**
 * Lists: "Top 10 breakfast spots in San Diego". A list belongs to one traveller and one city, holds up
 * to 50 places in order, each with an optional note, and can have an intro, so a list with longer
 * writing is a guide. Items point at existing place pages by their place key, so lists never add places.
 *
 * Tables: lists and list_items (supabase/migrations/20261212040000_lists.sql). Without Supabase (demo
 * mode) lists are kept in this browser.
 */
import { useEffect, useState } from 'react';

import { loadPeople } from './api';
import { supabase } from './supabase';
import type { Category } from './types';

export const MAX_LIST_ITEMS = 50;

export type ListItem = {
  /** "<city key>/<slug>", the same key as hearts and the places table. */
  placeKey: string;
  name: string;
  category?: Category;
  subtype?: string;
  location?: string;
  photoUrl?: string;
  note?: string;
};

/**
 * A list can hold whole cities and countries as well as places ("My favourite cities"). Those items'
 * keys are "city:<city key>" and "country:<code>"; place items keep "<city key>/<slug>".
 */
export const cityItemKey = (cityKey: string) => `city:${cityKey}`;
export const countryItemKey = (code: string) => `country:${code.toUpperCase()}`;
export const isCityItem = (i: Pick<ListItem, 'placeKey'>) => i.placeKey.startsWith('city:');
export const isCountryItem = (i: Pick<ListItem, 'placeKey'>) => i.placeKey.startsWith('country:');
/** A city or country item (not a place). */
export const isWholeItem = (i: Pick<ListItem, 'placeKey'>) => isCityItem(i) || isCountryItem(i);
export const cityOfItem = (i: Pick<ListItem, 'placeKey'>) => i.placeKey.slice(5);
export const countryOfItem = (i: Pick<ListItem, 'placeKey'>) => i.placeKey.slice(8);

export type ListVisibility = 'public' | 'private';

export type TravelList = {
  id: string;
  ownerId: string;
  /** '' for a list that isn't about one city (e.g. "My favourite cities"). */
  cityKey: string;
  title: string;
  intro?: string;
  ranked: boolean;
  visibility: ListVisibility;
  /** The photo the author picked for the top of the list; without one the list leads with its first place's photo. */
  coverUrl?: string;
  createdAt: string;
  updatedAt: string;
  items: ListItem[];
};

export type ListDraft = Pick<TravelList, 'cityKey' | 'title' | 'intro' | 'ranked' | 'visibility' | 'items' | 'coverUrl'>;

const NOT_SET_UP = 'Lists need a database update first: run lists.sql in the Supabase SQL Editor.';
const friendly = (message: string) => (/list_items|lists|save_list_items|schema cache/.test(message) ? NOT_SET_UP : message);

// ---------- Cache, so every page sees a save at once ----------

const cache = new Map<string, TravelList>();
let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version++;
  listeners.forEach((l) => l());
  saveDemo();
};
function remember(lists: TravelList[]) {
  for (const l of lists) cache.set(l.id, l);
  if (lists.length) changed();
  return lists;
}

/** Re-renders when any list changes. */
export function useListsVersion() {
  const [v, setV] = useState(version);
  useEffect(() => {
    const l = () => setV(version);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return v;
}

// ---------- Demo mode: lists kept in this browser ----------

const DEMO_KEY = 'gmt-demo-lists-v1';
if (!supabase && typeof localStorage !== 'undefined') {
  try {
    for (const l of JSON.parse(localStorage.getItem(DEMO_KEY) ?? '[]') as TravelList[]) cache.set(l.id, l);
  } catch {
    // Start empty.
  }
}
function saveDemo() {
  if (supabase || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify([...cache.values()]));
  } catch {
    // Storage full: kept for this visit.
  }
}
const demoVisible = (l: TravelList, me: string | undefined) => l.visibility === 'public' || l.ownerId === me;

// ---------- Reading ----------

type ListRow = {
  id: string;
  owner_id: string;
  city_key: string | null;
  title: string;
  intro: string | null;
  ranked: boolean;
  visibility: ListVisibility;
  cover_url?: string | null;
  created_at: string;
  updated_at: string;
  list_items?: ItemRow[];
};
type ItemRow = {
  place_key: string;
  position: number;
  name: string;
  category: Category | null;
  subtype: string | null;
  location: string | null;
  photo_url: string | null;
  note: string | null;
};

const ITEMS = 'list_items(place_key, position, name, category, subtype, location, photo_url, note)';
/**
 * lists.cover_url comes with list-covers.sql. Until that has run, asking for it fails, so lists are read and
 * saved without it (and a picked cover is kept in this visit only).
 */
let hasCover = true;
const selectCols = () => `id, owner_id, city_key, title, intro, ranked, visibility, ${hasCover ? 'cover_url, ' : ''}created_at, updated_at, ${ITEMS}`;
const noCoverColumn = (e: { message: string } | null) => !!e && hasCover && /cover_url/.test(e.message) && !(hasCover = false);

function fromRow(r: ListRow): TravelList {
  return {
    id: r.id,
    ownerId: r.owner_id,
    cityKey: r.city_key ?? '',
    title: r.title,
    intro: r.intro ?? undefined,
    ranked: r.ranked,
    visibility: r.visibility,
    coverUrl: r.cover_url ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    items: [...(r.list_items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({
        placeKey: i.place_key,
        name: i.name,
        category: i.category ?? undefined,
        subtype: i.subtype ?? undefined,
        location: i.location ?? undefined,
        photoUrl: i.photo_url ?? undefined,
        note: i.note ?? undefined,
      })),
  };
}

async function fetchLists(filter: (q: ReturnType<typeof query>) => ReturnType<typeof query>): Promise<TravelList[]> {
  let { data, error } = await filter(query()).order('updated_at', { ascending: false }).limit(200);
  if (noCoverColumn(error)) ({ data, error } = await filter(query()).order('updated_at', { ascending: false }).limit(200));
  if (error) throw new Error(friendly(error.message));
  const lists = ((data ?? []) as unknown as ListRow[]).map(fromRow);
  void loadPeople([...new Set(lists.map((l) => l.ownerId))]).catch(() => undefined);
  return remember(lists);
}
const query = () => supabase!.from('lists').select(selectCols());

/** Public lists for a city, newest first (yours included, private ones too). */
export async function loadCityLists(cityKey: string, me?: string): Promise<TravelList[]> {
  if (!supabase) return [...cache.values()].filter((l) => l.cityKey === cityKey && demoVisible(l, me));
  return fetchLists((q) => q.eq('city_key', cityKey));
}

/** Someone's lists (only public ones unless they're yours). */
export async function loadUserLists(userId: string, me?: string): Promise<TravelList[]> {
  if (!supabase) return [...cache.values()].filter((l) => l.ownerId === userId && demoVisible(l, me));
  return fetchLists((q) => q.eq('owner_id', userId));
}

/** One list, or null when it doesn't exist or you can't see it. */
export async function loadList(id: string): Promise<TravelList | null> {
  if (!supabase) return cache.get(id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const lists = await fetchLists((q) => q.eq('id', id));
  return lists[0] ?? null;
}

/** Lists by id, in that order (the ones you can see). */
export async function loadListsById(ids: string[]): Promise<TravelList[]> {
  if (!ids.length) return [];
  if (!supabase) return ids.map((id) => cache.get(id)).filter((l): l is TravelList => !!l);
  const got = new Map((await fetchLists((q) => q.in('id', ids))).map((l) => [l.id, l]));
  return ids.map((id) => got.get(id)).filter((l): l is TravelList => !!l);
}

/** Every public list, newest first, a page at a time: Discover → Lists before discover-lists-days.sql is run. */
export async function loadPublicListsPage(offset: number, limit: number, cityKey?: string): Promise<{ lists: TravelList[]; total: number }> {
  if (!supabase) {
    const all = [...cache.values()].filter((l) => l.visibility === 'public' && l.items.length && (!cityKey || l.cityKey === cityKey));
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { lists: all.slice(offset, offset + limit), total: all.length };
  }
  const page = () => {
    let q = supabase!.from('lists').select(selectCols(), { count: 'exact' }).eq('visibility', 'public');
    if (cityKey) q = q.eq('city_key', cityKey);
    return q.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
  };
  let { data, error, count } = await page();
  if (noCoverColumn(error)) ({ data, error, count } = await page());
  if (error) throw new Error(friendly(error.message));
  const lists = ((data ?? []) as unknown as ListRow[]).map(fromRow);
  void loadPeople([...new Set(lists.map((l) => l.ownerId))]).catch(() => undefined);
  return { lists: remember(lists), total: count ?? lists.length };
}

/** Lists that include a place (public ones, and yours). */
export async function loadListsWithPlace(placeKey: string, me?: string): Promise<TravelList[]> {
  if (!supabase) return [...cache.values()].filter((l) => demoVisible(l, me) && l.items.some((i) => i.placeKey === placeKey));
  const { data, error } = await supabase.from('list_items').select('list_id').eq('place_key', placeKey).limit(100);
  if (error) throw new Error(friendly(error.message));
  const ids = [...new Set(((data ?? []) as { list_id: string }[]).map((r) => r.list_id))];
  if (!ids.length) return [];
  return fetchLists((q) => q.in('id', ids));
}

/** Lists from the cache that match, newest first: what the hooks below show. */
export const cachedLists = (match: (l: TravelList) => boolean) =>
  [...cache.values()].filter(match).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** Loads lists, then keeps showing the cached ones that match (so a save shows up at once). */
export function useLists(load: () => Promise<unknown>, key: string, match: (l: TravelList) => boolean) {
  useListsVersion();
  const [state, setState] = useState<{ key: string; error: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    load().then(
      () => live && setState({ key, error: null }),
      (e: Error) => live && setState({ key, error: e.message }),
    );
    return () => {
      live = false;
    };
    // `key` says when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { lists: cachedLists(match), loading: state?.key !== key, error: state?.key === key ? state.error : null };
}

// ---------- Writing ----------

const cleanItems = (items: ListItem[]) =>
  items.slice(0, MAX_LIST_ITEMS).map((i) => ({
    place_key: i.placeKey,
    name: i.name.slice(0, 160),
    category: i.category === 'stay' || i.category === 'activity' ? i.category : null,
    subtype: i.subtype?.slice(0, 40) ?? null,
    location: i.location?.slice(0, 120) ?? null,
    photo_url: i.photoUrl && i.photoUrl.length <= 1000 && !i.photoUrl.startsWith('data:') ? i.photoUrl : null,
    note: i.note?.trim().slice(0, 1000) || null,
  }));

/** A cover worth storing: a web link that fits the column (demo-mode uploads are data: URLs and stay in the browser). */
const cleanCover = (url: string | undefined) => (url && url.length <= 1000 && /^https:\/\//.test(url) ? url : null);
const COVER_NOT_SET_UP = 'Your list is saved, but its cover photo needs a database update first: run list-covers.sql in the Supabase SQL Editor.';

/** Writes a list's own row, with its cover when the column exists (list-covers.sql); says whether the cover was left out. */
async function writeRow<T>(write: (row: Record<string, unknown>) => PromiseLike<{ data: T | null; error: { message: string } | null }>, row: Record<string, unknown>, cover: string | null) {
  let res = await write(hasCover ? { ...row, cover_url: cover } : row);
  if (noCoverColumn(res.error)) res = await write(row);
  if (res.error) throw new Error(friendly(res.error.message));
  return { data: res.data, coverLost: !hasCover && !!cover };
}

function check(d: ListDraft) {
  if (!d.title.trim()) throw new Error('Give your list a title.');
  if (d.title.trim().length > 120) throw new Error('Keep the title under 120 characters.');
  if ((d.intro ?? '').length > 4000) throw new Error('Keep the intro under 4,000 characters.');
}

/** Creates a list and returns its id. */
export async function createList(ownerId: string, d: ListDraft): Promise<string> {
  check(d);
  const now = new Date().toISOString();
  if (!supabase) {
    const id = `l-${Math.random().toString(36).slice(2, 10)}`;
    remember([{ ...d, id, ownerId, title: d.title.trim(), intro: d.intro?.trim() || undefined, coverUrl: d.coverUrl || undefined, createdAt: now, updatedAt: now }]);
    return id;
  }
  const db = supabase;
  const { data } = await writeRow(
    (row) => db.from('lists').insert(row).select('id').single(),
    { owner_id: ownerId, city_key: d.cityKey || null, title: d.title.trim(), intro: d.intro?.trim() || null, ranked: d.ranked, visibility: d.visibility },
    cleanCover(d.coverUrl),
  );
  const id = (data as unknown as { id: string }).id;
  const saved = await supabase.rpc('save_list_items', { p_list: id, p_items: cleanItems(d.items) });
  if (saved.error) throw new Error(friendly(saved.error.message));
  await loadList(id);
  return id;
}

/** Saves a whole list: its title, intro, settings and places in order. */
export async function updateList(id: string, d: Omit<ListDraft, 'cityKey'>) {
  check({ ...d, cityKey: '' });
  const was = cache.get(id);
  if (!supabase) {
    if (was) remember([{ ...was, ...d, title: d.title.trim(), intro: d.intro?.trim() || undefined, coverUrl: d.coverUrl || undefined, updatedAt: new Date().toISOString() }]);
    return;
  }
  const db = supabase;
  const { coverLost } = await writeRow(
    (row) => db.from('lists').update(row).eq('id', id),
    { title: d.title.trim(), intro: d.intro?.trim() || null, ranked: d.ranked, visibility: d.visibility },
    cleanCover(d.coverUrl),
  );
  const saved = await supabase.rpc('save_list_items', { p_list: id, p_items: cleanItems(d.items) });
  if (saved.error) throw new Error(friendly(saved.error.message));
  await loadList(id);
  if (coverLost && cleanCover(d.coverUrl) !== cleanCover(was?.coverUrl)) throw new Error(COVER_NOT_SET_UP);
}

/** Adds one place to the end of a list (does nothing if it's already there). */
export async function addToList(id: string, item: ListItem) {
  const list = cache.get(id) ?? (await loadList(id));
  if (!list) throw new Error('That list is gone.');
  if (list.items.some((i) => i.placeKey === item.placeKey)) return;
  if (list.items.length >= MAX_LIST_ITEMS) throw new Error(`A list can hold up to ${MAX_LIST_ITEMS} places.`);
  await updateList(id, { ...list, items: [...list.items, item] });
}

export async function deleteList(id: string) {
  if (supabase) {
    const { error } = await supabase.from('lists').delete().eq('id', id);
    if (error) throw new Error(friendly(error.message));
  }
  cache.delete(id);
  changed();
}

export const listHref = (id: string) => `/lists/${id}` as const;

/** "Top 10 breakfast spots" is ranked; the count of places for a card. */
export const placesCount = (l: TravelList) => {
  const word = l.items.some(isWholeItem) ? 'item' : 'place';
  return `${l.items.length} ${l.items.length === 1 ? word : word + 's'}`;
};

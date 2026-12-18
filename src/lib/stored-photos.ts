import { Platform } from 'react-native';

import { apiBase } from './affiliate';

/**
 * Photos the server looked up once and stored (api/photos.ts, stored_photos): the browser never searches
 * Wikipedia or a stock library itself. Every card on a page asks in one batched request; answers are kept
 * in memory and in this browser for a week.
 *
 * kind: 'place' a real place (hotel, sight, restaurant: the admin photo tools' rules), 'item' a plan's title
 * and town (its own photo, else the town's), 'city' a city's own article (town = its country), 'name' a name on its own ("Kyoto", "Centurion Lounge New York").
 */
export type PhotoAsk = { id: string; kind: 'place' | 'item' | 'name' | 'city'; title: string; town?: string; category?: string; stock?: string };
export type StoredPhoto = { url: string; credit?: string; link?: string; alt: string; stock: boolean };

const CACHE = 'gmt-stored-photos-v1';
const WEEK = 7 * 864e5;
type Saved = { p: StoredPhoto | null; t: number };
const saved: Record<string, Saved> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    const all = JSON.parse(localStorage.getItem(CACHE) ?? '{}') as Record<string, Saved>;
    return Object.fromEntries(Object.entries(all).filter(([, v]) => Date.now() - v.t < WEEK));
  } catch {
    return {};
  }
})();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist() {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined' || saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      localStorage.setItem(CACHE, JSON.stringify(Object.fromEntries(Object.entries(saved).slice(-800))));
    } catch {
      // Storage full: kept in memory for this visit.
    }
  }, 500);
}

const jobs = new Map<string, Promise<StoredPhoto | null>>();
let batch: { asks: Map<string, PhotoAsk>; waiters: Map<string, (p: StoredPhoto | null | 'pending') => void> } | null = null;

function send(asks: PhotoAsk[]): Promise<{ photos: Record<string, StoredPhoto | null>; pending: string[] }> {
  return fetch(`${apiBase()}/api/photos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subjects: asks }) })
    .then((r) => (r.ok ? r.json() : { photos: {}, pending: asks.map((a) => a.id) }))
    .catch(() => ({ photos: {}, pending: asks.map((a) => a.id) }));
}

function ask(a: PhotoAsk): Promise<StoredPhoto | null | 'pending'> {
  if (!batch) {
    const b = { asks: new Map<string, PhotoAsk>(), waiters: new Map<string, (p: StoredPhoto | null | 'pending') => void>() };
    batch = b;
    setTimeout(async () => {
      batch = null;
      const list = [...b.asks.values()];
      for (let i = 0; i < list.length; i += 40) {
        const part = list.slice(i, i + 40);
        const { photos, pending } = await send(part);
        for (const x of part) b.waiters.get(x.id)?.(pending.includes(x.id) || !(x.id in photos) ? 'pending' : photos[x.id]);
      }
    }, 40);
  }
  return new Promise((resolve) => {
    batch!.asks.set(a.id, a);
    const before = batch!.waiters.get(a.id);
    batch!.waiters.set(a.id, (p) => {
      before?.(p);
      resolve(p);
    });
  });
}

/**
 * The stored photo for a subject (null when there's none). A subject the server hasn't finished looking up
 * is asked again a few seconds later, up to three times; still waiting then counts as none for this visit.
 */
export function storedPhoto(a: PhotoAsk): Promise<StoredPhoto | null> {
  const hit = saved[a.id];
  if (hit) return Promise.resolve(hit.p);
  let job = jobs.get(a.id);
  if (!job) {
    job = (async () => {
      for (let tries = 0; tries < 4; tries++) {
        if (tries) await new Promise((r) => setTimeout(r, 2500 * tries));
        const p = await ask(a);
        if (p !== 'pending') {
          saved[a.id] = { p, t: Date.now() };
          persist();
          return p;
        }
      }
      jobs.delete(a.id);
      return null;
    })();
    jobs.set(a.id, job);
  }
  return job;
}

/** The answer already known for a subject, without asking (undefined when not known yet). */
export const knownStoredPhoto = (id: string): StoredPhoto | null | undefined => saved[id]?.p;

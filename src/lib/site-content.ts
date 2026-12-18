/**
 * Site content that admins can change without a code change.
 *
 * The app's built-in content (lounges today; cards, deals and city picks later) stays in code as the
 * starting point. Admin changes live in the `site_content` table (site_content.sql): one row per edited
 * thing, holding only the fields that were changed, or a whole new thing when `added` is true.
 * Everyone reads it; only admins can write it (database functions check is_admin()).
 *
 * The edits are kept in the browser too, so a returning visitor sees them on the first paint, and are
 * refreshed from the database at startup. `useContentVersion` changes whenever they do. `usePageContentVersion`
 * changes only when content that plain functions read (lounges, places, areas...) does; the root layout remounts
 * the pages then, so every list picks the change up. Settings (kind 'setting', e.g. AI credits) are read through
 * hooks that re-render on their own, so they never remount a page: on a first visit the settings row arrived
 * after the page and the remount ran every load on it twice (speed audit, 2026-12-18).
 */
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';

import { allContentEdits, editsFromRows, setContentEdits, type AllContentEdits, type ContentEdits, type ContentKind } from './content-edits';

export { contentEdits, type ContentEdits, type ContentKind } from './content-edits';

const CACHE_KEY = 'gmt-site-content-v1';
const BUCKET = 'site-content';

setContentEdits(readCache());
const edits = () => allContentEdits();
let version = 0;
/** Bumped only for changes that need the pages remounted (everything but settings). */
let pageVersion = 0;
const listeners = new Set<() => void>();
const appliers: Partial<Record<ContentKind, (e: ContentEdits) => void>> = {};

function readCache(): AllContentEdits {
  try {
    if (typeof localStorage !== 'undefined') return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
  } catch {
    // Corrupt or unavailable storage: start from the built-in content.
  }
  return {};
}

/** The kinds whose edits differ between two snapshots. */
function changedKinds(a: AllContentEdits, b: AllContentEdits): ContentKind[] {
  const kinds = new Set([...Object.keys(a), ...Object.keys(b)] as ContentKind[]);
  return [...kinds].filter((k) => JSON.stringify(a[k] ?? {}) !== JSON.stringify(b[k] ?? {}));
}

function changed(next: AllContentEdits) {
  const prev = edits();
  const same = JSON.stringify(next) === JSON.stringify(prev);
  setContentEdits(next);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    // Storage full: the edits still apply for this visit.
  }
  if (same) return;
  for (const [kind, apply] of Object.entries(appliers)) apply(next[kind as ContentKind] ?? {});
  version++;
  if (changedKinds(prev, next).some((k) => k !== 'setting')) pageVersion++;
  listeners.forEach((l) => l());
}

/** Lets a content module (e.g. lounges.ts) re-apply edits to its lists. Runs once straight away. */
export function onContentEdits(kind: ContentKind, apply: (e: ContentEdits) => void) {
  appliers[kind] = apply;
  apply(edits()[kind] ?? {});
}

/**
 * Re-applies every kind's edits and remounts the pages. data-trust.ts calls it when the live list of
 * records taken down by the re-check (or a confirmed correction) arrives, so lists drop them at once.
 */
export function reapplyContent() {
  for (const [kind, apply] of Object.entries(appliers)) apply(edits()[kind as ContentKind] ?? {});
  version++;
  pageVersion++;
  listeners.forEach((l) => l());
}

/** Fetches the latest edits. Quietly keeps the cached ones if site_content.sql hasn't been run. */
export async function loadSiteContent() {
  if (!supabase) return;
  const { data, error } = await supabase.from('site_content').select('kind, key, data');
  if (error) return;
  changed(editsFromRows((data ?? []) as { kind: ContentKind; key: string; data: Record<string, unknown> }[]));
}

/** Saves an admin's change. `data` replaces the thing's earlier edits (pass every changed field). */
export async function saveContent(kind: ContentKind, key: string, data: Record<string, unknown>, label: string) {
  if (supabase) {
    const { error } = await supabase.rpc('admin_save_content', { p_kind: kind, p_key: key, p_data: data, p_label: label });
    if (error) throw new Error(/admin_save_content|site_content/.test(error.message) ? 'Run site-content.sql in Supabase first.' : error.message);
  }
  const now = edits();
  changed({ ...now, [kind]: { ...(now[kind] ?? {}), [key]: data } });
}

/** Removes an admin's changes, so the thing goes back to the built-in version (or away, if it was added). */
export async function resetContent(kind: ContentKind, key: string, label: string) {
  if (supabase) {
    const { error } = await supabase.rpc('admin_delete_content', { p_kind: kind, p_key: key, p_label: label });
    if (error) throw new Error(error.message);
  }
  const rest = { ...(edits()[kind] ?? {}) };
  delete rest[key];
  changed({ ...edits(), [kind]: rest });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Changes whenever the site content does. */
export const useContentVersion = () => useSyncExternalStore(subscribe, () => version, () => version);
/** Changes when content read by plain functions does (not settings): the root layout remounts the pages on it. */
export const usePageContentVersion = () => useSyncExternalStore(subscribe, () => pageVersion, () => pageVersion);

/**
 * Lets an admin pick a photo and uploads it to the public site-content bucket. Returns its URL, or null
 * if they cancelled. Without Supabase (demo mode) it returns a small data URL.
 */
export async function pickSitePhoto(folder: string): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.85 });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  let body: Blob = asset.file ?? (await (await fetch(asset.uri)).blob());
  if (Platform.OS === 'web') body = await shrink(body, supabase ? 1600 : 700);
  if (!supabase) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read that photo.'));
      reader.readAsDataURL(body);
    });
  }
  if (body.size > 10 * 1024 * 1024) throw new Error('That photo is over 10 MB. Try a smaller one.');
  const type = body.type || asset.mimeType || 'image/jpeg';
  const ext = type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: type, upsert: false });
  if (error) throw new Error(/bucket/i.test(error.message) ? 'Run site-content.sql in Supabase first.' : error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Resizes an image so its longest side is at most `max` pixels, as a JPEG. Web only. */
async function shrink(blob: Blob, max: number): Promise<Blob> {
  if (blob.type === 'image/gif' || typeof createImageBitmap !== 'function') return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return (await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))) ?? blob;
  } catch {
    return blob;
  }
}

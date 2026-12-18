import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { clipFileName } from './limits';
import { getState, selectCurrentUser } from './store';
import { watchChannel } from './live-channels';
import { liveOr } from './live';
import { supabase } from './supabase';

/**
 * Tickets and files on itinerary items (boarding passes, hotel confirmations, museum tickets), and
 * trip-wide files that belong to no item (insurance, rail passes, itineraries), shown together on the Files tab.
 *
 * They are private to the trip's planners (owner + co-planners), even on public trips. In Supabase mode
 * they live in the private `trip-attachments` bucket under <trip id>/<item id or 'trip'>/..., row-level security
 * on `item_attachments` and on the bucket checks can_edit_trip, and files are only ever shown through
 * short-lived signed links. Copies of a trip don't carry them over. Demo mode keeps them in memory only.
 */
export type Attachment = {
  id: string;
  tripId: string;
  /** The plan it's attached to, or null for a trip-wide file. */
  itemId: string | null;
  path: string;
  name: string;
  mimeType: string;
  size: number | null;
  /** Demo mode only: the file itself, as a data URL. */
  dataUrl?: string;
};

const BUCKET = 'trip-attachments';
const MAX_BYTES = 10 * 1024 * 1024;
const LINK_SECONDS = 60 * 60;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];

export const isPdf = (a: Pick<Attachment, 'mimeType'>) => a.mimeType === 'application/pdf';

// ---------- A small cache of each trip's attachments ----------

const byTrip = new Map<string, Attachment[]>();
const listeners = new Set<() => void>();
const EMPTY: Attachment[] = [];

function setTrip(tripId: string, list: Attachment[]) {
  byTrip.set(tripId, list);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

type Row = { id: string; trip_id: string; item_id: string | null; path: string; name: string; mime_type: string; size_bytes: number | null };
const toAttachment = (r: Row): Attachment => ({
  id: r.id,
  tripId: r.trip_id,
  itemId: r.item_id,
  path: r.path,
  name: r.name,
  mimeType: r.mime_type,
  size: r.size_bytes,
});

export async function loadAttachments(tripId: string) {
  if (!supabase) return;
  const { data, error } = await supabase
    .from('item_attachments')
    .select('id, trip_id, item_id, path, name, mime_type, size_bytes')
    .eq('trip_id', tripId)
    .order('created_at');
  // Before item-attachments.sql has been run the table doesn't exist yet: show nothing rather than an error.
  if (error) return;
  setTrip(tripId, (data as Row[]).map(toAttachment));
}

/**
 * A trip's attachments, for its planners only: pass enabled = false for everyone else and nothing is
 * fetched. Loads them once, then keeps them in sync with co-planners while the trip is open.
 */
export function useTripAttachments(tripId: string, enabled: boolean): Attachment[] {
  useEffect(() => {
    if (!enabled || !supabase) return;
    void loadAttachments(tripId);
    const reload = () => void loadAttachments(tripId);
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    return liveOr(
      `trip-planners:${tripId}`,
      (c) => c.table === 'item_attachments' && reload(),
      () =>
        watchChannel(`attachments:${tripId}`, (client) =>
          client
            .channel(`attachments:${tripId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'item_attachments', filter: `trip_id=eq.${tripId}` }, reload)
            // Delete events can't be filtered; reloading is cheap and row-level security still applies.
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'item_attachments' }, reload)
            .subscribe(),
        ),
    );
  }, [tripId, enabled]);
  const list = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? list : EMPTY;
}

// ---------- Viewing ----------

const links = new Map<string, { url: string; expires: number }>();

/** A link to open the file. In Supabase mode it's a signed link that stops working after an hour. */
export async function attachmentUrl(a: Attachment): Promise<string> {
  if (a.dataUrl) return a.dataUrl;
  if (!supabase) throw new Error('This file is no longer available.');
  const cached = links.get(a.path);
  if (cached && cached.expires > Date.now() + 5 * 60 * 1000) return cached.url;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(a.path, LINK_SECONDS);
  if (error || !data) throw new Error(error?.message ?? 'Could not open that file.');
  links.set(a.path, { url: data.signedUrl, expires: Date.now() + LINK_SECONDS * 1000 });
  return data.signedUrl;
}

/** The signed link for a file, once it's ready (null while it loads or if it can't be opened). */
export function useAttachmentUrl(a: Attachment | undefined): string | null {
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!a) return;
    let live = true;
    attachmentUrl(a)
      .then((url) => live && setLoaded({ path: a.path, url }))
      .catch(() => live && setLoaded({ path: a.path, url: null }));
    return () => {
      live = false;
    };
  }, [a]);
  return a && loaded?.path === a.path ? loaded.url : null;
}

// ---------- Adding and removing ----------

/**
 * Lets a planner pick one or more PDFs or photos and attaches them to an item (or to the trip itself
 * when itemId is null). Returns how many were added (0 if they cancelled).
 */
export async function pickAndAttach(tripId: string, itemId: string | null): Promise<number> {
  return attachFiles(tripId, itemId, await pickFiles());
}

/** Like pickAndAttach, but returns the files that were added (the Files tab reads them with AI when asked). */
export async function pickAndUpload(tripId: string, itemId: string | null): Promise<Attachment[]> {
  return uploadFiles(tripId, itemId, await pickFiles());
}

/** A ticket or file picked but not uploaded yet (the add form holds these until Save). */
export type PickedFile = DocumentPicker.DocumentPickerAsset;

/** Lets someone pick PDFs and photos. Nothing is uploaded; an empty list if they cancel. */
export async function pickFiles(): Promise<PickedFile[]> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], multiple: true, copyToCacheDirectory: true });
  return result.canceled ? [] : (result.assets ?? []);
}

/** Uploads picked files onto an item, or onto the trip itself when itemId is null. Returns how many were added. */
export async function attachFiles(tripId: string, itemId: string | null, files: PickedFile[]): Promise<number> {
  return (await uploadFiles(tripId, itemId, files)).length;
}

async function uploadFiles(tripId: string, itemId: string | null, files: PickedFile[]): Promise<Attachment[]> {
  if (!files.length) return [];
  const result = { assets: files };
  const user = selectCurrentUser(getState());
  if (supabase && !user) throw new Error('Sign in first.');

  const added: Attachment[] = [];
  for (const asset of result.assets) {
    const body: Blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    const type = (asset.mimeType || body.type || guessType(asset.name)).toLowerCase();
    if (!TYPES.includes(type)) throw new Error(`${asset.name} isn't a PDF or photo.`);
    if (body.size > MAX_BYTES) throw new Error(`${asset.name} is over 10 MB. Try a smaller file.`);
    const ext = extension(asset.name, type);
    const path = `${tripId}/${itemId ?? 'trip'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const name = clipFileName(asset.name || `${itemId ? 'Ticket' : 'File'}.${ext}`);

    if (!supabase) {
      added.push({ id: path, tripId, itemId, path, name, mimeType: type, size: body.size, dataUrl: await blobToDataUrl(body) });
      continue;
    }
    const up = await supabase.storage.from(BUCKET).upload(path, body, { contentType: type, upsert: false });
    if (up.error) throw new Error(friendly(up.error.message));
    const { data, error } = await supabase
      .from('item_attachments')
      .insert({ trip_id: tripId, item_id: itemId, path, name, mime_type: type, size_bytes: body.size })
      .select('id, trip_id, item_id, path, name, mime_type, size_bytes')
      .single();
    if (error) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw new Error(itemId ? friendly(error.message) : friendlyTripFile(error.message));
    }
    added.push(toAttachment(data as Row));
  }
  setTrip(tripId, [...(byTrip.get(tripId) ?? []), ...added]);
  return added;
}

export async function removeAttachment(a: Attachment) {
  if (supabase) {
    const { error } = await supabase.from('item_attachments').delete().eq('id', a.id);
    if (error) throw new Error(error.message);
    await supabase.storage.from(BUCKET).remove([a.path]);
  }
  links.delete(a.path);
  setTrip(a.tripId, (byTrip.get(a.tripId) ?? []).filter((x) => x.id !== a.id));
}

/**
 * Deletes the stored files of an item (or of a whole trip) before the item or trip itself is deleted.
 * Their rows go with the item or trip. Best effort: never stops the delete.
 */
export async function removeAttachmentFiles(tripId: string, itemId?: string) {
  if (!supabase) {
    setTrip(tripId, itemId ? (byTrip.get(tripId) ?? []).filter((a) => a.itemId !== itemId) : []);
    return;
  }
  try {
    let query = supabase.from('item_attachments').select('path').eq('trip_id', tripId);
    if (itemId) query = query.eq('item_id', itemId);
    const { data } = await query;
    const paths = (data ?? []).map((r: { path: string }) => r.path);
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    // ignore: the files are private either way
  }
}

// ---------- Helpers ----------

function friendlyTripFile(message: string): string {
  // Before trip-files.sql, every file had to belong to a plan.
  if (/item_id.*not-null|null value in column .item_id|row-level security/i.test(message))
    return 'Trip files need one more database step: run trip-files.sql in Supabase.';
  return friendly(message);
}

function friendly(message: string): string {
  if (message.startsWith('STORAGE_LIMIT: ')) return message.replace('STORAGE_LIMIT: ', '');
  if (/row-level security|not authorized|unauthorized/i.test(message)) return 'Only people planning this trip can add tickets.';
  if (/permission denied/i.test(message)) return 'Tickets need one more database step: run item-attachments-fix.sql in Supabase.';
  if (/bucket not found|relation .*item_attachments.* does not exist|could not find the table/i.test(message))
    return 'Tickets aren’t set up yet. Run item-attachments.sql in Supabase.';
  return message;
}

function guessType(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext && ['png', 'webp', 'gif', 'heic', 'heif'].includes(ext)) return `image/${ext}`;
  return '';
}

function extension(name: string, type: string): string {
  const fromName = name.split('.').pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName) && fromName !== name.toLowerCase()) return fromName;
  return type === 'application/pdf' ? 'pdf' : (type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'bin');
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(blob);
  });
}

import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';

/** Longest album link we keep (the database checks the same number: trip-albums.sql). */
export const ALBUM_URL_LIMIT = 500;

export type AlbumKind = 'google' | 'icloud' | 'dropbox' | 'other';

/** Turns what someone pasted into a clean https link, or says what's wrong. */
export function parseAlbumUrl(input: string): { url: string } | { error: string } {
  let raw = input.trim();
  if (!raw) return { error: 'Paste the album link first.' };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { error: 'That doesn’t look like a link.' };
  }
  if (u.protocol !== 'https:') return { error: 'Album links need to start with https://' };
  if (!u.hostname.includes('.')) return { error: 'That doesn’t look like a link.' };
  const url = u.toString();
  if (url.length > ALBUM_URL_LIMIT) return { error: 'That link is too long.' };
  return { url };
}

/** Which service a link is from, for a friendly label. */
export function albumKind(url: string): AlbumKind {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {}
  if (host === 'photos.app.goo.gl' || host === 'photos.google.com' || host.endsWith('.photos.google.com') || host === 'goo.gl') return 'google';
  if (host === 'icloud.com' || host.endsWith('.icloud.com')) return 'icloud';
  if (host.endsWith('dropbox.com')) return 'dropbox';
  return 'other';
}

export const ALBUM_LABEL: Record<AlbumKind, string> = {
  google: 'Google Photos album',
  icloud: 'iCloud shared album',
  dropbox: 'Dropbox folder',
  other: 'Photo album',
};

/** The trip's album link, for people on the trip only (enabled = false for anyone else). */
export function useTripAlbum(tripId: string, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [missingTable, setMissingTable] = useState(false);

  useEffect(() => {
    if (!enabled || !supabase) return;
    let live = true;
    supabase
      .from('trip_albums')
      .select('url')
      .eq('trip_id', tripId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) return setMissingTable(true);
        setUrl((data as { url: string } | null)?.url ?? null);
      });
    return () => {
      live = false;
    };
  }, [tripId, enabled]);

  const save = useCallback(
    async (input: string) => {
      const parsed = parseAlbumUrl(input);
      if ('error' in parsed) throw new Error(parsed.error);
      if (!supabase) return setUrl(parsed.url); // demo mode: kept on this page only
      const { error } = await supabase.from('trip_albums').upsert({ trip_id: tripId, url: parsed.url, updated_at: new Date().toISOString() });
      if (error) throw new Error(/trip_albums|schema cache/.test(error.message) ? 'Albums need a database update first: run trip-albums.sql.' : error.message);
      setUrl(parsed.url);
    },
    [tripId],
  );
  const remove = useCallback(async () => {
    if (!supabase) return setUrl(null);
    const { error } = await supabase.from('trip_albums').delete().eq('trip_id', tripId);
    if (error) throw new Error(error.message);
    setUrl(null);
  }, [tripId]);

  return enabled ? { url, missingTable, save, remove } : { url: null, missingTable: false, save, remove };
}

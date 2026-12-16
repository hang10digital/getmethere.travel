import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';

/** Longest item the database accepts (group-trip-tools.sql checks the same number). */
export const PACKING_LIMIT = 80;
export type PackingItem = { id: string; ownerId: string | null; title: string; packed: boolean };

const NEEDS_SQL = 'The packing list needs a database update first: run group-trip-tools.sql.';
const fail = (message: string) => new Error(/trip_packing|schema cache/.test(message) ? NEEDS_SQL : message);

/** Everyone's packing lists on a trip. ownerId null is the shared list. You change only your own and the shared one. */
export function useTripPacking(tripId: string, me: string | undefined, enabled: boolean) {
  const [items, setItems] = useState<PackingItem[]>([]);
  const [missing, setMissing] = useState(false);

  const fetchItems = useCallback(async (): Promise<PackingItem[] | 'missing' | null> => {
    if (!supabase || !enabled) return null;
    const { data, error } = await supabase.from('trip_packing').select('id, owner_id, title, packed').eq('trip_id', tripId).order('created_at').limit(1000);
    if (error) return 'missing';
    return (data ?? []).map((r) => ({ id: r.id as string, ownerId: (r.owner_id as string | null) ?? null, title: r.title as string, packed: !!r.packed }));
  }, [tripId, enabled]);
  const load = useCallback(async () => {
    const got = await fetchItems();
    if (got === 'missing') setMissing(true);
    else if (got) setItems(got);
  }, [fetchItems]);
  useEffect(() => {
    let live = true;
    void fetchItems().then((got) => {
      if (!live) return;
      if (got === 'missing') setMissing(true);
      else if (got) setItems(got);
    });
    return () => {
      live = false;
    };
  }, [fetchItems]);

  const add = useCallback(
    async (titles: string[], ownerId: string | null) => {
      const clean = [...new Set(titles.map((t) => t.trim().slice(0, PACKING_LIMIT)).filter(Boolean))];
      if (!clean.length || !me) return;
      if (!supabase) {
        setItems((all) => [...all, ...clean.map((title) => ({ id: `local-${Math.random().toString(36).slice(2)}`, ownerId, title, packed: false }))]);
        return;
      }
      const { error } = await supabase.from('trip_packing').insert(clean.map((title) => ({ trip_id: tripId, owner_id: ownerId, title, created_by: me })));
      if (error) throw fail(error.message);
      await load();
    },
    [tripId, me, load],
  );
  const toggle = useCallback(
    async (id: string) => {
      const item = items.find((i) => i.id === id);
      if (!item) return;
      setItems((all) => all.map((i) => (i.id === id ? { ...i, packed: !i.packed } : i)));
      if (!supabase) return;
      const { error } = await supabase.from('trip_packing').update({ packed: !item.packed }).eq('id', id);
      if (error) {
        void load();
        throw fail(error.message);
      }
    },
    [items, load],
  );
  const remove = useCallback(
    async (id: string) => {
      setItems((all) => all.filter((i) => i.id !== id));
      if (!supabase) return;
      const { error } = await supabase.from('trip_packing').delete().eq('id', id);
      if (error) {
        void load();
        throw fail(error.message);
      }
    },
    [load],
  );

  return { items, missing, add, toggle, remove };
}

export type PackingIdeas = { weather: string; items: { title: string; shared: boolean }[]; used?: number };

export class PackingError extends Error {
  constructor(
    message: string,
    readonly noCredits = false,
  ) {
    super(message);
  }
}

/** Weather-aware ideas for the trip (costs Travel credits). Throws PackingError with a message to show. */
export async function suggestPacking(tripId: string, have: string[]): Promise<PackingIdeas> {
  if (!supabase) throw new PackingError('Packing ideas need the live site.');
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/packing-suggest', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ tripId, have }),
    });
  } catch {
    throw new PackingError('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<PackingIdeas> & { error?: string; reason?: string };
  if (!res.ok || !body.items) throw new PackingError(body.error ?? 'Something went wrong getting ideas.', body.reason === 'credits' || res.status === 402);
  return { weather: body.weather ?? '', items: body.items, used: body.used };
}

/** The basics most trips need, offered on an empty list (no AI, no cost). */
export const STARTER_ITEMS = ['Phone charger', 'Toothbrush and toothpaste', 'Medications', 'Underwear and socks', 'Sunglasses', 'Reusable water bottle', 'Travel adapter', 'Headphones'];

/// <reference types="node" />
/**
 * Shared by api/pick-page.ts and api/pick-card.ts: a "Help us pick" poll (share-polls.sql) as a signed-out
 * visitor sees it, through the share_poll function with the publishable key. Only the question, the options
 * and the counts: never the rest of the trip.
 */
import { supabaseConfig } from './_profile';

export type PublicPoll = {
  id: string;
  question: string;
  options: { key: string; title: string; sub?: string; photo?: string }[];
  counts: Record<string, number>;
  total: number;
  asked_by?: string | null;
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function publicPoll(id: string): Promise<PublicPoll | null> {
  const c = supabaseConfig();
  if (!c || !UUID.test(id)) return null;
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/share_poll`, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id }),
    });
    if (!res.ok) return null;
    const p = (await res.json()) as PublicPoll | null;
    return p?.id ? p : null;
  } catch {
    return null;
  }
}

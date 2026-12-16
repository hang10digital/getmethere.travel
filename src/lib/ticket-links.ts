/**
 * Ticket pages the daily matcher found for catalog things to do (api/tiqets-match.ts → place_tickets).
 *
 * Loaded once at startup (a few bytes per match) and kept in the browser, so place pages, cards and trip plans
 * can look a place up straight away, like admin edits in site-content.ts. Hand-checked tickets
 * (ticket-catalog.ts) and an admin's ✎ Tickets still win: see placeTickets() in place-booking.ts.
 */
import { useSyncExternalStore } from 'react';

import { supabase } from './supabase';

const CACHE_KEY = 'gmt-ticket-links-v1';

/** Place key ("new york/empire-state-building") → [Tiqets venue path, its name on Tiqets]. */
type Links = Record<string, [string, string]>;

let links: Links = readCache();
let version = 0;
const listeners = new Set<() => void>();

function readCache(): Links {
  try {
    if (typeof localStorage !== 'undefined') return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
  } catch {
    // Unavailable storage: the links load from the database instead.
  }
  return {};
}

/** The Tiqets venue page the matcher found for a place, if any. */
export function autoTickets(placeKey: string): { url: string; title: string } | undefined {
  const hit = links[placeKey];
  return hit ? { url: `https://www.tiqets.com/en/${hit[0]}/`, title: hit[1] } : undefined;
}

/** Fetches the matches. Quietly keeps the cached ones if place-tickets.sql hasn't been run. */
export async function loadTicketLinks() {
  if (!supabase) return;
  const next: Links = {};
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await supabase.from('place_tickets').select('city_key, slug, path, title').not('path', 'is', null).range(from, from + 999);
    if (error) return;
    for (const r of (data ?? []) as { city_key: string; slug: string; path: string; title: string | null }[]) {
      next[`${r.city_key}/${r.slug}`] = [r.path, r.title ?? ''];
    }
    if ((data ?? []).length < 1000) break;
  }
  if (JSON.stringify(next) === JSON.stringify(links)) return;
  links = next;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CACHE_KEY, JSON.stringify(links));
  } catch {
    // Storage full: the links still apply for this visit.
  }
  version++;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Changes when new matches arrive (the root layout remounts pages then, as for site content). */
export const useTicketLinksVersion = () => useSyncExternalStore(subscribe, () => version, () => version);

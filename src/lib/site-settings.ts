/**
 * Switches the whole site reads at start-up, set in Admin → Status (site_switches, see site-switches-tracking.sql).
 * Each has a default in code (pro-flag.ts), so the site behaves exactly as before until an admin changes
 * one or when the table isn't there yet. The last values are kept in localStorage so a reload doesn't flash
 * the defaults first.
 */
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { CLIENTS_ON_TRIPS, PRO_VISIBLE } from './pro-flag';
import type { TrackingCodes } from './tracking';
import { supabase } from './supabase';

export type SiteBanner = {
  text: string;
  /** A page here (/pricing) or https://… */
  href?: string;
  linkLabel?: string;
  tone?: 'info' | 'warning';
  /** ISO date; the banner stops showing after this day. */
  until?: string;
};

/** Admin → Tracking: analytics and ad tags, loaded on the website only (fields in src/lib/tracking.ts). */
export type SiteTracking = TrackingCodes;

export type SiteSettings = {
  pro_visible: boolean;
  clients_on_trips: boolean;
  banner: SiteBanner | null;
  /** Launch list items an admin ticked by hand: id → ISO time. */
  launch_ticks: Record<string, string>;
  tracking: SiteTracking | null;
};

export const SITE_DEFAULTS: SiteSettings = { pro_visible: PRO_VISIBLE, clients_on_trips: CLIENTS_ON_TRIPS, banner: null, launch_ticks: {}, tracking: null };

const CACHE_KEY = 'site-settings-v1';
let state: SiteSettings = readCache();
let loaded = false;
const listeners = new Set<() => void>();

function readCache(): SiteSettings {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return SITE_DEFAULTS;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? { ...SITE_DEFAULTS, ...(JSON.parse(raw) as Partial<SiteSettings>) } : SITE_DEFAULTS;
  } catch {
    return SITE_DEFAULTS;
  }
}

function set(next: SiteSettings) {
  state = next;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch {
      // Private mode: fine without the cache.
    }
  }
  listeners.forEach((l) => l());
}

/** Reads the switches once per visit (again with force, e.g. after an admin changes one). */
export async function loadSiteSettings(force = false): Promise<SiteSettings> {
  if (!supabase || (loaded && !force)) return state;
  loaded = true;
  const { data, error } = await supabase.from('site_switches').select('key,value');
  if (error) return state; // site-switches-tracking.sql not run yet: keep the defaults
  const next: SiteSettings = { ...SITE_DEFAULTS };
  for (const row of (data ?? []) as { key: keyof SiteSettings; value: unknown }[]) {
    if (row.key in SITE_DEFAULTS) (next as Record<string, unknown>)[row.key] = row.value;
  }
  set(next);
  return next;
}

export const siteSettings = () => state;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** One switch, kept live: components re-render when the settings arrive or an admin changes them. */
export function useSiteSetting<K extends keyof SiteSettings>(key: K): SiteSettings[K] {
  return useSyncExternalStore(subscribe, () => state[key], () => SITE_DEFAULTS[key]);
}

/** Professional plan, /pro and /planners shown to everyone (default PRO_VISIBLE). */
export const useProVisible = () => useSiteSetting('pro_visible') === true;
/** Clients tab on trip pages (default CLIENTS_ON_TRIPS). */
export const useClientsOnTrips = () => useSiteSetting('clients_on_trips') === true;

/** The banner, when there is one and its last day hasn't passed. */
export function useSiteBanner(): SiteBanner | null {
  const b = useSiteSetting('banner');
  if (!b || !b.text?.trim()) return null;
  if (b.until && b.until < new Date().toISOString().slice(0, 10)) return null;
  return b;
}

/** Admin: change one switch for everyone (null = back to the code default). */
export async function setSiteSetting<K extends keyof SiteSettings>(key: K, value: SiteSettings[K] | null): Promise<void> {
  if (!supabase) throw new Error('Not connected.');
  const { error } = await supabase.rpc('admin_set_setting', { p_key: key, p_value: value });
  if (error) throw new Error(/admin_set_setting|schema cache|does not exist/.test(error.message) ? 'Run site-switches-tracking.sql in the Supabase SQL Editor first.' : error.message);
  set({ ...state, [key]: value ?? SITE_DEFAULTS[key] });
}

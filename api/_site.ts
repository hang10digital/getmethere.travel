/// <reference types="node" />
/**
 * Site switches set in Admin → Status (site_settings in admin-tools.sql), for server functions.
 * Falls back to the code defaults in src/lib/pro-flag.ts when the table isn't there or can't be read.
 * Cached for a minute per server instance.
 */
import { CLIENTS_ON_TRIPS, PRO_VISIBLE } from '../src/lib/pro-flag';
import { supabaseConfig } from './_profile';

const DEFAULTS: Record<string, unknown> = { pro_visible: PRO_VISIBLE, clients_on_trips: CLIENTS_ON_TRIPS };
let cache: { at: number; values: Record<string, unknown> } | null = null;

async function settings(): Promise<Record<string, unknown>> {
  if (cache && Date.now() - cache.at < 60_000) return cache.values;
  const values: Record<string, unknown> = { ...DEFAULTS };
  const c = supabaseConfig();
  if (c) {
    try {
      const res = await fetch(`${c.url}/rest/v1/site_settings?select=key,value`, { headers: { apikey: c.key, authorization: `Bearer ${c.key}` } });
      if (res.ok) for (const r of (await res.json()) as { key: string; value: unknown }[]) values[r.key] = r.value;
    } catch {
      // Keep the defaults.
    }
  }
  cache = { at: Date.now(), values };
  return values;
}

/** A yes/no switch: pro_visible, clients_on_trips. */
export async function siteFlag(key: 'pro_visible' | 'clients_on_trips'): Promise<boolean> {
  return (await settings())[key] === true;
}

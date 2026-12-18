/**
 * Places an admin (or the closed-place check) hid from the site: site_content rows of kind 'place' with
 * data.hidden true, keyed "<city_key>/<slug>". Server pages (sitemap, crawler HTML, Ask AI) leave them out,
 * the same rule the app and the catalog RPCs use. The list is small, so one read per warm instance a minute.
 */
import { supabaseConfig } from './_profile';

let cache: { at: number; keys: Set<string> } | null = null;

export async function hiddenPlaceKeys(): Promise<Set<string>> {
  if (cache && Date.now() - cache.at < 60_000) return cache.keys;
  const c = supabaseConfig();
  const keys = new Set<string>();
  if (!c) return keys;
  try {
    // data.hidden is true (the app) or "true" (the closed-place check): ->> reads both as the text "true".
    const res = await fetch(`${c.url}/rest/v1/site_content?select=key&kind=eq.place&data->>hidden=eq.true&limit=50000`, {
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}` },
    });
    if (!res.ok) return cache?.keys ?? keys;
    for (const r of (await res.json()) as { key: string }[]) keys.add(r.key);
  } catch {
    return cache?.keys ?? keys;
  }
  cache = { at: Date.now(), keys };
  return keys;
}

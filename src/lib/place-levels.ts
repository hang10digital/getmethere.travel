/**
 * Levels for the kinds that live in the database (cities and places), for Admin → Data health. The bundled
 * kinds are in content-levels.ts. Places are all Listed today (facts from Wikidata / Google, no write-up yet);
 * each one aims for its own size (placeSize: Short, Regular or Full), shown as the "aiming for" counts.
 */
import { cityLevel, cityPath, group, placeSize, zeroLevels, type LevelGroup, type LevelItem } from './content-levels';
import { placeGuide, placeGuideConfidence } from './place-guides';
import { supabase } from './supabase';

type PlaceRow = { city_key: string; slug: string; name: string; category: string | null; subtype: string | null; fame: number | null; wikidata_id: string | null };

async function cityGroup(): Promise<LevelGroup | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('list_cities', { p_limit: 200, p_sort: 'popular' });
  if (error || !data?.length) return null;
  const rows = data as { city_key: string; name: string; trips: number; things: number; total: number }[];
  const total = Number(rows[0].total);
  const items: LevelItem[] = rows.map((c) => ({
    key: c.city_key,
    label: c.name,
    path: cityPath(c.city_key),
    level: cityLevel(c.city_key),
    why: `${c.trips} trips · ${c.things} things to do`,
  }));
  const g = group('city', 'Cities', items, (i) => -items.indexOf(i));
  // Only the busiest 200 were loaded: every other city page is listed.
  const full = items.filter((i) => i.level === 'full').length;
  return { ...g, total, counts: { ...zeroLevels(), full, listed: total - full } };
}

async function placeGroup(): Promise<LevelGroup | null> {
  if (!supabase) return null;
  const head = await supabase.from('places').select('slug', { count: 'exact', head: true });
  if (head.error || head.count == null) return null;
  const total = head.count;
  // Only better-known places and museums can aim above Short, so those are the ones to load.
  const rows: PlaceRow[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase
      .from('places')
      .select('city_key, slug, name, category, subtype, fame, wikidata_id')
      .or('fame.gte.8,subtype.eq.museum')
      .order('fame', { ascending: false, nullsFirst: false })
      .range(from, from + 999);
    if (error) return null;
    rows.push(...((data ?? []) as PlaceRow[]));
    if ((data ?? []).length < 1000) break;
  }
  const aim = { ...zeroLevels() };
  const done = { ...zeroLevels() };
  const wrote = new Set<string>();
  const items: LevelItem[] = [];
  for (const p of rows) {
    const size = placeSize(p);
    aim[size] += 1;
    // A written guide counts at its size once it is verified (place-guides.ts); one guide per Wikidata id.
    const guide = placeGuide(p.wikidata_id);
    const written = guide && placeGuideConfidence(guide) === 'verified' && !wrote.has(guide.q) ? guide.size : null;
    if (written) {
      wrote.add(guide!.q);
      done[written] += 1;
    }
    if (size !== 'short' || written) {
      items.push({
        key: `${p.city_key}/${p.slug}`,
        label: p.name,
        path: `${cityPath(p.city_key)}/${p.slug}`,
        level: written ?? 'listed',
        why: `aims for ${size === 'full' ? 'Full' : 'Regular'} · in ${p.fame ?? 0} Wikipedias`,
      });
    }
  }
  aim.short = total - aim.regular - aim.full;
  // Biggest aim first, then the best known.
  const fame = new Map(rows.map((r) => [`${r.city_key}/${r.slug}`, r.fame ?? 0]));
  const rank = (i: LevelItem) => (i.why?.includes('Full') ? 1e6 : 0) + (fame.get(i.key) ?? 0);
  const g = group('place', 'Places', items, rank);
  return { ...g, total, counts: { ...done, listed: total - done.short - done.regular - done.full }, aim: { short: aim.short, regular: aim.regular, full: aim.full } };
}

/** Cities and places, loaded for the admin page. Missing groups (no access, no network) are left out. */
export async function loadDbLevels(): Promise<LevelGroup[]> {
  const out = await Promise.all([cityGroup().catch(() => null), placeGroup().catch(() => null)]);
  return out.filter((g): g is LevelGroup => !!g);
}

/** Places with a photo of that very place saved (Wikipedia, Commons, Google or a traveller's), not a stock picture. */
export async function loadPlacePhotoCount(): Promise<number | null> {
  if (!supabase) return null;
  const { count, error } = await supabase.from('places').select('slug', { count: 'exact', head: true }).not('photo_url', 'is', null);
  return error ? null : count;
}

/**
 * Levels for the kinds that live in the database (cities and places), for Admin → Data health. The bundled
 * kinds are in content-levels.ts. Places are all Listed today (facts from Wikidata / Google, no write-up yet);
 * each one aims for its own size (placeSize: Short, Regular or Full), shown as the "aiming for" counts.
 */
import { cityLevel, cityPath, group, placeSize, zeroLevels, type Level, type LevelGroup, type LevelItem } from './content-levels';
import { placeTickets } from './place-booking';
import { placeGuide, placeGuideConfidence } from './place-guides';
import { supabase } from './supabase';
import { loadTicketLinks } from './ticket-links';

type PlaceRow = {
  city_key: string;
  slug: string;
  name: string;
  category: string | null;
  subtype: string | null;
  fame: number | null;
  wikidata_id: string | null;
  photo_url: string | null;
};

/** One side of the places split: how many, how many written up, with their own photo, with tickets. */
export type PlaceSide = { total: number; written: number; photo: number | null; tickets: number | null; aim?: Partial<Record<Level, number>> };
/** Big sights (landmarks, museums, parks: places that aim for a Regular or Full guide) vs local places. */
export type PlaceSplit = { big: PlaceSide; local: PlaceSide };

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

type PlaceLoad = { total: number; rows: PlaceRow[] };
let placeLoad: Promise<PlaceLoad | null> | null = null;

/** Every place that can aim above Short (better-known places and museums), loaded once per page visit. */
function loadPlaceRows(): Promise<PlaceLoad | null> {
  placeLoad ??= (async () => {
    if (!supabase) return null;
    const head = await supabase.from('places').select('slug', { count: 'exact', head: true });
    if (head.error || head.count == null) return null;
    const rows: PlaceRow[] = [];
    for (let from = 0; from < 50000; from += 1000) {
      const { data, error } = await supabase
        .from('places')
        .select('city_key, slug, name, category, subtype, fame, wikidata_id, photo_url')
        .or('fame.gte.8,subtype.eq.museum')
        .order('fame', { ascending: false, nullsFirst: false })
        .order('slug')
        .range(from, from + 999);
      if (error) return null;
      rows.push(...((data ?? []) as PlaceRow[]));
      if ((data ?? []).length < 1000) break;
    }
    return { total: head.count, rows };
  })().catch(() => null);
  return placeLoad.then((r) => {
    if (!r) placeLoad = null;
    return r;
  });
}

/** A written guide counts at its size once it is verified (place-guides.ts); one guide per Wikidata id. */
function writtenSizes(rows: PlaceRow[]): Map<string, Level> {
  const out = new Map<string, Level>();
  const wrote = new Set<string>();
  for (const p of rows) {
    const guide = placeGuide(p.wikidata_id);
    if (guide && placeGuideConfidence(guide) === 'verified' && !wrote.has(guide.q)) {
      wrote.add(guide.q);
      out.set(`${p.city_key}/${p.slug}`, guide.size);
    }
  }
  return out;
}

async function placeGroup(): Promise<LevelGroup | null> {
  const got = await loadPlaceRows();
  if (!got) return null;
  const { total, rows } = got;
  const aim = { ...zeroLevels() };
  const done = { ...zeroLevels() };
  const written = writtenSizes(rows);
  const items: LevelItem[] = [];
  for (const p of rows) {
    const size = placeSize(p);
    aim[size] += 1;
    const key = `${p.city_key}/${p.slug}`;
    const w = written.get(key) ?? null;
    if (w) done[w] += 1;
    if (size !== 'short' || w) {
      items.push({
        key,
        label: p.name,
        path: `${cityPath(p.city_key)}/${p.slug}`,
        level: w ?? 'listed',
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

/**
 * Places split in two for Admin → Data health: big sights (aim for a Regular or Full guide: landmarks,
 * museums, parks, icons) and local places (restaurants, cafés, bars, stays, small sights: aim for Short).
 */
export async function loadPlaceSplit(): Promise<PlaceSplit | null> {
  const [got, allPhotos] = await Promise.all([loadPlaceRows(), loadPlacePhotoCount(), loadTicketLinks().catch(() => undefined)]);
  if (!got) return null;
  const big = got.rows.filter((p) => placeSize(p) !== 'short');
  const written = writtenSizes(big);
  const aim: Partial<Record<Level, number>> = { regular: 0, full: 0 };
  let photo = 0;
  let tickets = 0;
  for (const p of big) {
    aim[placeSize(p)] = (aim[placeSize(p)] ?? 0) + 1;
    if (p.photo_url) photo += 1;
    if (placeTickets({ placeKey: `${p.city_key}/${p.slug}` })) tickets += 1;
  }
  return {
    big: { total: big.length, written: written.size, photo, tickets, aim },
    local: { total: got.total - big.length, written: 0, photo: allPhotos == null ? null : allPhotos - photo, tickets: null },
  };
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

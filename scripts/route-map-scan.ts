/**
 * One-off / on-demand scan: every Explore route, placed the old way (biggest town by that name) and the new way
 * (city-pick.ts, as api/map-check.ts does), listing routes whose map changes or still has a stop far off the line.
 * Reads routes through the public list_routes RPC (anon key from .env). Run: npx tsx scripts/route-map-scan.ts
 */
import { readFileSync } from 'node:fs';

import { checkRoute } from '../api/map-check';
import { isDetour, openMeteoHits, wikidataHits, type CityHit } from '../src/lib/city-pick';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const url = env.EXPO_PUBLIC_SUPABASE_URL;
const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const init: RequestInit = { headers: { 'user-agent': 'GetmethereTravel/1.0 (https://getmethere.travel)' } };

type Row = { route_key: string; slug: string; names: string[]; countries: string[]; modes: string[] };

async function routes(): Promise<Row[]> {
  const out: Row[] = [];
  for (const stops of [[2], [3, 4, 5, 6, 7, 8, 9, 10]]) {
    for (let off = 0; ; off += 200) {
      const res = await fetch(`${url}/rest/v1/rpc/list_routes`, {
        method: 'POST',
        headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ p_words: null, p_country: null, p_city: null, p_stops: stops, p_lengths: null, p_months: null, p_sort: 'popular', p_limit: 200, p_offset: off }),
      });
      const page = (await res.json()) as Row[];
      if (!Array.isArray(page) || !page.length) break;
      out.push(...page);
      if (page.length < 200) break;
    }
  }
  return [...new Map(out.map((r) => [r.route_key, r])).values()];
}

const memo = new Map<string, Promise<CityHit[]>>();
const om = (n: string, c?: string) => {
  const k = `om|${n}|${c ?? ''}`;
  if (!memo.has(k)) memo.set(k, new Promise((r) => setTimeout(r, 80)).then(() => openMeteoHits(n, c, init)).catch(() => []));
  return memo.get(k)!;
};
const wd = (n: string, c?: string) => {
  const k = `wd|${n}|${c ?? ''}`;
  if (!memo.has(k)) memo.set(k, new Promise((r) => setTimeout(r, 1500)).then(() => wikidataHits(n, c, init)).catch(() => []));
  return memo.get(k)!;
};

(async () => {
  const list = await routes();
  console.log(`${list.length} routes`);
  let changed = 0;
  let flagged = 0;
  for (const r of list) {
    const old = await Promise.all(r.names.map((n, i) => om(n, r.countries[i] || undefined).then((h) => h[0] ?? null)));
    const oldBad = old.map((_, i) => isDetour(old, i));
    const got = await checkRoute({ names: r.names, countries: r.countries, modes: r.modes, points: null, labels: null, locked: [] }, om, wd);
    const moved = got.points.some((p, i) => {
      const o = old[i];
      if (!p || !o) return !!p !== !!o;
      return Math.abs(p[0] - o.lat) > 0.2 || Math.abs(p[1] - o.lng) > 0.2;
    });
    if (moved) {
      changed++;
      console.log(`FIXED  ${r.names.join(' → ')}`);
      r.names.forEach((n, i) => {
        const o = old[i];
        const p = got.points[i];
        if (!o && !p) return;
        if (o && p && Math.abs(p[0] - o.lat) <= 0.2 && Math.abs(p[1] - o.lng) <= 0.2) return;
        console.log(`       ${n}: was ${o?.label ?? 'none'}${oldBad[i] ? ' (far off)' : ''} → now ${p ? got.labels[i] : 'off the map'}`);
      });
    }
    if (got.flags.length) {
      flagged++;
      for (const f of got.flags) console.log(`FLAG   ${r.names.join(' → ')} · stop ${f.i + 1} ${r.names[f.i]} (${f.match ?? got.labels[f.i]}): ${f.note}`);
    }
  }
  console.log(`\n${list.length} routes, ${changed} placed differently now, ${flagged} still flagged.`);
})();

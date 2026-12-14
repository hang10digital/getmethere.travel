/**
 * Builds public/assets/world-map-regions.json: state and province outlines for the countries where people
 * count them (US states, Canadian provinces, ...), for the profile map when it zooms in to one of them.
 * From Natural Earth's 1:10m admin-1 map (public domain), in the same projection and units as
 * world-map-detail.json (tenths of a unit), keyed by ISO 3166-2 code like the airports' regions ("US-CA").
 * Only fetched when someone zooms in, so it costs the profile page nothing.
 *
 *   curl -L -o /tmp/ne/admin1.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
 *   mkdir -p /tmp/mapbuild && cd /tmp/mapbuild && npm i d3-geo
 *   NODE_PATH=/tmp/mapbuild/node_modules node scripts/build-map-regions.mjs /tmp/mapbuild /tmp/ne/admin1.geojson public/assets/world-map-regions.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [dir, input, out] = process.argv.slice(2);
const require = createRequire(`${dir}/node_modules/`);
const { geoNaturalEarth1, geoPath } = require('d3-geo');

/** Countries whose states or provinces get drawn. Keep in step with REGION_COUNTRIES in world-map.tsx. */
const COUNTRIES = ['US', 'CA', 'AU', 'MX', 'BR', 'IN', 'DE'];
// The same projection as src/lib/world-map-data.ts (WORLD_PROJECTION).
const { scale, x, y } = { scale: 185.01300522314244, x: 500, y: 255.08452233618345 };
const path = geoPath(geoNaturalEarth1().scale(scale).translate([x, y]));

const data = JSON.parse(readFileSync(input, 'utf8'));
const regions = {};
for (const f of data.features) {
  const country = f.properties.iso_a2;
  if (!COUNTRIES.includes(country)) continue;
  const d = path(f);
  if (!d) continue;
  // Pieces Natural Earth has no ISO code for (Jervis Bay, small islands) are drawn but never counted.
  const code = f.properties.iso_3166_2.includes('~') ? `${country}-~${f.properties.adm1_code}` : f.properties.iso_3166_2;
  let s = '';
  for (const ring of d.split('M').filter(Boolean)) {
    const pts = ring.replace(/Z$/, '').split('L').map((p) => p.split(',').map((n) => Math.round(Number(n) * 10)));
    const kept = [];
    for (const p of pts) {
      const q = kept[kept.length - 1];
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2) kept.push(p);
    }
    if (kept.length < 3) continue;
    s += `M${kept[0][0]} ${kept[0][1]}l` + kept.slice(1).map((p, i) => `${p[0] - kept[i][0]} ${p[1] - kept[i][1]}`).join(' ').replace(/ -/g, '-') + 'z';
  }
  if (!s) continue;
  regions[country] ??= {};
  regions[country][code] = { name: f.properties.name, d: (regions[country][code]?.d ?? '') + s };
}
writeFileSync(out, JSON.stringify(regions));
console.log(Object.entries(regions).map(([c, r]) => `${c} ${Object.keys(r).length}`).join(', '), JSON.stringify(regions).length, 'bytes');

#!/usr/bin/env node
/**
 * The Friday weekly-slot worklist for data health (see project memory data-health.md).
 *
 *   node scripts/data-health/queue.mjs [--limit 20] [--kind lounge]
 *
 * Prints, as Markdown:
 *   1. Fixes travellers sent that the re-check confirmed on a trusted page: fold each into its data file
 *      (then the fix note disappears from the page once the report is marked applied in Admin → Data health).
 *   2. Records the re-check took down: fix or delete them in the data file, then rebuild the ledger.
 *   3. The next records to source, least sure and oldest first. For each: fetch an official (tier 1) page
 *      with WebFetch, never write from memory; add the link (sourceUrl / site / link) and today's checked
 *      date to the record, correct anything that differs, or delete the record if nothing confirms it.
 * Afterwards run node scripts/data-health/build-ledger.mjs and commit the data files with the new ledger.
 *
 * Reads api/_assets/data-ledger.json and the public data_status_public() function (anon key from .env); nothing else.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : dflt;
};
const limit = Number(arg('limit', 20));
const onlyKind = arg('kind', null);

const env = {};
if (existsSync(join(root, '.env'))) {
  for (const line of readFileSync(join(root, '.env'), 'utf8').split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) env[m[1]] = m[2].replace(/^"|"$/g, '');
  }
}
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const { rows } = JSON.parse(readFileSync(join(root, 'api', '_assets', 'data-ledger.json'), 'utf8'));
let live = [];
if (url && key) {
  try {
    const res = await fetch(`${url}/rest/v1/rpc/data_status_public`, { method: 'POST', headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: '{}' });
    if (res.ok) live = await res.json();
    else console.error(`(data_status_public(): ${res.status}; have data-health.sql and data-status-function.sql been run?)`);
  } catch (e) {
    console.error(`(couldn't reach Supabase: ${e.message})`);
  }
}
const byId = new Map(rows.map((r) => [`${r.kind}:${r.key}`, r]));
const rank = { unverified: 0, sourced: 1, verified: 2 };
// How-tos and comparisons hide on 31 Dec 2026 if still unsourced (data-trust.ts HIDE_UNVERIFIED_FROM): do them first.
const first = (r) => (r.confidence === 'unverified' && (r.kind === 'howto' || r.kind === 'points-howto' || r.kind === 'compare') ? 0 : 1);

const out = ['# Data health: weekly worklist', ''];
const fixes = live.filter((l) => l.fixes?.length);
out.push(`## 1. Confirmed fixes to fold in (${fixes.length})`, '');
for (const l of fixes) {
  const r = byId.get(`${l.kind}:${l.key}`);
  for (const f of l.fixes) out.push(`- **${r?.label ?? l.key}** (${l.kind}) · ${f.field} → “${f.value}” · source ${f.source ?? '?'} · file \`${r?.file ?? '?'}\``);
}
const removed = live.filter((l) => l.removed);
out.push('', `## 2. Taken down by the re-check (${removed.length})`, '');
for (const l of removed) {
  const r = byId.get(`${l.kind}:${l.key}`);
  out.push(`- **${r?.label ?? l.key}** (${l.kind}) · file \`${r?.file ?? '?'}\` · source ${r?.sourceUrl ?? 'none'}`);
}
const next = rows
  .filter((r) => !onlyKind || r.kind === onlyKind)
  .filter((r) => !removed.some((l) => l.kind === r.kind && l.key === r.key))
  .sort((a, b) => first(a) - first(b) || rank[a.confidence] - rank[b.confidence] || (a.checked ?? '').localeCompare(b.checked ?? ''))
  .slice(0, limit);
out.push('', `## 3. Next ${next.length} to source (least sure, oldest first)`, '');
for (const r of next) {
  out.push(`- [${r.confidence}] **${r.label}** (${r.kind}, key \`${r.key}\`) · checked ${r.checked ?? 'never'} · \`${r.file}\` · page ${r.path}${r.sourceUrl ? ` · current source ${r.sourceUrl}` : ''}`);
}
console.log(out.join('\n'));

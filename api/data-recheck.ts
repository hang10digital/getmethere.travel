/// <reference types="node" />
/**
 * Daily data re-check (Vercel Cron; vercel.json "crons", CRON_SECRET). Each kind has its own interval
 * (RECHECK_DAYS in src/lib/data-trust.ts), so a run only looks at records that are due. An admin can also run it
 * from Admin → Data health ("Run now"). No AI and no paid calls: it only fetches public source pages.
 *
 *   1. Copies the code's ledger (api/_assets/data-ledger.json, built by scripts/data-health/build-ledger.mjs)
 *      and the city events into data_records, so confidence, sources and checked dates match the code.
 *   2. Travellers' corrections first: fetches their source link and the record's own source, but only
 *      official (tier 1) and reference (tier 2) pages (src/lib/source-tiers.ts). If the page shows the right
 *      value, the fix is confirmed: it shows on the page at once and the traveller is thanked. If not, it's an
 *      exception for Admin → Data health (no approval queue).
 *   3. Then a small batch of records, reported first, least sure next, oldest after that: fetches the
 *      record's saved source and looks for its key words. Found: checked date moves to today. A page that's
 *      gone (404/410) or no longer mentions them: a failure; two in a row takes the record down. Pages that
 *      block robots or load by script are skipped, never failed. Records with no link wait for the Friday
 *      weekly slot (scripts/data-health/queue.mjs), where Claude finds a source and edits the data files.
 *   4. Logs the run (data_runs).
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY and data-health.sql. Sends nothing personal anywhere.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { recheckDue } from '../src/lib/data-trust';
import { isHintSite, tierOf, type Tier } from '../src/lib/source-tiers';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';

const RECORDS_PER_RUN = 35;
/** How many candidates to look through for ones whose interval has passed (RECHECK_DAYS). */
const DUE_SCAN = 200;
const REPORTS_PER_RUN = 15;
const TIME_BUDGET_MS = 100_000;
const FETCH_MS = 10_000;
const MAX_BYTES = 600_000;
const UA = 'GetmethereTravel-FactCheck/1.0 (+https://getmethere.travel/support)';

type LedgerRow = {
  kind: string;
  key: string;
  label: string;
  path: string;
  confidence: string;
  sourceUrl?: string;
  sourceNote?: string;
  checked?: string;
  expect?: string[];
  file: string;
};
type DueRecord = { kind: string; key: string; label: string; source_url: string | null; expect: string[] | null; confidence: string; checked_at: string | null; priority: number };
type DueReport = { id: string; kind: string; key: string; label: string; field: string; value: string; source_url: string | null; record_url: string | null };
type Page = { ok: true; text: string } | { ok: false; gone: boolean; why: string };

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export function isoChecked(s: string | undefined | null): string | null {
  if (!s) return null;
  const t = s.trim().toLowerCase();
  let m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3] ?? '01'}`;
  m = /^(?:(\d{1,2}) )?([a-z]+) (\d{4})$/.exec(t);
  if (m && MONTHS.includes(m[2])) return `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${String(m[1] ?? 1).padStart(2, '0')}`;
  return null;
}

/** Lower case, no accents, no tags or scripts, single spaces. */
export function pageText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

/** Does the page say this? Whole words for short values ("T5", "B"), and "terminal 5" also matches "t5". */
export function mentions(text: string, value: string): boolean {
  const v = fold(value);
  if (v.length < 2) return false;
  const forms = new Set([v]);
  const term = /^(?:terminal|t)\s*(\w+)$/.exec(v);
  if (term) {
    forms.add(`terminal ${term[1]}`);
    forms.add(`t${term[1]}`);
  }
  for (const f of forms) {
    const esc = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`).test(text)) return true;
  }
  return false;
}

async function fetchPage(url: string): Promise<Page> {
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' }, redirect: 'follow', signal: AbortSignal.timeout(FETCH_MS) });
    if (res.status === 404 || res.status === 410) return { ok: false, gone: true, why: `The source page is gone (${res.status}).` };
    if (!res.ok) return { ok: false, gone: false, why: `The source page answered ${res.status} (often a robot block); skipped.` };
    const type = res.headers.get('content-type') ?? '';
    if (!/html|text/.test(type)) return { ok: false, gone: false, why: 'The source isn’t a web page; skipped.' };
    const buf = await res.arrayBuffer();
    const text = pageText(new TextDecoder().decode(buf.byteLength > MAX_BYTES ? buf.slice(0, MAX_BYTES) : buf));
    // Pages built by script show almost nothing to a plain fetch: we can't judge those, so skip them.
    if (text.length < 1500) return { ok: false, gone: false, why: 'The source page loads by script; skipped.' };
    return { ok: true, text };
  } catch {
    return { ok: false, gone: false, why: 'The source page didn’t load; skipped.' };
  }
}

function ledgerRows(): LedgerRow[] {
  const raw = readFileSync(join(process.cwd(), 'api', '_assets', 'data-ledger.json'), 'utf8');
  return (JSON.parse(raw) as { rows: LedgerRow[] }).rows;
}

const syncRow = (r: LedgerRow) => {
  const tier: Tier | null = r.sourceUrl ? tierOf(r.sourceUrl) : null;
  return {
    kind: r.kind,
    key: r.key,
    label: r.label,
    path: r.path,
    confidence: r.confidence,
    source_url: r.sourceUrl ?? null,
    source_tier: tier,
    source_note: r.sourceNote ?? null,
    checked_at: isoChecked(r.checked),
    file: r.file,
    expect: (r.expect ?? []).filter((w) => w && w.length >= 2),
  };
};

/** Every record the server can check (a saved link, not unverified, not taken down), oldest check first. */
async function checkableQueue(svc: Me): Promise<DueRecord[]> {
  const q = 'select=kind,key,label,source_url,expect,confidence,checked_at,priority&status=neq.removed&source_url=not.is.null&confidence=neq.unverified&or=(in_code.eq.true,priority.gt.0)&order=checked_at.asc.nullsfirst&limit=5000';
  try {
    const res = await fetch(`${svc.url}/rest/v1/data_records?${q}`, { headers: svc.headers });
    if (res.ok) return (await res.json()) as DueRecord[];
  } catch {
    // fall through to the RPC
  }
  return (await rpc<DueRecord[]>(svc, 'data_recheck_due', { p_limit: DUE_SCAN, p_server: true })) ?? [];
}

/** City events, graded the way the app grades them (city-events.ts eventConfidence). */
async function eventRows(svc: Me) {
  try {
    const res = await fetch(`${svc.url}/rest/v1/city_events?select=id,name,city_key,official_url,sources,last_checked_at&hidden=eq.false`, { headers: svc.headers });
    if (!res.ok) return [];
    const rows = (await res.json()) as { id: string; name: string; city_key: string; official_url: string | null; sources: string[] | null; last_checked_at: string | null }[];
    return rows.map((e) => {
      const links = [e.official_url, ...(e.sources ?? [])].filter((u): u is string => !!u && !isHintSite(u));
      const official = e.official_url && !isHintSite(e.official_url) ? e.official_url : null;
      const best = official ?? links.sort((a, b) => tierOf(a) - tierOf(b))[0] ?? null;
      // Same as eventConfidence: a link (even the organiser's own) without a fact-by-fact read is sourced at best.
      const confidence = official || (best && tierOf(best) <= 2) ? 'sourced' : 'unverified';
      return {
        kind: 'event',
        key: e.id,
        label: `${e.name} (${e.city_key})`,
        path: `/places/${e.city_key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/events/${e.id.slice(e.id.indexOf('|') + 1)}`,
        confidence,
        source_url: best,
        source_tier: official ? 1 : best ? tierOf(best) : null,
        source_note: official ? 'Organiser’s or venue’s own site.' : null,
        checked_at: e.last_checked_at,
        file: 'supabase/events/*.sql',
        expect: [e.name.split(/\s+/).find((w) => w.length >= 4) ?? e.name],
      };
    });
  } catch {
    return [];
  }
}

export async function run(svc: Me, runBy: 'cron' | 'admin') {
  const started = Date.now();
  const tally = { started_at: new Date(started).toISOString(), run_by: runBy, synced: 0, checked: 0, passed: 0, failed: 0, removed: 0, confirmed: 0, not_confirmed: 0 };
  const notes: string[] = [];
  const timeLeft = () => Date.now() - started < TIME_BUDGET_MS;

  // 1. Sync the ledger.
  const rows = [...ledgerRows().map(syncRow), ...(await eventRows(svc))];
  const synced = await rpc<number>(svc, 'data_sync_records', { p_rows: rows });
  if (synced === null) return { error: 'Run data-health.sql in Supabase first.' };
  tally.synced = synced;

  // 2. Corrections from travellers.
  const reports = (await rpc<DueReport[]>(svc, 'data_reports_due', { p_limit: REPORTS_PER_RUN })) ?? [];
  for (const r of reports) {
    if (!timeLeft()) break;
    const links = [r.source_url, r.record_url].filter((u): u is string => !!u && tierOf(u) <= 2);
    let confirmedAt: string | null = null;
    let why = links.length ? 'No trusted page we could read shows this yet.' : 'No official or reference link to check against; left for the weekly slot.';
    for (const url of [...new Set(links)].sort((a, b) => tierOf(a) - tierOf(b))) {
      const page = await fetchPage(url);
      if (page.ok && mentions(page.text, r.value)) {
        confirmedAt = url;
        break;
      }
      if (!page.ok) why = page.why;
    }
    if (confirmedAt) {
      await rpc(svc, 'data_report_result', { p_id: r.id, p_status: 'confirmed', p_note: `Found on ${new URL(confirmedAt).hostname}.`, p_url: confirmedAt });
      tally.confirmed++;
      notes.push(`Fix confirmed: ${r.label} · ${r.field} → ${r.value}`);
    } else {
      await rpc(svc, 'data_report_result', { p_id: r.id, p_status: 'not_confirmed', p_note: why });
      tally.not_confirmed++;
    }
  }

  // 3. Re-check a batch of records.
  // Reported records always; the rest only once their kind's interval (RECHECK_DAYS) has passed.
  // Read the whole checkable queue (oldest check first) so records that aren't due yet can't crowd out ones that are.
  const due = (await checkableQueue(svc))
    .filter((d) => d.priority > 0 || recheckDue(d.kind, d.checked_at))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, RECORDS_PER_RUN);
  for (const d of due) {
    if (!timeLeft()) break;
    tally.checked++;
    const url = d.source_url && tierOf(d.source_url) <= 2 ? d.source_url : null;
    if (d.confidence === 'unverified') {
      // A home page loading proves nothing about prose written without a source: the weekly slot sources it.
      await rpc(svc, 'data_recheck_result', { p_kind: d.kind, p_key: d.key, p_outcome: 'skipped', p_note: 'Unverified: needs a source for its facts (weekly slot).' });
      continue;
    }
    if (!url) {
      await rpc(svc, 'data_recheck_result', { p_kind: d.kind, p_key: d.key, p_outcome: 'skipped', p_note: 'No official or reference link saved; the weekly slot will look for one.' });
      continue;
    }
    const page = await fetchPage(url);
    if (!page.ok) {
      const outcome = page.gone ? 'failed' : 'skipped';
      const result = await rpc<string>(svc, 'data_recheck_result', { p_kind: d.kind, p_key: d.key, p_outcome: outcome, p_note: page.why });
      if (outcome === 'failed') {
        tally.failed++;
        if (result === 'removed') {
          tally.removed++;
          notes.push(`Taken down: ${d.label} (${page.why})`);
        }
      }
      continue;
    }
    const missing = (d.expect ?? []).filter((w) => !mentions(page.text, w));
    if (missing.length) {
      const result = await rpc<string>(svc, 'data_recheck_result', {
        p_kind: d.kind,
        p_key: d.key,
        p_outcome: 'failed',
        p_note: `The source no longer mentions ${missing.map((w) => `“${w}”`).join(', ')}.`,
      });
      tally.failed++;
      if (result === 'removed') {
        tally.removed++;
        notes.push(`Taken down: ${d.label} (source no longer mentions ${missing.join(', ')})`);
      }
      continue;
    }
    tally.passed++;
    await rpc(svc, 'data_recheck_result', {
      p_kind: d.kind,
      p_key: d.key,
      p_outcome: 'passed',
      p_note: `Still confirmed on ${new URL(url).hostname}.`,
      p_source_tier: tierOf(url),
    });
  }

  await rpc(svc, 'data_run_log', { p_run: { ...tally, notes: notes.slice(0, 50) } });
  return { ...tally, notes, ms: Date.now() - started };
}

async function isCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

async function isAdmin(request: Request): Promise<Me | null> {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  return user && (await rpc<boolean>(user, 'is_admin', {})) === true ? user : null;
}

async function handle(allowed: boolean, runBy: 'cron' | 'admin') {
  if (!allowed) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'The server’s Supabase service key isn’t set up.' }, 503);
  return reply(await run(svc, runBy));
}

/** Vercel Cron calls GET with the CRON_SECRET. */
export async function GET(request: Request): Promise<Response> {
  return handle(await isCron(request), 'cron');
}

/** Admin → Data health "Run now". */
export async function POST(request: Request): Promise<Response> {
  const cron = await isCron(request);
  return handle(cron || !!(await isAdmin(request)), cron ? 'cron' : 'admin');
}

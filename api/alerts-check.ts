/// <reference types="node" />
/**
 * The fare alert matcher.
 *
 *   GET  /api/alerts-check                      Vercel Cron, once a day (vercel.json, CRON_SECRET): checks every
 *                                               live alert (deal alerts: Explorer and up; points: Jetsetter, Professional; admins).
 *   POST /api/alerts-check { alertId }          The alert's owner: check this one now (right after saving it, or
 *                                               "Check now" on /alerts). At most once every 5 minutes per alert.
 *   POST /api/alerts-check { alertId, test }    The alert's owner: send a sample notification (and email) so they
 *                                               can see what a match looks like.
 *
 * Cash fare alerts are matched against the Aviasales Data API (api/_fares.ts; free, cached fares travellers found
 * in the last few days). New matches become one 🔔 notification per alert per check, listing the cheapest fares,
 * and an email when the alert's email switch is on (at most one email per alert a day, MAX_EMAILS a run).
 * A fare is never sent twice unless its price drops 10% or more (fare_alert_matches).
 *
 * Points alerts can't fire yet: there's no live award seat feed (Flights → Points is sample data). They're marked
 * "waiting for live award seat data" and will run here once a feed is connected.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, TRAVELPAYOUTS_TOKEN, RESEND_API_KEY (email; without it only the 🔔 gets them),
 * EMAIL_REPLY_FROM, CRON_SECRET. Needs fare-alerts.sql, notifications.sql and fare-alert-access.sql (service role grants).
 */
import { alertDestinationCode, alertOrigin, cashBlocker, fareDates, fareKey, matchFares, type MatchAlert, type MatchFare } from '../src/lib/alert-match';
import { fetchFares, type Fare } from './_fares';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { pushTo } from './_push';

const SITE = 'https://getmethere.travel';
const DOMAIN = (process.env.EMAIL_IN_DOMAIN || 'in.getmethere.travel').toLowerCase();
/** Keep in step with DEAL_ALERT_PLANS / POINTS_ALERT_PLANS in src/lib/plans.ts. */
const DEAL_PLANS = ['free', 'traveller', 'explorer', 'jetsetter', 'planner'];
/** Fare deal alerts checked per person (DEAL_ALERT_LIMIT in plans.ts): the oldest ones, if a plan drops. */
const DEAL_LIMIT: Record<string, number> = { free: 1, traveller: 3 };
const POINTS_PLANS = ['jetsetter', 'planner'];
const allowed = (who: Person | undefined, kind: 'points' | 'cash'): who is Person => !!who && (who.admin || (kind === 'points' ? POINTS_PLANS : DEAL_PLANS).includes(who.plan));
/** Fare feed calls a run may make (each is one origin, or one origin + destination). Free, but be polite. */
const MAX_FARE_CALLS = 150;
/** Emails a run may send (Resend's free tier is 100 a day). */
const MAX_EMAILS = 90;
const FARES_PER_NOTE = 3;
const TIME_BUDGET_MS = 240_000;

type AlertRow = {
  id: string;
  user_id: string;
  kind: 'points' | 'cash';
  from_place: string | null;
  to_place: string | null;
  cabins: string[] | null;
  max_price: number | null;
  nonstop: boolean | null;
  months: string[] | null;
  paused: boolean;
  email: boolean | null;
  last_checked_at: string | null;
  last_sent_at: string | null;
  created_at: string;
};

type Person = { id: string; plan: string; home_airport: string | null; admin: boolean };
export type CheckResult = { alertId: string; matches: number; sent: number; note: string | null; emailed: boolean };

// ── Supabase as the service role ────────────────────────────────────────────────────────────────────

async function db<T>(svc: Me, path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: { ...svc.headers, 'content-type': 'application/json', ...(init.prefer ? { prefer: init.prefer } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : ([] as unknown)) as T;
  } catch {
    return null;
  }
}

async function people(svc: Me, ids: string[]): Promise<Map<string, Person>> {
  const out = new Map<string, Person>();
  if (!ids.length) return out;
  const list = ids.map(encodeURIComponent).join(',');
  const [profiles, admins] = await Promise.all([
    db<{ id: string; plan: string; home_airport: string | null }[]>(svc, `profiles?select=id,plan,home_airport&id=in.(${list})`),
    db<{ user_id: string }[]>(svc, `admins?select=user_id&user_id=in.(${list})`),
  ]);
  const isAdmin = new Set((admins ?? []).map((a) => a.user_id));
  for (const p of profiles ?? []) out.set(p.id, { ...p, admin: isAdmin.has(p.id) });
  return out;
}

async function emailOf(svc: Me, userId: string): Promise<string | null> {
  try {
    const res = await fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: svc.headers });
    if (!res.ok) return null;
    return ((await res.json()) as { email?: string }).email ?? null;
  } catch {
    return null;
  }
}

const toMatch = (r: AlertRow): MatchAlert => ({
  kind: r.kind,
  from: r.from_place ?? '',
  to: r.to_place ?? '',
  cabins: r.cabins ?? [],
  maxPrice: r.max_price,
  nonstop: !!r.nonstop,
  months: r.months ?? [],
});

const route = (a: MatchAlert) => {
  const from = a.from.trim();
  const to = a.to.trim();
  return from && to ? `${from} → ${to}` : from ? `${from} → anywhere` : to ? `→ ${to}` : 'Anywhere';
};

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const fareLine = (f: MatchFare) =>
  `${f.toCity} ${money(f.price)}${f.usual ? ` (usually ${money(f.usual)})` : ''} · ${fareDates(f)} · ${f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''}` : 'nonstop'}`;

// ── Fares, shared within a run ─────────────────────────────────────────────────────────────────────

type FareCache = { calls: number; got: Map<string, Promise<Fare[] | null>> };

function faresFor(cache: FareCache, origin: string, destination?: string): Promise<Fare[] | null> {
  const key = `${origin}>${destination ?? ''}`;
  let p = cache.got.get(key);
  if (!p) {
    if (cache.calls >= MAX_FARE_CALLS) return Promise.resolve(null);
    cache.calls++;
    p = fetchFares(origin, destination).then((a) => ('error' in a ? null : a.fares));
    cache.got.set(key, p);
  }
  return p;
}

// ── Email ───────────────────────────────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

async function sendEmail(to: string, subject: string, intro: string, fares: MatchFare[], test: boolean): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const manage = `${SITE}/alerts`;
  const text = [
    intro,
    '',
    ...fares.map((f) => `${fareLine(f)}\n${f.link}`),
    '',
    test ? 'This is a test. Real matches look just like this.' : 'Fares are the lowest found by travellers in the last few days, so check the price before you book.',
    `Change or pause this alert: ${manage}`,
  ].join('\n');
  const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;color:#111">
<p style="font-size:13px;color:#0E9F8B;font-weight:700;margin:0 0 4px">getmethere.travel${test ? ' · test' : ''}</p>
<h1 style="font-size:20px;margin:0 0 12px">${esc(subject)}</h1>
<p style="font-size:15px;margin:0 0 16px;color:#444">${esc(intro)}</p>
${fares
  .map(
    (f) => `<a href="${esc(f.link)}" style="display:block;text-decoration:none;color:#111;border:1px solid #e5e5e5;border-radius:12px;padding:12px 14px;margin:0 0 8px">
<div style="display:flex;justify-content:space-between"><strong style="font-size:16px">${esc(f.toCity)}</strong><strong style="font-size:16px;color:#0E9F8B">${money(f.price)}</strong></div>
<div style="font-size:13px;color:#666;margin-top:2px">${esc(fareDates(f))} · ${f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''}` : 'nonstop'} · ${esc(f.airline)}${f.usual ? ` · usually ${money(f.usual)}` : ''}</div>
<div style="font-size:13px;color:#0E9F8B;margin-top:6px">See this fare →</div></a>`,
  )
  .join('\n')}
<p style="font-size:12px;color:#888;margin:16px 0 0">${test ? 'This is a test. Real matches look just like this.' : 'Fares are the lowest travellers found in the last few days, so check the price before you book.'}<br/><a href="${manage}" style="color:#888">Change or pause this alert</a></p>
</div>`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_REPLY_FROM || `getmethere.travel <alerts@${DOMAIN}>`, to: [to], subject, text, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── One alert ───────────────────────────────────────────────────────────────────────────────────────

type RunState = { cache: FareCache; emails: number };

async function finish(svc: Me, r: AlertRow, patch: Record<string, unknown>) {
  await db(svc, `fare_alerts?id=eq.${r.id}`, { method: 'PATCH', body: { last_checked_at: new Date().toISOString(), ...patch }, prefer: 'return=minimal' });
}

export async function checkAlert(svc: Me, r: AlertRow, who: Person | undefined, state: RunState): Promise<CheckResult> {
  const a = toMatch(r);
  const done = async (note: string | null, matches = 0, sent = 0, emailed = false, extra: Record<string, unknown> = {}) => {
    await finish(svc, r, { check_note: note, last_match_count: matches, ...extra });
    return { alertId: r.id, matches, sent, note, emailed };
  };
  if (!allowed(who, r.kind)) return done(r.kind === 'points' ? 'Points alerts send on the Jetsetter plan.' : 'Fare deal alerts send on the Explorer plan and up.');
  const blocked = cashBlocker(a);
  if (blocked) return done(blocked);
  const from = alertOrigin(a, who.home_airport);
  if ('note' in from) return done(from.note);

  const dest = alertDestinationCode(a);
  const fares = await faresFor(state.cache, from.origin, dest);
  if (!fares) return done('Couldn’t reach the fare feed. We’ll try again tomorrow.');
  const matches = matchFares(a, fares);
  if (!matches.length) return done(a.maxPrice ? `Nothing under ${money(a.maxPrice)} right now.` : 'No fares well below usual right now.');

  // Only fares we haven't told them about, or that dropped 10%+ since.
  const seen = await db<{ fare_key: string; price: number }[]>(svc, `fare_alert_matches?select=fare_key,price&alert_id=eq.${r.id}`);
  const before = new Map((seen ?? []).map((s) => [s.fare_key, s.price]));
  const fresh = matches.filter((f) => {
    const was = before.get(fareKey(f));
    return was === undefined || f.price <= was * 0.9;
  });
  const summary = `${matches.length} fare${matches.length > 1 ? 's' : ''} match, from ${money(matches[0].price)}.`;
  if (!fresh.length) return done(summary, matches.length);

  const top = fresh.slice(0, FARES_PER_NOTE);
  const where = a.to.trim() || top[0].toCity;
  const title = fresh.length === 1 ? `${top[0].toCity} for ${money(top[0].price)}` : `${fresh.length} fares to ${where} from ${money(top[0].price)}`;
  const day = new Date().toISOString().slice(0, 10);
  const note = {
    user_id: r.user_id,
    kind: 'fare_alert',
    title: title.slice(0, 200),
    body: `${route(a)} · ${top.map((f) => `${f.toCity} ${money(f.price)} ${fareDates(f)}`).join(' · ')}`.slice(0, 600),
    href: '/alerts',
    dedupe_key: `alert:${r.id}:${day}:${top.map(fareKey).join(',')}`.slice(0, 200),
    data: { alertId: r.id, route: route(a), fares: top.map((f) => ({ ...f, dates: fareDates(f) })) },
  };
  const made = await db<{ id: string }[]>(svc, 'notifications?on_conflict=user_id,dedupe_key', { method: 'POST', body: note, prefer: 'resolution=ignore-duplicates,return=representation' });
  await db(svc, 'fare_alert_matches?on_conflict=alert_id,fare_key', {
    method: 'POST',
    body: fresh.map((f) => ({ alert_id: r.id, fare_key: fareKey(f), price: f.price, sent_at: new Date().toISOString() })),
    prefer: 'resolution=merge-duplicates,return=minimal',
  });

  // A push to their phone or computer too, if they turned that on (Alerts → Flight day → Notifications).
  if (made?.length) await pushTo(svc, [r.user_id], { title: note.title, body: note.body, url: '/notifications', tag: `alert-${r.id}` });

  // Email: when the switch is on, once a day per alert, and within the run's cap.
  let emailed = false;
  const lastSent = r.last_sent_at ? Date.parse(r.last_sent_at) : 0;
  if (r.email !== false && made?.length && Date.now() - lastSent > 20 * 3600_000 && state.emails < MAX_EMAILS) {
    const to = await emailOf(svc, r.user_id);
    if (to) {
      state.emails++;
      emailed = await sendEmail(to, title, `New fares for your alert ${route(a)}.`, top, false);
      if (emailed) await db(svc, `notifications?id=eq.${made[0].id}`, { method: 'PATCH', body: { emailed_at: new Date().toISOString() }, prefer: 'return=minimal' });
    }
  }
  return done(summary, matches.length, fresh.length, emailed, { last_sent_at: new Date().toISOString() });
}

/** A sample notification + email for this alert, so its owner can see what a match looks like. */
async function sendTest(svc: Me, r: AlertRow, who: Person | undefined): Promise<Response> {
  const a = toMatch(r);
  // Real fares when the alert can be checked, so the test is useful; otherwise a made-up example.
  let fares: MatchFare[] = [];
  const from = alertOrigin(a, who?.home_airport);
  if (a.kind === 'cash' && !('note' in from)) {
    const got = await fetchFares(from.origin, alertDestinationCode(a));
    if (!('error' in got)) fares = matchFares({ ...a, maxPrice: null, months: [] }, got.fares.map((f) => ({ ...f, usual: f.usual ?? f.price }))).slice(0, FARES_PER_NOTE);
  }
  if (!fares.length && a.kind === 'cash') {
    const d = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
    const b = new Date(Date.now() + 67 * 86400_000).toISOString().slice(0, 10);
    fares = [{ to: 'LIS', toCity: a.to.trim() || 'Lisbon', country: '', airline: 'Example airline', stops: 0, price: a.maxPrice ?? 420, depart: d, return: b, link: `${SITE}/alerts` }];
  }
  const kindWord = a.kind === 'points' ? 'Points alert' : 'Fare alert';
  const title = `Test: ${kindWord} ${route(a)}`;
  const now = new Date().toISOString();
  const made = await db<{ id: string }[]>(svc, 'notifications', {
    method: 'POST',
    body: {
      user_id: r.user_id,
      kind: 'test',
      title,
      body: (a.kind === 'points'
        ? 'This is how a match will look. Points alerts start sending once live award seat data is switched on.'
        : `This is how a match will look. ${fares.map((f) => `${f.toCity} ${money(f.price)} ${fareDates(f)}`).join(' · ')}`
      ).slice(0, 600),
      href: '/alerts',
      dedupe_key: `test:${r.id}:${now}`,
      data: { alertId: r.id, route: route(a), test: true, fares: fares.map((f) => ({ ...f, dates: fareDates(f) })) },
    },
    prefer: 'return=representation',
  });
  if (!made) return reply({ error: 'Couldn’t make the notification. Has notifications.sql been run?' }, 500);
  let emailed = false;
  if (r.email !== false) {
    const to = await emailOf(svc, r.user_id);
    const intro =
      a.kind === 'points'
        ? `A test of your points alert ${route(a)}. When award seats like these open up, the seats, points and booking steps show here. Points alerts start sending once live award seat data is switched on.`
        : `A test of your fare alert ${route(a)}, with fares from today.`;
    if (to) emailed = await sendEmail(to, title, intro, fares, true);
  }
  return reply({ ok: true, emailed });
}

// ── Runs ────────────────────────────────────────────────────────────────────────────────────────────

export async function runAll(svc: Me) {
  const started = Date.now();
  const rows = (await db<AlertRow[]>(svc, 'fare_alerts?select=*&paused=eq.false&order=last_checked_at.asc.nullsfirst&limit=2000')) ?? [];
  const who = await people(svc, [...new Set(rows.map((r) => r.user_id))]);
  const state: RunState = { cache: { calls: 0, got: new Map() }, emails: 0 };
  let checked = 0;
  let sent = 0;
  let emailed = 0;
  // Someone who dropped to a plan with fewer deal alerts keeps their oldest ones running.
  const used = new Map<string, number>();
  const byAge = [...rows].sort((x, y) => (x.created_at < y.created_at ? -1 : 1));
  const over = new Set<string>();
  for (const r of byAge) {
    if (r.kind !== 'cash') continue;
    const p = who.get(r.user_id);
    const n = (used.get(r.user_id) ?? 0) + 1;
    used.set(r.user_id, n);
    if (p && !p.admin && n > (DEAL_LIMIT[p.plan] ?? 25)) over.add(r.id);
  }
  for (const r of rows) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    if (over.has(r.id)) {
      await finish(svc, r, { check_note: 'Over your plan’s fare alert limit, so this one is paused. Upgrade to Explorer for 25.' });
      continue;
    }
    const res = await checkAlert(svc, r, who.get(r.user_id), state);
    checked++;
    sent += res.sent ? 1 : 0;
    emailed += res.emailed ? 1 : 0;
  }
  await rpc(svc, 'prune_notifications', {});
  return { alerts: rows.length, checked, notified: sent, emailed, fareCalls: state.cache.calls };
}

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  return reply(await runAll(svc));
}

export async function POST(request: Request): Promise<Response> {
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Alerts aren’t set up yet.' }, 503);
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in first.' }, 401);
  let body: { alertId?: unknown; test?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const id = typeof body.alertId === 'string' && /^[0-9a-f-]{36}$/i.test(body.alertId) ? body.alertId : '';
  if (!id) return reply({ error: 'Which alert?' }, 400);
  const found = await db<AlertRow[]>(svc, `fare_alerts?select=*&id=eq.${id}&user_id=eq.${user.id}`);
  // Null means the server couldn't read the table at all (no grant for the service role, or the SQL hasn't
  // run), which is not the same as the alert being gone.
  if (!found) return reply({ error: 'Alerts can’t be checked yet: the server can’t read them. Has fare-alert-access.sql been run?' }, 500);
  const [r] = found;
  if (!r) return reply({ error: 'That alert was deleted.' }, 404);
  const who = (await people(svc, [user.id])).get(user.id);
  if (!allowed(who, r.kind)) return reply({ error: r.kind === 'points' ? 'Points alerts come with the Jetsetter plan.' : 'Fare deal alerts come with the Explorer plan.' }, 403);

  if (body.test === true) {
    // A few tests an hour is plenty.
    const recent = await db<{ id: string }[]>(svc, `notifications?select=id&user_id=eq.${user.id}&kind=eq.test&created_at=gte.${new Date(Date.now() - 3600_000).toISOString()}`);
    if ((recent?.length ?? 0) >= 5) return reply({ error: 'That’s enough tests for now. Try again in an hour.' }, 429);
    return sendTest(svc, r, who);
  }
  if (r.last_checked_at && Date.now() - Date.parse(r.last_checked_at) < 5 * 60_000) {
    return reply({ alertId: r.id, matches: 0, sent: 0, note: 'Checked a moment ago.', emailed: false, recent: true });
  }
  return reply(await checkAlert(svc, r, who, { cache: { calls: 0, got: new Map() }, emails: 0 }));
}

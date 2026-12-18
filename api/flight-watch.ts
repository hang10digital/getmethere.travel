/// <reference types="node" />
/**
 * Travel-day flight alerts (flight-alerts.sql).
 *
 *   GET  /api/flight-watch                    The check run, every 5 minutes from Supabase's scheduler (header
 *                                             x-watch-key = flight_watch_key.key) or Vercel's daily cron (CRON_SECRET).
 *   GET  /api/flight-watch?follow=<token>     A follower's page (/follow/<token>): the traveller's flights for the
 *                                             next two weeks with live status. No sign-in: the token is the key.
 *   GET  /api/flight-watch?op=push-key        The public key browsers need to turn on push.
 *   POST { op: 'confirm' | 'stop', token }    A follower says yes to the emails, or stops them.
 *   POST { op: 'invite', id }  (signed in)    Emails a family member the "confirm" link (at most once a day).
 *   POST { op: 'push-test' }   (signed in)    Sends a test push to your own browsers.
 *
 * A run: finds flights leaving in about the next day (flight_watch_candidates: the owner and everyone going, sample
 * travellers left out), makes one watch per real flight, decides once per person whether they get live updates this
 * month (plan's free flights, then Travel credits: usage_allow 'flight_watch'), checks AeroDataBox only at set points
 * (nextCheckAt in src/lib/flight-status.ts: a day and 6 hours before, then every 15-30 minutes in the last 3 hours,
 * then around take-off and landing; MAX_CHECKS a flight, MAX_CALLS a run), then sends:
 *   travellers  check-in reminder (24h before), leave now (from settings), gate, delay / back on time, cancelled,
 *               diverted, landed with bag belt. 🔔 always; push and email by their settings (email only for the
 *               important ones, EMAILS_PER_DAY in all).
 *   followers   took off, landed, cancelled, delayed an hour or more: friends by 🔔 + push, family by email.
 * Check-in and leave-now need no paid call, so they go out even without live updates.
 * Every alert, failed status check and run that hit a limit goes in the reliability log (Admin → Reliability),
 * with how late or how early it was.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, AERODATABOX_KEY, RESEND_API_KEY, EMAIL_REPLY_FROM, VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY,
 * CRON_SECRET.
 */
import { airportByCode, journey } from '../src/lib/flight-times';
import {
  alertTiming,
  fmtMins,
  liveEvents,
  liveFromAdb,
  nextCheckAt,
  pickAdb,
  planTimes,
  prettyNumber,
  watchKey,
  type FlightEvent,
  type FlightLive,
  type Sent,
} from '../src/lib/flight-status';
import type { FollowFlight, FollowPage } from '../src/lib/flight-alerts';
import type { ItineraryItem, PlanId } from '../src/lib/types';
import { commWants, KIND_CATEGORY, type CommPrefs } from '../src/lib/email-templates';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { adbFlights, aeroDataBoxReady } from './_aerodatabox';
import { prefsFor, sendTemplate } from './_email';
import { pushReady, pushPublicKey, pushTo } from './_push';
import { allowUse } from './_usage';
import { errText, logReliability, type LogRow } from './_reliability';
import { LIVE_FLIGHT_DAY_PLANS } from '../src/lib/plans';

const SITE = 'https://getmethere.travel';
/** Paid status calls one run may make. */
const MAX_CALLS = 40;
/** Emails from flight alerts in any 24 hours (Resend's free tier is 100 a day, shared with fare alerts). */
const EMAILS_PER_DAY = 50;
const TIME_BUDGET_MS = 50_000;
const MIN = 60_000;
const HOUR = 60 * MIN;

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

const inList = (ids: string[]) => `(${ids.map((i) => `"${encodeURIComponent(i)}"`).join(',')})`;

async function emailOf(svc: Me, userId: string): Promise<string | null> {
  try {
    const res = await fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: svc.headers });
    if (!res.ok) return null;
    return ((await res.json()) as { email?: string }).email ?? null;
  } catch {
    return null;
  }
}

// ── Flights from itineraries ────────────────────────────────────────────────────────────────────────

type Cand = { item_id: string; trip_id: string; trip_title: string; day: string; sort_time: string | null; title: string; details: ItineraryItem['details']; user_id: string };

/** One flight of someone's itinerary. */
type Seg = {
  key: string;
  number: string;
  day: string;
  from: string;
  to: string | null;
  dep: number;
  arr: number | null;
  /** First take-off / last landing of the plan (connections are one plan). */
  first: boolean;
  last: boolean;
  /** Hours to be at the airport before: 3 across a border, else 2. */
  bufferH: number;
  itemId: string;
  tripId: string;
  airline?: string;
};

function segmentsOf(c: Pick<Cand, 'item_id' | 'trip_id' | 'day' | 'sort_time' | 'title' | 'details'>): Seg[] {
  const item = {
    id: c.item_id,
    tripId: c.trip_id,
    category: 'travel',
    subtype: 'flight',
    title: c.title,
    day: c.day,
    time: c.sort_time ? c.sort_time.slice(0, 5) : null,
    details: c.details ?? {},
  } as unknown as ItineraryItem;
  const j = journey(item);
  if (!j) return [];
  const a = j.segments[0]?.fromAirport;
  const b = j.segments[j.segments.length - 1]?.toAirport;
  const bufferH = a && b && a.country !== b.country ? 3 : 2;
  const out: Seg[] = [];
  j.segments.forEach((s, i) => {
    const number = (s.flightNumber ?? '').replace(/\s+/g, '').toUpperCase();
    if (!/^([A-Z0-9]{2}|[A-Z]{3})\d{1,4}[A-Z]?$/.test(number) || !s.fromAirport || !s.day || s.departs === null) return;
    out.push({
      key: watchKey(number, s.day, s.fromAirport.code),
      number,
      day: s.day,
      from: s.fromAirport.code,
      to: s.toAirport?.code ?? null,
      dep: s.departs,
      arr: s.arrives,
      first: i === 0,
      last: i === j.segments.length - 1,
      bufferH,
      itemId: c.item_id,
      tripId: c.trip_id,
      airline: s.airline,
    });
  });
  return out;
}

// ── Words ───────────────────────────────────────────────────────────────────────────────────────────

/** An instant as "9:05 AM" at an airport. */
function localTime(ms: number | null | undefined, code: string | null | undefined): string {
  if (!ms) return '';
  const tz = airportByCode(code ?? undefined)?.tz;
  try {
    return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz ?? 'UTC' }).format(new Date(ms));
  } catch {
    return '';
  }
}
const cityOf = (code: string | null | undefined) => airportByCode(code ?? undefined)?.city ?? code ?? '';

type Settings = { enabled: boolean; checkin: boolean; leave: boolean; gate: boolean; delay: boolean; email: boolean; push: boolean; leave_minutes: number };
const DEFAULTS: Settings = { enabled: true, checkin: true, leave: true, gate: true, delay: true, email: true, push: true, leave_minutes: 45 };

type Note = { kind: string; title: string; body: string; href: string; key: string; email: boolean; tag: string };

/** The traveller's alert for a live change. */
function travellerNote(e: FlightEvent, w: WatchRow, live: FlightLive, seg: Seg): Note | null {
  const n = prettyNumber(w.flight_number);
  const to = cityOf(w.to_code);
  const { dep, arr } = planTimes(live, seg.dep, seg.arr);
  const leaves = localTime(dep, w.from_code);
  const lands = localTime(arr, w.to_code);
  const href = `/trips/${seg.tripId}`;
  const base = { kind: 'flight', href, tag: `flight-${w.key}` };
  switch (e.type) {
    case 'gate':
      return {
        ...base,
        title: e.was ? `Gate change: ${n} now leaves from ${e.gate}` : `Gate ${e.gate} for ${n} to ${to}`,
        body: [e.was ? `Was ${e.was}.` : '', live.depTerminal ? `Terminal ${live.depTerminal}.` : '', leaves ? `Leaves ${leaves}.` : ''].filter(Boolean).join(' '),
        key: `flight:${w.key}:gate:${e.gate}`,
        email: !!e.was,
      };
    case 'delay': {
      const was = localTime(Date.parse(live.schedDep ?? '') || seg.dep, w.from_code);
      return {
        ...base,
        title: `${n} to ${to} is delayed ${fmtMins(e.minutes)}`,
        body: `Now leaves ${leaves}${was ? ` (was ${was})` : ''}${lands ? `, lands ${lands}` : ''}.${e.minutes >= 150 ? ' If it lands 3 hours late you may be owed money or a refund: see Your rights on the trip, where you can claim free or have a claims company do it for you.' : ''}`,
        key: `flight:${w.key}:delay:${Math.round(e.minutes / 15) * 15}`,
        email: true,
      };
    }
    case 'ontime':
      return { ...base, title: `${n} is back on time`, body: `Leaves ${leaves}.`, key: `flight:${w.key}:ontime:${Date.now()}`, email: false };
    case 'cancel':
      return {
        ...base,
        title: `${n} to ${to} is cancelled`,
        body: 'Ask the airline to rebook you, or for a refund if you don’t fly. Your rights are on the trip page, with how to claim free or through a claims company.',
        key: `flight:${w.key}:cancel`,
        email: true,
      };
    case 'divert':
      return { ...base, title: `${n} has been diverted`, body: 'Check with the airline for what happens next.', key: `flight:${w.key}:divert`, email: true };
    case 'land':
      if (!seg.last || !live.belt) return null;
      return {
        ...base,
        title: `Welcome to ${to}: bags at belt ${live.belt}`,
        body: live.arrTerminal ? `Terminal ${live.arrTerminal}.` : '',
        key: `flight:${w.key}:land`,
        email: false,
      };
    default:
      return null;
  }
}

/** A follower's alert ("Mark's flight to Tokyo took off"), or null for changes they don't hear about. */
function followerNote(e: FlightEvent, who: string, w: WatchRow, live: FlightLive, seg: Seg): Omit<Note, 'href' | 'kind' | 'email'> | null {
  const n = prettyNumber(w.flight_number);
  const to = cityOf(w.to_code);
  const { dep, arr } = planTimes(live, seg.dep, seg.arr);
  const tag = `follow-${w.key}`;
  switch (e.type) {
    case 'dep':
      return { title: `${who}’s flight to ${to} took off`, body: `${n} left ${cityOf(w.from_code)} at ${localTime(dep, w.from_code)}${arr ? `, landing about ${localTime(arr, w.to_code)} ${to} time` : ''}.`, key: `dep`, tag };
    case 'land':
      return { title: `${who} landed in ${to}`, body: `${n} landed at ${localTime(arr, w.to_code)} local time.`, key: `land`, tag };
    case 'cancel':
      return { title: `${who}’s flight to ${to} was cancelled`, body: `${n} won’t fly. They’ve been told too.`, key: `cancel`, tag };
    case 'delay':
      return e.minutes >= 60 ? { title: `${who}’s flight to ${to} is delayed ${fmtMins(e.minutes)}`, body: `${n} now leaves ${localTime(dep, w.from_code)}.`, key: `delay:${Math.round(e.minutes / 30) * 30}`, tag } : null;
    case 'divert':
      return { title: `${who}’s flight to ${to} was diverted`, body: `${n} is landing somewhere else.`, key: `divert`, tag };
    default:
      return null;
  }
}

// ── Sending ─────────────────────────────────────────────────────────────────────────────────────────

/** Words in Admin → Emails: flight_day (travellers), flight_share_update and flight_share_invite (family by email). */
async function sendEmail(svc: Me, key: string, to: string, vars: Record<string, string>, userId?: string, prefs?: CommPrefs): Promise<boolean> {
  return (await sendTemplate(svc, key, to, vars, { userId, prefs })).ok;
}

type Run = { svc: Me; settings: Map<string, Settings>; emailsLeft: number; sent: number; pushed: number; emailed: number; emailCapped: number; log: LogRow[] };
const settingsOf = (run: Run, id: string) => run.settings.get(id) ?? DEFAULTS;

/** 🔔 for each person (once per key), then push and email for the new ones, by their settings. Returns who got it new. */
async function deliver(run: Run, userIds: string[], note: Note, data: Record<string, unknown> = {}): Promise<string[]> {
  if (!userIds.length) return [];
  const rows = userIds.map((u) => ({ user_id: u, kind: note.kind, title: note.title.slice(0, 200), body: note.body.slice(0, 600) || null, href: note.href, dedupe_key: note.key.slice(0, 200), data }));
  const made = await db<{ id: string; user_id: string }[]>(run.svc, 'notifications?on_conflict=user_id,dedupe_key&select=id,user_id', {
    method: 'POST',
    body: rows,
    prefer: 'resolution=ignore-duplicates,return=representation',
  });
  if (!made?.length) return [];
  run.sent += made.length;
  // Email and push follow Settings → Notifications (flight_day for your own flights, friends for flights you follow).
  const cat = KIND_CATEGORY[note.kind] ?? 'flight_day';
  const prefs = await prefsFor(run.svc, made.map((m) => m.user_id));
  const pushIds = made.filter((m) => commWants(prefs.get(m.user_id), cat, 'push')).map((m) => m.user_id);
  if (pushIds.length) run.pushed += await pushTo(run.svc, pushIds, { title: note.title, body: note.body, url: note.href, tag: note.tag });
  if (!note.email) return made.map((m) => m.user_id);
  for (const m of made) {
    if (!commWants(prefs.get(m.user_id), cat, 'email')) continue;
    if (run.emailsLeft <= 0) {
      run.emailCapped++;
      continue;
    }
    const to = await emailOf(run.svc, m.user_id);
    if (!to) continue;
    const ok = await sendEmail(run.svc, 'flight_day', to, { headline: note.title, detail: note.body, link: `${SITE}${note.href}` }, m.user_id, prefs.get(m.user_id));
    if (ok) {
      run.emailsLeft--;
      run.emailed++;
      await db(run.svc, `notifications?id=eq.${m.id}`, { method: 'PATCH', body: { emailed_at: new Date().toISOString() }, prefer: 'return=minimal' });
    }
  }
  return made.map((m) => m.user_id);
}

// ── The run ─────────────────────────────────────────────────────────────────────────────────────────

type WatchRow = {
  id: string;
  key: string;
  flight_number: string;
  depart_day: string;
  from_code: string;
  to_code: string | null;
  sched_dep: string | null;
  sched_arr: string | null;
  live: FlightLive | Record<string, never>;
  sent: Sent;
  checks: number;
  checked_at: string | null;
  next_check_at: string | null;
};
type Follower = { id: string; user_id: string; follower_id: string | null; email: string | null; name: string | null; token: string; status: string };
type Person = { id: string; plan: string; first_name: string | null; name: string | null };

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const firstName = (p: Person | undefined) => (p?.first_name?.trim() || p?.name?.trim().split(/\s+/)[0] || 'Your traveller').slice(0, 40);

export async function runWatch(svc: Me) {
  const started = Date.now();
  const now = Date.now();
  const cands = (await rpc<Cand[]>(svc, 'flight_watch_candidates', { p_from: day(-1), p_to: day(2) })) ?? [];

  // Segments in the window, and who's on each.
  const segs = new Map<string, Seg>();
  const onSeg = new Map<string, Map<string, Seg>>();
  const byPerson = new Map<string, Seg[]>();
  const seenItem = new Map<string, Seg[]>();
  for (const c of cands) {
    let list = seenItem.get(c.item_id);
    if (!list) seenItem.set(c.item_id, (list = segmentsOf(c)));
    for (const s of list) {
      const arr = s.arr ?? s.dep + 3 * HOUR;
      if (s.dep > now + 26 * HOUR || arr < now - 5 * HOUR) continue;
      if (!segs.has(s.key)) segs.set(s.key, s);
      if (!onSeg.has(s.key)) onSeg.set(s.key, new Map());
      onSeg.get(s.key)!.set(c.user_id, s);
      byPerson.set(c.user_id, [...(byPerson.get(c.user_id) ?? []), s]);
    }
  }
  if (!segs.size) {
    if (new Date().getUTCMinutes() < 5) await rpc(svc, 'prune_reliability_log', {});
    await rpc(svc, 'prune_flight_watches', {});
    return { flights: 0, calls: 0, notes: 0 };
  }

  // Watches: one per real flight.
  const keys = [...segs.keys()];
  const fresh = keys.map((k) => {
    const s = segs.get(k)!;
    return { key: k, flight_number: s.number, depart_day: s.day, from_code: s.from, to_code: s.to, sched_dep: new Date(s.dep).toISOString(), sched_arr: s.arr ? new Date(s.arr).toISOString() : null };
  });
  await db(svc, 'flight_watches?on_conflict=key', { method: 'POST', body: fresh, prefer: 'resolution=ignore-duplicates,return=minimal' });
  const watches = (await db<WatchRow[]>(svc, `flight_watches?select=*&key=in.${inList(keys)}`)) ?? [];

  const userIds = [...new Set(cands.map((c) => c.user_id))];
  const [settingRows, profiles, peopleRows, followers] = await Promise.all([
    db<(Settings & { user_id: string })[]>(svc, `flight_alert_settings?select=*&user_id=in.${inList(userIds)}`),
    db<Person[]>(svc, `profiles?select=id,plan,first_name,name&id=in.${inList(userIds)}`),
    db<{ watch_id: string; user_id: string; live: boolean }[]>(svc, `flight_watch_people?select=watch_id,user_id,live&watch_id=in.${inList(watches.map((w) => w.id))}`),
    db<Follower[]>(svc, `travel_followers?select=id,user_id,follower_id,email,name,token,status&status=eq.on&user_id=in.${inList(userIds)}`),
  ]);
  const followerIds = [...new Set((followers ?? []).map((f) => f.follower_id).filter((x): x is string => !!x))];
  const followerSettings = followerIds.length ? await db<(Settings & { user_id: string })[]>(svc, `flight_alert_settings?select=*&user_id=in.${inList(followerIds)}`) : [];
  const settings = new Map<string, Settings>();
  for (const r of [...(settingRows ?? []), ...(followerSettings ?? [])]) settings.set(r.user_id, { ...DEFAULTS, ...r });
  const person = new Map((profiles ?? []).map((p) => [p.id, p]));
  const live = new Map((peopleRows ?? []).map((r) => [`${r.watch_id}|${r.user_id}`, r.live]));
  const run: Run = { svc, settings, emailsLeft: 0, sent: 0, pushed: 0, emailed: 0, emailCapped: 0, log: [] };
  const recentEmails = await db<{ id: string }[]>(svc, `notifications?select=id&kind=in.(flight,flight_follow)&emailed_at=gte.${new Date(now - 24 * HOUR).toISOString()}&limit=${EMAILS_PER_DAY}`);
  run.emailsLeft = Math.max(0, EMAILS_PER_DAY - (recentEmails?.length ?? EMAILS_PER_DAY));

  let calls = 0;
  let failed = 0;
  let capped = 0;
  let outOfTime = 0;
  let noKey = 0;
  const ordered = [...watches].sort((a, b) => (segs.get(a.key)?.dep ?? 0) - (segs.get(b.key)?.dep ?? 0));
  for (const w of ordered) {
    if (Date.now() - started > TIME_BUDGET_MS) {
      outOfTime = ordered.length - ordered.indexOf(w);
      break;
    }
    const seg = segs.get(w.key);
    const people = onSeg.get(w.key);
    if (!seg || !people) continue;
    const enabled = [...people.keys()].filter((u) => settingsOf(run, u).enabled);

    // Live updates this month: decided once per person per flight, from a day before.
    if (now >= seg.dep - 26 * HOUR) {
      for (const u of enabled) {
        if (live.has(`${w.id}|${u}`)) continue;
        const p = person.get(u);
        const me: Me = { ...svc, id: u, plan: p?.plan ?? 'free' };
        // Free gets the reminders only: no live updates, and its Travel credits are never spent on them.
        const use = LIVE_FLIGHT_DAY_PLANS.includes(me.plan as PlanId)
          ? await allowUse(me, 'flight_watch', `Live flight updates: ${prettyNumber(w.flight_number)} ${w.depart_day}`)
          : { ok: false, via: 'plan' };
        live.set(`${w.id}|${u}`, use.ok);
        await db(svc, 'flight_watch_people?on_conflict=watch_id,user_id', { method: 'POST', body: { watch_id: w.id, user_id: u, live: use.ok, via: use.via }, prefer: 'resolution=ignore-duplicates,return=minimal' });
      }
    }
    const liveUsers = enabled.filter((u) => live.get(`${w.id}|${u}`));

    // A paid check, if one is due and someone gets live updates.
    let cur: FlightLive | null = 'state' in (w.live ?? {}) ? (w.live as FlightLive) : null;
    let sent: Sent = w.sent ?? {};
    let checks = w.checks;
    let events: FlightEvent[] = [];
    const t0 = planTimes(cur, seg.dep, seg.arr);
    const due = w.next_check_at ? Date.parse(w.next_check_at) : nextCheckAt({ ...t0, live: cur, checks, now });
    let checked = false;
    let callFailed = false;
    const isDue = liveUsers.length > 0 && due !== null && due <= now;
    if (isDue && !aeroDataBoxReady()) noKey++;
    else if (isDue && calls >= MAX_CALLS) capped++;
    else if (isDue) {
      calls++;
      checks++;
      checked = true;
      try {
        const f = pickAdb(await adbFlights(w.flight_number, w.depart_day), w.from_code);
        cur = f ? liveFromAdb(f) : { state: 'unknown', notFound: true, at: new Date().toISOString() };
        const r = liveEvents(cur, sent);
        events = r.events;
        sent = r.sent;
        // The first look came after take-off: live alerts before it were missed (it was added late, or runs stalled).
        if (!w.checked_at && now > t0.dep) {
          run.log.push({ area: 'flight', kind: 'first_check_late', ok: false, ref: w.key, lagMin: (now - t0.dep) / MIN, detail: { people: liveUsers.length } });
        }
        if (cur.notFound) run.log.push({ area: 'flight', kind: 'not_found', ok: false, ref: w.key, detail: { checks } });
      } catch (e) {
        // Try again in 5 minutes.
        callFailed = true;
        failed++;
        run.log.push({ area: 'flight', kind: 'check_failed', ok: false, ref: w.key, note: errText(e), detail: { checks } });
      }
    }
    const t = planTimes(cur, seg.dep, seg.arr);
    const next = liveUsers.length ? nextCheckAt({ ...t, live: cur, checks, now: now + (checked ? MIN : 0), failed: callFailed }) : null;

    // Live alerts to travellers (by their switches) and followers.
    for (const e of events) {
      const kindOn = (u: string) => {
        const s = settingsOf(run, u);
        return e.type === 'gate' ? s.gate : e.type === 'delay' || e.type === 'ontime' ? s.delay : true;
      };
      const note = cur ? travellerNote(e, w, cur, seg) : null;
      const got = note ? await deliver(run, liveUsers.filter(kindOn), note, { flight: w.key, tripId: seg.tripId }) : [];
      if (cur) {
        const timing = alertTiming(e.type, cur, t.dep, Date.now());
        run.log.push({
          area: 'flight',
          kind: `alert_${e.type}`,
          ok: timing.ok,
          ref: w.key,
          lagMin: timing.lagMin,
          note: note?.title ?? null,
          detail: { measure: timing.measure, told: got.length, travellers: liveUsers.length, checks },
        });
      }
      for (const u of liveUsers) {
        const who = firstName(person.get(u));
        const fn = cur ? followerNote(e, who, w, cur, seg) : null;
        if (!fn) continue;
        for (const f of (followers ?? []).filter((x) => x.user_id === u)) {
          if (f.follower_id) {
            if (people.has(f.follower_id)) continue; // On the same flight: they know.
            await deliver(run, [f.follower_id], { kind: 'flight_follow', title: fn.title, body: fn.body, href: `/follow/${f.token}`, key: `follow:${w.key}:${u}:${fn.key}`, email: false, tag: fn.tag });
          } else if (f.email && e.type !== 'dep') {
            const mark = `${f.id}:${fn.key}`;
            if (sent.f?.includes(mark) || run.emailsLeft <= 0) continue;
            const ok = await sendEmail(run.svc, 'flight_share_update', f.email, {
              headline: fn.title,
              detail: fn.body,
              who,
              link: `${SITE}/follow/${f.token}`,
              stop_link: `${SITE}/follow/${f.token}?stop=1`,
            });
            if (ok) {
              run.emailsLeft--;
              run.emailed++;
              sent = { ...sent, f: [...(sent.f ?? []), mark].slice(-40) };
            }
          }
        }
      }
    }

    // Free reminders from the times alone: check-in a day before, and when to leave.
    const gone = !!cur && ['departed', 'landed', 'cancelled', 'diverted'].includes(cur.state);
    if (seg.first && !gone) {
      const { dep } = t;
      if (now >= dep - 24 * HOUR && now < dep - HOUR) {
        const ids = enabled.filter((u) => settingsOf(run, u).checkin && people.get(u)?.first);
        const n = prettyNumber(w.flight_number);
        const got = await deliver(run, ids, {
          kind: 'flight',
          title: `Check in for ${n} to ${cityOf(seg.to ?? w.to_code)}`,
          body: `Online check-in usually opens 24 hours before. Leaves ${cityOf(w.from_code)} (${w.from_code}) ${localTime(dep, w.from_code)}${cur?.depTerminal ? `, Terminal ${cur.depTerminal}` : ''}.`,
          href: `/trips/${seg.tripId}`,
          key: `flight:${w.key}:checkin`,
          email: true,
          tag: `flight-${w.key}`,
        }, { flight: w.key, tripId: seg.tripId });
        if (got.length) run.log.push({ area: 'flight', kind: 'checkin', ref: w.key, lagMin: (dep - now) / MIN, detail: { measure: 'lead', told: got.length } });
      }
      for (const u of enabled) {
        const s = settingsOf(run, u);
        if (!s.leave || !people.get(u)?.first) continue;
        // Already at an airport: another flight of theirs lands in the 8 hours before this one.
        if ((byPerson.get(u) ?? []).some((o) => o.key !== w.key && o.arr && o.arr <= dep && o.arr > dep - 8 * HOUR)) continue;
        const by = dep - seg.bufferH * HOUR;
        const leaveAt = by - s.leave_minutes * MIN;
        if (now < leaveAt - 5 * MIN || now > dep - 45 * MIN) continue;
        const n = prettyNumber(w.flight_number);
        const got = await deliver(run, [u], {
          kind: 'flight',
          title: `Time to leave for ${w.from_code}`,
          body: `${n} leaves ${localTime(dep, w.from_code)}${cur?.depGate ? ` from gate ${cur.depGate}` : ''}. Leave by ${localTime(leaveAt, w.from_code)} to be there by ${localTime(by, w.from_code)} (${seg.bufferH}h before, with ${s.leave_minutes} min to get there).`,
          href: `/trips/${seg.tripId}`,
          key: `flight:${w.key}:leave`,
          email: false,
          tag: `flight-${w.key}`,
        }, { flight: w.key, tripId: seg.tripId });
        // Late = more than 15 minutes after they should have left.
        if (got.length) run.log.push({ area: 'flight', kind: 'leave', ok: now <= leaveAt + 15 * MIN, userId: u, ref: w.key, lagMin: (now - leaveAt) / MIN, detail: { measure: 'late' } });
      }
    }

    await db(svc, `flight_watches?id=eq.${w.id}`, {
      method: 'PATCH',
      body: {
        live: cur ?? {},
        sent,
        checks,
        ...(checked ? { checked_at: new Date().toISOString() } : {}),
        next_check_at: next ? new Date(next).toISOString() : null,
        ...(cur?.schedDep ? { sched_dep: cur.schedDep } : {}),
        ...(cur?.schedArr ? { sched_arr: cur.schedArr } : {}),
      },
      prefer: 'return=minimal',
    });
  }
  // Runs that couldn't do everything: a check waited for the next run (or there's no key to check with).
  if (capped || outOfTime || noKey || failed) {
    run.log.push({
      area: 'run',
      kind: noKey ? 'no_flight_key' : capped ? 'calls_capped' : outOfTime ? 'out_of_time' : 'checks_failed',
      ok: false,
      note: [noKey ? `${noKey} due without AERODATABOX_KEY` : '', capped ? `${capped} due past ${MAX_CALLS} calls` : '', outOfTime ? `${outOfTime} not reached in time` : '', failed ? `${failed} failed` : '']
        .filter(Boolean)
        .join(', '),
      detail: { flights: watches.length, calls, ms: Date.now() - started },
    });
  }
  if (run.emailCapped) run.log.push({ area: 'run', kind: 'email_cap', ok: false, note: `${run.emailCapped} alert emails not sent: flight emails hit ${EMAILS_PER_DAY} in 24 hours` });
  await logReliability(svc, run.log);
  if (new Date().getUTCMinutes() < 5) {
    await rpc(svc, 'prune_flight_watches', {});
    await rpc(svc, 'prune_reliability_log', {});
  }
  return { flights: watches.length, calls, failed, capped, notes: run.sent, pushed: run.pushed, emailed: run.emailed };
}

// ── A follower's page ───────────────────────────────────────────────────────────────────────────────

async function followPage(svc: Me, token: string): Promise<Response> {
  const [f] = (await db<Follower[]>(svc, `travel_followers?select=id,user_id,follower_id,email,name,token,status&token=eq.${encodeURIComponent(token)}`)) ?? [];
  if (!f) return reply({ error: 'This link doesn’t work any more.' }, 404);
  const [p] = (await db<Person[]>(svc, `profiles?select=id,plan,first_name,name&id=eq.${f.user_id}`)) ?? [];
  const cands = (await rpc<Cand[]>(svc, 'flight_watch_candidates', { p_from: day(-1), p_to: day(14), p_user: f.user_id })) ?? [];
  const now = Date.now();
  const segs = cands.flatMap((c) => segmentsOf(c)).filter((s) => (s.arr ?? s.dep + 3 * HOUR) > now - 12 * HOUR);
  const uniq = [...new Map(segs.map((s) => [s.key, s])).values()].sort((a, b) => a.dep - b.dep).slice(0, 12);
  const watches = uniq.length ? ((await db<WatchRow[]>(svc, `flight_watches?select=key,live&key=in.${inList(uniq.map((s) => s.key))}`)) ?? []) : [];
  const liveBy = new Map(watches.map((w) => [w.key, 'state' in (w.live ?? {}) ? (w.live as FlightLive) : null]));
  const flights: FollowFlight[] = uniq.map((s) => {
    const l = liveBy.get(s.key) ?? null;
    const t = planTimes(l, s.dep, s.arr);
    return {
      key: s.key,
      number: prettyNumber(s.number),
      airline: s.airline,
      from: s.from,
      fromCity: cityOf(s.from),
      to: s.to,
      toCity: cityOf(s.to),
      dep: new Date(t.dep).toISOString(),
      arr: t.arr ? new Date(t.arr).toISOString() : null,
      depLocal: localTime(t.dep, s.from),
      arrLocal: localTime(t.arr, s.to),
      depDay: s.day,
      live: l,
    };
  });
  return reply({ name: firstName(p), status: f.status as FollowPage['status'], byEmail: !!f.email, flights } satisfies FollowPage);
}

// ── Handlers ────────────────────────────────────────────────────────────────────────────────────────

async function allowedRun(svc: Me, request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') === `Bearer ${secret}`) return true;
  const given = request.headers.get('x-watch-key') ?? '';
  if (given.length < 32) return false;
  const [row] = (await db<{ key: string }[]>(svc, 'flight_watch_key?select=key&id=eq.1')) ?? [];
  return !!row && row.key === given;
}

export async function GET(request: Request): Promise<Response> {
  const svc = serviceMe();
  const params = new URL(request.url).searchParams;
  if (params.get('op') === 'push-key') return reply({ key: pushReady() ? pushPublicKey() : '' });
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  const token = params.get('follow');
  if (token) return /^[0-9a-f]{32}$/.test(token) ? followPage(svc, token) : reply({ error: 'This link doesn’t work.' }, 404);
  if (!(await allowedRun(svc, request))) return reply({ error: 'Not allowed.' }, 401);
  // Two runs at once (a slow run and the next tick) would double up: skip if one started in the last 4 minutes.
  const [k] = (await db<{ last_run_at: string | null }[]>(svc, 'flight_watch_key?select=last_run_at&id=eq.1')) ?? [];
  if (k?.last_run_at && Date.now() - Date.parse(k.last_run_at) < 4 * MIN) return reply({ skipped: 'ran recently' });
  await db(svc, 'flight_watch_key?id=eq.1', { method: 'PATCH', body: { last_run_at: new Date().toISOString() }, prefer: 'return=minimal' });
  return reply(await runWatch(svc));
}

export async function POST(request: Request): Promise<Response> {
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up yet.' }, 503);
  let body: { op?: unknown; token?: unknown; id?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const op = typeof body.op === 'string' ? body.op : '';

  if (op === 'confirm' || op === 'stop') {
    const token = typeof body.token === 'string' && /^[0-9a-f]{32}$/.test(body.token) ? body.token : '';
    if (!token) return reply({ error: 'This link doesn’t work.' }, 404);
    const done = await db<{ id: string }[]>(svc, `travel_followers?token=eq.${token}`, {
      method: 'PATCH',
      body: op === 'confirm' ? { status: 'on', confirmed_at: new Date().toISOString() } : { status: 'off' },
      prefer: 'return=representation',
    });
    if (!done?.length) return reply({ error: 'This link doesn’t work any more.' }, 404);
    return reply({ status: op === 'confirm' ? 'on' : 'off' });
  }

  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return reply({ error: 'Sign in first.' }, 401);

  if (op === 'invite') {
    const id = typeof body.id === 'string' && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : '';
    const [f] = (await db<(Follower & { invited_at: string | null })[]>(svc, `travel_followers?select=*&id=eq.${id}&user_id=eq.${user.id}`)) ?? [];
    if (!f || !f.email) return reply({ error: 'Who’s that?' }, 404);
    if (f.status !== 'pending') return reply({ ok: true, status: f.status });
    if (f.invited_at && Date.now() - Date.parse(f.invited_at) < 24 * HOUR) return reply({ error: 'We sent them the email already today.' }, 429);
    const [p] = (await db<Person[]>(svc, `profiles?select=id,plan,first_name,name&id=eq.${user.id}`)) ?? [];
    const who = firstName(p);
    const ok = await sendEmail(svc, 'flight_share_invite', f.email, { who, greeting: f.name ? `Hi ${f.name}, ` : '', confirm_link: `${SITE}/follow/${f.token}?confirm=1` });
    if (!ok) return reply({ error: 'Email isn’t set up yet, so the invite wasn’t sent.' }, 503);
    await db(svc, `travel_followers?id=eq.${f.id}`, { method: 'PATCH', body: { invited_at: new Date().toISOString() }, prefer: 'return=minimal' });
    return reply({ ok: true });
  }

  if (op === 'push-test') {
    if (!pushReady()) return reply({ error: 'Push isn’t set up on the server yet.' }, 503);
    const n = await pushTo(svc, [user.id], { title: 'Flight alerts are on', body: 'This is how gate changes and delays will show up on this device.', url: '/settings/notifications', tag: 'push-test' });
    return reply({ sent: n });
  }

  return reply({ error: 'Unknown request.' }, 400);
}


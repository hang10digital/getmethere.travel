/// <reference types="node" />
/**
 * Trip check alerts (Traveller and up).
 *
 *   GET /api/trip-check-alerts     Vercel Cron, once a day (vercel.json, CRON_SECRET).
 *
 * Runs the same plain rules as the Trip check card (src/lib/trip-check.ts: nights with no stay, no way between two
 * towns, clashes, tight connections, a stay past the flight home, a hire car with no drop-off) over every trip that
 * starts within WINDOW_DAYS and hasn't ended. New problems become one 🔔 notification per trip for its planners,
 * and the 10-minute run in api/email.ts emails and pushes it ('trip_check', Trip activity category).
 *
 * Paid like invites: a trip qualifies when its owner or one of its planner-role members is on a paid plan
 * (TRIP_CHECK_ALERT_PLANS). Each problem is told once: the issue ids we've already sent are kept on the earlier
 * notifications for the trip (data.issueIds), so a problem someone decided is fine doesn't come back every day.
 * Seeing Trip check on the trip page stays free on every plan (it leads to stay links).
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET. Needs notifications.sql and plan-reshuffle.sql.
 */
import { TRIP_CHECK_ALERT_PLANS } from '../src/lib/plans';
import { checkTrip, type TripIssue } from '../src/lib/trip-check';
import type { ItineraryItem, PlanId } from '../src/lib/types';
import { reply, serviceMe, type Me } from './_ai';
import { sdb } from './_email';

/** Trips that start within this many days (and haven't ended) are checked. */
const WINDOW_DAYS = 45;
/** Problems listed in one notification. */
const PER_NOTE = 3;
const MAX_TRIPS = 1500;
const TIME_BUDGET_MS = 240_000;

type TripRow = { id: string; title: string; owner_id: string; archived_at: string | null; is_template: boolean | null };
type MemberRow = { trip_id: string; user_id: string; role: string };
type ItemRow = { id: string; trip_id: string; category: string; subtype: string; title: string; day: string | null; sort_time: string | null; details: ItineraryItem['details'] };
type NoteRow = { data: { tripId?: string; issueIds?: string[] } | null };

const dayAfter = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const inList = (ids: string[]) => `(${ids.map(encodeURIComponent).join(',')})`;

function chunks<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

/** The notification for a trip's new problems. */
export function tripCheckNote(trip: { id: string; title: string }, fresh: TripIssue[]) {
  const top = fresh.slice(0, PER_NOTE);
  const more = fresh.length - top.length;
  const title = fresh.length === 1 ? `${trip.title}: ${top[0].title}` : `${trip.title}: ${fresh.length} things to sort out`;
  const body = `${top.map((i) => i.title).join(' · ')}${more > 0 ? ` · and ${more} more` : ''}`;
  return { title: title.slice(0, 200), body: body.slice(0, 600) };
}

export async function runAll(svc: Me) {
  const started = Date.now();
  const today = dayAfter(0);
  // Trips with a plan in the next WINDOW_DAYS days.
  const soon = (await sdb<{ trip_id: string }[]>(svc, `itinerary_items?select=trip_id&day=gte.${today}&day=lte.${dayAfter(WINDOW_DAYS)}&limit=20000`)) ?? [];
  const tripIds = [...new Set(soon.map((r) => r.trip_id))].slice(0, MAX_TRIPS);
  if (!tripIds.length) return { trips: 0, checked: 0, notified: 0 };

  const trips: TripRow[] = [];
  const members: MemberRow[] = [];
  for (const ids of chunks(tripIds, 150)) {
    trips.push(...((await sdb<TripRow[]>(svc, `trips?select=id,title,owner_id,archived_at,is_template&id=in.${inList(ids)}`)) ?? []));
    members.push(...((await sdb<MemberRow[]>(svc, `trip_members?select=trip_id,user_id,role&role=eq.planner&trip_id=in.${inList(ids)}`)) ?? []));
  }
  const live = trips.filter((t) => !t.archived_at && !t.is_template);
  const planners = new Map<string, string[]>();
  for (const t of live) planners.set(t.id, [t.owner_id]);
  for (const m of members) if (planners.has(m.trip_id) && !planners.get(m.trip_id)!.includes(m.user_id)) planners.get(m.trip_id)!.push(m.user_id);

  const people = [...new Set([...planners.values()].flat())];
  const plan = new Map<string, string>();
  for (const ids of chunks(people, 150)) {
    for (const p of (await sdb<{ id: string; plan: string }[]>(svc, `profiles?select=id,plan&id=in.${inList(ids)}`)) ?? []) plan.set(p.id, p.plan);
  }
  const paid = live.filter((t) => planners.get(t.id)!.some((u) => TRIP_CHECK_ALERT_PLANS.includes(plan.get(u) as PlanId)));

  let checked = 0;
  let notified = 0;
  for (const t of paid) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const rows = (await sdb<ItemRow[]>(svc, `itinerary_items?select=id,trip_id,category,subtype,title,day,sort_time,details&trip_id=eq.${t.id}&limit=400`)) ?? [];
    if (!rows.length) continue;
    // Still ahead: skip trips that have ended.
    const last = rows.reduce((m, r) => (r.day && r.day > m ? r.day : m), '');
    if (last && last < today) continue;
    const items = rows.map((r) => ({ id: r.id, category: r.category, subtype: r.subtype, title: r.title, day: r.day, time: r.sort_time?.slice(0, 5) ?? null, details: r.details ?? {} })) as unknown as ItineraryItem[];
    const problems = checkTrip(items).filter((i) => i.level === 'problem');
    checked++;
    if (!problems.length) continue;

    const earlier = (await sdb<NoteRow[]>(svc, `notifications?select=data&kind=eq.trip_check&data->>tripId=eq.${t.id}&limit=200`)) ?? [];
    const told = new Set(earlier.flatMap((n) => n.data?.issueIds ?? []));
    const fresh = problems.filter((i) => !told.has(i.id));
    if (!fresh.length) continue;

    const { title, body } = tripCheckNote(t, fresh);
    const ids = fresh.map((i) => i.id);
    const note = (user: string) => ({
      user_id: user,
      kind: 'trip_check',
      title,
      body,
      href: `/trips/${t.id}`,
      dedupe_key: `tripcheck:${t.id}:${today}`,
      data: { tripId: t.id, issueIds: ids },
    });
    const made = await sdb<{ id: string }[]>(svc, 'notifications?on_conflict=user_id,dedupe_key', {
      method: 'POST',
      body: planners.get(t.id)!.map(note),
      prefer: 'resolution=ignore-duplicates,return=representation',
    });
    if (made?.length) notified++;
  }
  return { trips: tripIds.length, paid: paid.length, checked, notified };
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

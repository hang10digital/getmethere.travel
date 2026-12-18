/// <reference types="node" />
/**
 * GET /cal/<token>.ics   (vercel.json rewrites it here as /api/trip-calendar?t=<token>)
 *
 * The live calendar link for a trip: Google Calendar, Apple Calendar and Outlook subscribe to it and keep
 * every plan up to date by themselves, instead of a one-time .ics download. Each person gets their own secret
 * link per trip (trip_calendar_tokens, group-trip-tools.sql); anyone who has the link can read the calendar,
 * like a Google "secret address", so it can be reset from Trip tools. The token is checked against the trip's
 * people on every request: someone removed from the trip stops getting updates.
 *
 * Planners get booking codes in the events, like the one-time file. Plans that are still options nobody has
 * picked from show once (the pick, or the first), like every other view.
 */
import { tripIcs } from '../src/lib/trip-calendar';
import { settled } from '../src/lib/options';
import type { ItineraryItem, Trip } from '../src/lib/types';
import { serviceMe } from './_ai';

type ItemRow = { id: string; trip_id: string; category: ItineraryItem['category']; subtype: string; day: string | null; sort_time: string | null; title: string; details: ItineraryItem['details'] | null; created_by: string | null; created_at: string; confirmation_code?: string | null };

const plain = (status: number, body: string) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const token = (url.searchParams.get('t') ?? '').replace(/\.ics$/i, '');
  if (!/^[0-9a-f]{64}$/i.test(token)) return plain(404, 'Not found');
  const db = serviceMe();
  if (!db) return plain(503, 'Calendar feeds aren’t set up on this site yet.');

  const get = async <T>(path: string): Promise<T | null> => {
    try {
      const res = await fetch(`${db.url}/rest/v1/${path}`, { headers: db.headers });
      return res.ok ? ((await res.json()) as T) : null;
    } catch {
      return null;
    }
  };

  const [link] = (await get<{ trip_id: string; user_id: string }[]>(`trip_calendar_tokens?select=trip_id,user_id&token=eq.${token.toLowerCase()}`)) ?? [];
  if (!link) return plain(404, 'Not found');
  const [trip] =
    (await get<{ id: string; owner_id: string; title: string; start_date: string | null; end_date: string | null; trip_members: { user_id: string; role: string }[] }[]>(
      `trips?select=id,owner_id,title,start_date,end_date,trip_members(user_id,role)&id=eq.${link.trip_id}&archived_at=is.null`,
    )) ?? [];
  if (!trip) return plain(404, 'Not found');
  const member = trip.trip_members.find((m) => m.user_id === link.user_id);
  if (trip.owner_id !== link.user_id && !member) return plain(404, 'Not found');
  const planner = trip.owner_id === link.user_id || member?.role === 'planner';

  // Planners' feeds carry confirmation numbers, which live apart from details (item-private-codes.sql).
  const cols = 'id,trip_id,category,subtype,day,sort_time,title,details,created_by,created_at';
  const where = `trip_id=eq.${trip.id}&day=not.is.null&limit=2000`;
  const rows =
    (planner ? await get<ItemRow[]>(`itinerary_items?select=${cols},confirmation_code:item_confirmation&${where}`) : null) ??
    (await get<ItemRow[]>(`itinerary_items?select=${cols}&${where}`)) ??
    [];
  const items: ItineraryItem[] = rows.map((r) => ({
    id: r.id,
    tripId: r.trip_id,
    category: r.category,
    subtype: r.subtype,
    day: r.day,
    time: r.sort_time ? r.sort_time.slice(0, 5) : null,
    title: r.title,
    details: r.confirmation_code ? { ...(r.details ?? {}), confirmation: r.confirmation_code } : (r.details ?? {}),
    createdBy: r.created_by ?? '',
    createdAt: r.created_at,
  }));
  const ics = tripIcs({ id: trip.id, title: trip.title, startDate: trip.start_date, endDate: trip.end_date } as Trip, settled(items), {
    url: `${url.protocol}//${url.host}/trips/${trip.id}`,
    bookings: planner,
  }).replace('METHOD:PUBLISH', 'METHOD:PUBLISH\r\nREFRESH-INTERVAL;VALUE=DURATION:PT1H\r\nX-PUBLISHED-TTL:PT1H');
  return new Response(ics, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="trip.ics"',
      'cache-control': 'private, no-cache',
      'x-robots-tag': 'noindex',
    },
  });
}

/// <reference types="node" />
/**
 * Daily visa and entry check (Vercel Cron, vercel.json, CRON_SECRET).
 *
 *   GET /api/entry-check
 *
 * For everyone who saved a nationality (Settings, private: traveller_private in nationality.sql) and has a trip
 * starting in the next 120 days (as its owner or going): works out the countries on the trip and, on their easiest
 * passport, whether any needs an online travel permit, e-visa or visa (src/lib/entry-check.ts). If so, one 🔔
 * (kind 'entry') for that trip. It is sent once: a new one only if what's needed changes (a new country on the
 * trip, or a rule change). Visa-free trips send nothing. No paid APIs, no Travel credits: free on every plan.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET. Needs nationality.sql (and notifications.sql).
 */
import { countryByCode, flag } from '../src/lib/countries';
import { cleanNationalities, needsAction, passportName, tripEntry, type EntryAnswer } from '../src/lib/entry-check';
import { tripCountries } from '../src/lib/place-country';
import { reply, rpc, serviceMe, type Me } from './_ai';

type DueRow = { user_id: string; nationalities: string[]; trip_id: string; title: string; start_date: string; places: string[] | null; arrivals: string[] | null };

const name = (code: string) => countryByCode(code)?.name ?? code;
const need = (a: EntryAnswer) => (a.kind === 'eta' ? 'an online travel permit' : a.kind === 'evisa' ? 'an e-visa' : a.kind === 'visa' ? 'a visa' : 'entry (not allowed right now)');

/** The 🔔 for one trip, or null when nothing needs doing. Exported for tests. */
export function entryNote(row: Pick<DueRow, 'nationalities' | 'title' | 'places' | 'arrivals'>): { title: string; body: string; key: string; todo: EntryAnswer[] } | null {
  const passports = cleanNationalities(row.nationalities);
  if (!passports.length) return null;
  const places = row.places?.length ? row.places : (row.arrivals ?? []);
  const todo = tripEntry(passports, tripCountries(places)).filter((a) => needsAction(a.kind));
  if (!todo.length) return null;
  const trip = row.title.trim() || 'your trip';
  const title =
    todo.length === 1
      ? `${flag(todo[0].dest)} ${name(todo[0].dest)} needs ${need(todo[0])} for ${trip}`
      : `${todo.length} countries on ${trip} need a permit or visa`;
  const body = todo
    .map((a) => `${name(a.dest)}: ${need(a)}${passports.length > 1 ? ` on your ${passportName(a.passport)}` : ''}`)
    .join(' · ')
    .concat('. Open the trip to see what to do and the official sites.');
  const key = `entry:${todo.map((a) => `${a.dest}-${a.passport}-${a.kind}`).sort().join(',')}`;
  return { title, body, key, todo };
}

async function runAll(svc: Me) {
  const rows = await rpc<DueRow[]>(svc, 'entry_check_due', { lim: 5000 });
  if (!rows) return { error: 'Run nationality.sql first.' };
  let sent = 0;
  let skipped = 0;
  for (const r of rows) {
    const note = entryNote(r);
    if (!note) {
      skipped++;
      continue;
    }
    try {
      const res = await fetch(`${svc.url}/rest/v1/notifications?on_conflict=user_id,dedupe_key`, {
        method: 'POST',
        headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({
          user_id: r.user_id,
          kind: 'entry',
          title: note.title.slice(0, 200),
          body: note.body.slice(0, 600),
          href: `/trips/${r.trip_id}`,
          dedupe_key: `${note.key}:${r.trip_id}`.slice(0, 200),
          data: { tripId: r.trip_id, countries: note.todo.map((a) => ({ country: a.dest, passport: a.passport, kind: a.kind })) },
        }),
      });
      if (res.ok && ((await res.json()) as unknown[]).length) sent++;
    } catch {
      // One failed insert doesn't stop the rest; it's tried again tomorrow.
    }
  }
  return { trips: rows.length, sent, nothingNeeded: skipped };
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

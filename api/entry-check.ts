/// <reference types="node" />
/**
 * Daily visa, entry and advisory check (Vercel Cron, vercel.json, CRON_SECRET).
 *
 *   GET /api/entry-check
 *
 * For everyone who saved a nationality (Settings, private: traveller_private in nationality.sql) and has a trip
 * starting in the next 120 days (as its owner or going): works out the countries on the trip and, on their easiest
 * passport, whether any needs an online travel permit, e-visa or visa (src/lib/entry-check.ts). If so, one 🔔
 * (kind 'entry') for that trip. It is sent once: a new one only if what's needed changes (a new country on the
 * trip, or a rule change). When the apply-by date comes (APPLY_LEAD_DAYS before the trip), "Time to apply".
 * For everyone on a trip (nationality or not): a 🔔 when a country on it is at US advisory level 3 or 4, again if
 * the level changes. Visa-free, safe trips send nothing. No paid APIs, no Travel credits: free on every plan.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET. Needs nationality.sql (and notifications.sql).
 */
import { countryByCode, flag } from '../src/lib/countries';
import { codeForAdvisoryName } from '../src/lib/advisory-names';
import { applyBy, cleanNationalities, needsAction, passportName, tripEntry, type EntryAnswer } from '../src/lib/entry-check';
import { tripCountries } from '../src/lib/place-country';
import { fetchAdvisories } from './_advisories';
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

type Note = { title: string; body: string; key: string; data: Record<string, unknown> };

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "Time to apply": the apply-by date for a permit, e-visa or visa on the trip has come. One per country. */
export function applyNotes(row: Pick<DueRow, 'nationalities' | 'title' | 'places' | 'arrivals' | 'start_date'>, today: string): Note[] {
  const passports = cleanNationalities(row.nationalities);
  if (!passports.length || row.start_date <= today) return [];
  const places = row.places?.length ? row.places : (row.arrivals ?? []);
  return tripEntry(passports, tripCountries(places))
    .filter((a) => needsAction(a.kind) && a.kind !== 'closed')
    .filter((a) => (applyBy(a, row.start_date) ?? '9999') <= today)
    .map((a) => ({
      title: `Time to apply: ${name(a.dest)} ${a.kind === 'eta' ? 'travel permit' : a.kind === 'evisa' ? 'e-visa' : 'visa'}`,
      body: `${row.title.trim() || 'Your trip'} starts ${longDay(row.start_date)}. Apply now on the official site so it’s ready in time${passports.length > 1 ? ` (on your ${passportName(a.passport)})` : ''}.`,
      key: `entry-due:${a.dest}-${a.passport}-${a.kind}`,
      data: { country: a.dest, passport: a.passport, kind: a.kind },
    }));
}

/** A country on the trip (not one of yours) at US travel advisory level 3 or 4. Sent again if the level changes. */
export function advisoryNotes(row: Pick<DueRow, 'nationalities' | 'title' | 'places' | 'arrivals'>, levels: Map<string, { level: number; url: string }>): Note[] {
  const mine = new Set(cleanNationalities(row.nationalities));
  const places = row.places?.length ? row.places : (row.arrivals ?? []);
  return tripCountries(places)
    .filter((c) => !mine.has(c))
    .map((c) => ({ c, a: levels.get(c) }))
    .filter((x): x is { c: string; a: { level: number; url: string } } => !!x.a && x.a.level >= 3)
    .map(({ c, a }) => ({
      title: `${flag(c)} ${name(c)} is at travel advisory level ${a.level}`,
      body: `The US State Department says ${a.level === 4 ? '“Do not travel”' : '“Reconsider travel”'} for ${name(c)}, on your trip ${row.title.trim() || ''}. Some regions can differ: read the full advisory and check your insurance still covers you.`,
      key: `advisory:${c}:${a.level}`,
      data: { country: c, level: a.level, link: a.url },
    }));
}

async function runAll(svc: Me) {
  const rows = await rpc<DueRow[]>(svc, 'entry_check_due', { lim: 5000 });
  if (!rows) return { error: 'Run nationality.sql first.' };
  const today = new Date().toISOString().slice(0, 10);
  // Live US advisory levels, best (lowest) level per country, as the country page shows.
  const levels = new Map<string, { level: number; url: string }>();
  for (const a of (await fetchAdvisories().catch(() => null)) ?? []) {
    const code = codeForAdvisoryName(a.country);
    if (code && (!levels.has(code) || a.level < levels.get(code)!.level)) levels.set(code, { level: a.level, url: a.url });
  }
  let sent = 0;
  let quiet = 0;
  for (const r of rows) {
    const entry = entryNote(r);
    const notes: Note[] = [
      ...(entry ? [{ title: entry.title, body: entry.body, key: entry.key, data: { countries: entry.todo.map((a) => ({ country: a.dest, passport: a.passport, kind: a.kind })) } }] : []),
      ...applyNotes(r, today),
      ...advisoryNotes(r, levels),
    ];
    if (!notes.length) quiet++;
    for (const n of notes) {
      try {
        const res = await fetch(`${svc.url}/rest/v1/notifications?on_conflict=user_id,dedupe_key`, {
          method: 'POST',
          headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'resolution=ignore-duplicates,return=representation' },
          body: JSON.stringify({
            user_id: r.user_id,
            kind: 'entry',
            title: n.title.slice(0, 200),
            body: n.body.slice(0, 600),
            href: `/trips/${r.trip_id}`,
            dedupe_key: `${n.key}:${r.trip_id}`.slice(0, 200),
            data: { tripId: r.trip_id, ...n.data },
          }),
        });
        if (res.ok && ((await res.json()) as unknown[]).length) sent++;
      } catch {
        // One failed insert doesn't stop the rest; it's tried again tomorrow.
      }
    }
  }
  return { trips: rows.length, sent, nothingToSay: quiet, advisories: levels.size };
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

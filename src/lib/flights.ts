/**
 * Look up a flight by its number and the day it leaves, from our /api/flight-lookup (AeroDataBox schedules).
 * Used by the Add to your trip form: type "NH105" and the date, and the airports, terminals and local times
 * fill in. Answers are kept for the session, and failed ones are forgotten so the next try asks again.
 */
import type { LookedUpFlight, LookupAnswer } from '../../api/flight-lookup';
import { apiBase } from './affiliate';
import { supabase } from './supabase';

export type { LookedUpFlight, LookupEnd } from '../../api/flight-lookup';

/** Why a lookup found nothing: shown to the person in plain words by lookupMessage(). */
export type LookupProblem = 'none' | 'bad-number' | 'bad-date' | 'sign-in' | 'slow-down' | 'not-configured' | 'failed';

export type LookupResult = { flights: LookedUpFlight[]; problem?: LookupProblem };

/** "nh 105" → "NH105". */
export const cleanFlightNumber = (v: string) => v.replace(/[\s-]+/g, '').toUpperCase();

/** Two-letter (or three-letter ICAO) airline code then 1-4 digits, e.g. NH105, BA9, U21234, AAL100. */
export const looksLikeFlightNumber = (v: string) => /^([A-Z0-9]{2}|[A-Z]{3})\d{1,4}[A-Z]?$/.test(cleanFlightNumber(v));

const memo = new Map<string, Promise<LookupResult>>();

export function lookupFlight(flightNumber: string, date: string): Promise<LookupResult> {
  const number = cleanFlightNumber(flightNumber);
  const key = `${number}:${date}`;
  let p = memo.get(key);
  if (!p) {
    p = (async (): Promise<LookupResult> => {
      try {
        const session = supabase ? (await supabase.auth.getSession()).data.session : null;
        const q = new URLSearchParams({ number, date });
        const r = await fetch(`${apiBase()}/api/flight-lookup?${q}`, { headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
        const body = (await r.json().catch(() => ({ flights: [], error: 'failed' }))) as LookupAnswer;
        const flights = body.flights ?? [];
        if (flights.length) return { flights };
        const known: LookupProblem[] = ['bad-number', 'bad-date', 'sign-in', 'slow-down', 'not-configured'];
        const problem = body.error ? (known.includes(body.error as LookupProblem) ? (body.error as LookupProblem) : 'failed') : 'none';
        return { flights: [], problem };
      } catch {
        return { flights: [], problem: 'failed' };
      }
    })();
    memo.set(key, p);
    void p.then((a) => a.problem && a.problem !== 'none' && memo.delete(key));
  }
  return p;
}

/** What to tell the person when a lookup found nothing. */
export function lookupMessage(problem: LookupProblem, number: string): string {
  switch (problem) {
    case 'none':
      return `We couldn’t find ${number} on that date. Check the number and the day it leaves, or enter it yourself.`;
    case 'bad-number':
      return 'Flight numbers look like NH105 or BA 287: the airline’s code, then the number.';
    case 'bad-date':
      return 'We can look up flights up to a year either side of today. Enter this one yourself.';
    case 'sign-in':
      return 'Sign in to look up flights, or enter it yourself.';
    case 'slow-down':
      return 'That’s a lot of lookups for now. Try again in a while, or enter it yourself.';
    case 'not-configured':
      return 'Flight lookup isn’t switched on yet. Enter it yourself for now.';
    default:
      return 'Flight lookup isn’t answering right now. Try again, or enter it yourself.';
  }
}

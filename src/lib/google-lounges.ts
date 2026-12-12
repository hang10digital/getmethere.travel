import { useEffect, useState } from 'react';

import { airportByCode, type Lounge } from './lounges';
import { airportLatLng, metresBetween } from './geocode';
import { googleBasics, hasGoogle, placeDetails, type GoogleBasics, type GoogleDetails } from './google-places';

/**
 * Google's own listing for a lounge: its photo for cards, and its rating, reviews and details for the
 * lounge page. A match found by name only counts when it's at the right airport (within 15 km) and
 * Google's name shares a real word with ours ("Centurion", "Sky Club"); otherwise it's the airport, a
 * cafe or another lounge, and we show nothing from it.
 */

const GENERIC = new Set('the and lounge lounges club airport international terminal by at of business first class premium'.split(' '));
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w));

const queryOf = (l: Lounge) => [l.name, l.terminal, airportByCode(l.airport)?.name ?? l.airport].filter(Boolean).join(', ');

export function isSameLounge(l: Lounge, found: { name?: string; location?: { lat: number; lng: number } } | null | undefined): boolean {
  if (!found?.name) return false;
  const at = airportLatLng(l.airport);
  if (at && found.location && metresBetween(at, found.location) > 15000) return false;
  const theirs = new Set(words(found.name));
  const ours = words(l.name);
  return ours.length ? ours.some((w) => theirs.has(w)) : false;
}

const matches = new Map<string, Promise<GoogleBasics | null>>();
const known = new Map<string, GoogleBasics | null>();

function lookup(l: Lounge): Promise<GoogleBasics | null> {
  let job = matches.get(l.id);
  if (!job) {
    job = googleBasics(queryOf(l))
      .then((b) => (isSameLounge(l, b) ? b : null))
      .catch(() => null)
      .then((b) => {
        known.set(l.id, b);
        return b;
      });
    matches.set(l.id, job);
  }
  return job;
}

/** Google's photo of this lounge, live (never stored). Null while looking, with no key, or with no sure match. */
export function useGoogleLoungePhoto(l: Lounge | null, skip = false): { url: string; credit: string; link?: string } | null {
  const id = l?.id ?? '';
  const [found, setFound] = useState<GoogleBasics | null>(known.get(id) ?? null);
  useEffect(() => {
    if (!l || skip || !hasGoogle) return;
    let live = true;
    void lookup(l).then((b) => live && setFound(b));
    return () => {
      live = false;
    };
    // The lounge id stands for the lounge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, skip]);
  const p = !skip && found?.photo;
  return p ? { url: p.url, credit: p.author ? `Photo: ${p.author} on Google Maps` : 'Photo: Google Maps', link: p.authorLink } : null;
}

/** Google's rating, reviews, hours and more for this lounge's page, when the match is sure. */
export function useGoogleLoungeDetails(l: Lounge | null): GoogleDetails | null {
  const id = l?.id ?? '';
  const [state, setState] = useState<{ id: string; details: GoogleDetails | null }>({ id: '', details: null });
  useEffect(() => {
    if (!l || !hasGoogle) return;
    let live = true;
    void lookup(l)
      .then((b) => (b ? placeDetails(b.id, 0) : null))
      .then((d) => live && setState({ id, details: d }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return state.id === id ? state.details : null;
}

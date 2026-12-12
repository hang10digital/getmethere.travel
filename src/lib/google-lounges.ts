import { useEffect, useState } from 'react';

import { airportByCode, type Lounge } from './lounges';
import { airportLatLng, metresBetween } from './geocode';
import { findPlaceId, googlePhotos, hasGoogle, placeDetails, type GoogleDetails } from './google-places';

/**
 * Google's own listing for a lounge, for the lounge page only (cards on lists make no Google calls): its
 * rating, hours, a photo when there's no free one, and reviews on tap. A match found by name only counts when it's at the right airport (within 15 km) and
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

const matches = new Map<string, Promise<GoogleDetails | null>>();

/**
 * Finds the lounge by name (free: id only), then makes the page's one Enterprise details call, whose name
 * and location also tell us whether Google found the right lounge. No separate matching call.
 */
function lookup(l: Lounge): Promise<GoogleDetails | null> {
  let job = matches.get(l.id);
  if (!job) {
    job = findPlaceId(queryOf(l))
      .then((id) => (id ? placeDetails(id) : null))
      .then((d) => (isSameLounge(l, d) ? d : null))
      .catch(() => null);
    matches.set(l.id, job);
  }
  return job;
}

/** Google's rating, hours and more for this lounge's page, when the match is sure. */
export function useGoogleLoungeDetails(l: Lounge | null): GoogleDetails | null {
  const id = l?.id ?? '';
  const [state, setState] = useState<{ id: string; details: GoogleDetails | null }>({ id: '', details: null });
  useEffect(() => {
    if (!l || !hasGoogle) return;
    let live = true;
    void lookup(l).then((d) => live && setState({ id, details: d }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return state.id === id ? state.details : null;
}

/** Google's first photo of the lounge, for its page when there's no free photo. One billed photo, once per visit. */
export function useGoogleLoungePhoto(google: GoogleDetails | null, skip: boolean): { url: string; credit: string; link?: string } | null {
  const [photo, setPhoto] = useState<{ id: string; url: string; credit: string; link?: string } | null>(null);
  const gid = google?.id ?? '';
  useEffect(() => {
    if (!google || skip || !google.photoRefs.length) return;
    let live = true;
    void googlePhotos(google.id, google.photoRefs, 0, 1).then(([p]) => {
      if (live && p) setPhoto({ id: google.id, url: p.url, credit: p.author ? `Photo: ${p.author} on Google Maps` : 'Photo: Google Maps', link: p.authorLink });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gid, skip]);
  return !skip && photo?.id === gid ? photo : null;
}

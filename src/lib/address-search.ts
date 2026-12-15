import { useEffect, useRef, useState } from 'react';

import { loadPlaceRowLite, searchCatalog, type CatalogPlace } from './api';
import { slug } from './discover';
import { geocode, type LatLng } from './geocode';
import { hasGoogle, newSessionToken, pickedPlace, suggestPlaces, type Suggestion } from './google-places';
import { LIMITS } from './limits';
import { startsAWord } from './place-fit';
import { osmDetails, usableAddress, type StoredPlaceInfo } from './place-info';
import { getState } from './store';

/** Our own places already cover what's typed when this many names contain it: Google isn't asked. */
const ENOUGH_OF_OURS = 3;

/** Google's types for a bare address (not a business or landmark), so its name isn't put in front. */
const STREET_TYPES = ['street_address', 'premise', 'subpremise', 'route', 'street_number', 'postal_code'];

export type AddressSuggestions = {
  ours: CatalogPlace[];
  google: Suggestion[];
  /** Ours covered it, so Google wasn't asked; a "Search Google" row can ask. */
  moreFromGoogle: boolean;
  askGoogle: () => void;
  /** The typing session's token, handed over (and ended) when a Google suggestion is picked. */
  takeSession: () => string;
};

/**
 * Suggestions for an address box as someone types: our own places first (free), then Google's for anything
 * else, a street address included. The same rules as the place search: nothing until 3 letters, a short
 * pause after typing, Google only when our catalog has fewer than 3 good matches, and one session token for
 * the typing and the pick (google-costs). `near` is the town this end of the plan is in, to put places
 * there first.
 */
export function useAddressSuggestions(typed: string, active: boolean, near?: string): AddressSuggestions {
  const q = typed.trim();
  const searching = active && q.length >= 3;
  const [ours, setOurs] = useState<CatalogPlace[]>([]);
  const [google, setGoogle] = useState<Suggestion[]>([]);
  const [moreFromGoogle, setMoreFromGoogle] = useState(false);
  // Google asked for on purpose ("Search Google"), for this text only.
  const [askedFor, setAskedFor] = useState<string | null>(null);
  const asked = askedFor === q;
  const [nearFound, setNearFound] = useState<{ near: string; at: LatLng | null } | null>(null);
  const nearAt = near && nearFound?.near === near ? nearFound.at : null;
  const session = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    if (near?.trim()) void geocode(near).then((at) => live && setNearFound({ near, at }));
    return () => {
      live = false;
    };
  }, [near]);

  useEffect(() => {
    if (!searching) return;
    let live = true;
    const t = setTimeout(async () => {
      const s = slug(q);
      const town = near?.split(',')[0].trim().toLowerCase();
      // Ours in this town match loosely; elsewhere a word must start with what's typed.
      const mine = (await searchCatalog(q, { near, limit: 4 })).filter(
        (p) => (town && p.location?.split(',')[0].trim().toLowerCase() === town) || startsAWord(p.name, s, slug(p.name)),
      );
      if (!live) return;
      setOurs(mine);
      if (!hasGoogle) return setGoogle([]);
      if (mine.filter((p) => slug(p.name).includes(s)).length >= ENOUGH_OF_OURS && !asked) {
        setGoogle([]);
        setMoreFromGoogle(true);
        return;
      }
      setMoreFromGoogle(false);
      session.current ??= newSessionToken();
      const found = await suggestPlaces(q, session.current, nearAt);
      if (!live) return;
      // A Google place we already have shows once, as ours.
      const known = new Set(mine.map((p) => p.googlePlaceId).filter(Boolean));
      const names = new Set(mine.map((p) => slug(p.name)));
      setGoogle(found.filter((g) => !known.has(g.placeId) && !names.has(slug(g.name))));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, searching, near, nearAt, asked]);

  return {
    // Results for older text stay hidden while not searching.
    ours: searching ? ours : [],
    google: searching ? google : [],
    moreFromGoogle: searching && moreFromGoogle,
    askGoogle: () => setAskedFor(q),
    takeSession: () => {
      const token = session.current ?? newSessionToken();
      session.current = null; // The pick ends this billing session.
      return token;
    },
  };
}

const clip = (s: string) => s.slice(0, LIMITS.itemPlace);

/** "Legoland California, 1 Legoland Dr, Carlsbad": the name in front unless the address already starts with it. */
const named = (name: string, address: string) => (address.toLowerCase().startsWith(name.toLowerCase()) ? address : `${name}, ${address}`);

/**
 * The address to save for one of our places: the street address stored on it (from OpenStreetMap), else one
 * OpenStreetMap finds now, else its name and town. `withName` puts the place's name in front, for a
 * "Departs from" or "Arrives at" (a stay's own Address row already has the name above it).
 */
export async function addressOfOurs(p: CatalogPlace, withName: boolean): Promise<string> {
  const townName = p.location?.split(',')[0].trim();
  await loadPlaceRowLite(p.placeKey);
  const info = getState().placeRows?.[p.placeKey]?.info as StoredPlaceInfo | undefined;
  let address = usableAddress(info?.osm?.address, townName);
  if (!address) {
    const query = townName && !p.name.toLowerCase().includes(townName.toLowerCase()) ? `${p.name}, ${townName}` : p.name;
    address = usableAddress((await osmDetails(query))?.address, townName);
  }
  if (!address) return clip(townName ? `${p.name}, ${townName}` : p.name);
  return clip(withName ? named(p.name, address) : address);
}

/**
 * The address to save for a Google suggestion. Google's own address can't be kept (its terms), so the street
 * address comes from OpenStreetMap; when OpenStreetMap doesn't know it, the suggestion's text the person
 * picked stays in the box for them to keep or change. Asking Google for the pick's town ends the typing
 * session at the lowest price (Essentials), as the place search does.
 */
export async function addressOfGoogle(s: Suggestion, token: string, withName: boolean): Promise<string> {
  const picked = `${s.name}${s.detail ? `, ${s.detail}` : ''}`;
  const street = !!s.types?.some((t) => STREET_TYPES.includes(t));
  const [, osm] = await Promise.all([pickedPlace(s.placeId, token).catch(() => null), osmDetails(picked)]);
  const address = usableAddress(osm?.address);
  if (!address) return clip(picked);
  return clip(withName && !street ? named(s.name, address) : address);
}

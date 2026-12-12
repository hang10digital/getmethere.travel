import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { everydayFromTypes } from './travel-rules';

/**
 * Google Places (New), called straight from the browser with a key restricted to our website.
 *
 * Google's terms let us keep a place's id for good, but nothing else it returns (hours, phone, address,
 * photos, its star rating). So we store only `googlePlaceId` and fetch the rest live when a page opens,
 * holding it in memory for the visit. Without EXPO_PUBLIC_GOOGLE_MAPS_API_KEY every function here returns
 * nothing and the app falls back to Wikipedia and OpenStreetMap.
 *
 * Cost notes (Google bills per request; a call is billed at the priciest field in its field mask):
 * - Finding an id by name (Text Search, `places.id` only) and asking for `id,photos` are IDs Only: free.
 * - Suggestions as you type end in an Essentials-only Place Details call (`pickedPlace`).
 * - A place or lounge page makes ONE Enterprise Place Details call (hours, phone, website, rating). Reviews
 *   are Enterprise + Atmosphere, so they load only when someone taps "Show Google reviews".
 * - Every Google photo shown is one Place Photo request. Photos are resolved once per visit (by place id
 *   and position) and only where a page has no free photo, or when someone taps "More photos".
 * - Cards on list and grid pages make no Google calls (`googleFirst` is off: free photos first).
 * - The map is OpenStreetMap; the Maps Embed API (also free) is off unless EXPO_PUBLIC_GOOGLE_MAPS_EMBED=1.
 */
export const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
export const hasGoogle = !!GOOGLE_KEY;

const BASE = 'https://places.googleapis.com/v1';

async function call<T>(path: string, fields: string, body?: object): Promise<T | null> {
  if (!GOOGLE_KEY) return null;
  try {
    const res = await fetch(`${BASE}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY, 'X-Goog-FieldMask': fields },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null; // Offline, blocked or over quota: the page shows what it has.
  }
}

/** A random id that groups one person's typing and their pick into one billed "session". */
export function newSessionToken(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** `everyday`: our reading of Google's types (travel-rules.ts), true for a barber or gym. Types aren't kept. */
export type Suggestion = { placeId: string; name: string; detail: string; everyday?: boolean };

/** Places matching what's typed so far ("hotel del co" → Hotel del Coronado, Orange Avenue, Coronado…). */
export async function suggestPlaces(input: string, sessionToken: string): Promise<Suggestion[]> {
  if (input.trim().length < 3) return [];
  type Res = {
    suggestions?: { placePrediction?: { placeId: string; types?: string[]; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } } }[];
  };
    // Autocomplete is billed per request whatever the mask; ask only for what's used.
  const data = await call<Res>(
    'places:autocomplete',
    'suggestions.placePrediction.placeId,suggestions.placePrediction.types,suggestions.placePrediction.structuredFormat',
    { input: input.trim(), sessionToken },
  );
  return (data?.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => !!p?.placeId)
    .map((p) => ({
      placeId: p.placeId,
      name: p.structuredFormat?.mainText?.text ?? '',
      detail: p.structuredFormat?.secondaryText?.text ?? '',
      everyday: everydayFromTypes(p.types),
    }))
    .filter((p) => p.name)
    .slice(0, 5);
}

/**
 * The town a picked suggestion is in, to fill the item's "Where". Asks for address parts only
 * (Essentials), which also closes the typing session at the lowest price.
 */
export async function pickedPlace(placeId: string, sessionToken: string): Promise<{ town?: string }> {
  type Part = { longText: string; types: string[] };
  const data = await call<{ addressComponents?: Part[] }>(`places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`, 'id,addressComponents');
  const parts = data?.addressComponents ?? [];
  const of = (type: string) => parts.find((p) => p.types.includes(type))?.longText;
  return { town: of('locality') ?? of('postal_town') ?? of('administrative_area_level_2') ?? of('administrative_area_level_1') };
}

export type GooglePhoto = { url: string; author?: string; authorLink?: string };

/** A photo Google lists for a place, not yet loaded (listing them is free; loading one is billed). */
export type GooglePhotoRef = { name: string; author?: string; authorLink?: string };

export type GoogleDetails = {
  /** Google's id for it. */
  id: string;
  /** Google's name for it, to check a match found by name. */
  name?: string;
  address?: string;
  phone?: string;
  website?: string;
  mapsLink?: string;
  rating?: number;
  ratingCount?: number;
  priceLevel?: string;
  /** "Monday: 9:00 AM – 5:00 PM", one line per day. */
  hours?: string[];
  openNow?: boolean;
  /** The photos Google has, unloaded. Load the ones you show with `googlePhotos`. */
  photoRefs: GooglePhotoRef[];
  /**
   * Where Google puts it. Never drawn on a non-Google map (Google's terms); only used to check that the
   * free coordinates we pin on the free map are for the same place.
   */
  location?: { lat: number; lng: number };
};

export type GoogleReview = {
  rating: number;
  text: string;
  /** "2 months ago", as Google words it. */
  when?: string;
  author: string;
  authorLink?: string;
  authorPhoto?: string;
};

// Enterprise tier, the most a page load asks for. No reviews (Enterprise + Atmosphere): see placeReviews.
const DETAIL_FIELDS =
  'id,displayName,formattedAddress,location,googleMapsUri,internationalPhoneNumber,websiteUri,rating,userRatingCount,priceLevel,regularOpeningHours,currentOpeningHours.openNow,photos';

type PhotoRes = { name: string; authorAttributions?: { displayName?: string; uri?: string }[] };
const refOf = (p: PhotoRes): GooglePhotoRef => ({ name: p.name, author: p.authorAttributions?.[0]?.displayName, authorLink: p.authorAttributions?.[0]?.uri });

const details = new Map<string, Promise<GoogleDetails | null>>();

/** Live details for a place or lounge page: one Enterprise call per place per visit, held in memory only. */
export function placeDetails(placeId: string): Promise<GoogleDetails | null> {
  if (!GOOGLE_KEY) return Promise.resolve(null);
  let job = details.get(placeId);
  if (!job) {
    type Res = {
      formattedAddress?: string;
      internationalPhoneNumber?: string;
      websiteUri?: string;
      googleMapsUri?: string;
      rating?: number;
      userRatingCount?: number;
      priceLevel?: string;
      regularOpeningHours?: { weekdayDescriptions?: string[] };
      currentOpeningHours?: { openNow?: boolean };
      location?: { latitude?: number; longitude?: number };
      displayName?: { text?: string };
      photos?: PhotoRes[];
    };
    job = call<Res>(`places/${encodeURIComponent(placeId)}`, DETAIL_FIELDS).then((d) =>
      d
        ? {
            id: placeId,
            name: d.displayName?.text,
            address: d.formattedAddress,
            phone: d.internationalPhoneNumber,
            website: d.websiteUri,
            mapsLink: d.googleMapsUri,
            rating: d.rating,
            ratingCount: d.userRatingCount,
            priceLevel: PRICE[d.priceLevel ?? ''],
            hours: d.regularOpeningHours?.weekdayDescriptions,
            openNow: d.currentOpeningHours?.openNow,
            location:
              d.location?.latitude !== undefined && d.location.longitude !== undefined ? { lat: d.location.latitude, lng: d.location.longitude } : undefined,
            photoRefs: (d.photos ?? []).map(refOf),
          }
        : null,
    );
    details.set(placeId, job);
  }
  return job;
}

const reviewJobs = new Map<string, Promise<GoogleReview[]>>();

/**
 * Up to five reviews Google picks as most relevant. Reviews are the Enterprise + Atmosphere tier, the
 * priciest, so they're asked for alone and only when someone taps to see them. Memory only, never stored.
 */
export function placeReviews(placeId: string): Promise<GoogleReview[]> {
  if (!GOOGLE_KEY) return Promise.resolve([]);
  let job = reviewJobs.get(placeId);
  if (!job) {
    type Res = {
      reviews?: {
        rating?: number;
        text?: { text?: string };
        originalText?: { text?: string };
        relativePublishTimeDescription?: string;
        authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
      }[];
    };
    job = call<Res>(`places/${encodeURIComponent(placeId)}`, 'reviews').then((d) =>
      (d?.reviews ?? [])
        .map((r) => ({
          rating: r.rating ?? 0,
          text: (r.text?.text ?? r.originalText?.text ?? '').trim(),
          when: r.relativePublishTimeDescription,
          author: r.authorAttribution?.displayName ?? 'A Google user',
          authorLink: r.authorAttribution?.uri,
          authorPhoto: r.authorAttribution?.photoUri,
        }))
        .filter((r) => r.rating > 0),
    );
    // A failed call can be tried again on the next tap.
    void job.then((list) => {
      if (!list.length) reviewJobs.delete(placeId);
    });
    reviewJobs.set(placeId, job);
  }
  return job;
}

const PHOTO_WIDTH = 1200;
const photoJobsByKey = new Map<string, Promise<string | null>>();

/**
 * The address of one Google photo, loaded once per visit. Each load is a billed Place Photo request, so
 * it's keyed by place id and position (photo names change between calls, the photos don't), and every
 * card, page and trip that shows the same photo shares the one request. `skipHttpRedirect` gives us the
 * image's own address to reuse. Never stored.
 */
function photoUri(placeId: string, index: number, ref: GooglePhotoRef): Promise<string | null> {
  const key = `${placeId}#${index}`;
  let job = photoJobsByKey.get(key);
  if (!job) {
    const media = `${BASE}/${ref.name}/media?maxWidthPx=${PHOTO_WIDTH}&key=${GOOGLE_KEY}`;
    job = fetch(`${media}&skipHttpRedirect=true`)
      .then(async (res) => (res.ok ? (((await res.json()) as { photoUri?: string }).photoUri ?? null) : null))
      // Blocked from reading the answer: the image tag can still load it directly.
      .catch(() => media);
    photoJobsByKey.set(key, job);
  }
  return job;
}

/** Load `count` of a place's Google photos starting at `from` (one billed request each, once per visit). */
export async function googlePhotos(placeId: string, refs: GooglePhotoRef[], from: number, count: number): Promise<GooglePhoto[]> {
  if (!GOOGLE_KEY) return [];
  const pick = refs.slice(from, from + count);
  const urls = await Promise.all(pick.map((r, i) => photoUri(placeId, from + i, r)));
  return pick.flatMap((r, i) => (urls[i] ? [{ url: urls[i]!, author: r.author, authorLink: r.authorLink }] : []));
}

const PRICE: Record<string, string> = {
  PRICE_LEVEL_INEXPENSIVE: '$',
  PRICE_LEVEL_MODERATE: '$$',
  PRICE_LEVEL_EXPENSIVE: '$$$',
  PRICE_LEVEL_VERY_EXPENSIVE: '$$$$',
};

// Ids found by name are kept in the browser: Google allows storing place ids.
const ID_CACHE = 'getmethere-google-ids-v1';
const ids: Record<string, string | null> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(ID_CACHE) ?? '{}');
  } catch {
    return {};
  }
})();

/**
 * Google's id for a place we only know by name ("Hotel del Coronado, Coronado"), for items added before
 * Google suggestions or typed by hand. Asks for the id only. Null when there's no key or no match.
 */
export async function findPlaceId(query: string): Promise<string | null> {
  if (!GOOGLE_KEY || !query.trim()) return null;
  if (query in ids) return ids[query];
  const data = await call<{ places?: { id: string }[] }>('places:searchText', 'places.id', { textQuery: query, pageSize: 1 });
  if (!data) return null; // Network trouble: try again next time.
  const id = data.places?.[0]?.id ?? null;
  ids[query] = id;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(ID_CACHE, JSON.stringify(ids));
    } catch {
      // Storage full: the id is still used for this visit.
    }
  }
  return id;
}

// Query parameters that only tell a site where the visit came from. Everything else is kept, since some
// hotel sites need theirs (a property code, say).
const TRACKING = /^(utm_|y_source$|seo_?id$|gclid$|gbraid$|wbraid$|fbclid$|msclkid$|mc_|icid$|cid$|scid$|src$|source$|ref$|wt\.|cmpid$|campaign|partner_?id$|iata$)/i;

/** A website without tracking, and its short form to show: "https://www.hoteldel.com/?SEO_id=…" → hoteldel.com. */
export function cleanWebsite(raw: string): { url: string; label: string } {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
    u.hash = '';
    return { url: u.toString().replace(/\?$/, ''), label: u.hostname.replace(/^www\./, '') };
  } catch {
    return { url: raw, label: raw.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '') };
  }
}

/**
 * Whether to use Google's embedded map. Off until EXPO_PUBLIC_GOOGLE_MAPS_EMBED=1 is set, because a key
 * without the Maps Embed API shows Google's raw error page in the frame and the page can't tell.
 */
export const hasGoogleEmbed = !!GOOGLE_KEY && process.env.EXPO_PUBLIC_GOOGLE_MAPS_EMBED === '1';

/** A Google map of the place, for an iframe. The Maps Embed API is free. */
export function embedMapUrl(placeId: string): string | null {
  return hasGoogleEmbed ? `https://www.google.com/maps/embed/v1/place?key=${GOOGLE_KEY}&q=place_id:${encodeURIComponent(placeId)}` : null;
}

/** The first `count` Google photos of a place, loaded live (each one billed once per visit). */
export function useGooglePhotos(g: GoogleDetails | null, count: number): GooglePhoto[] {
  const key = g && count ? `${g.id}|${count}` : '';
  const [state, setState] = useState<{ key: string; photos: GooglePhoto[] }>({ key: '', photos: [] });
  useEffect(() => {
    if (!g || !count) return;
    let live = true;
    void googlePhotos(g.id, g.photoRefs, 0, count).then((photos) => live && setState({ key, photos }));
    return () => {
      live = false;
    };
    // The key stands for the place and the count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.photos : [];
}

const firstPhotoJobs = new Map<string, Promise<{ url: string; credit?: string; link?: string } | null>>();

/**
 * A live Google photo of a place we know by name, for when no free photo fits. Finding the id and listing
 * its photos are both free (IDs Only); only the one photo loaded is billed. Shown, never stored.
 */
export function googlePhotoFor(name: string, town?: string, knownId?: string): Promise<{ url: string; credit?: string; link?: string } | null> {
  if (!GOOGLE_KEY) return Promise.resolve(null);
  const query = [name, town].filter(Boolean).join(', ');
  const jobKey = knownId ?? query;
  let job = firstPhotoJobs.get(jobKey);
  if (!job) {
    job = (async () => {
      const id = knownId ?? (await findPlaceId(query));
      if (!id) return null;
      const d = await call<{ photos?: PhotoRes[] }>(`places/${encodeURIComponent(id)}`, 'id,photos');
      const p = d?.photos?.[0];
      if (!p) return null;
      const [photo] = await googlePhotos(id, [refOf(p)], 0, 1);
      return photo ? { url: photo.url, credit: photo.author ? `${photo.author} on Google Maps` : 'Google Maps', link: photo.authorLink } : null;
    })();
    firstPhotoJobs.set(jobKey, job);
  }
  return job;
}

/**
 * Hotels used to lead with Google's photo on every card and page (PR 84). That costs one Place Photo
 * request per hotel card shown, so it's off: hotels show a free or admin-picked photo first, like
 * everything else. Set to true to go back.
 */
export const HOTELS_GOOGLE_FIRST = false;

/** Whether a place leads with Google's photo (see HOTELS_GOOGLE_FIRST). */
export const googleFirst = (category: string | undefined) => HOTELS_GOOGLE_FIRST && category === 'stay' && hasGoogle;

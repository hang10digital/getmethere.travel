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
 * Cost notes (Google bills per request):
 * - Suggestions as you type are cheapest when the pick ends in an Essentials-only Place Details call,
 *   so `pickedPlace` asks only for addressComponents.
 * - A place page asks for one Enterprise Place Details call (hours, phone, website, rating, reviews:
 *   the Enterprise + Atmosphere tier) plus a few photos.
 * - The map is the Maps Embed API, which Google doesn't charge for.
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
  const data = await call<Res>('places:autocomplete', '*', { input: input.trim(), sessionToken });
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

export type GoogleDetails = {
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
  photos: GooglePhoto[];
  /**
   * Where Google puts it. Never drawn on a non-Google map (Google's terms); only used to check that the
   * free coordinates we pin on the free map are for the same place.
   */
  location?: { lat: number; lng: number };
  /** Up to five reviews Google picks as most relevant. Shown live with each author's name and link, never stored. */
  reviews: GoogleReview[];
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

const DETAIL_FIELDS =
  'id,formattedAddress,internationalPhoneNumber,websiteUri,googleMapsUri,rating,userRatingCount,priceLevel,regularOpeningHours,currentOpeningHours.openNow,photos,reviews,location,displayName';

const details = new Map<string, Promise<GoogleDetails | null>>();

/** Live details for a place page. Held in memory for this visit only, as Google's terms ask. */
export function placeDetails(placeId: string, photoCount = 4): Promise<GoogleDetails | null> {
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
      photos?: { name: string; authorAttributions?: { displayName?: string; uri?: string }[] }[];
      reviews?: {
        rating?: number;
        text?: { text?: string };
        originalText?: { text?: string };
        relativePublishTimeDescription?: string;
        authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
      }[];
    };
    job = call<Res>(`places/${encodeURIComponent(placeId)}`, DETAIL_FIELDS).then((d) =>
      d
        ? {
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
            photos: (d.photos ?? []).slice(0, photoCount).map((p) => ({
              url: `${BASE}/${p.name}/media?maxWidthPx=1600&key=${GOOGLE_KEY}`,
              author: p.authorAttributions?.[0]?.displayName,
              authorLink: p.authorAttributions?.[0]?.uri,
            })),
            reviews: (d.reviews ?? [])
              .map((r) => ({
                rating: r.rating ?? 0,
                text: (r.text?.text ?? r.originalText?.text ?? '').trim(),
                when: r.relativePublishTimeDescription,
                author: r.authorAttribution?.displayName ?? 'A Google user',
                authorLink: r.authorAttribution?.uri,
                authorPhoto: r.authorAttribution?.photoUri,
              }))
              .filter((r) => r.rating > 0),
          }
        : null,
    );
    details.set(placeId, job);
  }
  return job;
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

export type GoogleBasics = { id: string; name?: string; location?: { lat: number; lng: number }; photo?: GooglePhoto };
const basicsJobs = new Map<string, Promise<GoogleBasics | null>>();

/**
 * A place found by name with only its name, location and first photo (cheap fields), for cards that
 * check the match themselves before showing the photo. Held in memory for the visit only.
 */
export function googleBasics(query: string): Promise<GoogleBasics | null> {
  if (!GOOGLE_KEY || !query.trim()) return Promise.resolve(null);
  let job = basicsJobs.get(query);
  if (!job) {
    job = (async () => {
      const id = await findPlaceId(query);
      if (!id) return null;
      type Res = {
        displayName?: { text?: string };
        location?: { latitude?: number; longitude?: number };
        photos?: { name: string; authorAttributions?: { displayName?: string; uri?: string }[] }[];
      };
      const d = await call<Res>(`places/${encodeURIComponent(id)}`, 'id,displayName,location,photos');
      if (!d) return { id };
      const p = d.photos?.[0];
      const who = p?.authorAttributions?.[0];
      return {
        id,
        name: d.displayName?.text,
        location: d.location?.latitude !== undefined && d.location.longitude !== undefined ? { lat: d.location.latitude, lng: d.location.longitude } : undefined,
        photo: p ? { url: `${BASE}/${p.name}/media?maxWidthPx=1200&key=${GOOGLE_KEY}`, author: who?.displayName, authorLink: who?.uri } : undefined,
      };
    })();
    basicsJobs.set(query, job);
  }
  return job;
}

const photoJobs = new Map<string, Promise<{ url: string; credit?: string; link?: string } | null>>();

/**
 * A live Google photo of a place we know by name, for when no free photo fits. Asks only for the id
 * and the photo list (the cheapest fields), then loads one photo. Shown, never stored.
 */
export function googlePhotoFor(name: string, town?: string, knownId?: string): Promise<{ url: string; credit?: string; link?: string } | null> {
  if (!GOOGLE_KEY) return Promise.resolve(null);
  const query = [name, town].filter(Boolean).join(', ');
  const jobKey = knownId ?? query;
  let job = photoJobs.get(jobKey);
  if (!job) {
    job = (async () => {
      const id = knownId ?? (await findPlaceId(query));
      if (!id) return null;
      type Res = { photos?: { name: string; authorAttributions?: { displayName?: string; uri?: string }[] }[] };
      const d = await call<Res>(`places/${encodeURIComponent(id)}`, 'id,photos');
      const p = d?.photos?.[0];
      if (!p) return null;
      const who = p.authorAttributions?.[0];
      return { url: `${BASE}/${p.name}/media?maxWidthPx=1200&key=${GOOGLE_KEY}`, credit: who?.displayName ? `${who.displayName} on Google Maps` : 'Google Maps', link: who?.uri };
    })();
    photoJobs.set(jobKey, job);
  }
  return job;
}

/**
 * Booking links that earn a commission through Travelpayouts.
 *
 * Every link goes through our own /api/go, which turns the brand's URL into a partner link on the
 * server (the Travelpayouts token never reaches the app) and then redirects. If the partner link can't
 * be made, /api/go still sends the traveller straight to the brand, so a link never breaks.
 */
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { supabase } from './supabase';
import { trackEvent } from './tracking';
import { ticketForExperience } from './ticket-catalog';

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://getmetheretravel1.vercel.app';

/** Our server functions: same origin on the web, the live site in the apps. */
export const apiBase = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : SITE_URL);

/** Where the link was tapped, for Travelpayouts stats: "flights", "city", "trip". */
export type LinkSource = 'flights' | 'hotels' | 'city' | 'place' | 'trip' | 'cards' | 'gear' | 'esim' | 'claims' | 'airport' | 'guide';

export const partnerUrl = (url: string, source?: LinkSource) =>
  `${apiBase()}/api/go?u=${encodeURIComponent(url)}${source ? `&s=${source}` : ''}`;

/** Counts a tap on a booking link for the admin dashboard (log_partner_click). Never blocks the link. */
export function logPartnerClick(url: string, source?: LinkSource) {
  if (!supabase) return;
  let brand = '';
  try {
    const u = new URL(url);
    // Links through /api/go carry the brand's own URL in `u`.
    brand = new URL(u.pathname.endsWith('/api/go') ? (u.searchParams.get('u') ?? '') : url).hostname.replace(/^www\./, '');
  } catch {
    return;
  }
  trackEvent('partner_click', { brand, source });
  supabase.rpc('log_partner_click', { brand, source: source ?? null }).then(
    () => undefined,
    () => undefined,
  );
}

/** Opens a brand's page through our partner link, in a new tab on the web. */
export function openPartner(url: string, source?: LinkSource) {
  logPartnerClick(url, source);
  // Aviasales links from our fares already carry the marker.
  // Route planners we don't earn from (Rome2Rio) open as they are: /api/go only passes partner brands.
  const direct = url.includes('/api/go?') || /aviasales\.com\/.*[?&]marker=/.test(url) || /^https:\/\/www\.rome2rio\.com\//.test(url);
  const link = direct ? url : partnerUrl(url, source);
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(link, '_blank', 'noopener');
  else WebBrowser.openBrowserAsync(link).catch(() => undefined);
}

/** "2027-03-04" → "0403" as Aviasales search paths want it. */
const ddmm = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;

/** Aviasales search for a flight, e.g. SAN → LIS on 4 March, back on 14 March. One adult. */
export function flightSearchUrl(from: string, to: string, depart: string, ret?: string) {
  return `https://www.aviasales.com/search/${from}${ddmm(depart)}${to}${ret ? ddmm(ret) : ''}1`;
}

/**
 * Kiwi.com search for the same route and dates. Kiwi's /deep link takes airport codes and turns them into its
 * own search page (tested Dec 2026: SAN → LIS opened San Diego SAN → Lisbon LIS on the right dates). Kiwi pays
 * about 3% through Travelpayouts once the Kiwi.com program is joined there; /api/go makes the partner link.
 */
export function kiwiSearchUrl(from: string, to: string, depart: string, ret?: string) {
  const q = new URLSearchParams({ from, to, departure: depart });
  if (ret) q.set('return', ret);
  return `https://www.kiwi.com/deep?${q}`;
}

/** Trip.com cabin letters. */
const TRIP_CLASS: Record<string, string> = { economy: 'y', premium_economy: 's', business: 'c', first: 'f' };

/**
 * Trip.com search for the same route and dates (tested Dec 2026 with airport codes, round trip and one way).
 * Pays about 1% on international flights through Travelpayouts once the Trip.com program is joined there.
 * Not linked anywhere yet: the program isn't joined (Dec 2026), and we only show links that pay.
 */
export function tripcomSearchUrl(from: string, to: string, depart: string, ret?: string, o: { adults?: number; cabin?: string } = {}) {
  const q = new URLSearchParams({
    dcity: from.toLowerCase(),
    acity: to.toLowerCase(),
    ddate: depart,
    ...(ret ? { rdate: ret } : {}),
    triptype: ret ? 'rt' : 'ow',
    class: TRIP_CLASS[o.cabin ?? 'economy'] ?? 'y',
    quantity: String(o.adults ?? 1),
    locale: 'en-US',
    curr: 'USD',
  });
  return `https://www.trip.com/flights/showfarefirst?${q}`;
}

/** "Compare: Kiwi.com ↗": the same fare's route and dates on our other paying flight partners. */
export function compareFlightLinks(from: string, to: string, depart: string, ret?: string, _o: { adults?: number; cabin?: string } = {}) {
  if (!/^[A-Z]{3}$/i.test(from) || !/^[A-Z]{3}$/i.test(to) || !/^\d{4}-\d{2}-\d{2}$/.test(depart)) return [];
  const back = ret && /^\d{4}-\d{2}-\d{2}$/.test(ret) ? ret : undefined;
  return [
    // Kiwi has no cabin or traveller count in its /deep link, so it opens one adult in economy.
    { label: 'Kiwi.com', url: kiwiSearchUrl(from.toUpperCase(), to.toUpperCase(), depart, back) },
    // Trip.com (tripcomSearchUrl) goes here once its Travelpayouts program is joined: Mark's rule is no links that don't pay.
  ];
}

/**
 * Stay22 affiliate ID. Stay22 sends each traveller to whichever site (Booking.com, Expedia, Hotels.com,
 * Vrbo…) pays best for that stay. Not secret. Until it's set, stays link to Booking.com.
 */
const STAY22_AID = process.env.EXPO_PUBLIC_STAY22_AID ?? '';

/**
 * Where to book a hotel by name, with dates when known.
 *
 * Stay22 looks the name up on Booking.com, Expedia, Hotels.com and Agoda (fuzzy match) and opens that
 * hotel's page, or a search with it pinned first. So the name goes in `hotelname` and the town in
 * `address`: putting the name in the address only geocodes it, which lands on a plain city search.
 * If nothing matches well enough, Stay22 shows hotels around the address instead. A hotel that was
 * renamed can match the wrong one, which is why admins can set the name booking sites use (stay-booking.ts).
 * Without a hotel name (e.g. a rental), it's a search for stays around `where`.
 */
export function hotelSearchUrl(name: string | undefined, where?: string, checkIn?: string, checkOut?: string) {
  if (STAY22_AID) {
    const q = new URLSearchParams({ aid: STAY22_AID });
    if (name) q.set('hotelname', name);
    q.set('address', where || name || '');
    q.set('campaign', 'getmethere');
    if (checkIn) q.set('checkin', checkIn);
    if (checkOut && checkOut > (checkIn ?? '')) q.set('checkout', checkOut);
    return `https://www.stay22.com/allez/roam?${q}`;
  }
  const q = new URLSearchParams({ ss: [name, where].filter(Boolean).join(', ') });
  if (checkIn) q.set('checkin', checkIn);
  if (checkOut && checkOut > (checkIn ?? '')) q.set('checkout', checkOut);
  return `https://www.booking.com/searchresults.html?${q}`;
}

/** A Booking.com hotel page ("https://www.booking.com/hotel/us/del-coronado.html"), the only kind we deep-link. */
export const isBookingHotelUrl = (url: string) => /^https:\/\/www\.booking\.com\/hotel\/[a-z]{2}\/[a-z0-9-]+(\.[a-z-]+)?\.html(\?\S*)?$/i.test(url.trim());

/**
 * The exact hotel page on Booking.com, sent through Stay22 so it still earns ("allez/booking" keeps the page;
 * "roam" would search by name). Used when an admin set the hotel's Booking.com page, so a fuzzy name match can
 * never open the wrong hotel or a search list. No dates: with dates Booking.com turns it into a search page
 * (tested Dec 2026), and the hotel page asks for them anyway.
 */
export function exactHotelUrl(bookingPage: string) {
  const page = new URL(bookingPage.trim());
  page.search = '';
  if (!STAY22_AID) return page.toString();
  const q = new URLSearchParams({ aid: STAY22_AID, link: page.toString(), campaign: 'getmethere' });
  return `https://www.stay22.com/allez/booking?${q}`;
}

/** Stay22's embedded hotel price map around a place, or undefined without a Stay22 ID. */
export function stay22MapUrl(place: string, o: { checkIn?: string; checkOut?: string; dark?: boolean } = {}) {
  if (!STAY22_AID) return;
  const q = new URLSearchParams({
    aid: STAY22_AID,
    address: place,
    campaign: 'getmethere-map',
    maincolor: '0E9F8B',
    zoom: '12',
    mapstyle: o.dark ? 'dark' : 'light',
    hidesettings: 'true',
    hidelanguage: 'true',
    hidecurrency: 'true',
    hidebrandlogo: 'true',
    // Hotels only: stay in accommodation mode, hide the experiences switcher and rentals.
    invmode: 'accommodation',
    hidemodeswitcher: 'true',
    showhotels: 'true',
    scroll: 'disabled',
  });
  if (o.checkIn) q.set('checkin', o.checkIn);
  if (o.checkOut && o.checkOut > (o.checkIn ?? '')) q.set('checkout', o.checkOut);
  return `https://www.stay22.com/embed/gm?${q}`;
}

/** Stays in a city (no hotel name, so Stay22 searches around the city). */
export const cityStaysUrl = (city: string, checkIn?: string, checkOut?: string) => hotelSearchUrl(undefined, city, checkIn, checkOut);

/** Commas break Tiqets' search, so "Sagrada Familia, Barcelona" becomes "Sagrada Familia Barcelona". */
const plain = (q: string) => q.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

/** Tiqets tickets for attractions and museums ("Lisbon" opens the Lisbon page, or an attraction's name). */
export const ticketsUrl = (q: string) => `https://www.tiqets.com/en/search?q=${encodeURIComponent(plain(q))}`;

/** Kinds of activity people buy tickets for. Hikes, beaches, food and nights out don't get a link. */
export const hasTickets = (subtype?: string) => subtype === 'tour' || subtype === 'museum';

/** WeGoTrip self-guided audio tours for a city or sight. */
export const audioToursUrl = (q: string) => `https://wegotrip.com/search/?q=${encodeURIComponent(plain(q))}`;

/** One partner's offer for an experience: where it opens, and whose it is. */
export type Offer = { label: string; partner: string; url: string };

/**
 * Partners' offers for a bookable experience in a city ("Whale watching", "San Diego"). Tiqets only when
 * the experience is matched to a real product (ticket-catalog.ts), never a search that may find nothing.
 * WeGoTrip's self-guided audio tours of the city go with walking and history experiences.
 */
export function experienceOffers(name: string, city: string, cityKey: string): Offer[] {
  const offers: Offer[] = [];
  const product = ticketForExperience(cityKey, name);
  if (product) offers.push({ label: 'Get tickets', partner: `${product.title} · Tiqets`, url: product.url });
  if (/walking|audio|history|ghost/i.test(name)) offers.push({ label: 'Audio tours', partner: 'WeGoTrip', url: audioToursUrl(city) });
  return offers;
}

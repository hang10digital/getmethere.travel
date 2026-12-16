/**
 * Booking links for places, and the admin fixes that keep them honest.
 *
 * Stays: the "See prices" link, and what to say about it.
 *
 * By default Stay22 matches the hotel by its name and town (see hotelSearchUrl). That finds the exact
 * hotel for most names, but a hotel that was renamed or that booking sites list under another name can
 * land on a different hotel, so an admin can fix it per place (site_content kind 'place-booking', key =
 * place key):
 * - `bookAs`: the name booking sites use, e.g. "Alma San Diego Downtown" for the old Kimpton Palomar.
 * - `bookingUrl`: the hotel's exact Booking.com page, so See prices opens it rather than a name match.
 * - `off`: it isn't on booking sites (a B&B that only takes direct bookings, a campsite, a closed hotel),
 *   so no See prices link anywhere; the place page suggests booking direct instead.
 * Rentals and campsites have no hotel to match, so they get a softer "Stays nearby" search of the area.
 *
 * Things to do: a tickets button only where there's a real ticket to buy, so it never lands on an empty
 * search. That's a product in ticket-catalog.ts (checked by hand), or the exact Tiqets page an admin set
 * with ✎ Tickets (`ticketsUrl`), or the venue page the daily matcher found (ticket-links.ts). An admin can
 * also mark a place `off` (no tickets) to hide either kind of match.
 */
import { exactHotelUrl, hotelSearchUrl, isBookingHotelUrl } from './affiliate';
import { autoTickets } from './ticket-links';
import { ticketForPlace } from './ticket-catalog';
import { contentEdits } from './site-content';

export type StayBookingEdit = {
  bookAs?: string;
  /** The hotel's own Booking.com page: See prices opens exactly that page (through Stay22). */
  bookingUrl?: string;
  off?: boolean;
  ticketsUrl?: string;
};

/** A Tiqets page we can link to: https on tiqets.com. */
export const isTiqetsUrl = (url: string) => /^https:\/\/(www\.)?tiqets\.com\/\S+$/.test(url.trim());

/** An admin's booking fix for a place, if any. */
export const stayBookingEdit = (placeKey: string): StayBookingEdit => (contentEdits('place-booking')[placeKey] ?? {}) as StayBookingEdit;

/** Kinds of stay with no single hotel to look up. */
const AREA_ONLY = new Set(['rental', 'camping']);

export type StayBooking = {
  /** "See prices" for a hotel, "Stays nearby" for an area search. */
  label: string;
  url: string;
  /** hotel: Stay22 looks up this hotel; area: a search around the town. */
  kind: 'hotel' | 'area';
};

/** The booking link for a stay, or null when an admin marked it as not on booking sites. */
export function stayBooking(p: {
  name: string;
  where?: string;
  placeKey: string;
  subtype?: string;
  checkIn?: string;
  checkOut?: string;
}): StayBooking | null {
  const edit = stayBookingEdit(p.placeKey);
  if (edit.off) return null;
  if (edit.bookingUrl && isBookingHotelUrl(edit.bookingUrl)) return { label: 'See prices', kind: 'hotel', url: exactHotelUrl(edit.bookingUrl) };
  const area = !edit.bookAs && AREA_ONLY.has(p.subtype ?? '');
  if (area) return { label: 'Stays nearby', kind: 'area', url: hotelSearchUrl(undefined, p.where || p.name, p.checkIn, p.checkOut) };
  return { label: 'See prices', kind: 'hotel', url: hotelSearchUrl(edit.bookAs?.trim() || p.name, p.where, p.checkIn, p.checkOut) };
}

export type PlaceTickets = {
  label: string;
  url: string;
  /** What it is on Tiqets, e.g. "San Diego Zoo: Entry Ticket" (unknown for an admin-set page). */
  title?: string;
};

/** The tickets link for a thing to do: only a real ticket page, never a search. Null when there's none. */
export function placeTickets(p: { placeKey: string }): PlaceTickets | null {
  const edit = stayBookingEdit(p.placeKey);
  if (edit.off) return null;
  if (edit.ticketsUrl && isTiqetsUrl(edit.ticketsUrl)) return { label: 'Get tickets', url: edit.ticketsUrl.trim() };
  const product = ticketForPlace(p.placeKey);
  if (product) return { label: 'Get tickets', url: product.url, title: product.title };
  // Found by the daily matcher: the venue's Tiqets page, which lists its tickets and passes.
  const auto = autoTickets(p.placeKey);
  return auto ? { label: 'See tickets', url: auto.url, title: auto.title || undefined } : null;
}

/** For sorting: things with real tickets first. */
export const ticketRank = (t: PlaceTickets | null) => (t ? 1 : 0);

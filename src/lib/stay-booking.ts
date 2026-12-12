/**
 * The "See prices" link for a stay, and what to say about it.
 *
 * By default Stay22 matches the hotel by its name and town (see hotelSearchUrl). That finds the exact
 * hotel for most names, but a hotel that was renamed or that booking sites list under another name can
 * land on a different hotel, so an admin can fix it per place (site_content kind 'place-booking', key =
 * place key):
 * - `bookAs`: the name booking sites use, e.g. "Alma San Diego Downtown" for the old Kimpton Palomar.
 * - `off`: it isn't on booking sites (a B&B that only takes direct bookings, a campsite, a closed hotel),
 *   so no See prices link anywhere; the place page suggests booking direct instead.
 * Rentals and campsites have no hotel to match, so they get a softer "Stays nearby" search of the area.
 */
import { hotelSearchUrl } from './affiliate';
import { contentEdits } from './site-content';

export type StayBookingEdit = { bookAs?: string; off?: boolean };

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
  const area = !edit.bookAs && AREA_ONLY.has(p.subtype ?? '');
  if (area) return { label: 'Stays nearby', kind: 'area', url: hotelSearchUrl(undefined, p.where || p.name, p.checkIn, p.checkOut) };
  return { label: 'See prices', kind: 'hotel', url: hotelSearchUrl(edit.bookAs?.trim() || p.name, p.where, p.checkIn, p.checkOut) };
}

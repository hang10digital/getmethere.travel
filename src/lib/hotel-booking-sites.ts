/**
 * Booking a hotel direct vs on a booking site, read on BOOKING_SITES_READ: Booking.com Genius from booking.com,
 * Expedia One Key from AwardWallet's write-up of the July 2026 changes, Marriott's third-party rule from TPG, and the
 * FTC fee rule from the Federal Register. Base hotel earn rates are the ones in rewards-data.ts (each program's own
 * pages) and point values are ours (points.ts). Behind "Hotel booking sites compared" and the book-direct check.
 * No React here.
 */
import { POINT_VALUES } from './points';

export const BOOKING_SITES_READ = '2026-12-18';

/** Base points a dollar on the room rate (no status), from rewards-data.ts. */
export const HOTEL_EARN: { id: keyof typeof POINT_VALUES; name: string; perDollar: number }[] = [
  { id: 'marriott', name: 'Marriott Bonvoy', perDollar: 10 },
  { id: 'hilton', name: 'Hilton Honors', perDollar: 10 },
  { id: 'hyatt', name: 'World of Hyatt', perDollar: 5 },
  { id: 'ihg', name: 'IHG One Rewards', perDollar: 10 },
];

/** Booking.com Genius: discount on stays (before taxes and fees) by level, and how to reach it. */
export const GENIUS = [
  { level: 1, needs: 'Sign in', discount: '10%', low: 0.1, high: 0.1, perks: '10% off select rental cars' },
  { level: 2, needs: '5 bookings in 2 years', discount: '10–15%', low: 0.1, high: 0.15, perks: 'Free breakfast and room upgrades at select stays' },
  { level: 3, needs: '15 bookings in 2 years', discount: '10–20%', low: 0.1, high: 0.2, perks: 'Plus priority support on all stays' },
];

/** Expedia One Key: OneKeyCash on eligible non-flight bookings from July 28, 2026. */
export const ONE_KEY = [
  { tier: 'Blue', back: 0.01, needs: 'Join' },
  { tier: 'Silver', back: 0.02, needs: '5 trip elements' },
  { tier: 'Gold', back: 0.02, needs: '—' },
  { tier: 'Platinum', back: 0.03, needs: '30+ trip elements' },
];

/** Value back, as a share of the room rate, from booking direct with a program at base earn. */
export function directBack(id: string): number {
  const p = HOTEL_EARN.find((h) => h.id === id);
  if (!p) return 0;
  return (p.perDollar * (POINT_VALUES[p.id] ?? 0)) / 100;
}

export const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;

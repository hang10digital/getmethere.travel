/**
 * Welcome offers on the cards we have guides for. Offers change every few weeks, so each one carries
 * the day we checked it and, where the issuer gives one, the day it ends. An offer stops showing on its
 * own once it has ended or once it is older than OFFER_FRESH_DAYS, and the page falls back to "check the
 * current offer", so a stale number never sits on the site.
 *
 * Refreshed in the weekly slot (see the transfer-bonus procedure in project memory): check each card
 * against the issuer's own page or two dated points-site roundups, update `bonus`, `spend` and
 * `checked`, and add `ends` when the issuer names an end date.
 *
 * Checked 15 December 2026 against dated roundups from One Mile
 * at a Time (5 Dec 2026), AwardWallet (13 Dec 2026), Thrifty Traveler (11 Dec 2026) and US Credit Card
 * Guide (1 Dec 2026). Offers marked R were read on the issuer's own card page on 18 December 2026 (Chase,
 * Capital One, Bank of America and Bilt print them; Amex and Citi show each person their own, so theirs
 * stay on the dated roundups). Figures only, in our own words.
 */

export type CardOffer = {
  /** The headline: "75,000 points", "4 free nights". */
  bonus: string;
  /** What it takes: "after $5,000 spent in 3 months". */
  spend: string;
  /** Extra detail, one short line. */
  extra?: string;
  /** "Up to" offers vary by person; the issuer shows yours before you apply. */
  upTo?: boolean;
  /** ISO date the offer ends, when the issuer says. */
  ends?: string;
  /** ISO date we checked it. */
  checked: string;
  /**
   * The headline before this check, set in the weekly refresh only when the offer went UP ("60,000 points").
   * Jetsetter's card offer alerts (api/points-watch.ts) tell people about offers with `was`; drop it at the next
   * check when the offer is unchanged.
   */
  was?: string;
};

/** How long a checked offer stays on the site without a fresh check. */
export const OFFER_FRESH_DAYS = 45;

const D = '2026-12-15';
/** Read on the issuer's own card page. */
const R = '2026-12-18';

export const CARD_OFFERS: Record<string, CardOffer> = {
  'chase-sapphire-preferred': { bonus: '75,000 points', spend: 'after $5,000 spent in 3 months', checked: R },
  'chase-sapphire-reserve': { bonus: '100,000 points', spend: 'after $6,000 spent in 3 months', checked: R },
  'chase-freedom-unlimited': { bonus: '$200 cash back', spend: 'after $500 spent in 3 months', extra: 'Paid as 20,000 Ultimate Rewards points.', checked: R },
  'amex-gold': { bonus: '100,000 points', spend: 'after $8,000 spent in 6 months', upTo: true, checked: D },
  'amex-platinum': { bonus: '175,000 points', spend: 'after $12,000 spent in 6 months', upTo: true, checked: D },
  'amex-blue-business-plus': { bonus: '50,000 points', spend: 'after $5,000 spent in 3 months', checked: D },
  'capital-one-venture-x': { bonus: '75,000 miles', spend: 'after $4,000 spent in 3 months', checked: D },
  'capital-one-venture': { bonus: '75,000 miles', spend: 'after $4,000 spent in 3 months', checked: R },
  'citi-strata-elite': { bonus: '75,000 points', spend: 'after $6,000 spent in 3 months', checked: D },
  'citi-strata-premier': { bonus: '60,000 points', spend: 'after $4,000 spent in 3 months', checked: D },
  'citi-double-cash': { bonus: '$200 cash back', spend: 'after $1,500 spent in 6 months', extra: 'Paid as 20,000 ThankYou points.', checked: D },
  bilt: { bonus: '50,000 points', spend: 'after $4,000 spent in 90 days (Palladium)', extra: 'Plus Bilt Gold status and $300 in Bilt Cash when approved. Obsidian and Blue come with Bilt Cash only.', checked: R },
  'delta-platinum': { bonus: '90,000 miles', spend: 'after $3,000 spent in 6 months', checked: D },
  'delta-reserve': { bonus: '125,000 miles', spend: 'after $5,000 spent in 6 months', checked: D },
  'united-explorer': { bonus: '80,000 miles', spend: '70,000 after $3,000 spent in 3 months', extra: 'Plus 10,000 more when you add an extra cardholder in the same 3 months.', upTo: true, checked: R },
  'united-club-infinite': { bonus: '100,000 miles', spend: '90,000 after $5,000 spent in 3 months', extra: 'Plus 10,000 more when you add an extra cardholder in the same 3 months.', upTo: true, checked: R },
  'southwest-priority': { bonus: '60,000 points', spend: 'after $2,000 spent in 3 months', checked: R },
  'alaska-atmos-summit': { bonus: '80,000 points', spend: 'after $4,000 spent in 90 days', extra: 'Plus a 25,000-point Global Companion Award.', checked: R },
  'citi-aadvantage-executive': { bonus: '80,000 miles', spend: 'after $8,000 spent in 3 months', checked: D },
  'hilton-honors': { bonus: '70,000 points + a free night', spend: 'after $2,000 spent in 6 months', ends: '2027-01-13', checked: D },
  'hilton-surpass': { bonus: '130,000 points + a free night', spend: 'after $3,000 spent in 6 months', ends: '2027-01-13', checked: D },
  'hilton-aspire': { bonus: '200,000 points + a free night', spend: 'after $6,000 spent in 6 months', ends: '2027-01-13', checked: D },
  'world-of-hyatt': { bonus: '60,000 points', spend: '30,000 after $3,000 spent in 3 months', extra: 'Plus 1 more point a dollar on purchases that earn 1x, for 6 months on up to $15,000 (up to 30,000 more).', checked: R },
  'ihg-premier': { bonus: '140,000 points', spend: 'after $3,000 spent in 3 months', extra: 'Plus 10,000 more when you add an extra cardholder in the same 3 months.', checked: R },
  'ink-business-preferred': { bonus: '100,000 points', spend: 'after $8,000 spent in 3 months', checked: R },
  'ink-business-unlimited': { bonus: '$750 cash back', spend: 'after $6,000 spent in 3 months', extra: 'Paid as 75,000 Ultimate Rewards points.', checked: R },
  'ink-business-cash': { bonus: '$750 cash back', spend: 'after $6,000 spent in 3 months', extra: 'Paid as 75,000 Ultimate Rewards points.', checked: R },
  'chase-freedom-flex': { bonus: '$200 cash back', spend: 'after $500 spent in 3 months', extra: 'Paid as 20,000 Ultimate Rewards points.', checked: R },
  'amex-business-gold': { bonus: '200,000 points', spend: 'after $15,000 spent in 3 months', upTo: true, checked: D },
  'amex-business-platinum': { bonus: '300,000 points', spend: 'after $20,000 spent in 3 months', upTo: true, checked: D },
  'venture-x-business': { bonus: '300,000 miles', spend: '150,000 after $40,000 spent in 4 months', extra: 'Another 150,000 miles and a $1,000 Capital One Business Travel credit after $120,000 spent in the same 4 months.', upTo: true, checked: R },
  'capital-one-ventureone': { bonus: '40,000 miles', spend: 'after $1,000 spent in 3 months', checked: D },
  'delta-gold': { bonus: '80,000 miles', spend: 'after $2,000 spent in 6 months', extra: 'No yearly fee the first year.', upTo: true, checked: D },
  'united-quest': { bonus: '90,000 miles', spend: '80,000 after $4,000 spent in 3 months', extra: 'Plus 10,000 more when you add an extra cardholder in the same 3 months, and 500 PQP after your first purchase.', upTo: true, checked: R },
  'southwest-plus': { bonus: '50,000 points', spend: 'after $1,000 spent in 3 months', checked: R },
  'southwest-premier': { bonus: '55,000 points', spend: 'after $1,500 spent in 3 months', checked: R },
  'citi-aadvantage-platinum': { bonus: '80,000 miles', spend: 'after $3,500 spent in 4 months', extra: 'No yearly fee the first year.', checked: D },
  'hilton-business': { bonus: '150,000 points + a free night', spend: 'after $8,000 spent in 6 months', ends: '2027-01-13', checked: D },
  'marriott-boundless': { bonus: '3 free nights', spend: 'after $3,000 spent in 3 months', extra: 'Each worth up to 50,000 points.', checked: R },
  'marriott-bevy': { bonus: '150,000 points + $250 back', spend: 'after $5,000 spent in 6 months', ends: '2027-01-13', checked: D },
};

const DAY = 86_400_000;
const parse = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

/** The offer to show today, or null when we have none, it has ended, or our check is too old. */
export function currentOffer(id: string, now = Date.now()): CardOffer | null {
  const o = CARD_OFFERS[id];
  if (!o) return null;
  if (o.ends && parse(o.ends) + DAY < now) return null;
  if (now - parse(o.checked) > OFFER_FRESH_DAYS * DAY) return null;
  return o;
}

/** "15 Dec 2026". */
export const shortDate = (iso: string) => new Date(parse(iso)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Days left on an offer with an end date, when it's within two weeks. */
export function endsSoon(o: CardOffer, now = Date.now()): number | null {
  if (!o.ends) return null;
  const days = Math.ceil((parse(o.ends) - now) / DAY);
  return days >= 0 && days <= 14 ? days : null;
}

/** What the bonus is worth in dollars at our value: cash as stated, points at `cents`, nights not counted. */
export function offerValue(o: CardOffer, cents: number | undefined): number | null {
  const cash = /^\$([\d,]+)/.exec(o.bonus);
  if (cash) return Number(cash[1].replace(/,/g, ''));
  const pts = /^([\d,]+) (points|miles)/.exec(o.bonus);
  if (pts && cents !== undefined) return (Number(pts[1].replace(/,/g, '')) * cents) / 100;
  return null;
}

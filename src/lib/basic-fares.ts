/**
 * The cheapest fare on each big US airline and what it leaves out, for flights within the US: the rows behind
 * "Basic economy compared" (/how-to/basic-economy-compared) and its "Should I book basic?" check, so the two never
 * disagree. Every rule was read on the page in `source` on BASIC_FARES_READ; recheck in the weekly slot.
 */

export const BASIC_FARES_READ = '2026-12-18';

export type BasicFare = {
  /** IATA code, for links to our airline page. */
  code: string;
  airline: string;
  /** What the airline calls its cheapest fare. */
  fare: string;
  /** A full-size carry-on in the overhead bin, for a member with no status or airline card. */
  carryOn: boolean;
  carryOnText: string;
  seat: string;
  boarding: string;
  /** After the 24-hour window. */
  changes: string;
  /** Can the ticket be changed (not just cancelled for credit) after 24 hours? */
  canChange: boolean;
  miles: string;
  /** Earns at least some redeemable miles or points. */
  earns: boolean;
  upgrades: string;
  /** Children are seated next to an adult for free on this fare, by the airline's own policy. */
  kidsTogether?: string;
  /** The same four rules in a few words, for the side-by-side table. */
  short: { carryOn: string; seat: string; changes: string; miles: string };
  /** Average extra for the next fare up, domestic round trip (NerdWallet, October 2026). */
  gap: number;
  source: { label: string; url: string };
};

export const BASIC_FARES: BasicFare[] = [
  {
    code: 'AA',
    airline: 'American',
    fare: 'Basic Economy',
    carryOn: true,
    carryOnText: 'Carry-on and personal item',
    seat: 'Pay to pick one at any time, or get one free at check-in',
    boarding: 'Last, usually Group 9',
    changes: 'No changes. AAdvantage members who booked with American can cancel for a travel credit, minus a fee',
    canChange: false,
    miles: 'No miles or Loyalty Points on tickets bought from 17 December 2025',
    earns: false,
    upgrades: 'None on tickets bought from 18 May 2026, status members included',
    short: { carryOn: 'Yes', seat: 'Fee, or free at check-in', changes: 'No; cancel for credit minus a fee', miles: 'None' },
    gap: 93,
    source: { label: 'American Airlines: Basic Economy', url: 'https://www.aa.com/i18n/travel-info/experience/seats/basic-economy.jsp' },
  },
  {
    code: 'DL',
    airline: 'Delta',
    fare: 'Main Basic',
    carryOn: true,
    carryOnText: 'Carry-on and personal item',
    seat: 'Assigned after check-in, or buy one ahead',
    boarding: 'Last, no priority boarding',
    changes: 'No changes after 24 hours; some routes let you change or cancel for a fee',
    canChange: false,
    miles: 'No SkyMiles and no Medallion credit',
    earns: false,
    upgrades: 'None, paid or free',
    short: { carryOn: 'Yes', seat: 'Fee, or free after check-in', changes: 'No (a fee on some routes)', miles: 'None' },
    gap: 113,
    source: { label: 'Delta: Delta Main Basic', url: 'https://www.delta.com/us/en/onboard/onboard-experience/delta-main-basic' },
  },
  {
    code: 'UA',
    airline: 'United',
    fare: 'Basic Economy',
    carryOn: false,
    carryOnText: 'Personal item only on flights within the US, unless you have status or an eligible United card',
    seat: 'Buy one at booking, or it’s assigned before boarding',
    boarding: 'Group 6, after the rest of economy',
    changes: 'No changes or refunds after the 24-hour window',
    canChange: false,
    miles: 'No miles for members without status or a United card (from 2 April 2026)',
    earns: false,
    upgrades: 'No free upgrades for elites',
    kidsTogether: 'Children under 12 sit next to an adult in their party free, on every fare',
    short: { carryOn: '**No**, personal item only', seat: 'Fee, or free before boarding', changes: 'No', miles: 'None without status or a card' },
    gap: 90,
    source: { label: 'NerdWallet: United Basic Economy (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/how-to-make-the-most-of-uniteds-basic-economy' },
  },
  {
    code: 'AS',
    airline: 'Alaska',
    fare: 'Saver',
    carryOn: true,
    carryOnText: 'Same carry-on and checked bags as a Main fare',
    seat: 'Assigned at check-in',
    boarding: 'Last',
    changes: 'No changes. Cancel 14+ days before departure for a 50% credit',
    canChange: false,
    miles: '30% of the miles flown',
    earns: true,
    upgrades: 'Elites can get free upgrades, but only in the 2 hours before departure',
    short: { carryOn: 'Yes', seat: 'Free at check-in', changes: 'No; 50% credit 14+ days out', miles: '30% of miles flown' },
    gap: 87,
    source: { label: 'Alaska Airlines: Saver fares', url: 'https://www.alaskaair.com/content/travel-info/flight-experience/saver' },
  },
  {
    code: 'B6',
    airline: 'JetBlue',
    fare: 'Main Base',
    carryOn: true,
    carryOnText: 'Carry-on and personal item',
    seat: 'Pay to pick one, or it’s assigned before departure',
    boarding: 'Not listed on JetBlue’s fare pages',
    changes: '$150 to change or to cancel for credit; $100 same-day switch',
    canChange: true,
    miles: '1 TrueBlue point per $1 (3 on the next fare up)',
    earns: true,
    upgrades: 'Pay for a better fare instead',
    short: { carryOn: 'Yes', seat: 'Fee, or free before departure', changes: '$150 fee', miles: '1 point per $1' },
    gap: 90,
    source: { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
  },
  {
    code: 'WN',
    airline: 'Southwest',
    fare: 'Basic',
    carryOn: true,
    carryOnText: 'Carry-on and personal item',
    seat: 'Standard seat assigned at check-in; extra-legroom and preferred seats for a fee',
    boarding: 'Last to board',
    changes: 'Only by upgrading to a Choice fare. Cancel with no fee for a credit that lasts 6 months',
    canChange: false,
    miles: '2 Rapid Rewards points per $1 (6 on Choice)',
    earns: true,
    upgrades: 'Upgrade the fare to change seats or plans',
    short: { carryOn: 'Yes', seat: 'Free at check-in; fee for better seats', changes: 'Only by upgrading; 6-month credit', miles: '2 points per $1' },
    gap: 87,
    source: { label: 'Southwest: fare types and benefits', url: 'https://www.southwest.com/airfare-types-benefits' },
  },
];

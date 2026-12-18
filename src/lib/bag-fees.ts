/**
 * Checked bag fees on US airlines, one row per airline: the numbers behind the "Checked bag fees by airline"
 * comparison (/how-to/checked-bag-fees) and the bag fee calculator (/resources/tools/bag-fees), so the two
 * never disagree. Economy, one bag, one way, on flights within the US, for a traveller with no status or
 * airline card. Every figure was read on the page in `source` on BAG_FEES_READ; recheck in the weekly slot.
 */

export const BAG_FEES_READ = '2026-12-18';

export type BagFeeRow = {
  /** IATA code, for links to our airline page. */
  code: string;
  name: string;
  /** Cheapest way to pay for the first and second bag (online, ahead of time, off-peak). */
  first: number;
  second: number;
  /** Paying later or at the airport, when that costs more. */
  firstLate?: number;
  secondLate?: number;
  /** Third bag. */
  third?: number;
  /** Heaviest bag the fee covers, in pounds. */
  maxLb: number;
  /** One line on what moves the price. */
  note: string;
  source: { label: string; url: string };
};

/** The big US airlines with fixed fees. */
export const BAG_FEES: BagFeeRow[] = [
  {
    code: 'AA',
    name: 'American',
    first: 45,
    second: 55,
    firstLate: 50,
    secondLate: 60,
    third: 200,
    maxLb: 50,
    note: 'Lower price when paid online, up to 2 hours before departure. Basic Economy tickets issued from 18 May 2026 pay $5 more a bag.',
    source: { label: 'American Airlines: checked bag policy', url: 'https://www.aa.com/i18n/travel-info/baggage/checked-baggage-policy.jsp' },
  },
  {
    code: 'UA',
    name: 'United',
    first: 45,
    second: 55,
    firstLate: 50,
    secondLate: 60,
    third: 200,
    maxLb: 50,
    note: 'Lower price when prepaid more than 24 hours before departure.',
    source: { label: 'The Points Guy: United baggage fees (Oct 2026)', url: 'https://thepointsguy.com/airline/united-airlines-baggage-fees/' },
  },
  {
    code: 'DL',
    name: 'Delta',
    first: 45,
    second: 55,
    third: 200,
    maxLb: 50,
    note: 'One price listed, with no discount for paying online.',
    source: { label: 'Delta: baggage and travel fees', url: 'https://www.delta.com/us/en/baggage/overview' },
  },
  {
    code: 'WN',
    name: 'Southwest',
    first: 45,
    second: 55,
    third: 150,
    maxLb: 50,
    note: 'Bags have cost extra since 28 May 2025. Choice Extra fares include two.',
    source: { label: 'Southwest: optional travel charges', url: 'https://www.southwest.com/html/customer-service/travel-fees.html' },
  },
  {
    code: 'AS',
    name: 'Alaska',
    first: 45,
    second: 55,
    third: 200,
    maxLb: 50,
    note: 'For tickets from 10 April 2026. Flights within Hawaiʻi stay at $30 and $40.',
    source: { label: 'Alaska Airlines: update on bag fees', url: 'https://news.alaskaair.com/on-the-record/update-on-bag-fees/' },
  },
  {
    code: 'B6',
    name: 'JetBlue',
    first: 50,
    second: 70,
    firstLate: 60,
    secondLate: 75,
    third: 200,
    maxLb: 50,
    note: '$5 more a bag on peak dates (all of December, most of summer). Within 24 hours of departure: up to $70 and $85.',
    source: { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
  },
];

/** Airlines whose bag price depends on the route and when you add the bag. */
export const BAG_FEES_VARY: { code: string; name: string; text: string; source: { label: string; url: string } }[] = [
  {
    code: 'F9',
    name: 'Frontier',
    text: 'Price depends on your dates and when you buy: cheapest while booking, dearest at the airport. Bags must be bought at least 60 minutes before the flight, and the limit is **40 lb**, not 50.',
    source: { label: 'Frontier: bag options', url: 'https://www.flyfrontier.com/travel-information/baggage/' },
  },
  {
    code: 'G4',
    name: 'Allegiant',
    text: 'Price depends on the route and when you add the bag; Allegiant publishes a fee table per route. Up to 50 lb.',
    source: { label: 'Allegiant: optional services and fees', url: 'https://www.allegiantair.com/popup/optional-services-fees' },
  },
  {
    code: 'SY',
    name: 'Sun Country',
    text: 'First bag about $30–45 while booking, $50 before check-in and $55 at the airport.',
    source: { label: 'Thrifty Traveler: Sun Country bag fees', url: 'https://thriftytraveler.com/guides/airlines/sun-country-baggage-fees/' },
  },
];

/** Overweight and oversize fees, each way, on top of the normal bag fee unless noted. */
export const HEAVY_BAG_FEES: { code: string; name: string; over50: string; over70: string; oversize: string }[] = [
  { code: 'AA', name: 'American', over50: '$30 to 53 lb, $100 to 70 lb', over70: '$200 to 100 lb', oversize: '$30 to 65 in, $200 to 115 in' },
  { code: 'DL', name: 'Delta', over50: '$100', over70: '$200 to 100 lb', oversize: '$200 to 80 in; larger not taken' },
  { code: 'WN', name: 'Southwest', over50: '$100', over70: '$200 to 100 lb', oversize: '$200 (63–80 in)' },
  { code: 'B6', name: 'JetBlue', over50: '$150', over70: '$150 to 99 lb', oversize: '$150 (63–80 in)' },
  { code: 'F9', name: 'Frontier', over50: '$75 (41–50 lb), $129 above', over70: '$129 to 99 lb', oversize: '$75 (63–110 in)' },
  { code: 'G4', name: 'Allegiant', over50: '$50', over70: '$75 to 100 lb', oversize: '$75 over 80 in' },
];

export const bagFee = (code: string) => BAG_FEES.find((r) => r.code === code) ?? null;

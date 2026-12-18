/**
 * Passenger rights numbers for the "bumped", "delays" and "lost bags" articles and the bumping calculator. Every
 * figure was read on RIGHTS_READ on the page named next to it: the US rules on eCFR/Cornell LII and the Federal
 * Register, DOT's own pages and its Air Travel Consumer Report (December 2026 edition), the EU's Your Europe page
 * and Regulation (EU) 2026/2202 on EUR-Lex, and the UK CAA. Pure data, no React, so Ask AI can read it too.
 * Recheck in the weekly slot: DOT adjusts the bumping caps and the bag limit every two years (next due 2027).
 */

export const RIGHTS_READ = '2026-12-18';

export type Source = { label: string; url: string };

export const SRC = {
  dbc: { label: '14 CFR 250.5: denied boarding compensation (Cornell LII)', url: 'https://www.law.cornell.edu/cfr/text/14/250.5' },
  dbcEx: { label: '14 CFR 250.6: when bumped passengers aren’t paid (Cornell LII)', url: 'https://www.law.cornell.edu/cfr/text/14/250.6' },
  dbcPay: { label: '14 CFR 250.8: how and when bumped passengers are paid (Cornell LII)', url: 'https://www.law.cornell.edu/cfr/text/14/250.8' },
  caps2025: { label: 'Federal Register: bumping and bag limits raised from January 22, 2025', url: 'https://www.govinfo.gov/content/pkg/FR-2024-10-24/html/2024-23588.htm' },
  refunds: { label: 'US DOT: what passengers need to know about the automatic refund rule', url: 'https://www.transportation.gov/briefing-room/what-airline-passengers-need-know-about-dots-automatic-refund-rule' },
  renumbered: { label: 'Federal Register: refund rule pause for renumbered flights (July 7, 2026)', url: 'https://www.govinfo.gov/content/pkg/FR-2026-07-07/html/2026-13675.htm' },
  dashboard: { label: 'US DOT: airline cancellation and delay dashboard (text version)', url: 'https://www.transportation.gov/resources/individuals/aviation-consumer-protection/airline-cancellation-delay-dashboard-html' },
  atcr: { label: 'US DOT: Air Travel Consumer Report, December 2026', url: 'https://www.transportation.gov/sites/dot.gov/files/2026-12/December%202026%20ATCR%2012-8-2026.pdf' },
  flyRights: { label: 'US DOT: Fly-Rights (baggage)', url: 'https://www.transportation.gov/airconsumer/fly-rights' },
  euRights: { label: 'Your Europe: air passenger rights', url: 'https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm' },
  euReform: { label: 'EUR-Lex: Regulation (EU) 2026/2202', url: 'https://eur-lex.europa.eu/eli/reg/2026/2202/oj' },
  euReformNews: { label: 'European Commission: agreement on revised air passenger rights (June 2026)', url: 'https://transport.ec.europa.eu/news-events/news/commission-welcomes-landmark-agreement-revised-air-passenger-rights-2026-06-15_en' },
  ukDelays: { label: 'UK CAA: delays', url: 'https://www.caa.co.uk/passengers/resolving-travel-problems/delays-and-cancellations/delays/' },
  montreal: { label: 'Wikipedia: Montreal Convention', url: 'https://en.wikipedia.org/wiki/Montreal_Convention' },
  bagDeadlines: { label: 'Service-Public.fr: lost, delayed or damaged baggage', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F11370?lang=en' },
  appleShare: { label: 'Apple: Share Item Location with airlines', url: 'https://www.apple.com/newsroom/2024/11/apples-find-my-enables-sharing-location-of-lost-items-with-third-parties' },
  appleAirlines: { label: 'MacRumors: airlines that take shared AirTag locations (Jan 2026)', url: 'https://www.macrumors.com/2026/01/26/airtag-2-airlines-lost-bags/' },
} satisfies Record<string, Source>;

// ---------------------------------------------------------------- Bumping (US, 14 CFR 250.5)

/** Caps in force since January 22, 2025 (Federal Register, Oct 24, 2024). */
export const DBC_CAPS = { low: 1075, high: 2150 };

export type BumpResult = { pct: 0 | 200 | 400; owed: number; capped: boolean; why: string };

/**
 * What a US airline owes a passenger bumped against their will: 200% of the one-way fare to the next stopover
 * (capped) when the new flight lands 1–2 hours late (1–4 hours leaving the US), 400% (capped) beyond that or when
 * no new flight is offered. Nothing when it lands within an hour.
 */
export function bumpPay(fare: number, international: boolean, lateHours: number | null): BumpResult {
  const step = international ? 4 : 2;
  if (lateHours !== null && lateHours <= 1) return { pct: 0, owed: 0, capped: false, why: 'The new flight lands within an hour of your original one, so nothing is owed.' };
  const high = lateHours === null || lateHours > step;
  const pct = high ? 400 : 200;
  const cap = high ? DBC_CAPS.high : DBC_CAPS.low;
  const raw = Math.round((fare * pct) / 100);
  const owed = Math.min(raw, cap);
  const band = lateHours === null ? 'no new flight was offered' : high ? `you land more than ${step} hours late` : `you land 1 to ${step} hours late`;
  return { pct, owed, capped: raw > cap, why: `${pct}% of the one-way fare because ${band}${raw > cap ? `, capped at $${cap.toLocaleString('en-US')}` : ''}.` };
}

/** Involuntary denied boardings per 10,000 passengers, July–September 2026 (ATCR December 2026, p. 41). */
export const BUMP_RATES = {
  period: 'July to September 2026',
  total: 0.15,
  rows: [
    { code: 'DL', name: 'Delta', rate: 0.0 },
    { code: 'G4', name: 'Allegiant', rate: 0.0 },
    { code: 'WN', name: 'Southwest', rate: 0.01 },
    { code: 'UA', name: 'United', rate: 0.04 },
    { code: 'AS', name: 'Alaska', rate: 0.07 },
    { code: 'AA', name: 'American', rate: 0.13 },
    { code: 'B6', name: 'JetBlue', rate: 0.15 },
    { code: 'F9', name: 'Frontier', rate: 2.69 },
  ],
};

// ---------------------------------------------------------------- Delays (US)

/** On-time arrivals (%), each airline with its regional partners (ATCR December 2026, Table 1B). */
export const ON_TIME = {
  month: 'October 2026',
  ytd: 'January to October 2026',
  total: { month: 79.8, ytd: 75.4 },
  rows: [
    { code: 'DL', name: 'Delta', month: 86.4, ytd: 79.1 },
    { code: 'AS', name: 'Alaska', month: 79.7, ytd: 78.7 },
    { code: 'UA', name: 'United', month: 83.4, ytd: 77.0 },
    { code: 'AA', name: 'American', month: 78.9, ytd: 73.9 },
    { code: 'G4', name: 'Allegiant', month: 76.2, ytd: 73.0 },
    { code: 'WN', name: 'Southwest', month: 70.2, ytd: 72.8 },
    { code: 'F9', name: 'Frontier', month: 76.9, ytd: 70.9 },
    { code: 'B6', name: 'JetBlue', month: 81.3, ytd: 69.1 },
  ],
};

/**
 * What each airline promises on DOT's dashboard when a delay or cancellation is the airline's fault (dashboard
 * last updated December 3, 2024; read December 18, 2026). Meals apply from a 3-hour wait; hotel and ride for an
 * overnight wait. Credit/miles: for a delay of 3+ hours. No airline promises cash.
 */
export const DOT_PROMISES: { code: string; name: string; partner: boolean; meal: boolean; hotel: boolean; credit: boolean; miles: boolean }[] = [
  { code: 'AS', name: 'Alaska', partner: true, meal: true, hotel: true, credit: true, miles: true },
  { code: 'HA', name: 'Hawaiian', partner: true, meal: true, hotel: true, credit: true, miles: true },
  { code: 'B6', name: 'JetBlue', partner: true, meal: true, hotel: true, credit: true, miles: false },
  { code: 'WN', name: 'Southwest', partner: false, meal: true, hotel: true, credit: true, miles: false },
  { code: 'AA', name: 'American', partner: true, meal: true, hotel: true, credit: false, miles: false },
  { code: 'DL', name: 'Delta', partner: true, meal: true, hotel: true, credit: false, miles: false },
  { code: 'UA', name: 'United', partner: true, meal: true, hotel: true, credit: false, miles: false },
  { code: 'G4', name: 'Allegiant', partner: false, meal: true, hotel: true, credit: false, miles: false },
  { code: 'F9', name: 'Frontier', partner: false, meal: true, hotel: false, credit: false, miles: false },
];

// ---------------------------------------------------------------- Europe and the UK

export const EU_BANDS = [
  { band: 'Up to 1,500 km', eur: 250, half: 125, care: '2 hours' },
  { band: '1,500 to 3,500 km (and all longer flights inside the EU)', eur: 400, half: 200, care: '3 hours' },
  { band: 'Over 3,500 km', eur: 600, half: 300, care: '4 hours' },
];
export const UK_BANDS = [
  { band: 'Up to 1,500 km', gbp: 220, care: '2 hours' },
  { band: '1,500 to 3,500 km', gbp: 350, care: '3 hours' },
  { band: 'Over 3,500 km', gbp: 520, care: '4 hours', note: '£260 if you land 3 to 4 hours late' },
];

/** Regulation (EU) 2026/2202: dated 16 September 2026, in force 22 October 2026, applies from 23 October 2027. */
export const EU_REFORM = { name: 'Regulation (EU) 2026/2202', signed: 'September 16, 2026', inForce: 'October 22, 2026', applies: 'October 23, 2027' };

// ---------------------------------------------------------------- Bags

/** Most an airline pays per passenger: US domestic (14 CFR 254, from Jan 22, 2025) and Montreal Convention trips. */
export const BAG_LIMITS = { usDomestic: 4700, montrealSdr: 1519 };

/** Bags mishandled per 100 checked, October 2026 (ATCR December 2026, p. 36). */
export const BAGS_MISHANDLED = {
  month: 'October 2026',
  total: 0.36,
  rows: [
    { code: 'G4', name: 'Allegiant', rate: 0.15 },
    { code: 'B6', name: 'JetBlue', rate: 0.26 },
    { code: 'DL', name: 'Delta', rate: 0.27 },
    { code: 'WN', name: 'Southwest', rate: 0.27 },
    { code: 'AS', name: 'Alaska', rate: 0.44 },
    { code: 'F9', name: 'Frontier', rate: 0.45 },
    { code: 'UA', name: 'United', rate: 0.46 },
    { code: 'AA', name: 'American', rate: 0.47 },
  ],
};

/** Airlines MacRumors listed (Jan 26, 2026) as taking an AirTag "Share Item Location" link with a bag report. */
export const AIRTAG_AIRLINES = [
  'AJet', 'Aer Lingus', 'Air Canada', 'Air France', 'Air India', 'Air New Zealand', 'American Airlines', 'Austrian Airlines', 'Breeze Airways',
  'British Airways', 'Brussels Airlines', 'Cathay Pacific', 'China Airlines', 'Condor', 'Copa Airlines', 'Delta', 'Eurowings', 'Finnair',
  'Flair Airlines', 'Iberia', 'JetBlue', 'KLM', 'LATAM', 'Lufthansa', 'Pegasus', 'Porter', 'Qantas', 'Saudia', 'Singapore Airlines',
  'SunExpress', 'SWISS', 'Turkish Airlines', 'United', 'Virgin Atlantic', 'Vueling', 'WestJet',
];

/** For Ask AI: the bumping rules in plain lines. */
export function bumpText(): string {
  return [
    `US bumping pay (14 CFR 250.5, caps since January 22, 2025): land within 1 hour of your original arrival, nothing; 1–2 hours late (1–4 hours on flights leaving the US), 200% of the one-way fare up to $${DBC_CAPS.low}; later than that or no new flight, 400% up to $${DBC_CAPS.high}. Paid in cash or check the same day; vouchers only if you agree.`,
    `Bumped passengers per 10,000, ${BUMP_RATES.period}: ${BUMP_RATES.rows.map((r) => `${r.name} ${r.rate}`).join(', ')}; all airlines ${BUMP_RATES.total}.`,
    `EU/UK: being bumped against your will earns ${EU_BANDS.map((b) => `€${b.eur}`).join(' / ')} (UK £${UK_BANDS.map((b) => b.gbp).join(' / £')}) by distance, plus care and a refund or rerouting.`,
  ].join('\n');
}

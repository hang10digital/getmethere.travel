/**
 * Cabin bag limits by airline (wheels and handles included): the one source for the carry-on size checker
 * (/resources/tools/carry-on), the "Carry-on sizes by airline" comparison (/how-to/carry-on-sizes) and Ask AI.
 * Every row was read on its `source` page on CARRY_ON_READ; recheck in the weekly slot.
 * No React here: the API (Ask AI) imports it too.
 */

export const CARRY_ON_CHECKED = '18 December 2026';
/** ISO day the sources below were read. */
export const CARRY_ON_READ = '2026-12-18';

export type BagSource = { label: string; url: string };

export type BagLimit = {
  code: string;
  name: string;
  carryOn: [number, number, number];
  /** Personal item limit, or null when the airline only says "fits under the seat". */
  personal: [number, number, number] | null;
  /** What the cheapest economy fare includes. */
  cheapest: string;
  /** Carry-on weight limit, when the airline sets one. */
  weight?: string;
  source: BagSource;
};

const TPG: BagSource = { label: 'The Points Guy: airline carry-on policies (Jun 2026)', url: 'https://thepointsguy.com/airline/airline-carry-on-policies/' };

export const CARRY_ON_LIMITS: BagLimit[] = [
  { code: 'AA', name: 'American', carryOn: [22, 14, 9], personal: [18, 14, 8], cheapest: 'Carry-on and personal item', source: { label: 'American Airlines: carry-on bags', url: 'https://www.aa.com/i18n/travel-info/baggage/carry-on-baggage.jsp' } },
  { code: 'DL', name: 'Delta', carryOn: [22, 14, 9], personal: null, cheapest: 'Carry-on and personal item', source: { label: 'Delta: carry-on baggage', url: 'https://www.delta.com/us/en/baggage/carry-on-baggage' } },
  { code: 'UA', name: 'United', carryOn: [22, 14, 9], personal: [17, 10, 9], cheapest: 'Personal item only on Basic Economy', source: TPG },
  { code: 'WN', name: 'Southwest', carryOn: [24, 16, 10], personal: null, cheapest: 'Carry-on and personal item', source: { label: 'Southwest: carry-on and personal items', url: 'https://support.southwest.com/helpcenter/s/article/I-want-to-know-about-the-carryon-personal-items-policy' } },
  { code: 'AS', name: 'Alaska and Hawaiian', carryOn: [22, 14, 9], personal: null, cheapest: 'Carry-on and personal item', weight: '25 lb on Hawaiian', source: TPG },
  { code: 'B6', name: 'JetBlue', carryOn: [22, 14, 9], personal: [17, 13, 8], cheapest: 'Carry-on and personal item on all fares', weight: 'None', source: { label: 'JetBlue: carry-on bags', url: 'https://www.jetblue.com/help/carry-on-bags' } },
  { code: 'F9', name: 'Frontier', carryOn: [24, 16, 10], personal: [18, 14, 8], cheapest: 'Personal item only; carry-on costs extra', weight: '35 lb', source: { label: 'Frontier: bag options', url: 'https://www.flyfrontier.com/travel-information/baggage/' } },
  { code: 'G4', name: 'Allegiant', carryOn: [22, 16, 10], personal: [18, 14, 8], cheapest: 'Personal item only; carry-on costs extra', source: { label: 'Allegiant: baggage info', url: 'https://www.allegiantair.com/baggage-info' } },
  { code: 'SY', name: 'Sun Country', carryOn: [24, 16, 11], personal: [17, 13, 9], cheapest: 'Personal item only; carry-on about $25–55', weight: '35 lb', source: { label: 'Thrifty Traveler: Sun Country bag fees', url: 'https://thriftytraveler.com/guides/airlines/sun-country-baggage-fees/' } },
];

/** Airlines abroad Americans fly most, in centimetres as they publish them. */
export const CARRY_ON_ABROAD: { code: string; name: string; carryOn: string; personal: string; weight: string; cheapest: string; source: BagSource }[] = [
  { code: 'AC', name: 'Air Canada', carryOn: '55 × 40 × 23 cm', personal: '43 × 33 × 16 cm', weight: 'None set', cheapest: 'Economy Basic: personal item only within North America, Mexico and the Caribbean', source: { label: 'Air Canada: carry-on baggage', url: 'https://www.aircanada.com/ca/en/aco/home/plan/baggage/carry-on.html' } },
  { code: 'BA', name: 'British Airways', carryOn: '56 × 45 × 25 cm', personal: '40 × 30 × 15 cm', weight: '23 kg (51 lb)', cheapest: 'Economy lists a cabin bag and a hand bag', source: { label: 'British Airways: baggage essentials', url: 'https://www.britishairways.com/content/en/us/information/baggage-essentials' } },
  { code: 'LH', name: 'Lufthansa', carryOn: '55 × 40 × 23 cm', personal: '40 × 30 × 15 cm', weight: '8 kg', cheapest: 'Economy Basic (Europe): personal item only', source: { label: 'Lufthansa: carry-on baggage', url: 'https://www.lufthansa.com/gb/en/carry-on-baggage' } },
  { code: 'U2', name: 'easyJet', carryOn: '56 × 45 × 25 cm', personal: '45 × 36 × 20 cm', weight: '15 kg', cheapest: 'Under-seat bag only; large cabin bag extra (£60 at the airport)', source: { label: 'easyJet: cabin bags', url: 'https://www.easyjet.com/en/help/baggage/cabin-bags' } },
  { code: 'FR', name: 'Ryanair', carryOn: '10 kg bag with Priority', personal: '40 × 30 × 20 cm', weight: '10 kg (paid bag)', cheapest: 'Small bag only; the 10 kg bag comes with Priority (€9.49–44.99)', source: { label: 'Irish Times: Ryanair and Aer Lingus hand luggage (Jan 2026)', url: 'https://www.irishtimes.com/transport/2026/01/09/hand-luggage-rules-aer-lingus-ryanair' } },
];

export const CM_PER_IN = 2.54;

/** Does a bag fit a limit? Sides are compared largest to largest, so the order you measure in doesn't matter. */
export function bagFits(bag: number[], limit: number[]): boolean {
  const b = [...bag].sort((x, y) => y - x);
  const l = [...limit].sort((x, y) => y - x);
  return b.every((v, i) => v <= l[i] + 0.001);
}

/** "22 × 14 × 9 in" */
export const dimsLabel = (d: number[]) => `${d.join(' × ')} in`;

/** For Ask AI: which airlines take a bag of these inches as a carry-on and as a personal item. */
export function carryOnText(bag: number[]): string {
  const asCarry = CARRY_ON_LIMITS.filter((a) => bagFits(bag, a.carryOn));
  const asPersonal = CARRY_ON_LIMITS.filter((a) => a.personal && bagFits(bag, a.personal));
  const no = CARRY_ON_LIMITS.filter((a) => !bagFits(bag, a.carryOn));
  return [
    `Bag ${dimsLabel(bag)}.`,
    `Fits as a carry-on on: ${asCarry.map((a) => `${a.name} (${dimsLabel(a.carryOn)}; ${a.cheapest})`).join('; ') || 'none of the US airlines we track'}.`,
    no.length ? `Too big as a carry-on on: ${no.map((a) => `${a.name} (${dimsLabel(a.carryOn)})`).join('; ')}.` : '',
    asPersonal.length ? `Also fits as a free personal item on: ${asPersonal.map((a) => a.name).join(', ')}.` : '',
    `Limits checked ${CARRY_ON_CHECKED}, including wheels and handles.`,
  ]
    .filter(Boolean)
    .join(' ');
}

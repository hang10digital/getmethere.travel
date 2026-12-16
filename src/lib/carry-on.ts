/**
 * Cabin bag limits by US airline, in inches (wheels and handles included), for the carry-on size checker
 * (/resources/tools/carry-on) and Ask AI. The same figures as our "Carry-on sizes by airline" comparison
 * (/how-to/carry-on-sizes, checked December 2026): change both together in the weekly slot.
 * No React here: the API (Ask AI) imports it too.
 */

export const CARRY_ON_CHECKED = 'December 2026';

export type BagLimit = { code: string; name: string; carryOn: [number, number, number]; personal: [number, number, number] | null; cheapest: string };

export const CARRY_ON_LIMITS: BagLimit[] = [
  { code: 'AA', name: 'American', carryOn: [22, 14, 9], personal: [18, 14, 8], cheapest: 'Carry-on included' },
  { code: 'DL', name: 'Delta', carryOn: [22, 14, 9], personal: null, cheapest: 'Carry-on included' },
  { code: 'UA', name: 'United', carryOn: [22, 14, 9], personal: [17, 10, 9], cheapest: 'No carry-on on Basic Economy (most US routes)' },
  { code: 'WN', name: 'Southwest', carryOn: [24, 16, 10], personal: [16.25, 13.5, 8], cheapest: 'Carry-on included' },
  { code: 'AS', name: 'Alaska and Hawaiian', carryOn: [22, 14, 9], personal: null, cheapest: 'Carry-on included' },
  { code: 'B6', name: 'JetBlue', carryOn: [22, 14, 9], personal: [17, 13, 8], cheapest: 'Check your fare' },
  { code: 'F9', name: 'Frontier', carryOn: [24, 16, 10], personal: [18, 14, 8], cheapest: 'Carry-on costs extra on most fares' },
  { code: 'G4', name: 'Allegiant', carryOn: [22, 16, 10], personal: [16, 15, 7], cheapest: 'Carry-on costs extra' },
  { code: 'SY', name: 'Sun Country', carryOn: [24, 16, 11], personal: [17, 13, 9], cheapest: 'Carry-on costs extra on most fares' },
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

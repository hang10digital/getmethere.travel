/**
 * In-cabin pet rules for the main US airlines, read on each airline's own page (or a dated guide where the
 * airline's page doesn't load or doesn't give the number) on PET_RULES_READ. Used by the "Flying with pets by
 * airline" article (travel-howtos-checked.ts) and its "Can my pet fly?" check (components/pet-check.tsx).
 * Recheck fees in the weekly slot: they move every year or two.
 */

export const PET_RULES_READ = '2026-12-18';

export type PetTrip = 'us' | 'hawaii' | 'islands' | 'abroad';
/** yes = allowed in the cabin, no = not in the cabin, some = some routes only, na = the airline doesn't fly it, ask = no source we trust says, so we send people to the airline. */
export type PetAnswer = { ok: 'yes' | 'no' | 'some' | 'na' | 'ask'; fee?: string; text: string };

export type PetRule = {
  code: string;
  airline: string;
  /** Fee each way for a pet in the cabin, within the US. */
  fee: number;
  feeText: string;
  /** Carrier limit, inches (L × W × H). */
  carrier: string;
  countsAs: string;
  animals: string;
  hold: string;
  trips: Record<PetTrip, PetAnswer>;
  more: string;
};

export const PET_TRIPS: { id: PetTrip; label: string }[] = [
  { id: 'us', label: 'Within the mainland US' },
  { id: 'hawaii', label: 'To or from Hawaii' },
  { id: 'islands', label: 'Between Hawaiian islands' },
  { id: 'abroad', label: 'Abroad' },
];

export const PET_RULES: PetRule[] = [
  {
    code: 'AS',
    airline: 'Alaska',
    fee: 100,
    feeText: '$100 ($35 within Hawaii)',
    carrier: '17 × 11 × 9.5 soft, 17 × 11 × 7.5 hard',
    countsAs: 'Your carry-on',
    animals: 'Dogs and cats',
    hold: 'Yes: $200, pet and kennel up to 150 lb',
    trips: {
      us: { ok: 'yes', fee: '$100', text: 'Up to 3 carriers in First Class and 8 in the main cabin, so book early.' },
      hawaii: { ok: 'yes', fee: '$100', text: 'Dogs and cats only. Hawaii’s own entry rules apply too (see below).' },
      islands: { ok: 'yes', fee: '$35', text: 'Trips wholly within Hawaii cost $35 each way.' },
      abroad: { ok: 'yes', fee: '$100', text: 'Dogs and cats only, and the country you fly to sets its own rules.' },
    },
    more: 'Pets also fly in the baggage hold, but often not when it’s above 85°F or below 45°F.',
  },
  {
    code: 'AA',
    airline: 'American',
    fee: 150,
    feeText: '$150',
    carrier: '18 × 11 × 11 soft; 19 × 13 × 9 hard (16 × 12 × 8 on regional jets)',
    countsAs: 'Your carry-on (you still get one more item)',
    animals: 'Cats and dogs, 8 weeks or older',
    hold: 'Only for active-duty US military and Foreign Service staff on orders',
    trips: {
      us: { ok: 'yes', fee: '$150', text: 'Not in bulkhead or exit rows.' },
      hawaii: { ok: 'no', text: 'No pets in the cabin to or from Hawaii.' },
      islands: { ok: 'na', text: 'American doesn’t fly between the islands.' },
      abroad: { ok: 'some', fee: '$150', text: 'Canada, Mexico, Central America and the Caribbean. Not across the Atlantic or Pacific, not to Jamaica, and not to or from Argentina, Brazil, Chile, Colombia or Uruguay.' },
    },
    more: 'Everyone else ships pets through American Airlines Cargo.',
  },
  {
    code: 'DL',
    airline: 'Delta',
    fee: 150,
    feeText: '$150 ($200 international)',
    carrier: '18 × 11 × 11 recommended',
    countsAs: 'Your carry-on (plus one personal item or carry-on)',
    animals: 'Small pets, 8 weeks or older',
    hold: 'Ask Delta',
    trips: {
      us: { ok: 'yes', fee: '$150', text: 'Also $150 to Canada, Puerto Rico and the US Virgin Islands.' },
      hawaii: { ok: 'no', text: 'No pets in the cabin to Hawaii.' },
      islands: { ok: 'na', text: 'Delta doesn’t fly between the islands.' },
      abroad: { ok: 'some', fee: '$200', text: 'Not to Australia, Barbados, Hong Kong, Iceland, Jamaica, New Zealand, South Africa, the UAE or the UK.' },
    },
    more: '',
  },
  {
    code: 'UA',
    airline: 'United',
    fee: 150,
    feeText: '$150',
    carrier: '18 × 11 × 11 soft recommended; must fit under the seat',
    countsAs: 'Your carry-on',
    animals: 'Small pets',
    hold: 'No',
    trips: {
      us: { ok: 'yes', fee: '$150', text: 'United limits how many pets ride on each flight, so book early.' },
      hawaii: { ok: 'ask', text: 'Check United’s pet page for Hawaii before you book.' },
      islands: { ok: 'na', text: 'United doesn’t fly between the islands.' },
      abroad: { ok: 'ask', text: 'Many countries don’t take pets in the cabin. Check United’s pet page for your route.' },
    },
    more: '',
  },
  {
    code: 'WN',
    airline: 'Southwest',
    fee: 125,
    feeText: '$125 ($35 between islands)',
    carrier: '18.5 × 13.5 × 8.5',
    countsAs: 'Your carry-on or personal item',
    animals: 'Small cats and dogs, 8 weeks or older',
    hold: 'No',
    trips: {
      us: { ok: 'yes', fee: '$125', text: 'Usually up to 6 carriers a flight, one per passenger (two pets of the same kind can share it).' },
      hawaii: { ok: 'no', text: 'No pets between the mainland and Hawaii.' },
      islands: { ok: 'yes', fee: '$35', text: 'Pets can fly between the islands for $35 each way.' },
      abroad: { ok: 'no', text: 'Pets fly on domestic trips only.' },
    },
    more: '',
  },
  {
    code: 'B6',
    airline: 'JetBlue',
    fee: 125,
    feeText: '$125',
    carrier: '17 × 12.5 × 8.5',
    countsAs: 'Your personal item (a carry-on still fits)',
    animals: 'Small cats and dogs',
    hold: 'No',
    trips: {
      us: { ok: 'yes', fee: '$125', text: 'Two pets at most, each in its own carrier, and the second needs its own seat. No Mint, bulkhead or exit row seats.' },
      hawaii: { ok: 'na', text: 'JetBlue doesn’t fly to Hawaii.' },
      islands: { ok: 'na', text: 'JetBlue doesn’t fly between the islands.' },
      abroad: { ok: 'some', fee: '$125', text: 'Not to the UK or Europe, Colombia, the Dominican Republic, Ecuador, Guatemala, Guyana, Haiti, Honduras or Trinidad and Tobago.' },
    },
    more: '',
  },
  {
    code: 'HA',
    airline: 'Hawaiian',
    fee: 100,
    feeText: '$100 ($35 within Hawaii)',
    carrier: 'Must fit under the seat',
    countsAs: 'Ask Hawaiian',
    animals: 'Small pets',
    hold: 'Yes: $200 each way',
    trips: {
      us: { ok: 'yes', fee: '$100', text: 'One carrier per ticketed passenger.' },
      hawaii: { ok: 'yes', fee: '$100', text: 'Hawaii’s own entry rules apply (see below).' },
      islands: { ok: 'yes', fee: '$35', text: 'Trips wholly within Hawaii cost $35 each way. Kennels over 28 inches can’t go in the hold between the islands.' },
      abroad: { ok: 'ask', text: 'Check Hawaiian’s pet page for your country.' },
    },
    more: '',
  },
  {
    code: 'F9',
    airline: 'Frontier',
    fee: 149,
    feeText: '$149',
    carrier: 'Must fit under the seat',
    countsAs: 'Ask Frontier',
    animals: 'Dogs, cats, rabbits, guinea pigs, hamsters and small household birds',
    hold: 'No',
    trips: {
      us: { ok: 'yes', fee: '$149', text: 'Non-refundable, each direction.' },
      hawaii: { ok: 'na', text: 'Frontier doesn’t fly to Hawaii.' },
      islands: { ok: 'na', text: 'Frontier doesn’t fly between the islands.' },
      abroad: { ok: 'ask', text: 'Check Frontier’s pet page for your country.' },
    },
    more: '',
  },
];

import type { LineIconName } from '@/components/line-icon';

/**
 * Guides to single travel credit cards: what each earns, its yearly fee and what offsets it, lounges
 * and status, and who it suits. Ids match wallet.ts CARDS, so the page shows the card art and the
 * reader's own card is marked. Checked December 2026 against these dated sources: The Points Guy's Amex
 * Gold vs Platinum (Oct 2026) and Venture vs Venture X (Dec 2026), AwardWallet's Sapphire Preferred vs
 * Reserve (Oct 2026) and NerdWallet's Strata Elite vs Venture X (Dec 2026) and Bilt Palladium vs
 * Venture X (Sep 2026). Fees and credits change, so each page says when it was checked and links to the
 * issuer; welcome offers change every few weeks, so we never quote them.
 */

export type CardGuide = {
  id: string;
  /** The rewards program its points belong to (rewards-data.ts id). */
  program: string;
  /** "$895 a year". */
  fee: string;
  bestFor: string;
  earn: { rate: string; on: string }[];
  /** Credits and perks that offset the fee, each a short line with a yearly amount where it has one. */
  credits: { title: string; text: string }[];
  /** Lounges, status, protections: the perks that aren't credits. */
  perks: { icon: LineIconName; title: string; text: string }[];
  pros: string[];
  cons: string[];
  /** Is the fee worth it, in plain words. */
  worth: string;
  site: string;
  checked: string;
};

const CHECKED = 'December 2026';

export const CARD_GUIDES: CardGuide[] = [
  {
    id: 'chase-sapphire-preferred',
    program: 'chase-ur',
    fee: '$95 a year',
    bestFor: 'A first travel card: low fee, useful points and Chase’s transfer partners.',
    earn: [
      { rate: '5x', on: 'Chase Travel bookings and Lyft rides' },
      { rate: '3x', on: 'Dining, gas and EV charging, streaming and online groceries' },
      { rate: '2x', on: 'Other travel' },
      { rate: '1x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Hotel credit', text: 'Up to $100 a year on hotels booked through Chase Travel.' },
      { title: 'DoorDash', text: 'DashPass membership and a monthly credit on non-restaurant orders.' },
      { title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' },
    ],
    perks: [
      { icon: 'globe', title: 'Transfer partners', text: 'Move points to United, Southwest, Flying Blue, Aeroplan, British Airways and more. Hyatt at 4:3.' },
      { icon: 'check', title: 'Travel protections', text: 'Primary rental car cover, trip delay cover after 12 hours, and purchase protection.' },
    ],
    pros: ['Low yearly fee', 'Points transfer to airlines and hotels', 'Strong rental car and trip cover for the price', 'No fee for extra cardholders'],
    cons: ['No lounge access', 'Hyatt transfers now 4:3, not 1:1', 'Only 1 point a dollar on most everyday spend'],
    worth: 'Use the hotel credit once and the fee is mostly covered. It pays for itself for most people who eat out and travel a few times a year.',
    site: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred',
    checked: CHECKED,
  },
  {
    id: 'chase-sapphire-reserve',
    program: 'chase-ur',
    fee: '$795 a year',
    bestFor: 'Frequent travellers who’ll use the credits, Chase Sapphire Lounges and Hyatt at 1:1.',
    earn: [
      { rate: '8x', on: 'Chase Travel bookings' },
      { rate: '4x', on: 'Flights and hotels booked direct' },
      { rate: '3x', on: 'Dining worldwide' },
      { rate: '1x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Travel credit', text: '$300 a year on almost any travel purchase.' },
      { title: 'The Edit hotels', text: 'Up to $500 a year on prepaid two-night stays, in two $250 halves.' },
      { title: 'Dining', text: 'Up to $300 a year at Exclusive Tables restaurants on OpenTable.' },
      { title: 'Tickets', text: 'Up to $300 a year on StubHub and viagogo.' },
      { title: 'Apple, Peloton, Lyft, DoorDash', text: 'Subscriptions and monthly credits, if you use them.' },
      { title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Priority Pass Select and Chase Sapphire Lounges.' },
      { icon: 'globe', title: 'Transfer partners', text: 'Every Chase partner, with Hyatt at 1:1.' },
      { icon: 'check', title: 'Travel protections', text: 'Primary rental car cover, trip delay cover after 6 hours, emergency medical and evacuation.' },
    ],
    pros: ['Hyatt transfers at 1:1', 'Lounges for you and guests', 'The best travel insurance of Chase’s cards', 'The $300 travel credit is easy to use'],
    cons: ['A high yearly fee', 'Many credits need specific merchants', 'Extra cardholders cost $195 each'],
    worth: 'The $300 travel credit takes the fee to about $495. Whether the rest pays off depends on using The Edit, dining and ticket credits you’d spend on anyway.',
    site: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve',
    checked: CHECKED,
  },
  {
    id: 'amex-gold',
    program: 'amex-mr',
    fee: '$325 a year',
    bestFor: 'Food lovers: lots of points on restaurants and US supermarkets.',
    earn: [
      { rate: '4x', on: 'Restaurants worldwide (up to $50,000 a year)' },
      { rate: '4x', on: 'US supermarkets (up to $25,000 a year)' },
      { rate: '5x', on: 'Prepaid hotels through Amex Travel' },
      { rate: '3x', on: 'Flights booked direct or through Amex Travel' },
      { rate: '1x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Uber Cash', text: 'Up to $120 a year, $10 a month.' },
      { title: 'Dining', text: 'Up to $120 a year at select restaurants and delivery.' },
      { title: 'Resy', text: 'Up to $100 a year at US Resy restaurants.' },
      { title: 'Dunkin’', text: 'Up to $84 a year.' },
    ],
    perks: [{ icon: 'globe', title: 'Transfer partners', text: 'Move points to Delta, Flying Blue, British Airways, Virgin Atlantic, Aeroplan, ANA and more.' }],
    pros: ['Among the most points on dining and groceries', 'Credits can cover the fee', 'Points move to many airlines'],
    cons: ['Credits are monthly and easy to forget', 'No lounge access', 'Small fee on transfers to US airlines'],
    worth: 'Use the monthly credits and they add up to more than the fee. If you won’t, it only pays off if you spend a lot on dining and groceries.',
    site: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/',
    checked: CHECKED,
  },
  {
    id: 'amex-platinum',
    program: 'amex-mr',
    fee: '$895 a year',
    bestFor: 'Frequent flyers who want the most lounges and will use the long list of credits.',
    earn: [
      { rate: '5x', on: 'Flights booked direct or through Amex Travel (up to $500,000 a year)' },
      { rate: '5x', on: 'Prepaid hotels through Amex Travel' },
      { rate: '1x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Hotels', text: 'Up to $600 a year on Fine Hotels + Resorts and The Hotel Collection.' },
      { title: 'Resy', text: 'Up to $400 a year at US Resy restaurants.' },
      { title: 'Digital entertainment', text: 'Up to $300 a year on streaming and news.' },
      { title: 'Lululemon and Equinox', text: 'Up to $300 a year each.' },
      { title: 'Uber Cash and airline fees', text: 'Up to $200 a year each.' },
      { title: 'CLEAR Plus', text: 'Up to $219 a year.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Centurion Lounges, Priority Pass, Delta Sky Clubs when flying Delta (with limits) and more.' },
      { icon: 'bed', title: 'Hotel status', text: 'Hilton Gold and Marriott Gold.' },
      { icon: 'globe', title: 'Transfer partners', text: 'Every Amex partner, including Delta.' },
    ],
    pros: ['The most lounge access of any card', 'Hotel status with Hilton and Marriott', '5x on flights'],
    cons: ['The highest fee here', 'Many credits are tied to set merchants', 'Only 1 point a dollar on everyday spend'],
    worth: 'Only worth it if you’ll really use the hotel, Resy, Uber and airline credits and the lounges. Otherwise the Gold or a cheaper card will get you more.',
    site: 'https://www.americanexpress.com/us/credit-cards/card/platinum/',
    checked: CHECKED,
  },
  {
    id: 'capital-one-venture-x',
    program: 'capital-one-miles',
    fee: '$395 a year',
    bestFor: 'Travellers who want lounges and simple earning without a huge fee.',
    earn: [
      { rate: '10x', on: 'Hotels and rental cars through Capital One Travel' },
      { rate: '5x', on: 'Flights and vacation rentals through Capital One Travel' },
      { rate: '2x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Travel credit', text: '$300 a year on bookings through Capital One Travel.' },
      { title: 'Anniversary miles', text: '10,000 miles each year.' },
      { title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Priority Pass and Capital One Lounges.' },
      { icon: 'globe', title: 'Transfer partners', text: 'Flying Blue, British Airways, Aeroplan, Turkish, Singapore, Qatar and more.' },
      { icon: 'check', title: 'Cell phone cover', text: 'For damage or theft, when you pay your phone bill with the card.' },
    ],
    pros: ['The credit and anniversary miles cover the fee', '2 miles a dollar on everything', 'Lounges at a mid-range fee'],
    cons: ['The travel credit only works through Capital One Travel', 'No US airline partners except JetBlue', 'Extra cardholders pay for their own lounge access'],
    worth: 'Use the $300 credit and the 10,000 anniversary miles and the fee is close to covered, leaving lounges and 2x earning as the bonus.',
    site: 'https://www.capitalone.com/credit-cards/venture-x/',
    checked: CHECKED,
  },
  {
    id: 'capital-one-venture',
    program: 'capital-one-miles',
    fee: '$95 a year',
    bestFor: 'Anyone who wants 2 miles a dollar on everything, with no categories to track.',
    earn: [
      { rate: '5x', on: 'Hotels, rental cars and vacation rentals through Capital One Travel' },
      { rate: '2x', on: 'Everything else, including flights' },
    ],
    credits: [{ title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' }],
    perks: [{ icon: 'globe', title: 'Transfer partners', text: 'The same partners as the Venture X.' }],
    pros: ['2 miles a dollar on everything', 'Low yearly fee', 'Same transfer partners as the Venture X'],
    cons: ['No lounge access', 'No yearly travel credit'],
    worth: 'Spend about $4,750 a year on it and the 2x earning covers the fee at a cent a mile, sooner if you transfer miles to airlines.',
    site: 'https://www.capitalone.com/credit-cards/venture/',
    checked: CHECKED,
  },
  {
    id: 'citi-strata-elite',
    program: 'citi-ty',
    fee: '$595 a year',
    bestFor: 'American Airlines flyers who want full transfers to AAdvantage and some Admirals Club visits.',
    earn: [
      { rate: '12x', on: 'Hotels, cars and attractions through Citi Travel' },
      { rate: '6x', on: 'Flights through Citi Travel' },
      { rate: '6x', on: 'Restaurants on Friday and Saturday evenings (3x other times)' },
      { rate: '1.5x', on: 'Everything else' },
    ],
    credits: [
      { title: 'Hotel credit', text: 'Up to $300 a year on two-night stays through Citi Travel.' },
      { title: 'Splurge credit', text: 'Up to $200 a year at two merchants you pick.' },
      { title: 'Blacklane', text: 'Up to $200 a year on chauffeur rides.' },
      { title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Priority Pass and four Admirals Club passes a year.' },
      { icon: 'globe', title: 'Transfer partners', text: 'American AAdvantage at 1:1, plus Turkish, Qatar, Singapore and more.' },
    ],
    pros: ['The only bank card with 1:1 transfers to American', '1.5 points a dollar on everything', 'Credits worth more than the fee'],
    cons: ['Credits need Citi Travel and set merchants', 'Only four Admirals Club visits'],
    worth: 'The credits add up to more than the fee if you use them. The real draw is moving points to American AAdvantage.',
    site: 'https://www.citi.com/credit-cards/citi-strata-elite-credit-card',
    checked: CHECKED,
  },
  {
    id: 'bilt',
    program: 'bilt-points',
    fee: '$0 (Blue), $95 (Obsidian) or $495 (Palladium) a year',
    bestFor: 'Renters and homeowners who want points on housing payments.',
    earn: [
      { rate: 'Up to 1.25x', on: 'Rent or mortgage, depending on how much else you spend on the card' },
      { rate: '2x', on: 'Everyday spending on Palladium' },
      { rate: 'Bilt Cash', on: 'Earned alongside points, to unlock more points on housing' },
    ],
    credits: [
      { title: 'Hotel credit (Palladium)', text: 'Up to $400 a year on two-night stays through Bilt Travel, in two halves.' },
      { title: 'Bilt Cash (Palladium)', text: '$200 a year.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges (Palladium)', text: 'Priority Pass with two guests.' },
      { icon: 'globe', title: 'Transfer partners', text: 'Atmos, United, Hyatt, Hilton, Marriott, Flying Blue, Aeroplan and more, at 1:1.' },
      { icon: 'calendar', title: 'Rent Day', text: 'Bonuses on the 1st of each month.' },
    ],
    pros: ['Points on rent or mortgage', 'Hyatt, United and Atmos at 1:1', 'A no-fee version'],
    cons: ['Housing points depend on your other card spending', 'Rules change often'],
    worth: 'Pick the card that matches your spending: Blue if you mainly want points on rent, Palladium if you’ll use the hotel credit and lounges.',
    site: 'https://www.bilt.com/card',
    checked: CHECKED,
  },
];

export const cardGuide = (id: string | undefined | null) => CARD_GUIDES.find((c) => c.id === id) ?? null;
export const cardGuideHref = (id: string) => `/rewards/cards/${id}` as const;
export const cardGuidesFor = (program: string) => CARD_GUIDES.filter((c) => c.program === program);

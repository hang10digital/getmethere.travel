import type { LineIconName } from '@/components/line-icon';

import { COBRAND_GUIDES } from './card-guides-cobrand';
import { MORE_GUIDES } from './card-guides-more';

/**
 * Guides to single travel credit cards: what each earns, its yearly fee and what offsets it, lounges
 * and status, who it suits, our take, how to use it well and how it compares. Airline and hotel
 * co-brand cards live in card-guides-cobrand.ts; welcome offers in card-offers.ts (dated, they hide
 * themselves when stale) and Apply links in card-links.ts. Ids match wallet.ts CARDS, so the page shows the card art and the
 * reader's own card is marked. Checked December 2026 against these dated sources: The Points Guy's Amex
 * Gold vs Platinum (Oct 2026) and Venture vs Venture X (Dec 2026), AwardWallet's Sapphire Preferred vs
 * Reserve (Oct 2026) and NerdWallet's Strata Elite vs Venture X (Dec 2026) and Bilt Palladium vs
 * Venture X (Sep 2026). Fees and credits change, so each page says when it was checked and links to the
 * issuer; welcome offers are kept apart, in card-offers.ts, with the day each was checked.
 */

/** Spending groups for the "a year with this card" sum. */
export type SpendKind = 'dining' | 'groceries' | 'gas' | 'flights' | 'hotels' | 'other';
export type CardKind = 'bank' | 'cash' | 'airline' | 'hotel';

export type CardGuide = {
  id: string;
  kind: CardKind;
  /** Points a dollar in each spending group, on the card alone (no portal bookings). For co-brands,
   * flights and hotels mean the card's own airline or hotel group. */
  rates: Record<SpendKind, number>;
  /** A short note on caps or catches behind the rates. */
  ratesNote?: string;
  /** Cents a point when it differs from the program's value (cash-back cards on their own). */
  cents?: number;
  /** Our take, two or three short paragraphs. */
  review: string[];
  /** How to get the most from it. */
  useWell: string[];
  /** How it stacks up against other cards we cover. */
  vs: { id: string; text: string }[];
  faq: { q: string; a: string }[];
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

const BANK_GUIDES: CardGuide[] = [
  {
    id: 'chase-sapphire-preferred',
    program: 'chase-ur',
    kind: 'bank',
    rates: { dining: 3, groceries: 1, gas: 3, flights: 2, hotels: 2, other: 1 },
    ratesNote: 'Groceries earn 3x only when bought online (not Walmart, Target or wholesale clubs).',
    review: [
      'The Sapphire Preferred is the card most people in points start with, and for good reason. The fee is low, the points move to more than a dozen airlines and hotels, and the travel cover (primary rental car insurance, trip delay, lost bags) is better than many cards that cost far more.',
      'It isn’t the card that earns the most on any one thing, and it has no lounges. What it does is turn everyday dining and travel into points you can move to United, Southwest, Flying Blue, Aeroplan, Hyatt and others when you’re ready to book.',
    ],
    useWell: [
      'Book through Chase Travel once a year to use the hotel credit; that alone covers most of the fee.',
      'Move points to partners instead of using them in the Chase portal. Hyatt (now 4:3) and airline sweet spots are where they shine.',
      'Pair it with a no-fee Freedom Unlimited: earn 1.5x on everything there, then pool the points here so they can transfer.',
      'Pay for rental cars with it and decline the counter cover: this card’s cover is primary.',
    ],
    vs: [
      { id: 'chase-sapphire-reserve', text: 'The Reserve adds lounges, a $300 travel credit and Hyatt at 1:1 for a far higher fee. Most people should start here.' },
      { id: 'capital-one-venture', text: 'The Venture earns 2x on everything for the same fee; the Preferred earns more on dining and has better partners for US travellers.' },
      { id: 'citi-strata-premier', text: 'The Strata Premier earns 3x on more everyday spending (groceries, gas, travel), but Chase’s partners and travel cover are stronger.' },
    ],
    faq: [
      { q: 'Can I get it if I’ve had a Sapphire before?', a: 'Chase usually won’t give a welcome offer if you’ve had the offer on any Sapphire card recently, and it limits how many new cards you can have opened lately. Check the terms on Chase’s page.' },
      { q: 'Is the hotel credit easy to use?', a: 'Yes, for most people. Book one hotel stay through Chase Travel in your card year and up to $100 comes back.' },
    ],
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
    kind: 'bank',
    rates: { dining: 3, groceries: 1, gas: 1, flights: 4, hotels: 4, other: 1 },
    ratesNote: 'Flights and hotels earn 4x when booked direct with the airline or hotel.',
    review: [
      'The Reserve is Chase’s premium card: Sapphire Lounges and Priority Pass, Hyatt transfers at 1:1, and the best insurance in Chase’s line-up. After the 2025 refresh it also carries a long list of credits, and that list is what you have to weigh against the fee.',
      'The $300 travel credit is as good as cash for anyone who travels. The Edit hotels, dining, ticket and subscription credits are worth something only if you’d spend there anyway.',
    ],
    useWell: [
      'Let the $300 travel credit soak up your first travel purchases each card year; almost anything travel counts.',
      'Move points to Hyatt at 1:1. It’s the best everyday use of Chase points and the main gap versus the Preferred.',
      'Use Chase Sapphire Lounges where they exist; they’re a clear step up from most Priority Pass lounges.',
      'Write down which credits you’ll actually use. If it’s only the travel credit, the Preferred is the better deal.',
    ],
    vs: [
      { id: 'chase-sapphire-preferred', text: 'The Preferred keeps the same partners (Hyatt at 4:3) and most of the cover for $700 less a year.' },
      { id: 'amex-platinum', text: 'The Platinum has more lounges and hotel status; the Reserve’s credits are easier to use and Hyatt at 1:1 is its edge.' },
      { id: 'capital-one-venture-x', text: 'The Venture X gives lounges and a $300 credit for $400 less, with weaker partners for US airlines.' },
    ],
    faq: [
      { q: 'Do extra cardholders get lounge access?', a: 'Yes, but each extra card costs $195 a year.' },
      { q: 'Is it worth it over the Preferred?', a: 'Only if you’ll use the lounges, transfer to Hyatt often and use several of the credits on things you already buy.' },
    ],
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
      { title: 'The Edit hotels', text: 'Up to $500 a year on prepaid stays with The Edit, up to $250 a booking.' },
      { title: 'Dining', text: 'Up to $300 a year at Exclusive Tables restaurants on OpenTable.' },
      { title: 'Tickets', text: 'Up to $300 a year on StubHub and viagogo.' },
      { title: 'Apple, Peloton, Lyft, DoorDash', text: 'Subscriptions and monthly credits, if you use them.' },
      { title: 'Global Entry or TSA PreCheck', text: 'Fee covered once every four years.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Priority Pass (1,300+ lounges) and Chase Sapphire Lounges, each with two guests, plus Air Canada Maple Leaf Lounges when flying Air Canada.' },
      { icon: 'bed', title: 'Hotel status', text: 'IHG Platinum Elite through 2027.' },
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
    kind: 'bank',
    rates: { dining: 4, groceries: 4, gas: 1, flights: 3, hotels: 1, other: 1 },
    ratesNote: '4x at restaurants up to $50,000 a year and at US supermarkets up to $25,000 a year.',
    review: [
      'If most of your spending is on food, the Gold is the strongest earner we cover: 4 points a dollar at restaurants worldwide and at US supermarkets. Those Membership Rewards points move to Delta, Flying Blue, British Airways, Virgin Atlantic, Aeroplan, ANA and more.',
      'The fee is high for a card without lounges. The monthly credits (Uber Cash, dining, Resy, Dunkin’) cover it if you’d use them anyway, but they reset each month and are easy to forget.',
    ],
    useWell: [
      'Put every restaurant and grocery shop on it; that’s where the card earns its keep.',
      'Load the Uber Cash into your Uber account and set a reminder for the dining credits each month.',
      'Watch for Amex transfer bonuses to airlines like Flying Blue and Virgin Atlantic; they come a few times a year.',
      'Pair it with a Blue Business Plus (2x on everything else) if you can get one.',
    ],
    vs: [
      { id: 'amex-platinum', text: 'The Platinum is the lounge and status card; the Gold is the earning card. Many people hold both.' },
      { id: 'chase-sapphire-preferred', text: 'The Preferred costs less and has better travel cover; the Gold earns more on food.' },
    ],
    faq: [
      { q: 'Does it work abroad?', a: 'Yes, with no foreign transaction fees, and restaurants abroad earn 4x too. Supermarkets only earn 4x in the US.' },
      { q: 'Why “up to” on the welcome offer?', a: 'Amex shows each person their own offer before they apply, and it can be lower than the headline. You see it before a hard credit check.' },
    ],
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
      { title: 'Dunkin’', text: 'Up to $84 a year, $7 a month at US Dunkin’.' },
      { title: 'The Hotel Collection', text: '$100 to spend at the hotel on stays of two nights or more booked through Amex Travel.' },
    ],
    perks: [
      { icon: 'globe', title: 'Transfer partners', text: 'Move points to Delta, Flying Blue, British Airways, Virgin Atlantic, Aeroplan, ANA and more.' },
      { icon: 'check', title: 'Travel protections', text: 'Trip delay cover after 12 hours (up to $300 a trip), baggage cover up to $1,250 carry-on and $500 checked, and secondary rental car cover.' },
    ],
    pros: ['Among the most points on dining and groceries', 'Credits can cover the fee', 'Points move to many airlines'],
    cons: ['Credits are monthly and easy to forget', 'No lounge access', 'Small fee on transfers to US airlines'],
    worth: 'Use the monthly credits and they add up to more than the fee. If you won’t, it only pays off if you spend a lot on dining and groceries.',
    site: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/',
    checked: CHECKED,
  },
  {
    id: 'amex-platinum',
    program: 'amex-mr',
    kind: 'bank',
    rates: { dining: 1, groceries: 1, gas: 1, flights: 5, hotels: 1, other: 1 },
    ratesNote: 'Flights earn 5x booked direct with the airline or through Amex Travel, up to $500,000 a year.',
    review: [
      'No card opens more airport lounges than the Platinum: Centurion Lounges, Priority Pass, Delta Sky Clubs when you fly Delta, and more. It also gives Hilton and Marriott Gold status.',
      'Everything else is credits, and there are a lot of them. They can add up to well over the fee, but only if they line up with how you already spend. It earns little away from flights, so most people pair it with an earning card.',
    ],
    useWell: [
      'Enrol in each credit in the Amex app the day you’re approved; many need it.',
      'Use the hotel credit on a Fine Hotels + Resorts stay, which also brings breakfast, a late checkout and a property credit.',
      'Book flights on it for 5x, then put everyday spending on a Gold or Blue Business Plus.',
      'Check the Sky Club visit limits before relying on them; Delta caps visits each year.',
    ],
    vs: [
      { id: 'capital-one-venture-x', text: 'The Venture X gets you Priority Pass and its own lounges for $500 less, with simpler credits.' },
      { id: 'chase-sapphire-reserve', text: 'Similar price. The Platinum has more lounges and hotel status; the Reserve has easier credits and Hyatt at 1:1.' },
      { id: 'amex-gold', text: 'The Gold earns far more day to day. Holding both covers earning and lounges.' },
    ],
    faq: [
      { q: 'Can I bring guests into lounges?', a: 'Guest rules differ between Centurion Lounges, Priority Pass and Delta Sky Clubs, and Amex changes them from time to time, so check the lounge’s own page in the Amex app before you go.' },
      { q: 'Do extra cardholders get lounge access?', a: 'Each Additional Platinum Card costs $195 a year and comes with its own lounge access; Companion Cards are free but don’t.' },
      { q: 'Is it worth $895?', a: 'If you use the lounges often and at least the hotel, airline and Uber credits, yes. If not, a cheaper card will get you more.' },
    ],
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
      { title: 'lululemon', text: 'Up to $300 a year, $75 a quarter.' },
      { title: 'Uber', text: 'Up to $200 a year in Uber Cash ($15 a month, $35 in December), plus up to $120 for Uber One.' },
      { title: 'Airline fees', text: 'Up to $200 a year on fees like checked bags with one airline you pick.' },
      { title: 'Walmart+ and Oura', text: 'Up to $155 a year for Walmart+ and up to $200 toward an Oura Ring.' },
      { title: 'CLEAR Plus, Global Entry, PreCheck', text: 'Up to $219 a year for CLEAR Plus; Global Entry ($120) every four years or TSA PreCheck (up to $85).' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges', text: 'Centurion Lounges, Priority Pass, 10 Delta Sky Club visits a year when flying Delta, and more.' },
      { icon: 'bed', title: 'Hotel status', text: 'Hilton Gold, Marriott Gold Elite and Leaders Club Sterling (Leading Hotels of the World).' },
      { icon: 'globe', title: 'Transfer partners', text: 'Every Amex partner, including Delta.' },
      { icon: 'check', title: 'Travel protections', text: 'Trip delay cover after 6 hours (up to $500 a trip), trip cancellation up to $10,000 a trip, and secondary rental car cover.' },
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
    kind: 'bank',
    rates: { dining: 2, groceries: 2, gas: 2, flights: 2, hotels: 2, other: 2 },
    ratesNote: 'Hotels and rental cars earn 10x, and flights 5x, when booked through Capital One Travel.',
    review: [
      'The Venture X is the premium card for people who don’t want homework. It earns 2 miles a dollar on everything, gives Priority Pass and Capital One Lounges, and its $300 travel credit plus 10,000 anniversary miles roughly cancel out the fee.',
      'Its partners are strong for Europe and Asia (Flying Blue, British Airways, Turkish, Singapore, Qatar) but thin for flying US airlines, where only JetBlue is a partner.',
    ],
    useWell: [
      'Book one trip a year through Capital One Travel to use the $300 credit; prices there usually match the airline.',
      'Use miles to erase travel purchases at 1 cent each when no transfer gets you more.',
      'Move miles to Flying Blue or Turkish for Europe and to Avianca LifeMiles for Star Alliance business class.',
      'Add extra cardholders cheaply; they earn on your account (lounge access for them now costs extra).',
    ],
    vs: [
      { id: 'capital-one-venture', text: 'The Venture earns the same 2x everywhere for $95, without lounges or the credit.' },
      { id: 'chase-sapphire-reserve', text: 'The Reserve has better US partners and insurance at twice the fee.' },
      { id: 'amex-platinum', text: 'The Platinum has more lounges and status, at $500 more a year.' },
    ],
    faq: [
      { q: 'Does it have foreign transaction fees?', a: 'No.' },
      { q: 'Can I use the $300 credit on any travel?', a: 'No, only on bookings made through Capital One Travel.' },
      { q: 'Do extra cardholders get lounges?', a: 'Up to four extra cardholders are free, but lounge access for each costs $125 a year. They don’t get their own $300 credit or anniversary miles.' },
    ],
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
      { icon: 'check', title: 'Cell phone cover', text: 'Up to $800 for damage or theft, when you pay your phone bill with the card.' },
      { icon: 'check', title: 'Travel protections', text: 'Primary rental car cover, trip delay cover after 6 hours (up to $500) and lost luggage up to $3,000. Hertz Gold+ status too.' },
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
    kind: 'bank',
    rates: { dining: 2, groceries: 2, gas: 2, flights: 2, hotels: 2, other: 2 },
    ratesNote: 'Hotels, rental cars and vacation rentals earn 5x through Capital One Travel.',
    review: [
      'The Venture is the simplest travel card worth having: 2 miles a dollar on everything, a modest fee, and the same transfer partners as the Venture X.',
      'There are no lounges and no yearly credits, so its value is all in the earning. For someone who spends broadly rather than mostly on dining, it often beats cards with fancier categories.',
    ],
    useWell: [
      'Put everything on it; there are no categories to track.',
      'Use miles to erase travel purchases at a flat cent each, or transfer them for more.',
      'If you travel enough to use a $300 credit, look at the Venture X instead: it pays for itself.',
    ],
    vs: [
      { id: 'capital-one-venture-x', text: 'Same earning on everyday spend; the Venture X adds lounges and a $300 credit for $300 more.' },
      { id: 'chase-sapphire-preferred', text: 'Same fee. The Preferred earns more on dining and has better US partners and insurance.' },
    ],
    faq: [{ q: 'Does it have foreign transaction fees?', a: 'No.' }],
    fee: '$95 a year',
    bestFor: 'Anyone who wants 2 miles a dollar on everything, with no categories to track.',
    earn: [
      { rate: '5x', on: 'Hotels, rental cars and vacation rentals through Capital One Travel' },
      { rate: '2x', on: 'Everything else, including flights' },
    ],
    credits: [
      { title: 'Global Entry or TSA PreCheck', text: 'Up to $120, once every four years.' },
      { title: 'First-year stays', text: '$300 toward hotels and vacation rentals through Capital One Travel in your first year only.' },
      { title: 'Lifestyle Collection', text: '$50 to spend on each Lifestyle Collection hotel stay.' },
    ],
    perks: [
      { icon: 'globe', title: 'Transfer partners', text: 'The same partners as the Venture X.' },
      { icon: 'check', title: 'Protections', text: 'Secondary rental car cover, travel accident cover and Hertz Five Star status.' },
    ],
    pros: ['2 miles a dollar on everything', 'Low yearly fee', 'Same transfer partners as the Venture X'],
    cons: ['No lounge access', 'No yearly travel credit'],
    worth: 'Spend about $4,750 a year on it and the 2x earning covers the fee at a cent a mile, sooner if you transfer miles to airlines.',
    site: 'https://www.capitalone.com/credit-cards/venture/',
    checked: CHECKED,
  },
  {
    id: 'citi-strata-elite',
    program: 'citi-ty',
    kind: 'bank',
    rates: { dining: 3, groceries: 1.5, gas: 1.5, flights: 1.5, hotels: 1.5, other: 1.5 },
    ratesNote: 'Restaurants earn 6x on Friday and Saturday evenings. Citi Travel bookings earn 6x to 12x.',
    review: [
      'Citi’s premium card earns 1.5 points a dollar on everything, with Priority Pass and a few Admirals Club passes. Its real draw is Citi ThankYou’s partner list, which includes American AAdvantage at 1:1, something no other big bank offers.',
      'The credits (hotel, splurge, Blacklane) are worth more than the fee on paper, but each needs a specific merchant or Citi Travel.',
    ],
    useWell: [
      'Move points to AAdvantage for American and oneworld awards, or to Turkish and Avianca for Star Alliance.',
      'Book a two-night hotel stay through Citi Travel each year for the hotel credit.',
      'Pair it with a Double Cash (2x on everything) and pool the points here.',
    ],
    vs: [
      { id: 'citi-strata-premier', text: 'The Premier earns 3x on more categories and transfers to the same partners for $95.' },
      { id: 'capital-one-venture-x', text: 'The Venture X has easier credits and its own lounges; the Strata Elite has American as a partner.' },
    ],
    faq: [{ q: 'Do I need this to transfer to American?', a: 'No. The $95 Strata Premier transfers to American AAdvantage too.' }],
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
      { icon: 'luggage', title: 'Lounges', text: 'Priority Pass Select (1,500+ lounges) for you and extra cardholders, and four Admirals Club passes a year.' },
      { icon: 'check', title: 'Travel protections', text: 'Trip delay cover after 6 hours (up to $500), trip cancellation up to $5,000, lost luggage up to $5,000, and rental car cover that’s primary abroad.' },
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
    kind: 'bank',
    rates: { dining: 2, groceries: 2, gas: 2, flights: 2, hotels: 2, other: 2 },
    ratesNote: 'The Palladium rates. Obsidian earns 3x on dining or groceries and 2x on travel; Blue earns 1x. Housing points depend on how much else you spend.',
    review: [
      'Bilt is the only card family that earns points on rent and, since 2026, on mortgage payments, without the usual card fee on rent. Its points are among the most useful there are: Hyatt, United, Atmos (Alaska), Flying Blue and Aeroplan all at 1:1.',
      'The new three-card line-up (Blue, Obsidian, Palladium) ties how many housing points you earn to how much you put on the card otherwise. Read the current rules before you rely on the housing points.',
    ],
    useWell: [
      'Pay rent or a mortgage through Bilt; that’s points most cards can’t earn.',
      'Watch Rent Day on the 1st of each month for transfer bonuses.',
      'Move points to Hyatt for hotels or to Atmos and United for flights.',
    ],
    vs: [
      { id: 'chase-sapphire-preferred', text: 'Chase earns more on dining and has better insurance; Bilt earns on housing and transfers to Atmos (Alaska).' },
      { id: 'capital-one-venture-x', text: 'Both earn 2x on everything at the top tier; Bilt’s partners are better for US airlines and Hyatt.' },
    ],
    faq: [{ q: 'Which Bilt card should I get?', a: 'Blue if you mainly want points on rent, Obsidian if you spend a lot on dining or groceries, Palladium if you’ll use the hotel credit and lounges.' }],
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
      { title: 'Hotel credit (Obsidian)', text: 'Up to $100 a year on hotel stays through Bilt Travel.' },
    ],
    perks: [
      { icon: 'luggage', title: 'Lounges (Palladium)', text: 'Priority Pass, on the $495 Palladium card only.' },
      { icon: 'globe', title: 'Transfer partners', text: 'Atmos, United, Hyatt, Hilton, Marriott, Flying Blue, Aeroplan and more, at 1:1.' },
      { icon: 'calendar', title: 'Rent Day', text: 'Bonuses on the 1st of each month.' },
    ],
    pros: ['Points on rent or mortgage', 'Hyatt, United and Atmos at 1:1', 'A no-fee version'],
    cons: ['Housing points depend on your other card spending', 'Rules change often'],
    worth: 'Pick the card that matches your spending: Blue if you mainly want points on rent, Palladium if you’ll use the hotel credit and lounges.',
    site: 'https://www.bilt.com/card',
    checked: CHECKED,
  },
  {
    id: 'citi-strata-premier',
    program: 'citi-ty',
    kind: 'bank',
    rates: { dining: 3, groceries: 3, gas: 3, flights: 3, hotels: 3, other: 1 },
    ratesNote: 'Hotels, cars and attractions booked through Citi Travel earn 10x.',
    review: [
      'The Strata Premier is the best-value card in Citi’s line-up: 3 points a dollar on dining, supermarkets, gas and EV charging, and all travel, for $95 a year.',
      'Its points transfer to the full Citi list, including American AAdvantage, Flying Blue, Turkish, Avianca LifeMiles, Virgin Atlantic and Qatar. It also unlocks full transfers for points earned on Citi’s no-fee cards.',
    ],
    useWell: [
      'Use it for groceries and gas, where most travel cards only earn 1x.',
      'Book one $500+ hotel stay through Citi Travel a year for the $100 hotel credit, which nearly covers the fee.',
      'Pair it with a Double Cash and move those points here to transfer.',
      'Use it for its trip delay and cancellation cover on round trips.',
    ],
    vs: [
      { id: 'chase-sapphire-preferred', text: 'The Preferred has stronger insurance and Hyatt; the Premier earns 3x on more everyday spending and transfers to American.' },
      { id: 'citi-strata-elite', text: 'The Elite adds Priority Pass and credits for $500 more; most people do better with the Premier.' },
    ],
    faq: [{ q: 'Does it have foreign transaction fees?', a: 'No.' }],
    fee: '$95 a year',
    bestFor: 'Everyday spenders: 3x on groceries, gas, dining and travel, with American as a partner.',
    earn: [
      { rate: '10x', on: 'Hotels, rental cars and attractions through Citi Travel' },
      { rate: '3x', on: 'Dining, supermarkets, gas and EV charging, flights and hotels' },
      { rate: '1x', on: 'Everything else' },
    ],
    credits: [{ title: 'Hotel credit', text: '$100 off one stay of $500 or more a year, booked through Citi Travel.' }],
    perks: [
      { icon: 'globe', title: 'Transfer partners', text: 'American AAdvantage, Flying Blue, Turkish, Avianca LifeMiles, Virgin Atlantic, Qatar and more.' },
      { icon: 'check', title: 'Travel protections', text: 'Trip delay cover after 6 hours (up to $500), trip cancellation up to $5,000, lost luggage up to $3,000 and secondary rental car cover.' },
    ],
    pros: ['3x on groceries and gas, rare on a travel card', 'American AAdvantage at 1:1', 'Low fee, nearly covered by the hotel credit'],
    cons: ['No lounges', 'Citi’s insurance is lighter than Chase’s', 'Hotel credit needs a $500 Citi Travel booking'],
    worth: 'Use the hotel credit once and it costs about $0 a year. For broad everyday spenders it’s one of the best $95 cards.',
    site: 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card',
    checked: CHECKED,
  },
  {
    id: 'chase-freedom-unlimited',
    program: 'chase-ur',
    kind: 'cash',
    cents: 1,
    rates: { dining: 3, groceries: 1.5, gas: 1.5, flights: 1.5, hotels: 1.5, other: 1.5 },
    ratesNote: 'Earns 3% at drugstores too, and 5% on Chase Travel bookings.',
    review: [
      'On paper the Freedom Unlimited is a cash-back card: 1.5% on everything, 3% on dining and drugstores, no yearly fee. Its secret is that it earns Chase Ultimate Rewards points.',
      'Hold a Sapphire Preferred or Reserve as well and you can move those points over and transfer them to airlines and hotels, so every dollar earns 1.5 transferable points instead of 1.',
    ],
    useWell: [
      'Use it for everything that doesn’t earn more on another card.',
      'Move the points to your Sapphire account before you redeem, so they can transfer.',
      'Don’t use it abroad: it charges a foreign transaction fee.',
    ],
    vs: [
      { id: 'citi-double-cash', text: 'The Double Cash earns 2x on everything; the Freedom Unlimited earns 3x on dining and pairs with Chase’s better partners.' },
      { id: 'chase-sapphire-preferred', text: 'They’re a team: the Preferred for dining and travel and its partners, the Freedom Unlimited for everything else.' },
    ],
    faq: [{ q: 'Can its points transfer on their own?', a: 'No. Without a Sapphire or Ink Preferred card they’re cash back at a cent each.' }],
    fee: 'No yearly fee',
    bestFor: 'A no-fee partner for a Sapphire card: 1.5x on everything else.',
    earn: [
      { rate: '5x', on: 'Travel booked through Chase Travel' },
      { rate: '3x', on: 'Dining and drugstores' },
      { rate: '1.5x', on: 'Everything else' },
    ],
    credits: [{ title: 'DoorDash', text: 'Six months of DashPass.' }],
    perks: [
      { icon: 'check', title: 'Protections', text: 'Purchase protection, extended warranty, trip cancellation cover and secondary rental car cover.' },
      { icon: 'wallet', title: 'Points pooling', text: 'Move points to a Sapphire card to transfer them to airlines and hotels.' },
    ],
    pros: ['No yearly fee', '1.5x on everything', 'Points transfer when paired with a Sapphire'],
    cons: ['Foreign transaction fee', 'Cash back only, on its own'],
    worth: 'It costs nothing, so it’s worth it as soon as you use it. Paired with a Sapphire, it’s one of the best everyday cards.',
    site: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited',
    checked: CHECKED,
  },
  {
    id: 'citi-double-cash',
    program: 'citi-ty',
    kind: 'cash',
    cents: 1,
    rates: { dining: 2, groceries: 2, gas: 2, flights: 2, hotels: 2, other: 2 },
    review: [
      'The Double Cash earns 2% on everything (1% when you buy, 1% when you pay) with no yearly fee. It pays out in Citi ThankYou points.',
      'On its own, those points are cash at a cent each. With a Strata Premier or Strata Elite, they transfer 1:1 to American, Flying Blue, Turkish and Citi’s other partners, which makes it one of the best everyday cards for points.',
    ],
    useWell: [
      'Use it for everything outside your other cards’ bonus groups.',
      'Pool its points into a Strata Premier or Elite account before you redeem.',
      'Keep it at home: it charges a foreign transaction fee.',
    ],
    vs: [
      { id: 'chase-freedom-unlimited', text: 'The Freedom Unlimited earns 1.5x but 3x on dining; the Double Cash earns 2x on everything.' },
      { id: 'amex-blue-business-plus', text: 'The Blue Business Plus earns 2x too, as Amex points, but only on the first $50,000 a year and you need a business.' },
    ],
    faq: [{ q: 'Is it really 2%?', a: 'Yes: 1 point when you buy and 1 more when you pay the bill.' }],
    fee: 'No yearly fee',
    bestFor: 'Simple 2x on everything, turning into transferable points with a Strata card.',
    earn: [
      { rate: '2x', on: 'Everything (1x when you buy, 1x when you pay)' },
      { rate: '5x', on: 'Hotels, cars and attractions through Citi Travel (2x plus 3x extra)' },
    ],
    credits: [],
    perks: [{ icon: 'wallet', title: 'Points pooling', text: 'Move points to a Strata Premier or Elite to transfer them to airlines.' }],
    pros: ['No yearly fee', '2x on everything', 'Transfers 1:1 with a Strata card'],
    cons: ['3% foreign transaction fee', 'No travel cover'],
    worth: 'Free to hold, so yes. It shines next to a Strata Premier.',
    site: 'https://www.citi.com/credit-cards/citi-double-cash-credit-card',
    checked: CHECKED,
  },
  {
    id: 'amex-blue-business-plus',
    program: 'amex-mr',
    kind: 'bank',
    rates: { dining: 2, groceries: 2, gas: 2, flights: 2, hotels: 2, other: 2 },
    ratesNote: '2x on the first $50,000 a year, then 1x.',
    review: [
      'A business card with no yearly fee that earns 2 Membership Rewards points on everything, up to $50,000 a year. Unlike most no-fee cards, its points transfer to Amex’s airline and hotel partners on their own.',
      'You need a business to apply, but that can be a side business or freelance work. It doesn’t add to your personal credit report each month.',
    ],
    useWell: [
      'Use it for everything that doesn’t earn 4x on an Amex Gold.',
      'Transfer points to Flying Blue, Virgin Atlantic, British Airways or Aeroplan when there’s a bonus.',
      'Switch to another card once you pass $50,000 in a year.',
    ],
    vs: [
      { id: 'citi-double-cash', text: 'Both earn 2x. The Blue Business Plus transfers alone; the Double Cash needs a Strata card but has no cap.' },
      { id: 'amex-gold', text: 'They’re a pair: the Gold for food, this card for everything else.' },
    ],
    faq: [{ q: 'Do I need a big business?', a: 'No. Sole proprietors and side businesses can apply, using their own name and Social Security number.' }],
    fee: 'No yearly fee',
    bestFor: 'Small business owners and freelancers: 2x Amex points on everything.',
    earn: [
      { rate: '2x', on: 'Everything, up to $50,000 a year' },
      { rate: '1x', on: 'After that' },
    ],
    credits: [],
    perks: [{ icon: 'globe', title: 'Transfer partners', text: 'Every Amex partner, without a premium card.' }],
    pros: ['No yearly fee', '2x on everything', 'Points transfer on their own'],
    cons: ['Needs a business', '2x stops at $50,000 a year', 'Foreign transaction fee'],
    worth: 'Free to hold, and the best no-fee card for transferable points if you have a business.',
    site: 'https://www.americanexpress.com/us/credit-cards/business/business-credit-cards/american-express-blue-business-plus-credit-card-amex/',
    checked: CHECKED,
  },
];

export const CARD_GUIDES: CardGuide[] = [...BANK_GUIDES, ...COBRAND_GUIDES, ...MORE_GUIDES];

export const cardGuide = (id: string | undefined | null) => CARD_GUIDES.find((c) => c.id === id) ?? null;
export const cardGuideHref = (id: string) => `/rewards/cards/${id}` as const;
export const cardGuidesFor = (program: string) => CARD_GUIDES.filter((c) => c.program === program);

// ── A year with the card ─────────────────────────────────────────────────────────────────────────

/** A sample year of spending, $30,000 in all, used to compare cards on the same footing. */
export const SPEND_PROFILE: { kind: SpendKind; label: string; spend: number }[] = [
  { kind: 'dining', label: 'Dining', spend: 5000 },
  { kind: 'groceries', label: 'Groceries', spend: 6000 },
  { kind: 'gas', label: 'Gas', spend: 2000 },
  { kind: 'flights', label: 'Flights', spend: 3000 },
  { kind: 'hotels', label: 'Hotels', spend: 2000 },
  { kind: 'other', label: 'Everything else', spend: 12000 },
];

export const SPEND_TOTAL = SPEND_PROFILE.reduce((n, s) => n + s.spend, 0);

/** Cents a point for this card: its own figure, else the program's value. */
export const cardCents = (g: CardGuide, programValue: number | undefined) => g.cents ?? programValue;

/** Points and their worth from the sample year, before credits. */
export function yearSum(g: CardGuide, cents: number | undefined) {
  const rows = SPEND_PROFILE.map((s) => ({ ...s, rate: g.rates[s.kind], points: s.spend * g.rates[s.kind] }));
  const points = rows.reduce((n, r) => n + r.points, 0);
  const value = cents !== undefined ? (points * cents) / 100 : undefined;
  return { rows, points, value };
}

/** The yearly fee in dollars, for sorting and sums (the first-year waiver is left out). */
export function feeDollars(g: CardGuide): number {
  if (/^no yearly fee/i.test(g.fee)) return 0;
  const all = [...g.fee.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, '')));
  // "$0 the first year, then $150": the ongoing fee is the last one. Bilt's range: its top card.
  return all.length ? all[all.length - 1] : 0;
}

/** Whether the card opens airport lounges on every trip (a "Lounges" perk; a few passes don't count). */
export const hasLounges = (g: CardGuide) => g.perks.some((p) => /^Lounges/.test(p.title));

export const CARD_KIND_LABELS: Record<CardKind, string> = { bank: 'Travel points', cash: 'No-fee everyday', airline: 'Airline', hotel: 'Hotel' };

/** "Chase Sapphire Preferred", "Delta SkyMiles Platinum", "Bilt Mastercard". */
export const cardName = (card: { name: string; issuer: string }) => (card.name.startsWith(card.issuer) || card.issuer === 'Bilt' ? card.name : `${card.issuer} ${card.name}`);

// ── Which card for this purchase ─────────────────────────────────────────────────────────────────

export const SPEND_LABELS: Record<SpendKind, string> = { dining: 'Dining', groceries: 'Groceries', gas: 'Gas', flights: 'Flights', hotels: 'Hotels', other: 'Everything else' };

export type CardPick = { g: CardGuide; rate: number; cents: number; points: number; value: number; pct: number };

/**
 * The cards we cover ranked by what they return on one purchase: points a dollar × our value a point. `only`
 * limits it to some card ids (the reader's wallet). Co-brand flight and hotel rates count only with their own
 * airline or hotel group, so the caller says which (see SpendKind notes on rates).
 */
export function bestCardsFor(kind: SpendKind, amount: number, valueOf: (program: string) => number | undefined, only?: string[]): CardPick[] {
  return CARD_GUIDES.filter((g) => !only || only.includes(g.id))
    .map((g) => {
      const cents = cardCents(g, valueOf(g.program)) ?? 1;
      const rate = g.rates[kind];
      const points = Math.round(amount * rate);
      const value = (points * cents) / 100;
      return { g, rate, cents, points, value, pct: rate * cents };
    })
    .sort((a, b) => b.value - a.value || feeDollars(a.g) - feeDollars(b.g));
}

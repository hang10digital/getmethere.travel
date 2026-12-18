import type { LearnGuide, Tool } from './rewards-learn';
import { isShown, withAddedSource } from './data-trust';
import { PLANE_GUIDES } from './plane-guides';
import { CHECKED_HOWTOS } from './travel-howtos-checked';
import { tierOf, type Confidence } from './source-tiers';
import { MORE_COMPARES } from './travel-compare-more';
import { FOURTH_COMPARES } from './travel-compare-fourth';
import { THIRD_COMPARES } from './travel-compare-third';
import { MORE_HOWTOS } from './travel-howtos-more';
import { widgetText } from './widget-text';

/**
 * General travel how-tos (Discover → How-tos, /how-to/<id>), written by us in December 2026 and laid out
 * like the points how-tos: visual blocks (cards, steps, tables, tips) over walls of text. Ask AI matches a
 * question against `keywords` and shows the article as a card beside its answer (api/ask.ts).
 *
 * The 'compare' group (airline comparisons) is the exception to "no prices": comparing fees is the point.
 * They carry `checked` and are refreshed in the weekly slot (see project memory travel-howtos.md).
 *
 * Rules: our own words, facts checked against official pages (gov.uk, cbp.gov, tsa.gov,
 * transportation.gov, travel.state.gov, the EU's own sites), "Checked <month>" on each, and no prices:
 * fees and fares go stale. Rules that are mid-change (ETIAS, the EU261 reform) say so plainly.
 *
 * Text in blocks is plain, with **bold** and [label](/path) links.
 */

export type HowtoGroup = 'before' | 'airport' | 'trip' | 'people' | 'compare' | 'services' | 'planes';

export const HOWTO_GROUPS: { id: HowtoGroup; title: string; note: string }[] = [
  { id: 'before', title: 'Before you go', note: 'Insurance, documents and the paperwork worth sorting early.' },
  { id: 'airport', title: 'At the airport', note: 'Security, bags, and what you’re owed when flights go wrong.' },
  { id: 'trip', title: 'On the trip', note: 'Sleep, phones, money and staying safe while you’re away.' },
  { id: 'people', title: 'Travelling with…', note: 'Pets, babies, a wheelchair, a bump, or just yourself.' },
  { id: 'compare', title: 'Compare airlines', note: 'Fees, seats, pets, babies, status and more, airline by airline. Rechecked often.' },
  { id: 'planes', title: 'Know your plane', note: 'The 13 jets you’ll fly most: seats, layout and where to sit.' },
  { id: 'services', title: 'Compare travel services', note: 'Hotels, cards, insurance, lounges, PreCheck and Global Entry, phones, rental cars and rail passes.' },
];

/** Groups shown as comparisons (the Compare tab) rather than how-tos. */
export const COMPARE_GROUPS: HowtoGroup[] = ['compare', 'services'];

/**
 * Topics on Resources → Compare, shown as chips (/resources/compare?topic=hotels). Each comparison sits in
 * exactly one; other tabs link to a topic's comparisons with <CompareShelf topic=…> instead of copying them.
 * A comparison not listed falls back by group: airline tables to Airlines, the rest to On the go.
 */
export type CompareTopic = 'airlines' | 'hotels' | 'cards' | 'airports' | 'on-the-go';

export const COMPARE_TOPICS: { id: CompareTopic; title: string; chip: string; note: string; ids: string[] }[] = [
  { id: 'airlines', title: 'Airlines', chip: 'Airlines', note: 'Fees, seats, food, pets, babies and status, airline by airline.', ids: [] },
  {
    id: 'hotels',
    title: 'Hotels',
    chip: 'Hotels',
    note: 'Loyalty programs, elite perks, free nights and resort fees, and where to book.',
    ids: ['hotel-programs-compared', 'hotel-elite-perks', 'hotel-award-nights', 'hotel-booking-sites'],
  },
  {
    id: 'cards',
    title: 'Cards and cover',
    chip: 'Cards & cover',
    note: 'What travel cards include, foreign fees, and the kinds of travel insurance.',
    ids: ['travel-card-perks', 'no-foreign-fee-cards', 'travel-insurance-types', 'travel-insurance-providers'],
  },
  {
    id: 'airports',
    title: 'Airports and lounges',
    chip: 'Airports & lounges',
    note: 'Lounge networks, day passes, faster security and getting into town.',
    ids: ['lounge-access-compared', 'lounge-day-passes', 'trusted-traveller-programs', 'airport-to-city'],
  },
  {
    id: 'on-the-go',
    title: 'On the go',
    chip: 'On the go',
    note: 'Phones, eSIMs, rental cars, rail passes, budget airlines, luggage and plugs.',
    ids: ['phone-plans-abroad', 'esim-providers', 'rental-car-companies', 'rail-passes', 'budget-airlines-europe-asia', 'carry-on-luggage-compared', 'adapters-and-power-banks'],
  },
];

/** The Compare topic a comparison belongs to. */
export function compareTopicOf(h: Pick<TravelHowto, 'id' | 'group'>): (typeof COMPARE_TOPICS)[number] {
  const listed = COMPARE_TOPICS.find((t) => t.ids.includes(h.id));
  if (listed) return listed;
  return COMPARE_TOPICS.find((t) => t.id === (h.group === 'compare' ? 'airlines' : 'on-the-go'))!;
}

export const isCompareTopic = (v: unknown): v is CompareTopic => typeof v === 'string' && COMPARE_TOPICS.some((t) => t.id === v);

/** A topic's comparisons, in the order its list gives (airline tables keep file order). */
export function comparesIn(topic: CompareTopic): TravelHowto[] {
  const t = COMPARE_TOPICS.find((x) => x.id === topic)!;
  const mine = TRAVEL_HOWTOS.filter((h) => COMPARE_GROUPS.includes(h.group) && compareTopicOf(h).id === topic);
  return mine.sort((a, b) => (t.ids.indexOf(a.id) + 1 || 999) - (t.ids.indexOf(b.id) + 1 || 999));
}

/** Which Resources tab an article belongs to, for back links, kickers and "more" rows. */
export function howtoTab(group: HowtoGroup): { href: '/resources/compare' | '/resources/how-tos' | '/resources/planes'; label: string; kicker: string; more: string } {
  if (group === 'planes') return { href: '/resources/planes', label: 'Planes', kicker: 'Know your plane', more: 'More planes' };
  if (COMPARE_GROUPS.includes(group)) return { href: '/resources/compare', label: 'Compare', kicker: group === 'compare' ? 'Compare airlines' : 'Compare', more: 'More comparisons' };
  return { href: '/resources/how-tos', label: 'How-tos', kicker: 'Travel how-to', more: 'More how-tos' };
}

export type TravelHowto = LearnGuide & {
  group: HowtoGroup;
  /** Words and phrases a question about this topic tends to use (lower case), for Ask AI matching. */
  keywords: string[];
  /** Month the facts were last checked, shown on the page ("December 2026"). */
  checked: string;
};

// Our pages these articles link to, worded the same everywhere.
const T = {
  cards: { href: '/rewards/cards', icon: 'wallet', title: 'Travel cards', note: 'Which cards include trip cover, lounges and no foreign fees.' },
  documents: { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Keep passport expiry and traveller numbers in one private place.' },
  flights: { href: '/flights/search', icon: 'plane', title: 'Flight search', note: 'Every flight on a route, with times and stops.' },
  airports: { href: '/airports', icon: 'globe', title: 'Airport guides', note: 'Terminals, security, lounges and getting into town.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Somewhere calm to wait out a delay.' },
  currency: { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
  ask: { href: '/ask', icon: 'chat', title: 'Ask AI', note: 'Ask anything about your own trip.' },
  planner: { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'A whole trip drafted in a minute.' },
  trips: { href: '/trips', icon: 'calendar', title: 'My travel', note: 'Your trips, plans and saved places.' },
} satisfies Record<string, Tool>;

/** A rewritten, fully sourced article (travel-howtos-checked.ts), in the place its old text had. */
function rewritten(id: string): TravelHowto {
  const g = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!g) throw new Error(`No rewritten article ${id}`);
  return g;
}

const FIRST_HOWTOS: TravelHowto[] = [
  // ---------------------------------------------------------------- Before you go
  {
    id: 'travel-insurance',
    group: 'before',
    title: 'Is travel insurance worth it?',
    blurb: 'What a policy covers, when it’s worth buying, and what you may already have.',
    cover: { file: 'Travel_insurance_vending_machines_at_Haneda_Airport_Terminal_3.jpg', path: 'a/af', credit: 'Momiji.Takinogawa, CC BY-SA' },
    keywords: ['travel insurance', 'insurance', 'insured', 'trip cancellation', 'cancel for any reason', 'cfar', 'medical evacuation', 'medevac', 'trip interruption', 'pre-existing', 'policy', 'health cover abroad', 'medical cover', 'travel medical'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'check', label: 'Worth it for', value: 'Big prepaid trips, abroad' },
      { icon: 'shield', label: 'Most important', value: 'Medical + evacuation' },
      { icon: 'clock', label: 'Buy', value: 'Soon after booking' },
      { icon: 'wallet', label: 'Check first', value: 'Your card’s cover' },
    ],
    sections: [
      {
        heading: 'What a policy actually covers',
        blocks: [
          { kind: 'p', text: 'A travel policy is a bundle of separate covers. Most of the value sits in two or three of them, so read those parts first.' },
          {
            kind: 'cards',
            items: [
              { icon: 'calendar', title: 'Cancellation', tag: 'Before you go', text: 'Pays back prepaid, non-refundable costs if you have to cancel for a reason the policy lists, like illness or a death in the family.' },
              { icon: 'shield', title: 'Medical abroad', tag: 'The big one', text: 'Hospital and doctor bills while you’re away. Many home health plans pay little or nothing outside your own country.' },
              { icon: 'plane', title: 'Evacuation', tag: 'Rare, costly', text: 'Getting you to a proper hospital, or home, when local care isn’t enough. Matters most somewhere remote.' },
            ],
          },
          {
            kind: 'table',
            head: ['Cover', 'What it pays for', 'Good to know'],
            rows: [
              ['**Trip interruption**', 'Getting home early, unused prepaid days', 'Same listed reasons as cancellation'],
              ['**Delay**', 'Meals and a hotel after a long delay', 'Usually after a set number of hours'],
              ['**Bags**', 'Lost, stolen or late bags', 'Low limits for electronics and jewellery'],
              ['**Cancel for any reason**', 'Part of your costs, whatever the reason', 'Costs more, must be bought early'],
            ],
          },
        ],
      },
      {
        heading: 'When it’s worth it, and when it isn’t',
        blocks: [
          {
            kind: 'compare',
            good: {
              title: 'Usually worth it',
              items: [
                'Big prepaid costs you’d lose if you cancelled: tours, cruises, non-refundable hotels',
                'Travel abroad when your health plan doesn’t cover you there',
                'Remote places, adventure sports, skiing or diving',
                'Older travellers, or anyone with a health condition',
                'Visas that require it (a Schengen visa needs medical cover)',
              ],
            },
            poor: {
              title: 'Often not needed',
              items: [
                'A short, cheap trip you could cancel for free',
                'Refundable fares and hotels you can cancel up to the day',
                'A trip at home that your health plan covers',
                'Cover you already get from a travel credit card',
              ],
            },
          },
          { kind: 'tip', title: 'Medical cover matters more than cancellation', text: 'Losing a prepaid hotel stings. A hospital bill or an air ambulance abroad can be life-changing. If you only buy one thing, buy medical and evacuation cover.' },
        ],
      },
      {
        heading: 'What you might already have',
        blocks: [
          {
            kind: 'checklist',
            items: [
              '**Your credit card.** Many travel cards include cancellation, delay and bag cover when you pay with them. See [trip cover from your credit card](/how-to/card-trip-protection).',
              '**Your health plan.** Ask whether it pays abroad, and whether you pay first and claim later. US Medicare generally doesn’t cover care outside the US.',
              '**Your home or renter’s policy.** Some cover belongings stolen while travelling.',
              '**Your employer.** Work trips are often covered by a company policy.',
            ],
          },
        ],
      },
      {
        heading: 'How to buy it well',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Buy soon after your first payment', text: 'Extras like pre-existing condition cover and “cancel for any reason” usually have to be bought within a couple of weeks of your first trip payment.' },
              { title: 'Insure the right amount', text: 'Cover only the prepaid, non-refundable part of the trip. Refundable bookings don’t need cancellation cover.' },
              { title: 'Read the reasons list', text: 'Cancellation pays only for the reasons written in the policy. “I changed my mind” and fear of travel are not on it.' },
              { title: 'Declare health conditions', text: 'An undeclared condition is the most common reason claims are turned down.' },
              { title: 'Keep every receipt', text: 'Claims need proof: bookings, receipts, doctors’ notes, the airline’s delay letter.' },
            ],
          },
          { kind: 'warn', title: 'Known events aren’t covered', text: 'Once a storm is named, a strike is announced or an outbreak is in the news, policies bought after that point usually won’t cover it.' },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'What is “cancel for any reason” cover?', a: 'An add-on that pays back part of your prepaid costs (often around half to three quarters) whatever your reason, as long as you cancel a set number of days before departure. It costs extra and must be bought early.' },
              { q: 'Does it cover a cancelled flight?', a: 'The airline must refund or rebook you first. Insurance helps with what the airline won’t pay, like a missed tour or an extra hotel night.' },
              { q: 'Do I need it for a trip in my own country?', a: 'Often not, if your health plan works there and your bookings are refundable.' },
            ],
          },
        ],
      },
    ],
    tools: [T.cards, T.documents, T.ask],
  },
  {
    id: 'card-trip-protection',
    group: 'before',
    title: 'Trip cover from your credit card',
    blurb: 'Delay, cancellation, bag and rental car cover that many travel cards include.',
    cover: { file: 'Karty_kredytowe_i_terminale_POS_w_Centrum_Pieniądza_NBP_im._Sławomira_S._Skrzypka_2022.jpg', path: 'e/e4', credit: 'Adrian Grycuk, CC BY-SA' },
    keywords: ['card protection', 'credit card insurance', 'card insurance', 'trip delay', 'trip delay insurance', 'card benefits', 'rental car insurance', 'collision damage waiver', 'cdw', 'primary rental', 'baggage delay', 'card cover', 'trip protection'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wallet', label: 'Rule one', value: 'Pay with the card' },
      { icon: 'clock', label: 'Delay cover', value: 'After 6–12 hours' },
      { icon: 'car', label: 'Rental cars', value: 'Primary or secondary' },
      { icon: 'check', label: 'Claims', value: 'Keep every receipt' },
    ],
    sections: [
      {
        heading: 'What travel cards can cover',
        blocks: [
          { kind: 'p', text: 'Many travel credit cards include insurance when you pay for the trip with them. It differs a lot from card to card, so treat this as a map of what to look for, then check your own card’s guide to benefits.' },
          {
            kind: 'table',
            head: ['Cover', 'What it does', 'What to check'],
            rows: [
              ['**Trip delay**', 'Meals, a hotel and essentials when you’re stuck', 'How many hours (often 6 or 12) and the cap'],
              ['**Cancellation and interruption**', 'Prepaid costs if illness or similar stops the trip', 'The list of covered reasons'],
              ['**Bag delay**', 'Clothes and toiletries while your bag is late', 'Hours before it starts'],
              ['**Lost bags**', 'The value of a bag that never turns up', 'Limits on electronics'],
              ['**Rental car damage**', 'Damage to or theft of the rental car', 'Primary or secondary, and excluded countries'],
              ['**Evacuation and medical**', 'On some premium cards only', 'Often small limits; not a replacement for a policy'],
            ],
          },
        ],
      },
      {
        heading: 'The rules that trip people up',
        blocks: [
          {
            kind: 'checklist',
            items: [
              '**Pay with that card.** Usually the whole fare, or the taxes when you book with points from the same card.',
              '**Who is covered.** Often you, your partner and children on the same booking, even if they don’t hold the card.',
              '**Secondary cover.** Many cards only pay what other insurance won’t.',
              '**Rental cars: decline the counter’s damage waiver,** or the card’s cover may not apply. Some countries and vehicle types are left out.',
              '**Deadlines.** Claims must usually be started within a few weeks or months.',
            ],
          },
          { kind: 'tip', title: 'Primary rental cover is the one to want', text: '“Primary” means the card pays first, so you don’t claim on your own car insurance. “Secondary” only tops up what your own insurance doesn’t pay.' },
        ],
      },
      {
        heading: 'Making a claim',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Get it in writing', text: 'Ask the airline for a note with the reason and length of the delay or cancellation. Most can email one.' },
              { title: 'Keep receipts', text: 'Meals, the hotel, a toothbrush: itemised receipts, not just card slips.' },
              { title: 'Start the claim early', text: 'Use the benefits site on the back of your card’s benefits guide. Upload what you have and add the rest later.' },
            ],
          },
        ],
      },
      {
        heading: 'Card cover or a policy?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Card cover is often enough', items: ['Domestic trips', 'Short trips with mostly refundable bookings', 'Delays and late bags', 'Rental cars, with a primary-cover card'] },
            poor: { title: 'Buy a policy too', items: ['Medical care abroad', 'Medical evacuation', 'Pricey prepaid tours or cruises', 'Pre-existing health conditions'] },
          },
          { kind: 'note', title: 'Terms change', text: 'Issuers update their benefits now and then. Check your card’s current guide to benefits before you rely on it.' },
        ],
      },
    ],
    tools: [T.cards, { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'When a full policy is worth buying.' }, T.lounges],
  },
  rewritten('passports-and-visas'),
  rewritten('entry-permits'),
  {
    id: 'travelling-with-kids',
    group: 'people',
    title: 'Travelling with kids',
    blurb: 'Passports, seats, car seats and the small things that make flying with children easier.',
    cover: { file: 'Family_Waiting_For_a_Flight_at_the_Airport.jpg', path: 'c/cb', credit: 'Familydestinationsguide.com, CC BY' },
    keywords: ['kids', 'children', 'child', 'toddler', 'baby', 'infant', 'family travel', 'travelling with kids', 'traveling with kids', 'lap infant', 'car seat', 'stroller', 'pushchair', 'consent letter', 'family seating', 'sit together', 'flying with a baby', 'flying with kids'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'lock', label: 'Passports', value: 'Every child needs one' },
      { icon: 'users', label: 'Seats', value: 'Book together early' },
      { icon: 'luggage', label: 'Strollers', value: 'Usually gate-checked free' },
      { icon: 'clock', label: 'Pace', value: 'Half what you’d do alone' },
    ],
    sections: [
      {
        heading: 'Documents for children',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Every child, even a newborn, needs their own passport to fly abroad.',
              'US passports for children under 16 last 5 years, and both parents usually need to consent when applying.',
              'Travelling with only one parent? Carry a signed consent letter from the other parent. Some countries (and airlines) ask for one.',
              'Different surname from your child? Bring a birth certificate as well.',
              'Domestic US flights: children under 18 don’t need ID when flying with an adult.',
            ],
          },
        ],
      },
      {
        heading: 'Booking flights',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'users', title: 'Lap or seat?', tag: 'Under 2', text: 'Under-twos can usually sit on your lap. A seat of their own with an approved car seat is safer, and calmer on long flights.' },
              { icon: 'check', title: 'Sitting together', tag: 'Book early', text: 'Several US airlines now promise young children a free seat next to an adult. Still, pick seats when you book.' },
              { icon: 'moon', title: 'Timing', tag: 'Their clock', text: 'Fly at nap time or overnight for long trips, and avoid tight connections.' },
            ],
          },
          { kind: 'tip', title: 'Bring an approved car seat', text: 'In the US, look for the label saying it’s approved for aircraft. It gives a familiar seat on board and one for the rental car at the other end.' },
        ],
      },
      {
        heading: 'At the airport',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Formula, breast milk and baby food are allowed through US security above the usual liquids limit. Tell the officer.',
              'Strollers and car seats can usually be checked at the gate at no charge.',
              'In the US, children 12 and under can go through the PreCheck lane with a parent who has it.',
              'Ask about family lines at security and boarding.',
            ],
          },
        ],
      },
      {
        heading: 'Planning days with kids',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Works well', items: ['One big thing a day, plus a park or pool', 'Apartments or suites with a kitchen and a separate room', 'Staying a few nights in each place', 'Snacks, a downloaded show, and spare clothes in the day bag'] },
            poor: { title: 'Tends to go badly', items: ['Back-to-back museums', 'A new hotel every night', 'Long drives without stops', 'Early flights after late nights'] },
          },
        ],
      },
    ],
    tools: [T.planner, T.documents, T.flights],
  },

  // ---------------------------------------------------------------- At the airport
  {
    id: 'precheck-global-entry-clear',
    group: 'airport',
    title: 'PreCheck, Global Entry or CLEAR?',
    blurb: 'Three ways to skip airport lines, what each one does, and which to get first.',
    cover: { file: 'TSA_Security_Checkpoint_at_Airport.jpg', path: 'e/e7', credit: 'Tony Webster, CC BY' },
    keywords: ['precheck', 'pre check', 'tsa precheck', 'global entry', 'clear', 'clear plus', 'known traveler number', 'ktn', 'trusted traveler', 'security line', 'skip the line', 'mobile passport control', 'nexus', 'customs line'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'check', label: 'Best value', value: 'Global Entry' },
      { icon: 'calendar', label: 'Lasts', value: '5 years' },
      { icon: 'wallet', label: 'Fee', value: 'Often a card credit' },
      { icon: 'clock', label: 'Apply', value: 'Months ahead' },
    ],
    sections: [
      {
        heading: 'What each one does',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'shield', title: 'TSA PreCheck', tag: 'Security', text: 'A faster security lane at US airports: shoes, belt and light jacket stay on, laptop and liquids stay in the bag.' },
              { icon: 'globe', title: 'Global Entry', tag: 'Customs + security', text: 'Skip the passport line when coming back into the US, using your face at a kiosk or gate. Includes PreCheck.' },
              { icon: 'users', title: 'CLEAR', tag: 'ID check', text: 'A private company that checks your ID by eye or fingerprint scan, so you skip the ID line. You still go through security after.' },
            ],
          },
          {
            kind: 'table',
            head: ['', 'PreCheck', 'Global Entry', 'CLEAR'],
            rows: [
              ['**Run by**', 'TSA', 'US Customs (CBP)', 'A private company'],
              ['**Skips**', 'Slow security', 'Customs line + slow security', 'The ID check line'],
              ['**Interview**', 'Short, in person', 'Yes, or on arrival', 'Sign up at the airport'],
              ['**Lasts**', '5 years', '5 years', 'Yearly membership'],
              ['**Kids**', '12 and under ride along', 'Each needs their own', 'Under 18 free with a member'],
            ],
          },
        ],
      },
      {
        heading: 'Which to get',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Fly abroad even once a year? Get Global Entry', text: 'It includes PreCheck, and the customs line it skips can be the longest wait of the trip.' },
              { title: 'Only fly in the US? Get PreCheck', text: 'It’s the bigger time saver at security and has the easier sign-up.' },
              { title: 'Add CLEAR only if your airports have long ID lines', text: 'It pairs with PreCheck: CLEAR skips the ID check, PreCheck makes the screening faster.' },
            ],
          },
          { kind: 'tip', title: 'Check your cards first', text: 'Many travel cards pay back the Global Entry or PreCheck fee every few years, and some cover CLEAR. See [travel cards](/rewards/cards).' },
        ],
      },
      {
        heading: 'After you’re approved',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Add your **Known Traveler Number** to every airline profile, and to bookings made before you had it.',
              'Look for the PreCheck mark on your boarding pass. No mark, no PreCheck lane.',
              'The name on the booking must match your membership exactly.',
              'Save your number in [travel documents](/settings/travel) so it’s handy when booking.',
            ],
          },
          { kind: 'note', title: 'No Global Entry yet?', text: 'US citizens can use the free Mobile Passport Control app at many airports to get through customs faster.' },
        ],
      },
    ],
    tools: [T.documents, T.cards, T.airports],
  },
  rewritten('carry-on-rules'),
  rewritten('flight-delays-and-cancellations'),
  rewritten('lost-luggage'),

  // ---------------------------------------------------------------- On the trip
  {
    id: 'jet-lag',
    group: 'trip',
    title: 'Beating jet lag',
    blurb: 'Light, sleep and timing: how to get onto local time faster.',
    cover: { file: 'Sunset_from_a_plane_(Unsplash).jpg', path: 'c/c1', credit: 'Paul-Vincent Roll, CC0' },
    keywords: ['jet lag', 'jetlag', 'jet-lag', 'time zone', 'time zones', 'sleep on the plane', 'sleep on a plane', 'melatonin', 'red-eye', 'red eye', 'overnight flight', 'tired after flight', 'adjust to time'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'sun', label: 'Key tool', value: 'Daylight at the right time' },
      { icon: 'clock', label: 'Recovery', value: 'About a day per time zone' },
      { icon: 'plane', label: 'Harder', value: 'Flying east' },
      { icon: 'moon', label: 'Naps', value: 'Short, before mid-afternoon' },
    ],
    sections: [
      {
        heading: 'Why it happens',
        blocks: [
          { kind: 'p', text: 'Your body clock runs on light, not on the time on your phone. After a long flight it’s still set to home, and shifts only about an hour or so a day on its own. Flying east is usually harder than flying west, because it’s easier to stay up late than to fall asleep early.' },
        ],
      },
      {
        heading: 'Before and during the flight',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Shift a little before you go', text: 'For a few days, go to bed an hour earlier (flying east) or later (flying west).' },
              { title: 'Set your watch on boarding', text: 'Eat and sleep on board as if you were already there.' },
              { title: 'Sleep on overnight flights', text: 'Eye mask, earplugs or headphones, and skip the second movie.' },
              { title: 'Go easy on alcohol', text: 'It makes sleep on board shallower, and dry cabin air doesn’t help.' },
            ],
          },
        ],
      },
      {
        heading: 'The first days there',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'sun', title: 'Get daylight', tag: 'The big one', text: 'Flew east? Get morning light. Flew west? Get late-afternoon light. A walk outside does more than anything you can buy.' },
              { icon: 'moon', title: 'Nap short', tag: 'Under 30 min', text: 'If you must nap on the first day, keep it short and before mid-afternoon, then stay up until a normal local bedtime.' },
              { icon: 'utensils', title: 'Eat on local time', tag: 'Meals help', text: 'Regular local meal times help your body clock follow.' },
            ],
          },
          { kind: 'tip', title: 'Plan an easy first day', text: 'Keep day one light: a walk, a long lunch, an early night. Save the big sights for day two.' },
          { kind: 'note', title: 'About melatonin', text: 'Some travellers use melatonin to fall asleep on local time. It’s a medicine in some countries and needs a prescription in others, such as the UK. Ask a doctor or pharmacist first.' },
        ],
      },
    ],
    tools: [T.planner, T.lounges, T.flights],
  },
  {
    id: 'phones-and-esims',
    group: 'trip',
    title: 'Phones abroad and eSIMs',
    blurb: 'Roaming plans, travel eSIMs and how to keep your number working for codes.',
    cover: { file: 'App-augmented-reality-game-gps-163042.jpg', path: '3/36', credit: 'Pixabay, CC0' },
    keywords: ['esim', 'e-sim', 'sim card', 'sim', 'roaming', 'data abroad', 'phone abroad', 'cell phone', 'mobile data', 'international plan', 'wifi calling', 'wi-fi calling', 'unlocked phone', 'internet abroad', 'travel sim', 'pocket wifi'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wifi', label: 'Easiest', value: 'A travel eSIM' },
      { icon: 'check', label: 'Needs', value: 'Unlocked phone' },
      { icon: 'lock', label: 'Keep', value: 'Your number on, for codes' },
      { icon: 'pin', label: 'Backup', value: 'Offline maps' },
    ],
    sections: [
      {
        heading: 'Your three options',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'globe', title: 'Your plan’s roaming', tag: 'Zero effort', text: 'Some home plans include roaming in many countries; others charge a daily pass. Check before you go.' },
              { icon: 'wifi', title: 'Travel eSIM', tag: 'Most popular', text: 'A data plan you buy in an app and add to your phone, no plastic card. Your home SIM stays in.' },
              { icon: 'pin', title: 'Local SIM', tag: 'Long stays', text: 'Bought at the airport or a shop on arrival. Good value for weeks in one country, and gives you a local number.' },
            ],
          },
        ],
      },
      {
        heading: 'Setting up a travel eSIM',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Check your phone', text: 'It must support eSIM and be unlocked (not tied to one carrier). Most recent iPhones and Android flagships do.' },
              { title: 'Install it at home on Wi-Fi', text: 'Scan the code or install in the app before you leave. Many plans don’t start counting days until you connect abroad.' },
              { title: 'Switch on arrival', text: 'Set the eSIM for mobile data, and turn data roaming on for that line only.' },
              { title: 'Keep your home line on for texts', text: 'Leave it on for calls and texts, with its data off, so bank and login codes still reach you.' },
            ],
          },
          { kind: 'note', title: 'Most travel eSIMs are data only', text: 'You won’t get a local number. Use WhatsApp, FaceTime or Wi-Fi calling instead.' },
        ],
      },
      {
        heading: 'Avoid a surprise bill',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Turn off data roaming on your home line if your plan charges for it.',
              'Turn on Wi-Fi calling, so calls over Wi-Fi count as calls from home.',
              'Download offline maps and translation packs before you land.',
              'On cruise ships and planes, phones can connect to costly satellite networks: use airplane mode plus Wi-Fi.',
              'Avoid banking on public Wi-Fi without a VPN.',
            ],
          },
        ],
      },
    ],
    tools: [T.trips, T.ask, T.airports],
  },
  {
    id: 'money-abroad',
    group: 'trip',
    title: 'Money abroad',
    blurb: 'Cards, cash machines, and why you should always pay in the local currency.',
    cover: { file: 'Euro_coins_and_banknotes_(cropped).jpg', path: '2/20', credit: 'Avij, public domain' },
    keywords: ['money abroad', 'currency', 'exchange rate', 'exchange money', 'foreign transaction fee', 'atm', 'cash machine', 'cash abroad', 'dynamic currency conversion', 'dcc', 'pay in dollars', 'pay in local currency', 'euros', 'travel money', 'how much cash', 'contactless', 'debit card abroad', 'bureau de change'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wallet', label: 'Pay with', value: 'A no-fee card' },
      { icon: 'x', label: 'Always say no to', value: '“Pay in your currency?”' },
      { icon: 'globe', label: 'Cash from', value: 'A bank’s machine' },
      { icon: 'lock', label: 'Carry', value: 'Two cards, kept apart' },
    ],
    sections: [
      {
        heading: 'Pay in the local currency, every time',
        blocks: [
          { kind: 'p', text: 'Card machines and cash machines abroad often ask if you’d like to pay in your own currency. It sounds helpful, but it lets them choose the exchange rate, and it’s nearly always a poor one. This is called **dynamic currency conversion**.' },
          {
            kind: 'compare',
            good: { title: 'Choose', items: ['Pay in euros (or whatever the local money is)', '“Without conversion”', 'Let your own bank convert it'] },
            poor: { title: 'Decline', items: ['Pay in dollars / pounds / your currency', '“Guaranteed rate” or “conversion offered”', 'A receipt showing two currencies and an “exchange margin”'] },
          },
          { kind: 'tip', title: 'Check the price yourself', text: 'Use our [currency converter](/how-to/currency) to see what a price is in your own money.' },
        ],
      },
      {
        heading: 'Cards',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Use a card with **no foreign transaction fee**. Many travel cards and some debit cards have none; others add a few percent to everything.',
              'Contactless and phone payments work almost everywhere in Europe, Australia and much of Asia.',
              'Bring two cards on different networks (say, Visa and Mastercard), kept in different places.',
              'Most banks no longer need a travel notice, but check your app for alerts and freezes.',
            ],
          },
        ],
      },
      {
        heading: 'Cash',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Get it from a bank’s cash machine', text: 'Machines inside or on the wall of a bank usually charge the least. Standalone machines in tourist spots often charge more and push conversion.' },
              { title: 'Decline the conversion there too', text: 'Choose to be charged in the local currency.' },
              { title: 'Take out fewer, larger amounts', text: 'Fees are often per withdrawal.' },
              { title: 'Skip airport exchange counters', text: 'Their rates are usually the worst you’ll see. If you need cash on landing, use a bank machine.' },
            ],
          },
          { kind: 'note', title: 'Where cash still matters', text: 'Small shops, markets, taxis and tips in many countries; Japan and Germany use more cash than you might expect, though cards are spreading.' },
        ],
      },
    ],
    tools: [T.currency, T.cards, { href: '/how-to/tipping', icon: 'utensils', title: 'Tipping around the world', note: 'Who to tip, and how much is normal.' }],
  },
  {
    id: 'tipping',
    group: 'trip',
    title: 'Tipping around the world',
    blurb: 'Where it’s expected, where it’s a small extra, and where it isn’t done at all.',
    cover: { file: 'Montmartre_cafes,_Paris_27_April_2018.jpg', path: 'f/f7', credit: 'Pedro Szekely, CC BY-SA' },
    keywords: ['tipping', 'gratuity', 'service charge', 'how much to tip', 'do you tip', 'should i tip', 'tip in', 'tipping culture'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'utensils', label: 'US restaurants', value: '18–20%' },
      { icon: 'globe', label: 'Most of Europe', value: 'Round up, ~5–10%' },
      { icon: 'x', label: 'Japan', value: 'Don’t tip' },
      { icon: 'check', label: 'Always', value: 'Check for a service charge' },
    ],
    sections: [
      {
        heading: 'Restaurants, country by country',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'Sit-down restaurants', 'Good to know'],
            rows: [
              ['**United States**', '18–20%', 'Staff wages rely on tips; 15% reads as unhappy'],
              ['**Canada**', '15–20%', 'Much like the US'],
              ['**Mexico**', '10–15%', 'Check whether “propina” is already on the bill'],
              ['**UK**', '10–12.5%', 'Often added as a service charge; don’t pay twice'],
              ['**France, Italy, Spain, Germany**', 'Round up or 5–10%', 'Service is included; a tip is a thank-you'],
              ['**Japan, South Korea**', 'None', 'Tipping can cause confusion; great service is the norm'],
              ['**Australia, New Zealand**', 'Optional', 'Fair wages; round up for great service'],
              ['**China**', 'Usually none', 'Hotels used to foreign guests may accept it'],
              ['**Thailand, Vietnam, Indonesia**', 'Small, optional', 'Leave the change at casual places'],
              ['**Egypt, Morocco, Türkiye**', '10% or so', 'Small tips for many services are part of daily life'],
            ],
            note: 'Customs as commonly reported in December 2026. Local norms shift; when in doubt, ask your hotel.',
          },
        ],
      },
      {
        heading: 'Beyond restaurants',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'car', title: 'Taxis', text: 'US: around 15–20%. Most other places: round up the fare.' },
              { icon: 'bed', title: 'Hotels', text: 'In the US, a small tip per bag for porters and per night for housekeeping is common. Elsewhere it’s a kind extra.' },
              { icon: 'users', title: 'Tour guides', text: 'Common almost everywhere for a good guide, especially on free walking tours.' },
            ],
          },
        ],
      },
      {
        heading: 'Read the bill first',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Look for “service charge”, “service compris”, “servizio” or “coperto” (a cover charge, not a tip).',
              'Card machines may suggest tips on a screen; pick “no tip” or a custom amount freely where tipping isn’t the norm.',
              'Leave cash tips in the local currency, not your own.',
            ],
          },
        ],
      },
    ],
    tools: [T.currency, { href: '/how-to/money-abroad', icon: 'wallet', title: 'Money abroad', note: 'Cards, cash and exchange rates.' }, T.ask],
  },
  {
    id: 'packing-light',
    group: 'trip',
    title: 'Packing light',
    blurb: 'How to travel with just a carry-on, and a list you can tick off.',
    cover: { file: 'Clothes-travel-voyage-backpack_(24324553095).jpg', path: 'd/d1', credit: 'Pixel.la, CC0' },
    keywords: ['packing', 'pack', 'packing list', 'what to pack', 'carry on only', 'carry-on only', 'one bag', 'packing cubes', 'suitcase', 'backpack', 'what should i bring', 'travel light', 'pack light'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Goal', value: 'One carry-on' },
      { icon: 'refresh', label: 'Clothes', value: 'A week’s worth, then wash' },
      { icon: 'check', label: 'Shoes', value: 'Two pairs, wear one' },
      { icon: 'x', label: 'Skip', value: '“Just in case” items' },
    ],
    sections: [
      {
        heading: 'Why carry-on only',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'clock', title: 'Faster', text: 'No check-in queue, no wait at the carousel.' },
              { icon: 'shield', title: 'Nothing lost', text: 'A bag that never leaves you can’t be delayed.' },
              { icon: 'train', title: 'Easier on the ground', text: 'Trains, stairs, cobbles and small hotel lifts are all easier with one bag.' },
            ],
          },
        ],
      },
      {
        heading: 'How to make it fit',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Pick a colour scheme', text: 'Two or three colours that all go together, so every top works with every bottom.' },
              { title: 'Pack for a week, whatever the length', text: 'Plan one laundry stop. Many hotels and apartments have a washer, and laundromats are everywhere.' },
              { title: 'Wear the bulky things', text: 'Heaviest shoes, jacket and jumper on the plane.' },
              { title: 'Use packing cubes', text: 'They keep things in order and squeeze clothes smaller.' },
              { title: 'Go solid on toiletries', text: 'Bar shampoo and stick deodorant skip the liquids bag. Buy the rest there.' },
            ],
          },
        ],
      },
      {
        heading: 'A carry-on list',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Passport, cards, a little local cash, travel insurance details',
              'Phone, charger, a plug adapter, a power bank (in the cabin)',
              'Medicines in original packaging, plus a copy of prescriptions',
              '4–5 tops, 2 bottoms, 1 warm layer, 1 rain jacket',
              'Underwear and socks for 5–7 days',
              'Walking shoes (worn) and one lighter pair',
              'Sleepwear, swimwear',
              'Toiletries in a clear bag, 100 ml each',
              'Eye mask, earplugs, a refillable water bottle (empty through security)',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on rules', note: 'Liquids, batteries and bag sizes.' }, T.trips, T.planner],
  },
  {
    id: 'scams-and-safety',
    group: 'trip',
    title: 'Common scams and staying safe',
    blurb: 'The tricks that catch travellers out, and simple habits that keep you safe.',
    cover: { file: 'Pickpocket_warning_sign,_train_station,_Turin,_Italy_(17783621312).jpg', path: '7/7e', credit: 'Cory Doctorow, CC BY-SA' },
    keywords: ['scam', 'scams', 'safe', 'safety', 'is it safe', 'pickpocket', 'pickpockets', 'theft', 'stolen', 'robbed', 'taxi scam', 'tourist trap', 'travel advisory', 'emergency number', 'lost passport', 'stolen passport', 'smart traveler'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'shield', label: 'Biggest risk', value: 'Pickpockets' },
      { icon: 'car', label: 'Taxis', value: 'Apps or official ranks' },
      { icon: 'info', label: 'EU emergency', value: '112' },
      { icon: 'lock', label: 'Keep', value: 'Passport copy apart' },
    ],
    sections: [
      {
        heading: 'Scams to know',
        blocks: [
          {
            kind: 'table',
            head: ['Scam', 'How it goes', 'What to do'],
            rows: [
              ['**Taxi detour**', 'No meter, a long route, or a “broken” meter', 'Use ride apps or official ranks; agree the fare first where meters aren’t used'],
              ['**“It’s closed today”**', 'A friendly stranger says your sight is shut and offers another place', 'Check yourself; it’s rarely closed'],
              ['**Petition or bracelet**', 'Someone asks you to sign or ties a bracelet on, then wants money', 'Keep walking and say no'],
              ['**Distraction**', 'A spill, a dropped ring, a crowd: a partner takes your phone or wallet', 'Hold your bag close when anything odd happens'],
              ['**Fake police**', '“Officers” ask to check your wallet for fake notes', 'Real police don’t; ask to go to a station'],
              ['**Card machine tricks**', 'Charged in your own currency, or your card taken out of sight', 'Pay in local currency and keep your card in view'],
            ],
          },
        ],
      },
      {
        heading: 'Simple habits',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Phone and wallet in front pockets or a zipped bag, never on café tables.',
              'Carry one card and a little cash; leave the rest in the hotel safe.',
              'A photo of your passport, stored in the cloud, apart from the passport.',
              'Share your trip with someone at home. US citizens can sign up for State Department alerts (STEP).',
              'Read your government’s travel advice for the country before you book.',
            ],
          },
        ],
      },
      {
        heading: 'If something goes wrong',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'Emergency number'],
            rows: [
              ['**EU and much of Europe**', '112'],
              ['**US and Canada**', '911'],
              ['**UK**', '999 or 112'],
              ['**Australia**', '000'],
              ['**Japan**', '110 police, 119 ambulance and fire'],
            ],
          },
          {
            kind: 'steps',
            items: [
              { title: 'Cancel cards from your bank app', text: 'Freeze first, then call.' },
              { title: 'Report theft to the police', text: 'Insurers and card benefits usually need a police report.' },
              { title: 'Lost passport? Contact your embassy', text: 'They can issue an emergency passport, often within a day or two.' },
            ],
          },
        ],
      },
    ],
    tools: [T.documents, { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'What it covers when things go wrong.' }, T.ask],
  },

  // ---------------------------------------------------------------- Compare airlines (prices allowed; refreshed weekly)
  rewritten('checked-bag-fees'),
  rewritten('legroom-by-airline'),
  rewritten('basic-economy-compared'),
  rewritten('carry-on-sizes'),
  rewritten('wifi-by-airline'),
  rewritten('sports-gear-by-airline'),
];

/** Every article: the first batch, then the second batch of how-tos and comparisons (December 2026). */
/** Every article, shown or not (data-ledger.ts lists them all for the re-check). */
export const ALL_HOWTOS: TravelHowto[] = [...FIRST_HOWTOS, ...MORE_HOWTOS, ...MORE_COMPARES, ...THIRD_COMPARES, ...FOURTH_COMPARES, ...PLANE_GUIDES];

/**
 * How sure we are of an article (data-trust.ts): see howtoConfidence. How-tos and comparisons are only hidden
 * when unverified if HIDE_UNVERIFIED says so for their kind.
 */
export const howtoKind = (g: Pick<TravelHowto, 'group'>) => (COMPARE_GROUPS.includes(g.group) ? 'compare' : 'howto');
/**
 * An article is sourced once it lists the pages its facts were read on (`sources`, `read`), and verified when
 * every one of them is an official (tier 1) page.
 */
export const howtoConfidence = (g: Pick<TravelHowto, 'id' | 'group' | 'sources' | 'read'>): Confidence => {
  const tiers = g.read ? (g.sources ?? []).map((s) => tierOf(s.url)) : [];
  // Tier 3 pages (blogs, forums) never count on their own; they only stop an article being 'verified'.
  const own: Confidence = !tiers.some((t) => t < 3) ? 'unverified' : tiers.every((t) => t === 1) ? 'verified' : 'sourced';
  return withAddedSource(howtoKind(g), g.id, own);
};

/** The articles on the site. */
export const TRAVEL_HOWTOS: TravelHowto[] = ALL_HOWTOS.filter((g) => isShown(howtoKind(g), g.id, howtoConfidence(g)));

export const howtoById = (id: string | undefined | null) => TRAVEL_HOWTOS.find((g) => g.id === id) ?? null;
export const howtoPath = (g: { id: string }) => `/how-to/${g.id}`;

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9.+/ -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Single words too general to attach an article on their own ("kids", "safe"): offered to Ask AI, not shown. */
const WEAK = new Set(['kids', 'children', 'child', 'baby', 'toddler', 'infant', 'safe', 'safety', 'delay', 'delayed', 'pack', 'packing', 'suitcase', 'backpack', 'sim', 'eta', 'clear', 'currency', 'euros', 'visa', 'visas', 'passport', 'insurance', 'insured', 'policy', 'refund', 'battery', 'batteries', 'liquids', 'toiletries', 'compensation', 'theft', 'stolen', 'scam', 'scams', 'roaming', 'atm', 'cancellation', 'contactless', 'pickpocket', 'pickpockets', 'robbed', 'gratuity', 'step', 'sleep']);

/**
 * How well a question fits each article: whole keyword phrases found in it, longer phrases counting more,
 * plus title words. Best first; only articles with a real hit. Used by Ask AI to attach "our article on this".
 */
export function matchHowtos(question: string, max = 2): { howto: TravelHowto; score: number }[] {
  const q = ` ${fold(question).replace(/-/g, ' ')} `;
  if (q.trim().length < 3) return [];
  const has = (phrase: string) => q.includes(` ${fold(phrase).replace(/-/g, ' ')} `) || q.includes(` ${fold(phrase).replace(/-/g, ' ')}s `);
  return TRAVEL_HOWTOS.map((howto) => {
    let score = 0;
    // Longer phrases are more specific: "737 max" beats "737".
    for (const k of howto.keywords) if (has(k)) score += k.includes(' ') ? 3 + Math.min(2, k.trim().split(/\s+/).length - 1) : WEAK.has(k) ? 2 : 3;
    if (has(howto.title.replace(/[?,]/g, ''))) score += 4;
    return { howto, score };
  })
    .filter((m) => m.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

/** The article as plain text for Ask AI: headings, then each block flattened, trimmed to `limit` characters. */
export function howtoText(g: LearnGuide, limit = 3200): string {
  const plain = (s: string) => s.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const lines: string[] = [`${g.title}. ${g.blurb}`];
  for (const s of g.sections) {
    lines.push(`## ${s.heading}`);
    for (const b of s.blocks) {
      switch (b.kind) {
        case 'p':
          lines.push(plain(b.text));
          break;
        case 'tip':
        case 'warn':
        case 'note':
          lines.push(`${b.title}: ${plain(b.text)}`);
          break;
        case 'steps':
          b.items.forEach((it, i) => lines.push(`${i + 1}. ${it.title}: ${plain(it.text)}`));
          break;
        case 'cards':
          b.items.forEach((it) => lines.push(`- ${it.title}: ${plain(it.text)}`));
          break;
        case 'table':
          lines.push(b.head.filter(Boolean).join(' | '));
          b.rows.forEach((r) => lines.push(plain(r.join(' | '))));
          if (b.note) lines.push(plain(b.note));
          break;
        case 'compare':
          lines.push(`${b.good.title}: ${b.good.items.map(plain).join('; ')}`, `${b.poor.title}: ${b.poor.items.map(plain).join('; ')}`);
          break;
        case 'checklist':
          b.items.forEach((it) => lines.push(`- ${plain(it)}`));
          break;
        case 'faq':
          b.items.forEach((it) => lines.push(`Q: ${it.q} A: ${plain(it.a)}`));
          break;
        case 'bars': {
          const num = (v: number) => `${b.unit ?? ''}${v}${b.suffix ?? ''}`;
          b.items.forEach((it) => lines.push(`- ${it.label}: ${num(it.value)}${it.second !== undefined && b.legend ? ` (${b.legend[0]}), ${num(it.second)} (${b.legend[1]})` : ''}`));
          if (b.note) lines.push(plain(b.note));
          break;
        }
        case 'widget': {
          const w = widgetText(b.id);
          if (w) lines.push(w);
          break;
        }
        default:
          break;
      }
    }
  }
  const text = lines.join('\n');
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

import type { LearnGuide, Tool } from './rewards-learn';
import { isShown, withAddedSource } from './data-trust';
import { PLANE_GUIDES } from './plane-guides';
import type { Confidence } from './source-tiers';
import { MORE_COMPARES } from './travel-compare-more';
import { FOURTH_COMPARES } from './travel-compare-fourth';
import { THIRD_COMPARES } from './travel-compare-third';
import { MORE_HOWTOS } from './travel-howtos-more';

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
  {
    id: 'passports-and-visas',
    group: 'before',
    title: 'Passports and visas, the basics',
    blurb: 'How long your passport must be valid, the kinds of visa, and REAL ID at home.',
    cover: { file: 'Azerbaijan_2023_passport_stamps_entry_and_exit.jpg', path: '6/64', credit: 'Ash Thawley, CC BY-SA' },
    keywords: ['passport', 'visa', 'visas', 'passport validity', 'six months', '6 months', 'passport expire', 'expiring passport', 'renew passport', 'passport renewal', 'real id', 'visa on arrival', 'evisa', 'blank pages', 'entry requirements', 'do i need a visa'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'calendar', label: 'Safe rule', value: '6 months left' },
      { icon: 'clock', label: 'Renew', value: '9 months before expiry' },
      { icon: 'globe', label: 'Check', value: 'Each country’s rules' },
      { icon: 'lock', label: 'Name', value: 'Match your ticket' },
    ],
    sections: [
      {
        heading: 'How long your passport must last',
        blocks: [
          { kind: 'p', text: 'Many countries want your passport valid for some time after you arrive or leave, and airlines check before you board. The rules differ, so the simple habit is to keep six months left.' },
          {
            kind: 'table',
            head: ['Where', 'Common rule'],
            rows: [
              ['**Schengen countries (most of Europe)**', 'Valid 3 months past the day you leave, and issued in the last 10 years'],
              ['**Much of Asia, the Middle East and Africa**', 'Valid 6 months from arrival'],
              ['**UK, Canada, Mexico**', 'Valid for your whole stay'],
              ['**United States (for visitors)**', '6 months, though many countries are exempt'],
            ],
            note: 'Rules as commonly applied in December 2026. Always check the official page for your nationality.',
          },
          { kind: 'warn', title: 'Airlines will turn you away', text: 'If your passport doesn’t meet the rule, the airline can refuse to board you at check-in, even if the country might have let you in.' },
        ],
      },
      {
        heading: 'The kinds of visa',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'check', title: 'No visa', tag: 'Easiest', text: 'Just show up with your passport. Many visa-free countries now want an online permit first, see [ESTA, ETA and ETIAS](/how-to/entry-permits).' },
              { icon: 'link', title: 'eVisa', tag: 'Online', text: 'Apply on the government’s website and get approval by email before you fly.' },
              { icon: 'plane', title: 'Visa on arrival', tag: 'At the border', text: 'Bought at the airport when you land. Have cash and a photo ready in case.' },
              { icon: 'pin', title: 'Embassy visa', tag: 'Plan ahead', text: 'An application, often an appointment, and weeks of waiting. Start early.' },
            ],
          },
          { kind: 'tip', title: 'Use the official site', text: 'Look-alike sites charge extra to file the same form. Start from the country’s embassy or foreign ministry page, or your own government’s travel advice page.' },
        ],
      },
      {
        heading: 'Before every trip abroad',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Passport valid long enough for every country on the trip, including ones you only change planes in.',
              'Blank pages: some countries want one or two empty pages.',
              'The name on your ticket matches your passport exactly.',
              'Visa or online permit approved, with a copy saved on your phone.',
              'A photo of your passport’s photo page stored somewhere other than your phone.',
              'Children’s passports checked too: theirs last 5 years in the US, not 10.',
            ],
          },
        ],
      },
      {
        heading: 'US travellers: renewing and REAL ID',
        blocks: [
          { kind: 'p', text: 'The State Department suggests renewing about **nine months before** your passport expires. Many adults can now renew online at travel.state.gov instead of mailing the old one in.' },
          { kind: 'p', text: 'For flights inside the US, your driver’s licence must be a **REAL ID** (a star in the corner), which has been enforced since May 2025. A passport or passport card works instead.' },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'My passport expires in four months. Can I still go?', a: 'Inside your own country, yes. Abroad, many places will say no. Check the rule for each country and renew if it’s close.' },
              { q: 'Do I need a visa to change planes?', a: 'Sometimes. A few countries ask for a transit visa even if you never leave the airport, especially if you change terminals or collect bags.' },
              { q: 'Will Europe still stamp my passport?', a: 'Less and less. Since April 2026 the EU’s Entry/Exit System records your fingerprints and photo at the border instead of a stamp.' },
            ],
          },
        ],
      },
    ],
    tools: [T.documents, { href: '/how-to/entry-permits', icon: 'link', title: 'ESTA, ETA and ETIAS', note: 'The online permits many countries now ask for.' }, T.ask],
  },
  {
    id: 'entry-permits',
    group: 'before',
    title: 'ESTA, ETA and ETIAS entry permits',
    blurb: 'The online permits visa-free visitors now need, and which ones have started.',
    cover: { file: 'Irish_passport_stamp_in_a_British_passport.jpg', path: '3/36', credit: 'Asheiou, CC BY-SA' },
    keywords: ['esta', 'etias', 'uk eta', 'eta', 'eta uk', 'eta canada', 'canada eta', 'electronic travel authorization', 'electronic travel authorisation', 'entry exit system', 'ees', 'visa waiver', '90 days', '90/180', 'schengen', 'nzeta', 'travel authorisation', 'travel authorization'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'link', label: 'Apply', value: 'Online, before booking flights' },
      { icon: 'clock', label: 'Allow', value: '3 days or more' },
      { icon: 'calendar', label: 'Lasts', value: 'Usually 2 years' },
      { icon: 'x', label: 'ETIAS', value: 'Not started yet' },
    ],
    sections: [
      {
        heading: 'Visa-free doesn’t mean form-free',
        blocks: [
          { kind: 'p', text: 'More countries now ask visa-free visitors to get a quick online permit before they travel. It isn’t a visa: it’s a pre-check that lets you board. Airlines check it at check-in.' },
          {
            kind: 'table',
            head: ['Permit', 'For visiting', 'Who needs it', 'Status'],
            rows: [
              ['**ESTA**', 'United States', 'Visa Waiver countries (most of Europe, UK, Japan, Australia…)', 'Running; valid 2 years, stays up to 90 days'],
              ['**UK ETA**', 'United Kingdom', 'Visa-free visitors, including Americans, Canadians and EU citizens', 'Running; valid 2 years, stays up to 6 months'],
              ['**Canada eTA**', 'Canada, by air', 'Visa-exempt flyers; not US citizens', 'Running'],
              ['**NZeTA**', 'New Zealand', 'Visa-waiver visitors', 'Running'],
              ['**ETIAS**', 'Schengen area', 'Visa-free visitors, including Americans', '**Not started**, no date set'],
            ],
            note: 'Checked December 2026. Each permit lasts its full time or until your passport expires, whichever is first.',
          },
        ],
      },
      {
        heading: 'Europe: ETIAS and the Entry/Exit System',
        blocks: [
          { kind: 'warn', title: 'There is no ETIAS to apply for yet', text: 'The EU removed its “last quarter of 2026” start date in July 2026 and says it will give several months’ notice. Any site taking ETIAS payments today is not official.' },
          { kind: 'p', text: 'What has started is the **Entry/Exit System (EES)**, fully running since April 2026. The first time you enter the Schengen area, the border takes your fingerprints and a photo instead of stamping your passport. Allow extra time at the border on that first trip.' },
          {
            kind: 'tip',
            title: 'The 90/180 rule still applies',
            text: 'Visa-free visitors can spend up to 90 days in any 180 across all Schengen countries together, not 90 days per country. EES now counts those days automatically.',
          },
        ],
      },
      {
        heading: 'How to apply without getting caught out',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Find the official site', text: 'ESTA is at esta.cbp.dhs.gov; the UK ETA is on gov.uk or the official UK ETA app. Look-alike sites charge extra for the same form.' },
              { title: 'Apply before you book, or soon after', text: 'Most answers come in minutes, but some take days. Allow at least three working days.' },
              { title: 'Use the passport you’ll travel on', text: 'The permit is tied to that passport. A new passport needs a new permit.' },
              { title: 'Save the approval', text: 'You rarely have to show it, but keep a screenshot in case.' },
            ],
          },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'Do Americans need anything for Europe now?', a: 'For Schengen countries, just a valid passport until ETIAS starts. For the UK, yes: a UK ETA, needed since January 2025.' },
              { q: 'Do I need an ETA to change planes in London?', a: 'Only if you go through UK passport control. Most airside connections at Heathrow and Manchester are exempt, but check the gov.uk rules for your trip.' },
              { q: 'Is an ESTA the same as a visa?', a: 'No. It lets you board a flight to the US under the Visa Waiver Program; the officer at the border still decides whether to let you in.' },
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/passports-and-visas', icon: 'globe', title: 'Passports and visas', note: 'Validity rules and the kinds of visa.' }, T.documents, T.flights],
  },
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
  {
    id: 'carry-on-rules',
    group: 'airport',
    title: 'Carry-on and liquids rules',
    blurb: 'The 100 ml rule, what must go in your cabin bag, and how big that bag can be.',
    cover: { file: 'Hakodate-Airport_Security-check.jpg', path: '7/7f', credit: 'MaedaAkihiko, CC0' },
    keywords: ['carry on', 'carry-on', 'cabin bag', 'hand luggage', 'liquids', '3-1-1', '311', '100ml', '100 ml', '3.4 oz', 'toiletries', 'power bank', 'battery', 'batteries', 'personal item', 'what can i bring', 'allowed on plane', 'security rules', 'laptop out', 'shoes off'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Liquids', value: '100 ml, one clear bag' },
      { icon: 'x', label: 'Never check', value: 'Power banks, spare batteries' },
      { icon: 'check', label: 'US shoes', value: 'Stay on' },
      { icon: 'sliders', label: 'Bag size', value: 'Check your airline' },
    ],
    sections: [
      {
        heading: 'The liquids rule',
        blocks: [
          { kind: 'p', text: 'At most airports in the world, liquids, gels, creams and sprays in your carry-on must be in containers of **100 ml (3.4 oz) or less**, all fitting in **one clear, resealable bag** of about a litre (a quart). In the US this is called 3-1-1.' },
          {
            kind: 'cards',
            items: [
              { icon: 'check', title: 'Allowed over the limit', text: 'Medicines, baby formula, breast milk and baby food. Tell the officer and keep them handy.' },
              { icon: 'x', title: 'Counts as a liquid', text: 'Peanut butter, yoghurt, hummus, mascara, toothpaste, snow globes.' },
              { icon: 'lightbulb', title: 'Get round it', text: 'Solid shampoo, deodorant sticks and toothpaste tablets don’t count.' },
            ],
          },
          { kind: 'note', title: 'Some airports with new scanners allow more', text: 'A few airports with the latest CT scanners let liquids stay in your bag, and some allow bigger bottles. It isn’t the same everywhere, even within a country, so pack for 100 ml unless your airport says otherwise.' },
        ],
      },
      {
        heading: 'What must go in the cabin',
        blocks: [
          {
            kind: 'checklist',
            items: [
              '**Power banks and spare lithium batteries** must be carried on, never checked. Large ones need airline approval.',
              'A growing number of airlines don’t let you use or charge a power bank during the flight. Check yours.',
              'E-cigarettes and vapes: cabin only, and never used on board.',
              'Medicines, glasses, keys, passport and anything you couldn’t replace.',
              'A change of clothes, in case your checked bag is late.',
            ],
          },
        ],
      },
      {
        heading: 'US security: what changed',
        blocks: [
          { kind: 'p', text: 'Since July 2025, most travellers at US airports **keep their shoes on**. Laptops and liquids still come out at most lanes, except at checkpoints with CT scanners or in PreCheck lanes.' },
        ],
      },
      {
        heading: 'How big can the bag be?',
        blocks: [
          {
            kind: 'table',
            head: ['Bag', 'Typical rule', 'Watch for'],
            rows: [
              ['**Personal item**', 'Fits under the seat in front', 'Every fare includes one'],
              ['**Cabin bag**', 'Fits in the overhead bin', 'Basic economy and low-cost fares may not include it'],
              ['**Weight**', 'Often not checked in the US', 'Many airlines abroad weigh cabin bags'],
            ],
            note: 'Sizes differ by airline. Check the fare you bought, not just the airline.',
          },
          { kind: 'tip', title: 'Europe’s budget airlines', text: 'From the second half of 2027, new EU rules guarantee a free personal item up to 40 × 30 × 15 cm on every fare. Until then each airline sets its own.' },
        ],
      },
    ],
    tools: [{ href: '/how-to/packing-light', icon: 'luggage', title: 'Packing light', note: 'Carry-on only, without missing anything.' }, T.airports, T.flights],
  },
  {
    id: 'flight-delays-and-cancellations',
    group: 'airport',
    title: 'Delayed or cancelled flight: your rights',
    blurb: 'Refunds in the US, compensation in Europe, and what to do at the airport.',
    cover: { file: 'Departures_board_at_Miami_Airport_in_Florida,_US.jpg', path: 'd/d4', credit: 'Bobby Hidy, CC BY-SA' },
    keywords: ['delay', 'delayed', 'cancelled', 'canceled', 'cancellation', 'eu261', 'eu 261', 'uk261', 'compensation', 'refund', 'flight refund', 'missed connection', 'bumped', 'overbooked', 'denied boarding', 'rebook', 'rebooking', 'my rights', 'passenger rights', 'airline owes', 'hotel voucher', 'meal voucher'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wallet', label: 'US', value: 'Refund if you don’t fly' },
      { icon: 'globe', label: 'Europe', value: 'Cash for 3+ hours late' },
      { icon: 'clock', label: 'First', value: 'Rebook before the line' },
      { icon: 'check', label: 'Keep', value: 'Receipts and the reason' },
    ],
    sections: [
      {
        heading: 'What to do right away',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Rebook on the app, not in the line', text: 'The airline’s app or website often rebooks you faster than the desk. Call at the same time if you can.' },
              { title: 'Look at other flights yourself', text: 'Find a flight that works, then ask for it by number. Partner airlines are sometimes possible.' },
              { title: 'Ask why, and get it in writing', text: 'The reason (weather, crew, a technical fault) decides what you’re owed.' },
              { title: 'Keep receipts', text: 'Meals, a hotel, taxis. You may claim them from the airline, or from your card or insurance.' },
            ],
          },
        ],
      },
      {
        heading: 'Flights in the United States',
        blocks: [
          { kind: 'p', text: 'There is no federal rule that pays cash for a delay. But you are owed a **refund in cash** (not a voucher) if your flight is cancelled or changed a lot and you choose not to travel.' },
          {
            kind: 'table',
            head: ['What happened', 'What you’re owed'],
            rows: [
              ['**Cancelled, and you don’t fly**', 'A full refund, automatically'],
              ['**Delayed 3+ hours (domestic) or 6+ hours (international)**', 'A refund if you decline the new time'],
              ['**Checked bag 12+ hours late (domestic)**', 'Your bag fee back'],
              ['**Bumped from an oversold flight**', 'Cash compensation, by how late you arrive'],
            ],
            note: 'Refunds are due within 7 business days to a card, 20 days otherwise.',
          },
          { kind: 'tip', title: 'Meals and hotels', text: 'Big US airlines promise meal vouchers and hotels when the delay is their fault. Each one’s promises are listed on the Transportation Department’s airline dashboard.' },
          { kind: 'note', title: 'When the whole system stops', text: 'An FAA ground stop (like the [nationwide one on 13 November 2026](/news/faa-nationwide-ground-stop)) isn’t the airline’s fault, so meals and hotels aren’t promised. You’re still owed a cash refund if your flight is cancelled and you don’t travel, and airlines usually waive change fees.' },
        ],
      },
      {
        heading: 'Flights in Europe and the UK',
        blocks: [
          { kind: 'p', text: 'The EU rule known as **EU261** (and the UK’s copy of it) covers flights leaving the EU or UK on any airline, and flights into them on an EU or UK airline.' },
          {
            kind: 'table',
            head: ['Flight distance', 'Arriving 3+ hours late'],
            rows: [
              ['Up to 1,500 km', '€250'],
              ['1,500 to 3,500 km', '€400'],
              ['Over 3,500 km', '€600'],
            ],
            note: 'Also owed for cancellations with less than 14 days’ notice. Not owed for “extraordinary circumstances” like bad weather or air traffic control strikes.',
          },
          {
            kind: 'cards',
            items: [
              { icon: 'utensils', title: 'Care while you wait', text: 'Meals, and a hotel overnight, from two hours’ delay depending on distance, whatever the cause.' },
              { icon: 'shuffle', title: 'Rerouting or refund', text: 'Your choice of the next flight or a refund after a long delay or cancellation.' },
              { icon: 'check', title: 'Claim yourself', text: 'Use the airline’s form. Claim companies take a cut for the same thing.' },
            ],
          },
          { kind: 'note', title: 'Strikes: who strikes matters', text: 'If the airline’s own pilots or crew strike, compensation is usually owed. Air traffic control or airport staff strikes are “extraordinary”, so it isn’t, but care and a refund or rerouting still are. See [this winter’s strikes](/news/europe-christmas-airport-strikes-2026).' },
          { kind: 'note', title: 'A reform is coming', text: 'The EU adopted changes in July 2026, expected to apply from the second half of 2027. The amounts and the three-hour line stay the same.' },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'The airline offered a voucher. Do I have to take it?', a: 'No. In the US and the EU you can insist on a refund to your original payment if the flight is cancelled and you don’t travel.' },
              { q: 'I missed my connection. Am I covered?', a: 'If both flights were on one booking, the airline must get you to your destination. In Europe, compensation is based on how late you reach your final stop.' },
              { q: 'Does my card help?', a: 'Many travel cards pay for meals and a hotel after a long delay. See [trip cover from your credit card](/how-to/card-trip-protection).' },
            ],
          },
        ],
      },
    ],
    tools: [T.flights, T.lounges, { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card trip cover', note: 'Delay cover your card may include.' }],
  },
  {
    id: 'lost-luggage',
    group: 'airport',
    title: 'Lost or delayed bags',
    blurb: 'What to do before you leave the airport, what airlines owe, and how to pack for it.',
    cover: { file: 'Baggage_carousel_at_Zurich_International_Airport.jpg', path: '5/59', credit: 'Stimpy, CC BY-SA' },
    keywords: ['lost luggage', 'lost bag', 'lost my bag', 'lost my luggage', 'lost my suitcase', 'lost suitcase', 'bag is lost', 'delayed bag', 'delayed luggage', 'missing bag', 'baggage claim', 'damaged bag', 'damaged suitcase', 'airtag', 'luggage tracker', 'bag didn’t arrive', 'bag didnt arrive', 'pir', 'property irregularity'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'pin', label: 'First', value: 'Report before you leave' },
      { icon: 'check', label: 'Most bags', value: 'Arrive within 2 days' },
      { icon: 'wallet', label: 'Keep', value: 'Receipts for essentials' },
      { icon: 'luggage', label: 'Pack', value: 'Essentials in carry-on' },
    ],
    sections: [
      {
        heading: 'Your bag didn’t come out',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Report it at the airport', text: 'Go to the airline’s baggage desk before you leave the arrivals hall. You’ll get a file reference: keep it.' },
              { title: 'Give a delivery address', text: 'Most delayed bags are found and delivered within a day or two. Give your hotel and its dates.' },
              { title: 'Buy only what you need', text: 'Toiletries, a change of clothes. Keep receipts; airlines and many cards pay back reasonable costs.' },
              { title: 'Follow up in writing', text: 'Use the reference online. Note deadlines: international claims for delay are usually due within 21 days of getting the bag.' },
            ],
          },
          { kind: 'tip', title: 'Put a tracker inside', text: 'An AirTag or similar tracker shows where your bag is. Many airlines now accept a shared tracker location with your report.' },
        ],
      },
      {
        heading: 'What airlines owe',
        blocks: [
          {
            kind: 'table',
            head: ['Situation', 'What to expect'],
            rows: [
              ['**Delayed**', 'Reasonable costs for essentials while you wait'],
              ['**US: 12+ hours late domestic, 15–30 hours international**', 'Your checked bag fee back'],
              ['**Damaged**', 'Repair or a payment; report within 7 days on international trips'],
              ['**Lost** (often after 21 days)', 'The value of the bag and contents, up to a set limit'],
            ],
            note: 'International flights follow the Montreal Convention, which caps what airlines pay. Valuables and electronics are often left out.',
          },
        ],
      },
      {
        heading: 'Pack so it doesn’t ruin the trip',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Medicines, chargers, glasses and valuables in your carry-on, always.',
              'One change of clothes and swimwear in your carry-on.',
              'Your name and phone number inside the bag as well as on the tag.',
              'A photo of your bag and what’s in it.',
              'Tight connection? Carry-on only is safer.',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/packing-light', icon: 'luggage', title: 'Packing light', note: 'Skip checking a bag altogether.' }, { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card trip cover', note: 'Bag cover your card may include.' }, T.airports],
  },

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
  {
    id: 'checked-bag-fees',
    group: 'compare',
    title: 'Checked bag fees by airline',
    blurb: 'What each US airline charges for a first and second bag, and how to pay nothing.',
    cover: { file: 'Halifax_Stanfield_International_Airport_check-in_hall.jpg', path: 'c/c6', credit: 'Ben MacLeod, CC BY-SA' },
    keywords: ['bag fee', 'bag fees', 'baggage fee', 'baggage fees', 'checked bag fee', 'checked bag fees', 'how much to check a bag', 'cost to check a bag', 'free checked bag', 'free bags', 'checked bag', 'checked luggage', 'luggage fee', 'cheapest bag fees'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Big airlines', value: 'About $45 first bag' },
      { icon: 'check', label: 'Pay less', value: 'Add it online, early' },
      { icon: 'wallet', label: 'Pay nothing', value: 'Airline card or status' },
      { icon: 'clock', label: 'Checked', value: 'December 2026' },
    ],
    sections: [
      {
        heading: 'Fees side by side',
        blocks: [
          { kind: 'p', text: 'Most big US airlines raised bag fees in spring 2026. These are economy fees for one bag, one way, on flights within the US, for travellers without status or an airline card.' },
          {
            kind: 'table',
            head: ['Airline', '1st bag', '2nd bag', 'Good to know'],
            rows: [
              ['[American](/airlines/AA)', '$45 online, $50 at the airport', '$55 online, $60 at the airport', 'Basic Economy pays a little more'],
              ['[United](/airlines/UA)', '$45 online, $50 at the airport', '$55 online, $60 at the airport', 'Prepay at least a day before for the lower price'],
              ['[Delta](/airlines/DL)', '$45', '$55', 'Same price online or at the airport'],
              ['[Southwest](/airlines/WN)', '$45', '$55', 'Charges for bags since May 2025'],
              ['[Alaska](/airlines/AS) and [Hawaiian](/airlines/HA)', '$45', '$55', 'Cheaper on flights between the Hawaiian islands'],
              ['[JetBlue](/airlines/B6)', '$50–55 online, $60–70 at the airport', '$70–75 online, $75–85 at the airport', 'Higher on peak travel days'],
              ['[Frontier](/airlines/F9)', 'Varies, roughly $40–100', 'Varies', 'Set by route and how early you add it'],
              ['Allegiant, Breeze, Sun Country', 'Varies, roughly $30–75', 'Varies', 'Cheapest when added at booking'],
            ],
            note: 'Checked December 2026 against the airlines’ fee pages and recent reporting. Fees change often; the airline’s own page and your booking are final. Spirit stopped flying in May 2026.',
          },
        ],
      },
      {
        heading: 'How to pay less, or nothing',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'wallet', title: 'An airline credit card', tag: 'Most people', text: 'Most US airline cards give the cardholder a free first bag, and often companions on the same booking too. See [travel cards](/rewards/cards).' },
              { icon: 'up', title: 'Elite status', tag: 'Frequent flyers', text: 'Even the lowest tier at the big airlines usually includes free checked bags.' },
              { icon: 'check', title: 'Higher fares', tag: 'Sometimes worth it', text: 'First class and some bundled fares include bags. Compare the price difference with two bag fees.' },
            ],
          },
          {
            kind: 'steps',
            items: [
              { title: 'Add bags online, ahead of time', text: 'Several airlines charge more at the airport, and low-cost airlines charge the most at the gate.' },
              { title: 'Weigh your bag at home', text: 'Most allow 50 lb (23 kg) in economy; overweight fees can be larger than the bag fee itself.' },
              { title: 'Go carry-on only', text: 'See our [packing light](/how-to/packing-light) guide and [carry-on sizes by airline](/how-to/carry-on-sizes).' },
            ],
          },
          { kind: 'note', title: 'International flights', text: 'Long-haul economy on the big airlines usually includes one free checked bag, though the cheapest basic fares on some routes don’t.' },
        ],
      },
    ],
    tools: [T.cards, { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'Each airline’s cabin bag limits.' }, T.flights],
  },
  {
    id: 'legroom-by-airline',
    group: 'compare',
    title: 'Legroom by airline',
    blurb: 'Economy seat pitch on each US airline, and what extra-legroom seats get you.',
    cover: { file: 'Airplane_seating_(6327493213).jpg', path: '3/38', credit: 'Matthew Hurst, CC BY-SA' },
    keywords: ['legroom', 'leg room', 'seat pitch', 'pitch', 'most legroom', 'extra legroom', 'economy plus', 'comfort plus', 'comfort+', 'delta comfort', 'main cabin extra', 'even more space', 'premium class', 'tall', 'seat size', 'roomiest'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'up', label: 'Most legroom', value: 'JetBlue' },
      { icon: 'down', label: 'Least', value: 'Frontier' },
      { icon: 'sliders', label: 'Typical', value: '30–31 inches' },
      { icon: 'check', label: 'Upgrade', value: '33–36 inches' },
    ],
    sections: [
      {
        heading: 'Economy legroom, ranked',
        blocks: [
          { kind: 'p', text: '**Seat pitch** is the distance from a point on one seat to the same point on the seat in front. More pitch usually means more room for your knees. It varies by plane, so these are typical figures.' },
          {
            kind: 'table',
            head: ['Airline', 'Economy pitch', 'Extra-legroom seats'],
            rows: [
              ['[JetBlue](/airlines/B6)', '32 in, the most of the big US airlines', 'EvenMore Space, about 35–36 in'],
              ['[Delta](/airlines/DL)', '31 in on most planes', 'Delta Comfort, about 33–34 in'],
              ['[Southwest](/airlines/WN)', '31 in', 'Extra-legroom rows since assigned seats began in 2026, about 34 in'],
              ['[Alaska](/airlines/AS)', 'About 31 in', 'Premium Class, a few inches more'],
              ['[American](/airlines/AA)', '30 in on most planes (31–32 on some Airbus jets)', 'Main Cabin Extra, a few inches more'],
              ['[United](/airlines/UA)', '30 in (31 on some 737s)', 'Economy Plus, about 33–36 in'],
              ['[Hawaiian](/airlines/HA)', 'About 29–31 in', 'Extra Comfort'],
              ['[Frontier](/airlines/F9)', '28 in', 'Paid extra-legroom seats in the first rows and exit rows'],
            ],
            note: 'Typical figures as reported in 2026 (Simple Flying, March 2026; AeroCorner, October 2026). Your exact seat depends on the plane: check the seat map when you book.',
          },
        ],
      },
      {
        heading: 'Getting more room without paying much',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Exit rows often have the most legroom in economy, but you must be willing and able to help in an emergency.',
              'Bulkhead rows have no seat in front, but the armrests don’t lift and bags go overhead.',
              'Status members often get extra-legroom seats free or at a discount.',
              'Check the plane type: the same airline can be 2–3 inches apart between aircraft.',
              'Seat width matters too: on most narrow-body jets it’s about 17–18 in whatever the airline.',
            ],
          },
          { kind: 'tip', title: 'Tall? Book the seat when you buy', text: 'Extra-legroom seats sell out first on busy flights, and basic fares often can’t pick seats at all. See [basic fares compared](/how-to/basic-economy-compared).' },
        ],
      },
    ],
    tools: [{ href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic fares compared', note: 'What the cheapest fares leave out.' }, T.flights, T.lounges],
  },
  {
    id: 'basic-economy-compared',
    group: 'compare',
    title: 'Basic economy compared',
    blurb: 'What the cheapest fare leaves out on each airline: bags, seats, changes and miles.',
    cover: { file: 'Serelo_Economy_Class_Seat.jpg', path: '8/82', credit: 'Gaudi Renanda, CC BY-SA' },
    keywords: ['basic economy', 'basic fare', 'main basic', 'blue basic', 'is basic economy worth it', 'basic vs main', 'main cabin vs basic', 'cheapest fare', 'saver fare', 'wanna get away', 'fare classes', 'fare types'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Strictest', value: 'United (no carry-on)' },
      { icon: 'x', label: 'Changes', value: 'Usually not allowed' },
      { icon: 'users', label: 'Seats', value: 'Assigned or paid' },
      { icon: 'check', label: 'Worth it for', value: 'Solo, short, certain plans' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Fare', 'Full-size carry-on', 'Pick a seat', 'Changes', 'Miles'],
            rows: [
              ['[American](/airlines/AA) Basic Economy', 'Yes', 'For a fee', 'No', 'Reduced'],
              ['[Delta](/airlines/DL) Main Basic', 'Yes', 'Assigned at check-in', 'No', 'Usually none'],
              ['[United](/airlines/UA) Basic Economy', '**No**, personal item only on most US routes', 'Assigned at check-in', 'No', 'Usually none'],
              ['[Alaska](/airlines/AS) Saver', 'Yes', 'Assigned at check-in', 'No', 'Usually none'],
              ['[JetBlue](/airlines/B6) basic fare', 'Yes', 'For a fee', 'For a fee', 'Reduced'],
              ['[Southwest](/airlines/WN) Basic', 'Yes', 'For a fee', 'No', 'Reduced'],
            ],
            note: 'For regular members on flights within the US and Canada, as of late 2026. Status members and some card holders get some of these back.',
          },
          { kind: 'warn', title: 'United’s carry-on rule catches people out', text: 'Bring a full-size cabin bag to the gate on a United Basic Economy ticket and you’ll pay to check it, plus a gate fee.' },
        ],
      },
      {
        heading: 'Is it worth it?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Good fit', items: ['Solo trips where seats don’t matter', 'Short flights with only a personal item', 'Plans that won’t change', 'When the gap to the next fare is big'] },
            poor: { title: 'Pay for the next fare up', items: ['Families who must sit together', 'Plans that might change', 'Trips where you’d check bags or pay for a seat anyway', 'Earning status or miles'] },
          },
          { kind: 'tip', title: 'Do the sums', text: 'Add a seat fee, a bag fee and the cost of losing the ticket if plans change. The basic fare is often only a little cheaper once you do.' },
        ],
      },
    ],
    tools: [{ href: '/how-to/checked-bag-fees', icon: 'luggage', title: 'Bag fees by airline', note: 'What each airline charges per bag.' }, { href: '/how-to/legroom-by-airline', icon: 'up', title: 'Legroom by airline', note: 'Economy and extra-legroom seats.' }, T.flights],
  },
  {
    id: 'carry-on-sizes',
    group: 'compare',
    title: 'Carry-on sizes by airline',
    blurb: 'Cabin bag and personal item limits on each US airline, in inches.',
    cover: { file: 'Aboard_Air_France_plane_to_Ljubljana_(5745913505).jpg', path: '5/5d', credit: 'Eric Bréchemier, CC BY' },
    keywords: ['carry on size', 'carry-on size', 'carry on dimensions', 'carry-on dimensions', 'cabin bag size', 'personal item size', 'size limit', 'bag size', 'will my bag fit', 'overhead bin size', '22 x 14 x 9', 'under seat bag'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Usual limit', value: '22 × 14 × 9 in' },
      { icon: 'up', label: 'Most room', value: 'Southwest, Frontier' },
      { icon: 'x', label: 'Paid carry-on', value: 'Low-cost airlines' },
      { icon: 'check', label: 'Includes', value: 'Wheels and handles' },
    ],
    sections: [
      {
        heading: 'Limits side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Carry-on (in)', 'Personal item (in)', 'Carry-on on cheapest fare'],
            rows: [
              ['[American](/airlines/AA)', '22 × 14 × 9', '18 × 14 × 8', 'Included'],
              ['[Delta](/airlines/DL)', '22 × 14 × 9', 'Fits under the seat', 'Included'],
              ['[United](/airlines/UA)', '22 × 14 × 9', '17 × 10 × 9', '**Not** on Basic Economy (most US routes)'],
              ['[Southwest](/airlines/WN)', '24 × 16 × 10', '16.25 × 13.5 × 8', 'Included'],
              ['[Alaska](/airlines/AS) and [Hawaiian](/airlines/HA)', '22 × 14 × 9', 'Fits under the seat', 'Included'],
              ['[JetBlue](/airlines/B6)', '22 × 14 × 9', '17 × 13 × 8', 'Check your fare'],
              ['[Frontier](/airlines/F9)', '24 × 16 × 10', '18 × 14 × 8', 'Paid extra on most fares'],
              ['Allegiant', '22 × 16 × 10', '16 × 15 × 7', 'Paid extra'],
              ['Sun Country', '24 × 16 × 11', '17 × 13 × 9', 'Paid extra on most fares'],
            ],
            note: 'Checked December 2026. Sizes include wheels and handles. Airlines abroad often add a weight limit too.',
          },
        ],
      },
      {
        heading: 'Getting it on board',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'A 22 × 14 × 9 in bag fits nearly every US airline; a 24 in bag only a few.',
              'Soft bags squeeze into sizers; hard cases don’t.',
              'Late boarding groups may have to gate-check when bins fill. It’s usually free at the gate on the big airlines.',
              'Low-cost airlines charge the most for a cabin bag at the gate: add it when you book.',
              'Liquids, batteries and what must go in the cabin: see [carry-on and liquids rules](/how-to/carry-on-rules).',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids rules', note: 'The 100 ml rule and batteries.' }, { href: '/how-to/packing-light', icon: 'check', title: 'Packing light', note: 'Carry-on only, without missing anything.' }, { href: '/how-to/checked-bag-fees', icon: 'wallet', title: 'Bag fees by airline', note: 'If it won’t fit.' }],
  },
  {
    id: 'wifi-by-airline',
    group: 'compare',
    title: 'Free Wi-Fi by airline',
    blurb: 'Which airlines have free Wi-Fi now, who gets it, and where there’s none.',
    cover: { file: 'Helvetic_Airways_E90-E2_economy_class_seat.jpg', path: 'c/c4', credit: 'Stimpy, CC BY-SA' },
    keywords: ['wifi', 'wi-fi', 'free wifi', 'free wi-fi', 'internet on plane', 'starlink', 'inflight wifi', 'in-flight wifi', 'wifi on plane', 'stream on plane', 'work on the plane'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wifi', label: 'Free for all', value: 'JetBlue, Hawaiian' },
      { icon: 'check', label: 'Free for members', value: 'Delta, United, American…' },
      { icon: 'x', label: 'None', value: 'Frontier, Allegiant' },
      { icon: 'lightbulb', label: 'Tip', value: 'Join the free program' },
    ],
    sections: [
      {
        heading: 'Who has free Wi-Fi',
        blocks: [
          { kind: 'p', text: 'Most big US airlines now give free Wi-Fi to members of their loyalty program, which costs nothing to join. Sign up before you fly and log in on board.' },
          {
            kind: 'table',
            head: ['Airline', 'Free Wi-Fi?', 'Good to know'],
            rows: [
              ['[JetBlue](/airlines/B6)', 'Free for everyone', 'Fast enough to stream on most flights'],
              ['[Hawaiian](/airlines/HA)', 'Free for everyone (Starlink)', 'Not on flights between the islands'],
              ['[Delta](/airlines/DL)', 'Free for SkyMiles members', 'Most mainline and many regional jets'],
              ['[United](/airlines/UA)', 'Free for MileagePlus members', 'Starlink on a growing share of planes'],
              ['[American](/airlines/AA)', 'Free for AAdvantage members since January 2026', 'Sponsored by AT&T; most of the fleet'],
              ['[Alaska](/airlines/AS)', 'Free for Atmos Rewards members on Starlink planes', 'Starlink still being fitted across the mainline fleet'],
              ['[Southwest](/airlines/WN)', 'Free for Rapid Rewards members', 'Others pay per flight'],
              ['[Frontier](/airlines/F9), Allegiant', 'None', 'Download what you need first'],
            ],
            note: 'Checked December 2026. Coverage depends on the plane; a few older or regional jets still charge or have none.',
          },
        ],
      },
      {
        heading: 'Making it work',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Join the airline’s free loyalty program before the flight and have your number handy.',
              'Download films, maps and work files anyway: Wi-Fi drops over oceans and remote areas.',
              'Bring a charging cable: most new planes have USB or power at the seat, older ones may not.',
              'Phones on airplane mode with Wi-Fi on avoid roaming charges on international flights.',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones abroad', note: 'Data when you land.' }, T.flights, T.lounges],
  },
  {
    id: 'sports-gear-by-airline',
    group: 'compare',
    title: 'Surfboards, skis and golf clubs by airline',
    blurb: 'What US airlines charge to fly your board, skis or clubs, the size and weight limits, and how to pack so they arrive in one piece.',
    cover: { file: 'Surfboards_in_Waikiki.JPG', path: 'e/e5', credit: 'Cristo Vlahos, CC BY-SA' },
    keywords: ['surfboard', 'surfboards', 'surf board', 'board bag', 'fly with a surfboard', 'surfboard fee', 'longboard', 'paddleboard', 'skis', 'ski bag', 'snowboard', 'boot bag', 'golf clubs', 'golf bag', 'sports equipment', 'sporting equipment', 'sports bag', 'oversize bag', 'oversized baggage'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Big US airlines', value: 'Same as a normal bag' },
      { icon: 'sliders', label: 'Usual size limit', value: '115 in (292 cm) total' },
      { icon: 'banknote', label: 'Watch for', value: 'Overweight fees over 50 lb' },
      { icon: 'clock', label: 'Checked', value: 'December 2026' },
    ],
    sections: [
      {
        heading: 'The short version',
        blocks: [
          { kind: 'p', text: 'The big US airlines dropped their old $150 sports bag fees years ago. Today a board bag, ski bag or golf bag is usually charged **like any checked bag**, about $45 for a first bag on a US flight (see [bag fees by airline](/how-to/checked-bag-fees)), as long as it stays inside the size and weight limits.' },
          { kind: 'p', text: 'What catches people out is **weight**. Most airlines allow 50 lb (23 kg) in economy, and a board bag with two boards, fins, wax and a wetsuit, or a golf bag stuffed with clothes, goes over fast. Overweight fees can be bigger than the bag fee itself.' },
          { kind: 'tip', title: 'Surfers', text: 'A free first bag from an airline credit card or status usually covers a board bag too, because it counts as a normal checked bag.' },
        ],
      },
      {
        heading: 'Surfboards side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Charged as', 'Size limit', 'Boards per bag'],
            rows: [
              ['[American](/airlines/AA)', 'Checked bag', '115 linear in (length + width + height)', 'Ask; usually counted as one item'],
              ['[United](/airlines/UA)', 'Checked bag; oversize fee waived to and from California', 'About 115 in (92 in on United Express)', 'Check with United'],
              ['[Delta](/airlines/DL)', 'Checked bag; overweight fee over 50 lb', '115 linear in; 72 in long on Delta Connection', 'Up to 2'],
              ['[Southwest](/airlines/WN)', 'Checked bag, no oversize fee', 'Up to 100 lb accepted, overweight fees over 50 lb', 'Check with Southwest'],
              ['[Alaska](/airlines/AS) and [Hawaiian](/airlines/HA)', 'Checked bag; oversize and overweight fees waived for sports gear', '115 in (9 ft 7 in) long on 737 and Airbus flights', 'Up to 2 in one case'],
              ['[JetBlue](/airlines/B6)', 'Checked bag, plus fees if over its limits', 'Up to 99 lb accepted', '1'],
              ['[Frontier](/airlines/F9)', 'Checked bag, priced by route', 'Check at booking', 'Check at booking'],
            ],
            note: 'Checked December 2026 against the airlines’ own sports equipment pages where they load, and surf travel guides updated June and December 2026. Rules for longboards and small regional planes vary most: check your exact flight before you go.',
          },
          { kind: 'warn', title: 'Longboards and small planes', text: 'Boards much over 9 feet may not fit, and regional jets (United Express, Delta Connection, Alaska’s E175s) take shorter boards. If you ride a 9’6” or longer, call the airline before you book.' },
        ],
      },
      {
        heading: 'Skis, snowboards and golf clubs',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'luggage', title: 'Skis and snowboards', tag: 'Plus a boot bag', text: 'Most big airlines count a ski or snowboard bag **plus one boot bag** as a single checked bag. Pack only boots, helmet and goggles in the boot bag, or it may be charged as a second bag.' },
              { icon: 'luggage', title: 'Golf clubs', tag: 'Hard case helps', text: 'One golf bag with one set of clubs, balls, tees and a pair of shoes counts as one checked bag. Delta asks for a hard case, or a signed damage waiver for a soft bag.' },
              { icon: 'banknote', title: 'Weight is the catch', tag: '50 lb', text: 'Skis plus boots, or clubs plus clothes, often top 50 lb. American charges sports bags over 50 lb as overweight even for elite members, except one golf bag for its top tiers.' },
            ],
          },
          {
            kind: 'table',
            head: ['Airline', 'Skis and boots', 'Golf'],
            rows: [
              ['[American](/airlines/AA)', 'Ski bag + boot bag = one bag, if each holds only ski gear', 'Up to 14 clubs, 12 balls, one pair of shoes'],
              ['[United](/airlines/UA)', 'One bag with up to 2 pairs of skis or 2 boards, plus a boot bag', 'One set of clubs, balls, one pair of shoes'],
              ['[Delta](/airlines/DL)', 'One ski or snowboard bag; boots counted toward the same 50 lb', 'Hard case, or soft bag with a signed waiver'],
              ['[Southwest](/airlines/WN)', 'Skis, poles and boots count as one item', 'Clubs, balls and shoes in one bag'],
              ['[Alaska](/airlines/AS) and [Hawaiian](/airlines/HA)', 'Skis + poles (or a board) plus a boot bag = one piece', 'Standard bag, oversize fee waived'],
              ['[JetBlue](/airlines/B6)', 'Skis, poles and boots = one piece', 'Up to 14 clubs, 3 balls, one pair of shoes'],
            ],
            note: 'Normal checked bag fees apply to each piece. Checked December 2026.',
          },
        ],
      },
      {
        heading: 'How to pack and check in',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Use a proper travel bag', text: 'Airlines limit what they’ll pay for if gear is packed in a thin day bag. A padded board bag, ski bag or a hard golf case is worth it.' },
              { title: 'Protect the weak spots', text: 'Pull the fins, pad the nose and tail with foam or towels, and wrap rails with pipe insulation. For skis, strap them together and put the poles alongside.' },
              { title: 'Weigh it at home', text: 'A cheap luggage scale saves a surprise overweight fee. Stay under 50 lb (23 kg).' },
              { title: 'Add it when you book', text: 'Some airlines ask you to add sports gear to the booking, and small planes have limited room. Then arrive early: oversize items go to a separate drop-off.' },
              { title: 'Photo it, then check it', text: 'Take photos at check-in. If it arrives damaged, report it before you leave the airport. See [lost or damaged bags](/how-to/lost-luggage).' },
            ],
          },
          { kind: 'note', title: 'Wax and fuel', text: 'Surf wax is fine in checked bags. Ski wax irons, lighters and fuel canisters for camping stoves have their own rules; check the airline’s dangerous goods list.' },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'Does a surfboard count as a checked bag?', a: 'On the big US airlines, yes. You pay the normal checked bag fee, and a free bag from a credit card or status usually covers it.' },
              { q: 'Can I take two boards in one bag?', a: 'Delta, Alaska and Hawaiian accept up to two in one case. JetBlue takes one. Others vary, so ask before you pack a quiver.' },
              { q: 'What about flights to Hawaii?', a: 'Hawaiian now follows Alaska’s rules: a board bag is a normal checked bag, with oversize fees waived. Between the islands the bag fee is lower.' },
              { q: 'Are skis and boots one bag or two?', a: 'Usually one, if the boot bag holds only boots and ski gear. Add clothes and it may count as a second bag.' },
              { q: 'Who pays if my board gets dinged?', a: 'Airlines often limit liability for sports gear, especially in soft bags. Packing well and photos at check-in help any claim; travel insurance or a card’s baggage cover may pay more.' },
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/checked-bag-fees', icon: 'luggage', title: 'Bag fees by airline', note: 'What a normal checked bag costs on each airline.' }, T.cards, T.flights],
  },
];

/** Every article: the first batch, then the second batch of how-tos and comparisons (December 2026). */
/** Every article, shown or not (data-ledger.ts lists them all for the re-check). */
export const ALL_HOWTOS: TravelHowto[] = [...FIRST_HOWTOS, ...MORE_HOWTOS, ...MORE_COMPARES, ...THIRD_COMPARES, ...FOURTH_COMPARES, ...PLANE_GUIDES];

/**
 * How sure we are of an article (data-trust.ts): none has its sources saved yet, so all start unverified
 * until the weekly re-check adds an official link (data-sources.ts). How-tos and comparisons are only hidden
 * when unverified if HIDE_UNVERIFIED says so for their kind.
 */
export const howtoKind = (g: Pick<TravelHowto, 'group'>) => (COMPARE_GROUPS.includes(g.group) ? 'compare' : 'howto');
export const howtoConfidence = (g: Pick<TravelHowto, 'id' | 'group'>): Confidence => withAddedSource(howtoKind(g), g.id, 'unverified');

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
        default:
          break;
      }
    }
  }
  const text = lines.join('\n');
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

import { CARD_GUIDES, cardGuideHref, cardName, type CardGuide } from './card-guides';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';
import { CHECKED_HOWTOS } from './travel-howtos-checked';
import { cardById } from './wallet';

/**
 * Fourth batch of comparisons (December 2026), for the Compare topics beyond airlines: hotel elite perks and
 * award-night rules, what travel cards include, the kinds of travel insurance, phone plans abroad, PreCheck /
 * Global Entry / CLEAR / NEXUS, and lounge networks. Hotel tiers come from rewards-data.ts and card perks from
 * the card guides, so those tables stay in step with the program and card pages. The rest was checked against
 * the sources listed on each, December 2026; recheck in the weekly slot (fees and guest rules move often).
 */


/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const a = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!a) throw new Error(`No checked article ${id}`);
  return a;
}

const L = {
  programs: { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Tiers, earning and best uses.' },
  hotelPoints: { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Where your points go furthest.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  hotelTips: { href: '/how-to/hotel-tips', icon: 'lightbulb', title: 'Hotel tips', note: 'Resort fees, late check-out, upgrades.' },
  compareCards: { href: '/rewards/cards', icon: 'wallet', title: 'Compare cards side by side', note: 'Pick 2 to 4 cards: fees, earning, lounges.' },
  bestCard: { href: '/rewards/tools/best-card', icon: 'wallet', title: 'Best card for a purchase', note: 'Which card earns most on it.' },
  cardCover: { href: '/how-to/card-trip-protection', icon: 'shield', title: 'Trip cover from your card', note: 'What your card already covers.' },
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'When to buy and what to check.' },
  insurers: { href: '/how-to/travel-insurance-providers', icon: 'shield', title: 'Insurance companies compared', note: 'Who sells what.' },
  esims: { href: '/how-to/esim-providers', icon: 'wifi', title: 'Travel eSIMs compared', note: 'Airalo, Holafly, Saily and more.' },
  phones: { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
  precheck: { href: '/how-to/precheck-global-entry-clear', icon: 'check', title: 'PreCheck, Global Entry and CLEAR', note: 'How to sign up, step by step.' },
  airports: { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Security, lounges and getting into town.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Find lounges at your airport.' },
  passes: { href: '/how-to/lounge-day-passes', icon: 'tag', title: 'Lounge day passes', note: 'Paying your way in.' },
  wallet: { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Which of your cards open lounges.' },
} satisfies Record<string, Tool>;

const CHECKED = 'December 2026';

/** A card's name as a link to its guide. */
const cardLink = (g: CardGuide) => {
  const card = cardById(g.id);
  return `[${card ? cardName(card) : g.id}](${cardGuideHref(g.id)})`;
};
const perk = (g: CardGuide, title: RegExp) => g.perks.find((p) => title.test(p.title))?.text ?? '';

export const FOURTH_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Hotels
  checked('hotel-elite-perks'),
  checked('hotel-award-nights'),

  // ---------------------------------------------------------------- Cards and cover
  {
    id: 'travel-card-perks',
    group: 'services',
    title: 'What travel cards include: lounges, free bags and hotel status',
    blurb: 'The travel perks on every card we cover, side by side: which open lounges, which check a bag free, and which give hotel status.',
    cover: { file: 'Bunch of credit cards (49860171753).jpg', path: '4/44', credit: 'Yuri Samoilov, CC BY' },
    keywords: ['free checked bag', 'credit cards', 'card perks', 'travel card perks', 'credit card perks', 'credit card lounge access', 'card with lounge access', 'card with free checked bag', 'free checked bag card', 'card hotel status', 'which card for lounges', 'best travel card', 'travel credit card benefits', 'compare travel cards'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'luggage', label: 'Lounges', value: `${CARD_GUIDES.filter((g) => perk(g, /^Lounges/)).length} of our cards` },
      { icon: 'check', label: 'Free checked bag', value: 'Airline cards' },
      { icon: 'bed', label: 'Hotel status', value: 'Hotel cards, Amex Platinum' },
      { icon: 'wallet', label: 'Side by side', value: 'Our card compare tool' },
    ],
    sections: [
      {
        heading: 'Cards that open lounges',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Lounges'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Lounges/)).map((g) => [cardLink(g), g.fee, perk(g, /^Lounges/)]),
            note: 'From our card guides, checked December 2026. Guest rules differ by network.',
          },
          { kind: 'tip', title: 'Bringing guests?', text: 'Each lounge network has its own guest rules and fees. See [lounge access compared](/how-to/lounge-access-compared).' },
        ],
      },
      {
        heading: 'Cards that check a bag free',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Bags'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Checked bag/)).map((g) => [cardLink(g), g.fee, perk(g, /^Checked bag/)]),
            note: 'Usually only on the card’s own airline, and only when the ticket is paid with the card or booked under your frequent flyer number.',
          },
        ],
      },
      {
        heading: 'Cards that give hotel status',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Status'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Hotel status$/) || (g.kind === 'hotel' && perk(g, /^Status$/))).map((g) => [cardLink(g), g.fee, perk(g, /^Hotel status$/) || perk(g, /^Status$/)]),
            note: 'From our card guides, checked December 2026.',
          },
          { kind: 'tip', title: 'What the tiers get you', text: 'Breakfast, upgrades and late checkout by tier: see [hotel elite perks compared](/how-to/hotel-elite-perks).' },
          { kind: 'tip', title: 'Compare any two cards', text: 'Pick 2 to 4 cards in our [card compare tool](/rewards/cards) to see fees, earning, credits and lounges line by line.' },
          { kind: 'note', title: 'Trip cover too', text: 'Many of these cards also cover delays, lost bags and rental cars when you pay with them. See [trip cover from your card](/how-to/card-trip-protection).' },
        ],
      },
    ],
    tools: [L.compareCards, L.bestCard, L.cardCover],
  },
  {
    id: 'travel-insurance-types',
    group: 'services',
    title: 'Kinds of travel insurance compared',
    blurb: 'Trip cancellation, medical, evacuation, cancel for any reason, annual plans and card cover: what each pays for and who needs it.',
    cover: { file: 'Flughafenfest Innsbruck 2018 (45862061822).jpg', path: '4/49', credit: 'Neuwieser, CC BY-SA' },
    keywords: ['types of travel insurance', 'kinds of travel insurance', 'cancel for any reason', 'cfar', 'travel medical insurance', 'medical evacuation insurance', 'evacuation cover', 'annual travel insurance', 'multi trip insurance', 'trip cancellation insurance', 'trip interruption', 'does medicare cover abroad', 'health insurance abroad', 'what travel insurance do i need'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'shield', label: 'Most bought', value: 'Trip cancellation' },
      { icon: 'plane', label: 'Most important abroad', value: 'Medical + evacuation' },
      { icon: 'refresh', label: 'Cancel for any reason', value: 'Back 50–75%' },
      { icon: 'wallet', label: 'Check first', value: 'Your card’s cover' },
    ],
    sections: [
      {
        heading: 'What each kind pays for',
        blocks: [
          {
            kind: 'table',
            head: ['Kind', 'Pays for', 'Who needs it'],
            rows: [
              ['**Trip cancellation and interruption**', 'Prepaid costs you can’t get back if a listed reason (illness, a death in the family, a hurricane) stops or cuts short the trip.', 'Anyone with big non-refundable bookings'],
              ['**Cancel for any reason (CFAR)**', 'An add-on: 50–75% of the trip cost back whatever the reason. Usually must be bought soon after your first payment, cover the whole trip cost, and be used at least 48 hours before you leave.', 'Trips you might call off for reasons a normal policy won’t accept'],
              ['**Travel medical**', 'Doctors and hospitals abroad. Usually pays after any health plan you have.', 'Anyone leaving the US: most US health plans and Medicare pay little or nothing abroad'],
              ['**Medical evacuation**', 'Getting you to a proper hospital, or home, by air ambulance. This is the bill that can run to six figures.', 'Remote trips, cruises, older travellers'],
              ['**Baggage**', 'Lost, stolen or damaged bags, after the airline pays its part.', 'Nice to have; cards often include it'],
              ['**Annual (multi-trip)**', 'The same kinds of cover for every trip in a year, each up to a set length.', 'Three or more trips a year'],
              ['**Credit card cover**', 'Delay, lost bags, rental cars and sometimes cancellation, when you pay with the card. Rarely medical.', 'Everyone: check it before you buy more'],
            ],
            note: 'From the National Association of Insurance Commissioners’ guide; checked December 2026. Policies differ: read what yours excludes.',
          },
        ],
      },
      {
        heading: 'Picking what you need',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Start with your card', text: 'See what the card you paid with covers. It often handles delays, bags and the rental car.' },
              { title: 'Add medical for trips abroad', text: 'Medical and evacuation cover is cheap compared with the bills it pays, and it’s the gap cards and US health plans leave.' },
              { title: 'Add cancellation for big prepaid trips', text: 'Insure the non-refundable part. Buy soon after booking: some benefits (pre-existing condition waivers, CFAR) need it.' },
              { title: 'Travelling often? Price an annual plan', text: 'One policy for the year can cost less than three single-trip ones.' },
            ],
          },
          { kind: 'warn', title: 'Pre-existing conditions', text: 'Most policies exclude them unless you buy within a short window after your first payment. Ask about the waiver.' },
        ],
      },
    ],
    tools: [L.insurance, L.insurers, L.cardCover],
    sources: [
      { label: 'NAIC: travel insurance', url: 'https://content.naic.org/insurance-topics/travel-insurance' },
      { label: 'InsureMyTrip: cancel for any reason', url: 'https://www.insuremytrip.com/learn/coverages/cancel-for-any-reason.html' },
    ],
  },

  // ---------------------------------------------------------------- Airports and lounges
  checked('trusted-traveller-programs'),
  checked('lounge-access-compared'),
  // ---------------------------------------------------------------- On the go
  checked('phone-plans-abroad'),
];

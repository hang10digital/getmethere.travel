import type { Tool } from './rewards-learn';
import { CHECKED_HOWTOS } from './travel-howtos-checked';
import type { TravelHowto } from './travel-howtos';

/**
 * Second batch of comparisons (December 2026). 'compare' = airline-by-airline tables; 'services' = the things
 * around a trip (eSIMs, insurance, booking sites, rental cars, luggage, rail passes, lounge passes, getting
 * into town). Prices only where comparing them is the point, each with "Checked <month>", refreshed in the
 * weekly slot (project memory travel-howtos.md). Provider names are facts, not endorsements: no paid placement.
 */


/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const a = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!a) throw new Error(`No checked article ${id}`);
  return a;
}

const L = {
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'What a policy covers.' },
  phones: { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
  hotels: { href: '/hotels', icon: 'bed', title: 'Hotels', note: 'Stays travellers picked, with prices.' },
  hotelTips: { href: '/how-to/hotel-tips', icon: 'lightbulb', title: 'Hotel tips', note: 'Resort fees, late check-out, upgrades.' },
  driving: { href: '/how-to/driving-abroad', icon: 'car', title: 'Driving abroad', note: 'Permits, tolls and road rules.' },
  cardCover: { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Trip cover from your card', note: 'Including rental car cover.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Lounges at 25 airports.' },
  wallet: { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Which of your cards open lounges.' },
  basic: { href: '/how-to/basic-economy-compared', icon: 'tag', title: 'Basic economy compared', note: 'What the cheapest fares leave out.' },
  bags: { href: '/how-to/checked-bag-fees', icon: 'luggage', title: 'Bag fees by airline', note: 'Checked bag prices side by side.' },
  sizes: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'What fits on each airline.' },
  legroom: { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
  kids: { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and sanity.' },
  airports: { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Terminals, lounges and getting into town.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  programs: { href: '/rewards/airlines', icon: 'globe', title: 'Program guides', note: 'Earning and spending, program by program.' },
  cities: { href: '/world', icon: 'pin', title: 'Cities', note: 'Where travellers go and what they do.' },
} satisfies Record<string, Tool>;

export const MORE_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Compare airlines
  checked('seat-and-change-fees'),
  checked('pets-by-airline'),
  checked('babies-by-airline'),
  checked('premium-economy-compared'),
  checked('airline-status-compared'),
  // ---------------------------------------------------------------- Compare services
  checked('esim-providers'),
  checked('travel-insurance-providers'),
  {
    id: 'hotel-booking-sites',
    group: 'services',
    title: 'Hotel booking sites compared',
    blurb: 'Booking direct vs Booking.com, Expedia, Hotels.com and Agoda: price, perks and what happens when it goes wrong.',
    cover: { file: 'Digital_nomad_telecommuting_work_on_laptop_computer.jpg', path: 'f/f3', credit: 'perzon seo, CC BY' },
    keywords: ['booking.com', 'expedia', 'hotels.com', 'agoda', 'vrbo', 'one key', 'genius', 'book direct', 'booking direct', 'where to book hotels', 'best site to book hotels', 'cheapest hotel site', 'hotel booking site', 'ota'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'bed', label: 'Points and status', value: 'Book direct' },
      { icon: 'search', label: 'Widest choice', value: 'Booking.com' },
      { icon: 'gift', label: 'Rewards', value: 'Expedia One Key' },
      { icon: 'globe', label: 'Asia', value: 'Agoda often cheapest' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'Rewards', 'Strengths', 'Watch for'],
            rows: [
              ['**Hotel’s own site**', 'Hotel points, elite perks, member rates', 'Easiest changes and complaints; best-rate guarantees', 'Comparing means opening many sites'],
              ['**Booking.com**', 'Genius discounts and perks', 'Huge choice, lots of free cancellation, apartments', 'Hotel points and status usually don’t count'],
              ['**Expedia, Hotels.com, Vrbo**', 'One Key, shared across all three', 'Hotel plus flight bundles can be cheap', 'Changes go through them, not the hotel'],
              ['**Agoda**', 'AgodaCash and points', 'Often lowest prices in Asia', 'Read whether taxes are included'],
              ['**Card travel portals**', 'Card points, sometimes hotel perks (luxury collections)', 'Extra points on paid stays', 'Not always the lowest rate'],
            ],
            note: 'Checked December 2026. Prices on all of them include mandatory fees in the US since May 2025.',
          },
        ],
      },
      {
        heading: 'A simple way to choose',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Search widely', text: 'Use a booking site or our hotel search to see prices across sites.' },
              { title: 'Check the hotel’s own price as a member', text: 'If it’s the same or close, book direct for points, perks and easier fixes.' },
              { title: 'Use a site for independent places', text: 'Small hotels and apartments without loyalty programs are where booking sites shine.' },
              { title: 'Prefer free cancellation', text: 'Then keep an eye out: if the price drops, rebook.' },
            ],
          },
        ],
      },
    ],
    tools: [L.hotels, L.hotelTips, { href: '/hotel-brands', icon: 'bed', title: 'Hotel groups', note: 'Which brands belong to which program.' }],
  },
  checked('rental-car-companies'),

  checked('lounge-day-passes'),
  checked('carry-on-luggage-compared'),
  checked('rail-passes'),

  checked('airport-to-city'),
];

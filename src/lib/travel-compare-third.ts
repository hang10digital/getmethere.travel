import { PLANE_SPECS } from './plane-guides';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';
import { CHECKED_HOWTOS } from './travel-howtos-checked';

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const g = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!g) throw new Error(`No rewritten article ${id}`);
  return g;
}

/**
 * Third batch of comparisons (December 2026): seat width, meals and family seating by airline, budget airlines
 * in Europe and Asia, hotel loyalty programs, cards with no foreign transaction fee, and plug adapters and power
 * banks. Seat widths come from the plane guides and hotel programs from rewards-data.ts, so those tables stay in
 * step with the rest of the site. Checked December 2026; recheck in the weekly slot.
 */

const L = {
  planes: { href: '/resources/planes', icon: 'plane', title: 'Know your plane', note: 'Every common jet compared.' },
  legroom: { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
  seats: { href: '/how-to/seat-and-change-fees', icon: 'tag', title: 'Seat and change fees', note: 'What picking a seat costs.' },
  kids: { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and sanity.' },
  babies: { href: '/how-to/babies-by-airline', icon: 'users', title: 'Babies by airline', note: 'Lap infants, bassinets and strollers.' },
  long: { href: '/how-to/long-haul-flights', icon: 'clock', title: 'Surviving long flights', note: 'Sleep, seats and what to bring.' },
  bags: { href: '/resources/tools/bag-fees', icon: 'luggage', title: 'Bag fee calculator', note: 'Checked bags for the whole group.' },
  sizes: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'What fits on each airline.' },
  rail: { href: '/how-to/rail-passes', icon: 'train', title: 'Rail passes', note: 'Eurail, JR Pass and more.' },
  hotelPoints: { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Where your points go furthest.' },
  programs: { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Earning, status and best uses.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  cards: { href: '/rewards/cards', icon: 'wallet', title: 'Card guides', note: 'Travel cards compared.' },
  money: { href: '/how-to/money-abroad', icon: 'banknote', title: 'Money abroad', note: 'Cards, cash machines and fees.' },
  countries: { href: '/resources/countries', icon: 'globe', title: 'Plugs by country', note: 'Plug type and driving side, every country.' },
  phones: { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected abroad.' },
} satisfies Record<string, Tool>;


export const THIRD_COMPARES: TravelHowto[] = [
  {
    id: 'seat-width-by-plane',
    group: 'compare',
    title: 'Seat width: which planes and airlines are roomiest',
    blurb: 'Economy seat width depends mostly on the plane and how many seats the airline fits across. Here’s every common jet side by side.',
    cover: { file: 'Qantas_Economy_Cabin_seats.jpg', path: 'd/d1', credit: 'David Lytle, CC BY' },
    keywords: ['seat width', 'wide seats', 'widest seats', 'narrow seats', 'seat too narrow', 'plus size', 'plus-size', 'customer of size', 'roomiest economy', 'how wide are airplane seats', 'most comfortable economy'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'expand', label: 'Widest economy', value: 'A220, about 18.5 in' },
      { icon: 'shrink', label: 'Tightest', value: '10-across 777, 9-across 787' },
      { icon: 'users', label: 'No middle seats', value: 'E175 and CRJ (2-2)' },
      { icon: 'lightbulb', label: 'Tip', value: 'Check the plane before you book' },
    ],
    sections: [
      {
        heading: 'Every common plane, side by side',
        blocks: [
          { kind: 'p', text: 'Airlines quote seat width between the armrests. An inch matters more than it sounds: 17 inches feels tight on a long flight, 18 inches is comfortable for most people.' },
          {
            kind: 'table',
            head: ['Plane', 'Economy layout', 'Seat width (about)'],
            rows: [...PLANE_SPECS].sort((a, b) => parseFloat(b.width) - parseFloat(a.width)).map((p) => [`[${p.name}](/how-to/${p.id})`, p.layout, `${p.width} in`]),
            note: 'Typical figures; airlines fit their own seats. Checked December 2026.',
          },
        ],
      },
      {
        heading: 'What makes the difference',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'expand', title: '9 or 10 across on a 777', text: 'Most airlines now fit 10 seats across (3-4-3) on the 777, about 17 inches each. The few with 9 across give you over an inch more.' },
              { icon: 'plane', title: '787 vs A350', text: 'Both are usually 3-3-3, but the A350’s cabin is wider, so its seats are about 18 inches against the 787’s 17.2.' },
              { icon: 'users', title: 'Pairs and no middles', text: 'The A220 (2-3), 767 (2-3-2) and A330 (2-4-2) have fewer middle seats; regional jets have none.' },
            ],
          },
          { kind: 'tip', title: 'Need more room?', text: 'Extra-legroom seats are no wider. For width, book premium economy (about 19–20 inches) or, on US domestic flights, first class. Some airlines (Southwest, for example) have a policy for customers of size: check it before you fly.' },
        ],
      },
    ],
    tools: [L.planes, L.legroom, L.long],
  },
  checked('airline-meals'),
  checked('family-seating-by-airline'),
  checked('budget-airlines-europe-asia'),
  checked('hotel-programs-compared'),
  checked('no-foreign-fee-cards'),
  checked('adapters-and-power-banks'),
];

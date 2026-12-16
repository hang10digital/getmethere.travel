import { PLANE_SPECS } from './plane-guides';
import { POINT_VALUES } from './points';
import { REWARDS } from './rewards-data';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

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

const HOTEL_IDS = ['marriott', 'hilton', 'hyatt', 'ihg', 'accor', 'wyndham', 'choice'];
const firstSentence = (s: string) => s.split(/(?<=\.)\s/)[0];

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
  {
    id: 'airline-meals',
    group: 'compare',
    title: 'Food and drinks on board by airline',
    blurb: 'What’s free in economy on US airlines, what you can buy, and what to expect on long flights.',
    cover: { file: 'An_Airline_Meal_by_KLM.jpg', path: 'f/fd', credit: 'Miyuki Meinaka, CC BY-SA' },
    keywords: ['airline food', 'plane food', 'free food', 'food on board', 'food on the plane', 'snacks on', 'meal on plane', 'meals on plane', 'free snacks', 'free food on plane', 'in-flight meal', 'inflight meal', 'special meal', 'vegetarian meal', 'gluten free meal', 'free drinks', 'free alcohol', 'bring food on plane'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'utensils', label: 'US domestic economy', value: 'Free snack and soft drink' },
      { icon: 'check', label: 'Most generous', value: 'JetBlue (unlimited snacks)' },
      { icon: 'plane', label: 'Long-haul', value: 'Meals and drinks included' },
      { icon: 'x', label: 'Low-cost airlines', value: 'Everything to buy' },
    ],
    sections: [
      {
        heading: 'US domestic flights, in economy',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Free', 'To buy'],
            rows: [
              ['[American](/airlines/AA)', 'Soft drinks, coffee and a snack', 'Snack boxes and meals on longer flights; alcohol'],
              ['[Delta](/airlines/DL)', 'Soft drinks, coffee and snacks', 'Snack boxes and meals on longer flights; alcohol'],
              ['[United](/airlines/UA)', 'Soft drinks, coffee and a snack', 'Snacks and meals, ordered in the app on many flights; alcohol'],
              ['[Southwest](/airlines/WN)', 'Soft drinks, coffee and a snack', 'Alcohol'],
              ['[Alaska](/airlines/AS)', 'Soft drinks and coffee', 'Snack boxes and meals; alcohol'],
              ['[JetBlue](/airlines/B6)', 'Unlimited brand-name snacks and soft drinks', 'Meals and alcohol'],
              ['[Hawaiian](/airlines/HA)', 'A meal on flights between the mainland and Hawaii', 'Alcohol and extra snacks'],
              ['Frontier, Allegiant', 'Nothing (water on request)', 'Everything'],
            ],
            note: 'Checked December 2026. Menus change, and very short flights may get drinks only.',
          },
        ],
      },
      {
        heading: 'Long-haul and international',
        blocks: [
          { kind: 'p', text: 'On long international flights in economy, the big airlines include one or two meals, soft drinks, and usually beer and wine. Low-cost long-haul airlines (Norse, French bee, Zipair and others) sell meals separately or in a bundle.' },
          { kind: 'tip', title: 'Special meals', text: 'Vegetarian, vegan, gluten-free, kosher, halal and children’s meals can be ordered free in “Manage booking”, usually at least 24–48 hours before the flight. They’re often served first.' },
          { kind: 'note', title: 'Bring your own', text: 'Solid food is fine through US security. Drinks over 3.4 oz (100 ml) aren’t, so bring an empty bottle to fill after security. Some countries won’t let fresh fruit, meat or dairy in: eat it on board.' },
        ],
      },
    ],
    tools: [L.long, L.planes, L.legroom],
  },
  {
    id: 'family-seating-by-airline',
    group: 'compare',
    title: 'Seating families together by airline',
    blurb: 'Which airlines promise to seat kids next to a parent for free, even on the cheapest fares, and what to do if you’re split up.',
    cover: { file: 'Airplane_to_Ljubljana_(5745904109).jpg', path: '8/86', credit: 'Eric Bréchemier, CC BY' },
    keywords: ['sit together', 'seat together', 'seated together', 'family seating', 'seats together', 'kids seat', 'sit with my child', 'sit with my kid', 'split up', 'not sitting together', 'family seats', 'seat next to my child'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'check', label: 'Free promise', value: 'American, Alaska, Frontier, JetBlue, United' },
      { icon: 'users', label: 'Ages covered', value: '13 and under' },
      { icon: 'tag', label: 'Book', value: 'Everyone on one reservation' },
      { icon: 'x', label: 'US law', value: 'No rule yet' },
    ],
    sections: [
      {
        heading: 'Who promises what',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Free seats together for kids?', 'Good to know'],
            rows: [
              ['[American](/airlines/AA)', '**Yes**, 13 and under, all fares', 'Seats open up nearer the day if none are free at booking'],
              ['[Alaska](/airlines/AS)', '**Yes**, 13 and under, all fares', ''],
              ['[United](/airlines/UA)', '**Yes**, 13 and under, all fares', 'The app finds free seats together, even on Basic Economy'],
              ['[JetBlue](/airlines/B6)', '**Yes**, 13 and under, all fares', ''],
              ['[Frontier](/airlines/F9)', '**Yes**, 13 and under', 'Even though seat selection usually costs extra'],
              ['[Delta](/airlines/DL)', 'Tries, but no written promise', 'Pick seats at booking (free on Main and up), or ask at the gate'],
              ['[Southwest](/airlines/WN)', 'Check its family policy', 'Assigned seats since January 2026; families used to board early'],
            ],
            note: 'Based on each airline’s customer service plan, checked December 2026. Under the promises, a child sits next to at least one adult on the same booking.',
          },
          { kind: 'note', title: 'No US rule yet', text: 'The Department of Transportation proposed banning family seating fees in 2024, but it isn’t in force. The airlines above promise it on their own.' },
        ],
      },
      {
        heading: 'How to make sure you sit together',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Book on one reservation', text: 'The promises only work when the child and adult are on the same booking.' },
              { title: 'Pick seats early', text: 'If the airline lets you choose for free, do it when you book. On basic fares, check the app a few days before.' },
              { title: 'Check in early', text: 'Check in as soon as it opens (usually 24 hours before) and look at the seat map.' },
              { title: 'Ask at the gate', text: 'Gate agents can move people before boarding. Don’t leave it until everyone’s on the plane.' },
            ],
          },
          { kind: 'tip', title: 'Car seats', text: 'An FAA-approved car seat goes in a window seat so it doesn’t block anyone’s way out. Not in exit rows or the row in front of or behind them.' },
        ],
      },
    ],
    tools: [L.kids, L.babies, L.seats],
  },
  {
    id: 'budget-airlines-europe-asia',
    group: 'services',
    title: 'Budget airlines in Europe and Asia compared',
    blurb: 'Ryanair, easyJet, Wizz Air, AirAsia, Scoot and more: what the free bag is, the fees that catch people out, and when the train is better.',
    cover: { file: 'Ryanair_B737-800_Cabin.jpg', path: '2/2f', credit: 'Ruthann, CC BY' },
    keywords: ['ryanair', 'easyjet', 'wizz', 'wizz air', 'vueling', 'transavia', 'volotea', 'eurowings', 'airasia', 'air asia', 'scoot', 'jetstar', 'cebu pacific', 'vietjet', 'indigo', 'peach', 'budget airline', 'budget airlines', 'low cost airline', 'low-cost airline', 'cheap flights in europe', 'cheap flights in asia'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Free bag in Europe', value: 'Under-seat bag only' },
      { icon: 'luggage', label: 'Free bag in Asia', value: 'Usually 7 kg carry-on' },
      { icon: 'tag', label: 'Biggest trap', value: 'Bag fees at the gate' },
      { icon: 'pin', label: 'Watch for', value: 'Far-out airports' },
    ],
    sections: [
      {
        heading: 'Europe',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Free with the cheapest fare', 'Watch out for'],
            rows: [
              ['Ryanair', 'One under-seat bag, 40 × 30 × 20 cm', 'Paying at the airport to check in or print a boarding pass; bag fees at the gate'],
              ['easyJet', 'One under-seat bag, 45 × 36 × 20 cm', 'Big cabin bags cost extra unless you have Plus or a better fare'],
              ['Wizz Air', 'One under-seat bag, 40 × 30 × 20 cm', 'Gate bag fees; flights from smaller airports'],
              ['Vueling, Transavia, Volotea, Eurowings', 'An under-seat bag; cabin bag on higher fares', 'Each has its own sizes: measure yours'],
            ],
            note: 'Checked December 2026. Sizes are the maximum; airlines check them at the gate.',
          },
          { kind: 'warn', title: 'The airport may not be the city', text: 'Paris Beauvais is 85 km from Paris, Barcelona Girona about 100 km from Barcelona, and Milan Bergamo about 50 km from Milan. Add the bus or train to the price and the time.' },
        ],
      },
      {
        heading: 'Asia and Australia',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Where', 'Free carry-on'],
            rows: [
              ['AirAsia', 'Southeast Asia, from Kuala Lumpur and Bangkok', '7 kg in total, cabin bag plus a small bag'],
              ['Scoot', 'From Singapore', '10 kg in total on most fares'],
              ['Jetstar', 'Australia, New Zealand, Japan', '7 kg in total'],
              ['Cebu Pacific', 'The Philippines', '7 kg in total'],
              ['VietJet', 'Vietnam and the region', '7 kg in total'],
              ['IndiGo', 'India', '7 kg, one bag'],
              ['Peach, Zipair, Spring Japan', 'Japan', '7 kg in total (Zipair flies long-haul too)'],
            ],
            note: 'Checked December 2026. Many Asian airlines weigh carry-ons at check-in or the gate.',
          },
        ],
      },
      {
        heading: 'How to keep it cheap',
        blocks: [
          { kind: 'checklist', items: ['Add bags when you book: it’s the cheapest time.', 'Check in online and keep the boarding pass on your phone.', 'Use a soft under-seat bag you can squeeze into the sizer.', 'Compare with the train: in Europe it often wins on time door to door for trips under about 4 hours.'] },
        ],
      },
    ],
    tools: [L.sizes, L.rail, L.bags],
  },
  {
    id: 'hotel-programs-compared',
    group: 'services',
    title: 'Hotel loyalty programs compared',
    blurb: 'Marriott, Hilton, Hyatt, IHG, Accor, Wyndham and Choice side by side: what you earn, what a point is worth, and how hard status is.',
    cover: { file: 'Hotel_Lobby_20080327_large.jpg', path: 'd/df', credit: 'WiNG, CC BY' },
    keywords: ['hotel loyalty', 'hotel program', 'hotel programs', 'best hotel program', 'hotel points', 'marriott vs hilton', 'hilton vs marriott', 'hyatt vs marriott', 'which hotel chain', 'hotel status', 'best hotel loyalty program', 'bonvoy vs honors'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'trending', label: 'Best value per point', value: 'Hyatt and Accor' },
      { icon: 'globe', label: 'Most hotels', value: 'Marriott, Hilton, IHG, Wyndham' },
      { icon: 'up', label: 'Easiest status', value: 'Via credit cards' },
      { icon: 'lightbulb', label: 'Tip', value: 'Pick one and stick to it' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Earning', 'A point is worth (about)', 'Top status needs'],
            rows: HOTEL_IDS.map((id) => REWARDS.find((r) => r.id === id))
              .filter((r): r is (typeof REWARDS)[number] => !!r)
              .map((r) => {
                const top = r.tiers?.length ? r.tiers.filter((t) => /night/i.test(t.needs)).slice(-1)[0] ?? r.tiers[r.tiers.length - 1] : null;
                return [`[${r.name}](/rewards/${r.id})`, firstSentence(r.earn[0] ?? ''), POINT_VALUES[r.id] ? `${POINT_VALUES[r.id]}¢` : '–', top ? `${top.name}: ${top.needs}` : '–'];
              }),
            note: 'Point values are our own estimates for good, typical uses (the same ones our calculators use). Checked December 2026.',
          },
        ],
      },
      {
        heading: 'Which one is for you',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'trending', title: 'Hyatt', text: 'Fewer hotels, but points go furthest and top status gives breakfast and suites. Best if Hyatts are where you travel.' },
              { icon: 'globe', title: 'Marriott, Hilton, IHG', text: 'Hotels almost everywhere. Points are worth less each, but stay four, pay three or five-for-four award deals help.' },
              { icon: 'bed', title: 'Wyndham and Choice', text: 'Lots of road-trip and small-town hotels; Wyndham’s set prices can be great value.' },
            ],
          },
          { kind: 'tip', title: 'Status the easy way', text: 'Hotel credit cards hand out mid-tier status (Hilton Gold with several Amex cards, Marriott Gold or Platinum with its premium cards). Earning top status by nights takes 50–80 nights a year.' },
        ],
      },
    ],
    tools: [L.programs, L.hotelPoints, L.status],
  },
  {
    id: 'no-foreign-fee-cards',
    group: 'services',
    title: 'Cards with no foreign transaction fee',
    blurb: 'Which credit and debit cards don’t charge the usual 3% abroad, and how to avoid the other fees that catch travellers.',
    cover: { file: 'Credit_card_terminal_in_Laos.jpg', path: 'b/b2', credit: 'Basile Morin, CC BY-SA' },
    keywords: ['no foreign transaction fee', 'foreign transaction fee', 'foreign transaction fees', 'no foreign fee', 'no fx fee', 'fx fee', 'card abroad', 'use my card abroad', 'card overseas', 'best card for travel abroad', 'debit card abroad', 'atm fees abroad', 'dynamic currency conversion'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'banknote', label: 'Usual fee', value: 'About 3% of every purchase' },
      { icon: 'check', label: 'No fee on all cards', value: 'Capital One, Discover' },
      { icon: 'wallet', label: 'Best for cash', value: 'A no-fee debit card' },
      { icon: 'x', label: 'Always say no to', value: 'Paying in dollars abroad' },
    ],
    sections: [
      {
        heading: 'Credit cards',
        blocks: [
          {
            kind: 'table',
            head: ['Issuer', 'No foreign fee', 'Charges a fee (about 3%)'],
            rows: [
              ['Capital One', '**Every card**, including Venture, Venture X, Quicksilver and Savor', '–'],
              ['Chase', 'Sapphire Preferred, Sapphire Reserve, United, Southwest, Marriott, Hyatt and IHG cards', 'Freedom Unlimited, Freedom Flex'],
              ['American Express', 'Platinum, Gold, Green, and most Delta, Hilton and Marriott cards', 'Blue Cash Everyday and Blue Cash Preferred'],
              ['Citi', 'Strata Premier, Strata Elite, AAdvantage cards', 'Double Cash, Custom Cash'],
              ['Bilt', 'The Bilt card', '–'],
              ['Discover', '**Every card**', '–'],
              ['Wells Fargo', 'Autograph, Autograph Journey', 'Active Cash'],
              ['Bank of America', 'Travel Rewards, Premium Rewards', 'Customized Cash, Unlimited Cash'],
            ],
            note: 'Checked December 2026. Amex and Discover are taken in fewer places abroad, so carry a Visa or Mastercard too.',
          },
        ],
      },
      {
        heading: 'Cash and the other traps',
        blocks: [
          { kind: 'p', text: 'For cash, a debit card with no foreign fee and refunded ATM fees is best: Charles Schwab’s checking account refunds ATM fees worldwide, and Capital One 360 charges no foreign fee. Avoid airport currency exchange desks.' },
          { kind: 'warn', title: 'Say no to paying in dollars', text: 'When a card machine or ATM abroad offers to charge you in US dollars (“dynamic currency conversion”), choose the local currency. Their rate is often 3–8% worse, even on a no-fee card.' },
          { kind: 'tip', title: 'Tell nobody', text: 'Most banks no longer need a travel notice. Do turn on app alerts, and carry two cards in different places.' },
        ],
      },
    ],
    tools: [L.money, L.cards, L.phones],
  },
  {
    id: 'adapters-and-power-banks',
    group: 'services',
    title: 'Plug adapters, chargers and power banks',
    blurb: 'Which adapter you need, whether your hair dryer will work, and the power bank rules for flying.',
    cover: { file: 'Charging_a_smartphone_with_a_USB_power_bank.jpg', path: '5/53', credit: 'Mk2010, CC BY-SA' },
    keywords: ['adapter', 'adapters', 'plug adapter', 'travel adapter', 'power adapter', 'converter', 'voltage', 'power bank', 'power banks', 'bring a power bank', 'power bank on the plane', 'portable charger', 'battery pack', 'hair dryer abroad', 'hair straightener abroad', 'which plug', 'plug type', 'mah', 'lithium battery'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'globe', label: 'Adapter', value: 'One universal with USB-C' },
      { icon: 'check', label: 'Phones and laptops', value: 'Work on any voltage' },
      { icon: 'x', label: 'Hair tools', value: 'Need dual voltage' },
      { icon: 'luggage', label: 'Power banks', value: 'Carry-on only, up to 100 Wh' },
    ],
    sections: [
      {
        heading: 'Plugs and voltage',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'Plug', 'Voltage'],
            rows: [
              ['US, Canada, Mexico, Japan', 'A, B', '100–127 V'],
              ['Most of Europe', 'C, F (France and Belgium: E)', '230 V'],
              ['UK, Ireland, Hong Kong, Singapore, Malaysia', 'G', '230 V'],
              ['Australia, New Zealand, China', 'I (China also A and C)', '220–240 V'],
              ['Italy, Switzerland', 'L or J, and C fits both', '230 V'],
              ['India, South Africa', 'D, M (and C)', '230 V'],
            ],
            note: 'Every country’s plug is on our country pages.',
          },
          { kind: 'p', text: 'An adapter only changes the plug shape. Phone, tablet, laptop and camera chargers say “100–240 V” and work anywhere. Hair dryers, straighteners and some electric toothbrush chargers from the US are 120 V only: they’ll burn out on 230 V unless they say dual voltage. A converter fixes that, but buying a cheap dual-voltage one is easier.' },
        ],
      },
      {
        heading: 'Power banks on planes',
        blocks: [
          {
            kind: 'table',
            head: ['Size', 'Allowed?'],
            rows: [
              ['Up to 100 Wh (about 27,000 mAh)', 'Yes, in your carry-on only'],
              ['100–160 Wh', 'Only with the airline’s approval, two at most'],
              ['Over 160 Wh', 'No'],
            ],
            note: 'FAA and IATA rules. Wh = mAh × 3.7 ÷ 1,000, so a 20,000 mAh pack is about 74 Wh.',
          },
          { kind: 'warn', title: 'Never in checked bags', text: 'Spare lithium batteries and power banks must be in the cabin. Some airlines go further: Southwest asks that power banks stay in view while charging, Emirates doesn’t let you use them on board at all, and China only allows ones with a 3C safety mark on domestic flights.' },
          { kind: 'tip', title: 'What to pack', text: 'One universal adapter with two USB-C ports and a small, high-power (GaN) charger cover most trips. A 10,000 mAh power bank charges a phone about twice.' },
        ],
      },
    ],
    tools: [L.countries, L.phones, L.sizes],
  },
];

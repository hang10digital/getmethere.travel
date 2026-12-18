import type { LineIconName } from '@/components/line-icon';

import { MORE_LEARN } from './rewards-learn-more';
import { LEARN_TOOLS } from './rewards-learn-tools';
import { gmailStatementQuery, STATEMENT_SENDERS, STATEMENT_SUBJECTS } from './statement-senders';

/**
 * How-to guides for points and miles, written by us (December 2026). Plain words, no jargon without an
 * explanation, and built from visual blocks (cards, steps, tables, tips) rather than walls of text, with
 * links into our own tools where they help. No cash prices: they go stale. Facts were checked in
 * December 2026 against program pages and points sites (point.me's award release windows, AwardWallet's
 * fuel surcharge list of July 2026, hotel free-night rules of December 2026).
 *
 * Text in blocks is plain, with **bold** and [label](/path) links.
 */

export type Callout = 'tip' | 'warn' | 'note';

export type LearnBlock =
  | { kind: 'p'; text: string }
  | { kind: Callout; title: string; text: string }
  /** Numbered steps, each a small card. */
  | { kind: 'steps'; items: { title: string; text: string }[] }
  /** Two or three cards side by side, each with an icon. */
  | { kind: 'cards'; items: { icon: LineIconName; title: string; text: string; tag?: string }[] }
  /** A small table; `rows` cells are plain text with **bold**. */
  | { kind: 'table'; head: string[]; rows: string[][]; note?: string; /** Column widths, relative (InfoTable). */ flex?: number[] }
  /** Good uses against poor ones. */
  | { kind: 'compare'; good: { title: string; items: string[] }; poor: { title: string; items: string[] } }
  | { kind: 'checklist'; items: string[] }
  /** Short questions and answers. */
  | { kind: 'faq'; items: { q: string; a: string }[] }
  /** (cash − fees) ÷ points, worked through once. */
  | { kind: 'formula' }
  /** Our cents-a-point values, live from points.ts, as bars. */
  | { kind: 'values' }
  /** Which card points move to which airline and hotel, live from rewards-data.ts. */
  | { kind: 'transfers' }
  /** Our own tools, as link cards. */
  | { kind: 'tools'; items: Tool[] }
  /**
   * A bar chart: one bar per item, or two when items carry `second` (e.g. paid ahead against paid at the
   * airport). `unit` goes before the number ("$"), `suffix` after it (" in").
   */
  | { kind: 'bars'; items: { label: string; value: number; second?: number; href?: string }[]; legend?: [string, string]; unit?: string; suffix?: string; note?: string }
  /** Airline tiles from our airline guides (IATA codes). */
  | { kind: 'airlines'; codes: string[] }
  /** Card guide tiles (card-guides.ts ids): art, fee, today's offer. */
  | { kind: 'card-guides'; ids: string[] }
  /** Every card we cover that gives a free checked bag, with who it covers, live from trip-cards.ts. */
  | { kind: 'free-bag-cards' }
  /** Product picks from gear-picks.ts (GEAR ids), each with a "Check price on Amazon" link and its review. */
  | { kind: 'gear'; ids: string[] }
  /** One of our interactive tools, inside the article. */
  | { kind: 'widget'; id: 'bag-fees' | 'carry-on' | 'basic-fare' | 'pets' | 'lounge-pass' | 'roaming' | 'esim' | 'award-nights' | 'fx-fee' | 'plugs' | 'trusted-pick' | 'card-perks' | 'insurance-cost' | 'status' | 'budget-bag' | 'airport-to-city' | 'jr-pass' | 'rental-tolls' | 'book-direct' | 'sports-gear' | 'access-notice' | 'bump-pay' | 'pregnancy-fly' };

export type Tool = { href: string; icon: LineIconName; title: string; note: string; soon?: boolean };

export type LearnGuide = {
  id: string;
  title: string;
  blurb: string;
  /** A Commons photo for the cover: file name and its hash path ("a/ab"), with the credit to show. */
  cover: { file: string; path: string; credit: string };
  /** At a glance: a few words each. */
  glance: { icon: LineIconName; label: string; value: string }[];
  sections: { heading: string; blocks: LearnBlock[] }[];
  /** Tools to try, shown as cards at the end. */
  tools: Tool[];
  updated: string;
  /** Points how-tos only: which section of Rewards → How-tos it sits in. */
  section?: LearnSection;
  /** Pages the facts were checked against (read the day they were written), shown at the end and in Admin → Data health. */
  sources?: { label: string; url: string }[];
  /** When the sources were read (ISO date). */
  checked?: string;
  /** Travel how-tos: the day every source was read (ISO date), when `checked` holds the month shown on the page. */
  read?: string;
};

export type LearnSection = 'start' | 'earn' | 'transfer' | 'book' | 'status' | 'hotel' | 'keep';

/** Rewards → How-tos, in reading order: a headline and one short line each (Mark, 2026-12-17: like Resources → How-tos). */
export const LEARN_SECTIONS: { id: LearnSection; title: string; note: string }[] = [
  { id: 'start', title: 'Getting started', note: 'The kinds of points, the words people use, and what points are worth.' },
  { id: 'earn', title: 'Earning more', note: 'Card offers, everyday spending and the rules banks set.' },
  { id: 'transfer', title: 'Moving card points', note: 'Transfer partners, bonuses, and moving points without mistakes.' },
  { id: 'book', title: 'Booking awards', note: 'Finding seats, booking partners, fees, and changing plans.' },
  { id: 'status', title: 'Status, upgrades and lounges', note: 'Elite tiers, how upgrades clear, lounges and lifetime status.' },
  { id: 'hotel', title: 'Hotel points', note: 'Free nights, certificates and how award prices are set.' },
  { id: 'keep', title: 'Keeping your points safe', note: 'Expiry, closing cards, account security and common mistakes.' },
];

const T = LEARN_TOOLS;

const FIRST_LEARN: LearnGuide[] = [
  {
    id: 'basics',
    title: 'Points and miles, the basics',
    blurb: 'Three kinds of points, and why the card ones matter most.',
    cover: { file: 'Oben_Wolken_Unten_Wolken_(237602213).jpeg', path: 'b/bf', credit: 'Falk Wussow, CC BY-SA' },
    glance: [
      { icon: 'wallet', label: 'Start with', value: 'One card program' },
      { icon: 'plane', label: 'Best value', value: 'Long flights, business class' },
      { icon: 'x', label: 'Poor value', value: 'Gift cards, shopping' },
      { icon: 'clock', label: 'Time to learn', value: 'An evening' },
    ],
    sections: [
      {
        heading: 'Three kinds of points',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'plane', title: 'Airline miles', tag: 'Locked in', text: 'United MileagePlus, Flying Blue and the like. They book flights on that airline and its partners.' },
              { icon: 'bed', title: 'Hotel points', tag: 'Locked in', text: 'World of Hyatt, Marriott Bonvoy and others. They book free nights in that group’s hotels.' },
              { icon: 'wallet', title: 'Card points', tag: 'Flexible', text: 'Chase, Amex, Capital One, Citi and Bilt. They move to many airlines and hotels when you need them.' },
            ],
          },
          {
            kind: 'tip',
            title: 'Collect card points first',
            text: 'Card points don’t commit you to anything until you move them, so you can wait for the right trip and pick the program that prices it best.',
          },
        ],
      },
      {
        heading: 'How people earn',
        blocks: [
          {
            kind: 'table',
            head: ['Way to earn', 'How much', 'Good to know'],
            rows: [
              ['**Card spending**', 'The most, for most people', 'Bonus categories like dining and travel earn more.'],
              ['**Card welcome offers**', 'A big jump, once', 'Usually after a set spend in the first months.'],
              ['**Flying**', 'Some', 'Cheap fares earn little; many airlines earn by what you pay.'],
              ['**Hotel stays**', 'Some', 'Status adds a bonus on top.'],
              ['**Shopping and dining portals**', 'A little', 'Easy extras on things you’d buy anyway.'],
            ],
          },
          { kind: 'p', text: 'If you fly a few times a year, everyday card spending will likely earn more than the flights themselves.' },
        ],
      },
      {
        heading: 'Where points go furthest',
        blocks: [
          {
            kind: 'compare',
            good: {
              title: 'Good uses',
              items: ['Business class on long flights', 'Hotels in expensive cities or busy weeks', 'Flights that cost a lot in cash, like holidays or last-minute trips', 'Moving card points to a partner for a specific award'],
            },
            poor: {
              title: 'Poor uses',
              items: ['Gift cards and merchandise', 'Paying at checkout with online shops', 'Most cash-back options', 'Cheap economy flights you could buy easily'],
            },
          },
          { kind: 'p', text: 'Not sure? Our [Is it worth it? tool](/rewards/tools/award-value) shows what an award gets you for each point, against what that program’s points are usually worth.' },
        ],
      },
      {
        heading: 'Your first five steps',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Pick one card program', text: 'Choose the bank points that fit the cards you have or want. Our [program guides](/rewards) compare them.' },
              { title: 'Join the free programs you use', text: 'Sign up for the airline and hotel programs you actually fly and stay with. It costs nothing.' },
              { title: 'Add it all to your wallet', text: 'Put your cards, programs and status in [your wallet](/settings/wallet) so we can show what you can use on each trip.' },
              { title: 'Pick a dream trip', text: 'Look at [points deals](/flights/points) to see what a trip you’d love costs in points.' },
              { title: 'Check before you book', text: 'Compare the award with the cash price. If the points are worth less than usual, pay cash.' },
            ],
          },
        ],
      },
      {
        heading: 'Words you’ll see',
        blocks: [
          {
            kind: 'table',
            head: ['Word', 'What it means'],
            rows: [
              ['**Award**', 'A flight or hotel night booked with points.'],
              ['**Transfer partner**', 'An airline or hotel your card points can move to.'],
              ['**Saver award**', 'The cheapest award price, with limited seats.'],
              ['**Fuel surcharge**', 'Extra cash some programs add to an award, on top of taxes.'],
              ['**Status**', 'An elite tier with perks, earned by flying, staying or spending.'],
              ['**Alliance**', 'A group of airlines (oneworld, Star Alliance, SkyTeam) that share awards and perks.'],
              ['**Cents per point**', 'What a point got you: cash price saved, divided by points used.'],
            ],
          },
        ],
      },
    ],
    tools: [T.programs, T.wallet, T.deals],
    updated: 'December 2026',
  },
  {
    id: 'transfers',
    title: 'How transfer partners work',
    blurb: 'Moving card points to airlines and hotels, and the rules to know first.',
    cover: { file: 'Credit-cards.jpg', path: '4/4f', credit: 'Lotus Head, CC BY-SA' },
    glance: [
      { icon: 'copy', label: 'Usual rate', value: '1:1' },
      { icon: 'clock', label: 'Arrives', value: 'Minutes to days' },
      { icon: 'lock', label: 'Undo', value: 'Never' },
      { icon: 'up', label: 'Bonuses', value: 'A few times a year' },
    ],
    sections: [
      {
        heading: 'How a transfer works',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Find the award first', text: 'Search the airline or hotel program and find the exact seat or room, before you move a single point.' },
              { title: 'Link your accounts', text: 'Add your airline or hotel number in the bank’s site. The name on both accounts must match.' },
              { title: 'Move exactly what you need', text: 'Most banks move points in blocks of 1,000. Round up to the next block and no further.' },
              { title: 'Book straight away', text: 'Award seats can disappear while points are on their way, so book as soon as they land.' },
            ],
          },
          { kind: 'p', text: 'Most partners take points at **1:1**, so 50,000 card points become 50,000 miles. A few use other rates, like 2:1.5 or 5:4, which our [transfer calculator](/rewards/tools/transfers) works out for you.' },
        ],
      },
      {
        heading: 'Who moves where',
        blocks: [
          { kind: 'p', text: 'The big partners for each card program, and the rate. Tap a program for its guide.' },
          { kind: 'transfers' },
        ],
      },
      {
        heading: 'Rules to know first',
        blocks: [
          { kind: 'warn', title: 'Transfers can’t be undone', text: 'Once points reach an airline or hotel, they stay there. If the seat goes, you’re left holding miles you may not need.' },
          { kind: 'tip', title: 'Wait for a bonus if you can', text: 'Banks run transfer bonuses, often 20% to 40%, a few times a year. If your trip isn’t urgent, a bonus is free points.' },
          {
            kind: 'note',
            title: 'The same seat, different prices',
            text: 'A seat on a United flight can be booked with United miles, Air Canada Aeroplan points or Avianca LifeMiles, often for different amounts. Compare before you move anything.',
          },
          { kind: 'note', title: 'Not every transfer is instant', text: 'Most airline transfers land within minutes, but some take a day or two, and a few hotel transfers longer. Check the bank’s page if timing matters.' },
        ],
      },
      {
        heading: 'Hotel points to airlines',
        blocks: [
          {
            kind: 'p',
            text: 'Hotel programs let you move points to airlines too, but usually at a poor rate: three hotel points or more for each mile. It can top up an account for one award, but it’s rarely the best use of hotel points.',
          },
        ],
      },
    ],
    tools: [T.transfer, T.programs, T.wallet],
    updated: 'December 2026',
  },
  {
    id: 'award-seats',
    title: 'Finding award seats',
    blurb: 'Where to look, when to book, and how to stay flexible.',
    cover: { file: 'Departure_board_at_Geneva_Airport.jpg', path: 'c/cf', credit: 'Tiia Monto, CC BY-SA' },
    glance: [
      { icon: 'calendar', label: 'Seats open', value: '11–12 months out' },
      { icon: 'clock', label: 'Second chance', value: 'Last 2 weeks' },
      { icon: 'search', label: 'Best trick', value: 'Flexible dates' },
      { icon: 'info', label: 'Watch for', value: 'Fuel surcharges' },
    ],
    sections: [
      {
        heading: 'Why seats are hard to find',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'lock', title: 'Airlines choose', text: 'Each flight sells only a few seats for points, and the airline decides how many.' },
              { icon: 'users', title: 'Partners see fewer', text: 'Seats offered to partner programs are often fewer than the airline’s own members see.' },
              { icon: 'up', title: 'Business goes first', text: 'Premium cabins on popular routes are snapped up when the calendar opens.' },
            ],
          },
        ],
      },
      {
        heading: 'When seats open',
        blocks: [
          { kind: 'p', text: 'Each program shows award seats a set number of days before the flight. On popular routes, be ready the morning they open.' },
          {
            kind: 'table',
            head: ['Program', 'Opens', 'About'],
            rows: [
              ['[American AAdvantage](/rewards/american)', '331 days', '11 months'],
              ['[Atmos Rewards (Alaska)](/rewards/alaska)', '331 days', '11 months'],
              ['[Delta SkyMiles](/rewards/delta)', '331 days', '11 months'],
              ['[United MileagePlus](/rewards/united)', '337 days', '11 months'],
              ['[Air Canada Aeroplan](/rewards/aeroplan)', '353 days', 'Nearly a year'],
              ['[British Airways Club](/rewards/british-airways)', '354 days', 'Nearly a year'],
              ['[Air France-KLM Flying Blue](/rewards/flying-blue)', '359 days', 'Nearly a year'],
              ['[Virgin Atlantic Flying Club](/rewards/virgin-atlantic)', '360 days', 'Nearly a year'],
            ],
            note: 'Days before departure, as counted by point.me. Programs change these now and then.',
          },
          {
            kind: 'tip',
            title: 'Missed it? Look again late',
            text: 'Airlines often release unsold seats as awards in the last two weeks before the flight. If your dates are flexible, a last-minute award can be easier than one booked months out.',
          },
        ],
      },
      {
        heading: 'Search like a pro',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Search a range of dates', text: 'A day either side often turns up seats a fixed-date search misses. Most award calendars show a month at a time.' },
              { title: 'Search the miles you’ll use', text: 'Look in the program whose points you’ll spend, not just the airline you’ll fly. Partners see different seats.' },
              { title: 'Try connections and nearby airports', text: 'A stop at a hub, or flying from the next city, can open up seats that a nonstop search won’t.' },
              { title: 'Book one way at a time', text: 'Most programs price awards one way, so you can fly out on one airline and home on another.' },
              { title: 'Let a search tool watch for you', text: 'Award search sites like seats.aero, point.me and Roame search many programs at once and can alert you when seats open.' },
            ],
          },
        ],
      },
      {
        heading: 'Watch the fees',
        blocks: [
          { kind: 'p', text: 'Every award has taxes. Some programs also add **fuel surcharges**, which can make a “free” flight cost a lot of cash.' },
          {
            kind: 'table',
            head: ['Program', 'Fuel surcharges'],
            rows: [
              ['United MileagePlus', '**None**, on United or partners'],
              ['Air Canada Aeroplan', '**None**, small partner booking fee'],
              ['Avianca LifeMiles', '**None**, small partner booking fee'],
              ['American AAdvantage', 'On British Airways, some on Iberia'],
              ['British Airways Club', 'On BA flights; none on American or Alaska'],
              ['Delta SkyMiles', 'Some routes from Europe, some partners'],
              ['Flying Blue', 'On most flights, not on Delta'],
              ['Virgin Atlantic Flying Club', 'On Virgin and many partners'],
            ],
            note: 'From AwardWallet’s surcharge list, July 2026. Check the total before you book.',
          },
          { kind: 'warn', title: 'Check the cash part before moving points', text: 'Look at the total, points and cash together, at the booking screen. If the cash is high, try another program that books the same seat.' },
        ],
      },
      {
        heading: 'Before you book',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'The seat shows in the program you’ll pay with',
              'You’ve checked the cash part, not just the points',
              'Each point is worth at least our usual value ([check it](/rewards/tools/point-values))',
              'You’ll move exactly the points you need, then book straight away',
              'The flight goes into your trip, so everyone sees it',
            ],
          },
        ],
      },
    ],
    tools: [T.deals, T.search, T.worth, T.alerts],
    updated: 'December 2026',
  },
  {
    id: 'worth',
    title: 'What points are worth',
    blurb: 'Cents per point, and when to pay cash instead.',
    cover: { file: 'Bamboo_Airways_Business_Class_cabin_on_a_Boeing_787-9.jpg', path: '3/3e', credit: 'A320neoceo, CC0' },
    glance: [
      { icon: 'sliders', label: 'The sum', value: '(Cash − fees) ÷ points' },
      { icon: 'wallet', label: 'Card points', value: 'About 1.5¢ used well' },
      { icon: 'x', label: 'Pay cash when', value: 'Below our value' },
    ],
    sections: [
      {
        heading: 'Cents per point',
        blocks: [
          { kind: 'p', text: 'Take the cash price, less any taxes and fees you still pay on the award, and divide by the points. That’s what each point got you.' },
          { kind: 'formula' },
          { kind: 'p', text: 'Compare that with what the program’s points usually get. If it’s lower, pay cash and save the points for a better trip.' },
        ],
      },
      {
        heading: 'Our values',
        blocks: [
          { kind: 'p', text: 'Our own cautious value for each program: what a point usually gets when it’s used well. A guide, not a promise.' },
          { kind: 'values' },
        ],
      },
      {
        heading: 'Two ways awards are priced',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                icon: 'calendar',
                title: 'Award charts',
                tag: 'Big swings',
                text: 'A set price by distance or region, whatever the cash fare. Aeroplan and American’s partner awards, and Hyatt hotels, work this way. Great when cash is dear.',
              },
              {
                icon: 'sliders',
                title: 'Priced by the fare',
                tag: 'Steady',
                text: 'The award follows the cash price. Southwest, JetBlue and Delta work this way, so a point is worth about the same on any flight.',
              },
            ],
          },
        ],
      },
      {
        heading: 'When to pay cash',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Use points when', items: ['The cash fare is high: holidays, last minute, business class', 'You get more than our value per point', 'You’d rather keep cash for the trip itself'] },
            poor: { title: 'Pay cash when', items: ['The fare is cheap and the award costs a lot of points', 'High fuel surcharges eat the saving', 'You need the miles and status credits a paid fare earns'] },
          },
          { kind: 'note', title: 'Awards don’t earn', text: 'A paid ticket earns miles and status credits; an award usually doesn’t. On a cheap fare, that can tip the sum toward cash.' },
        ],
      },
    ],
    tools: [T.worth, T.programs, T.deals],
    updated: 'December 2026',
  },
  {
    id: 'status',
    title: 'Status, and whether to chase it',
    blurb: 'What elite status brings, and when it pays to go for it.',
    cover: { file: 'SAA_O.R._Tambo_Airport_Lounge_03.jpg', path: 'd/df', credit: 'TapticInfo, CC BY-SA' },
    glance: [
      { icon: 'wallet', label: 'Easiest route', value: 'Through a card' },
      { icon: 'globe', label: 'Alliance perks', value: 'Lounges worldwide' },
      { icon: 'check', label: 'Golden rule', value: 'One airline, one hotel' },
    ],
    sections: [
      {
        heading: 'What status brings',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'plane', title: 'Airline status', text: 'Free checked bags, better seats, early boarding and upgrades. Higher up, lounges and priority on waitlists.' },
              { icon: 'bed', title: 'Hotel status', text: 'Bonus points and later checkout. Higher up, room upgrades, lounge or breakfast, and suites at the very top.' },
            ],
          },
        ],
      },
      {
        heading: 'Alliance status',
        blocks: [
          { kind: 'p', text: 'Status with one airline carries across its alliance, so a tier earned at home opens doors abroad.' },
          {
            kind: 'table',
            head: ['Alliance', 'Middle tier', 'Top tier', 'Lounges at the top'],
            rows: [
              ['**oneworld**', 'Sapphire', 'Emerald', 'First and business lounges'],
              ['**Star Alliance**', 'Silver', 'Gold', 'Business lounges on international trips'],
              ['**SkyTeam**', 'Elite', 'Elite Plus', 'Lounges on international trips'],
            ],
            note: 'oneworld also has Ruby, its first tier. Members include American, Alaska and British Airways (oneworld); United and Air Canada (Star Alliance); Delta, Air France and KLM (SkyTeam).',
          },
        ],
      },
      {
        heading: 'Ways to earn it',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'plane', title: 'Fly and stay with one brand', tag: 'Classic', text: 'Put every trip with one airline and one hotel group. Spread out, you earn points but rarely status.' },
              { icon: 'wallet', title: 'Spend on its card', tag: 'Most common', text: 'Many airline and hotel cards now count spending toward status.' },
              { icon: 'check', title: 'Get it with a card', tag: 'Quickest', text: 'Some premium cards give hotel status outright, like Hilton Gold or Marriott Gold.' },
              { icon: 'copy', title: 'Match it', tag: 'Ask', text: 'Some programs match status you hold elsewhere, sometimes for a trial period.' },
            ],
          },
        ],
      },
      {
        heading: 'Is it worth chasing?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Worth it if', items: ['You travel often, mostly with one airline or hotel', 'You live near that airline’s hub', 'Bags, seats and lounges matter to you'] },
            poor: { title: 'Skip it if', items: ['You take a few trips a year', 'You always buy the cheapest fare, on any airline', 'You’d fly extra trips just to qualify'] },
          },
          { kind: 'tip', title: 'Count what you already have', text: 'Add your status to [your wallet](/settings/wallet) and our [status calculator](/rewards/tools/status) shows how far you are from the next tier.' },
        ],
      },
    ],
    tools: [T.status, T.lounges, T.wallet],
    updated: 'December 2026',
  },
  {
    id: 'hotel-points',
    title: 'Getting more from hotel points',
    blurb: 'How hotel awards are priced, free nights on longer stays, and where points go furthest.',
    cover: { file: 'Hotel_Room_Bed_(40144499253).jpg', path: '2/25', credit: 'Tony Webster, CC BY' },
    glance: [
      { icon: 'calendar', label: 'Fixed chart', value: 'Hyatt' },
      { icon: 'moon', label: 'Free nights', value: 'Hilton, Marriott, IHG' },
      { icon: 'up', label: 'Best value', value: 'Pricey cities, busy dates' },
    ],
    sections: [
      {
        heading: 'How hotel awards are priced',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'calendar', title: 'A published chart', tag: 'Hyatt', text: 'Each hotel sits in a category, and since May 2026 each category has five price levels, from Lowest to Top. Busy dates can’t cost more than the chart’s top level. See [Hyatt’s award levels](/rewards/learn/hyatt-award-levels).' },
              { icon: 'sliders', title: 'Priced by demand', tag: 'Marriott, Hilton, IHG', text: 'The points follow the cash rate, so a busy weekend costs more points. Value is steadier but rarely spectacular.' },
              { icon: 'wallet', title: 'A set cash value', tag: 'Accor', text: 'Points come off the bill like cash, so they’re worth the same anywhere in the group.' },
            ],
          },
        ],
      },
      {
        heading: 'Free nights on longer stays',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'The deal', 'Who gets it'],
            rows: [
              ['[Hilton Honors](/rewards/hilton)', 'Every 5th night free', 'Members with status, Silver and up'],
              ['[Marriott Bonvoy](/rewards/marriott)', 'Book 5 nights, pay points for 4', 'All members'],
              ['[IHG One Rewards](/rewards/ihg)', '4th night free', 'IHG credit card holders'],
              ['[World of Hyatt](/rewards/hyatt)', 'None', '–'],
            ],
            note: 'On standard award nights booked all on points, in one booking. Checked December 2026.',
          },
          { kind: 'tip', title: 'Book in blocks', text: 'Staying a week? Book five or four nights to get the free one, then pay cash or points for the rest.' },
        ],
      },
      {
        heading: 'Where hotel points go furthest',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Good uses', items: ['Expensive cities and resort areas', 'Busy dates, on a chart that doesn’t rise with demand', 'Longer stays with a free night', 'Hotels with high resort fees that awards waive (Hilton, Hyatt)'] },
            poor: { title: 'Poor uses', items: ['Cheap roadside hotels', 'Moving hotel points to airlines', 'Shopping or gift cards'] },
          },
        ],
      },
      {
        heading: 'Free night certificates',
        blocks: [
          {
            kind: 'p',
            text: 'Many hotel credit cards give a free night each year. They’re easy to forget: note the expiry date, and use them for a pricey night rather than a cheap one.',
          },
          { kind: 'note', title: 'Topping up', text: 'Marriott lets you add points to some certificates to reach a pricier hotel. Hilton’s are good at almost any of its hotels.' },
          { kind: 'p', text: 'Card points can move to hotels too: Chase points to Hyatt is one of the best transfers there is. See [how transfers work](/rewards/learn/transfers).' },
        ],
      },
    ],
    tools: [T.hotelPoints, T.worth, T.wallet],
    updated: 'December 2026',
    sources: [
      { label: 'The Points Party: free 4th or 5th night on points (Dec 2026)', url: 'https://thepointsparty.com/articles/hotel-free-fourth-fifth-night-on-points' },
      { label: 'AwardWallet: Hyatt’s new award charts (Feb 2026)', url: 'https://awardwallet.com/news/world-of-hyatt/new-award-charts/' },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'statement-emails',
    title: 'Keep your Wallet balances up to date by email',
    blurb: 'Set up a mail filter once, and your points, miles and status update whenever a statement arrives.',
    cover: { file: 'Airmail_envelopes.jpg', path: 'f/fa', credit: 'SarKaLay, CC0' },
    glance: [
      { icon: 'clock', label: 'Set-up', value: 'About 5 minutes, once' },
      { icon: 'wallet', label: 'Updates', value: 'Balance, status, expiry' },
      { icon: 'lock', label: 'Kept', value: 'Never the email itself' },
      { icon: 'up', label: 'Plan', value: 'Explorer and up' },
    ],
    sections: [
      {
        heading: 'How it works',
        blocks: [
          {
            kind: 'p',
            text: 'Airlines, hotels and card programs email you a statement every month or so with your balance. Your [Wallet](/settings/wallet) has its own private address. Tell your email to pass those statements on to it, and we read the numbers and update your Wallet. No passwords, and no logging in to your accounts.',
          },
          {
            kind: 'cards',
            items: [
              { icon: 'check', title: 'What we read', text: 'The program, your balance, your status tier and when your points expire. That’s all.' },
              { icon: 'lock', title: 'What we keep', text: 'Only those numbers, in your private Wallet. The email is read once and not stored, and we never save member numbers from it.' },
              { icon: 'sliders', title: 'What it costs', text: 'A statement uses a few Travel credits. Mail with no balance in it is skipped for free. If you run out, we still read a few more and take them from your next credits.' },
            ],
          },
          { kind: 'note', title: 'Explorer and up', text: 'Typing balances into your Wallet is free on every plan. Balances that update from email come with [Explorer and Jetsetter](/pricing).' },
        ],
      },
      {
        heading: 'Gmail',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Copy your Wallet address', text: 'Open your [Wallet](/settings/wallet) and copy the address under **Update balances by email**. It starts with **points-**.' },
              { title: 'Add it as a forwarding address', text: 'In Gmail on a computer, open **Settings** (the gear), then **See all settings**, then **Forwarding and POP/IMAP**. Click **Add a forwarding address** and paste it.' },
              { title: 'Confirm it', text: 'Gmail sends a confirmation code to the new address. Within a minute it shows on your Wallet page. Type it into Gmail and click **Verify**. Leave **Disable forwarding** ticked: the filter does the forwarding, not your whole inbox.' },
              { title: 'Make the filter', text: 'Copy the **Gmail filter** from your Wallet and paste it into Gmail’s search bar. It finds mail from your programs with a statement word in the subject, like “statement” or “account summary”. Check the results are statements, then click the filter button at the end of the search bar, click **Create filter**, tick **Forward it to**, pick your Wallet address and click **Create filter** again.' },
            ],
          },
          { kind: 'tip', title: 'Statements only', text: 'The subject words keep ads, bookings and offers in your inbox. If one slips through anyway, we see there’s no balance in it and skip it without using credits.' },
        ],
      },
      {
        heading: 'Outlook',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Open rules', text: 'In Outlook.com or the new Outlook, open **Settings**, then **Mail**, then **Rules**, and click **Add new rule**.' },
              { title: 'Pick the senders', text: 'Name it “Points statements”. Add the condition **Sender address includes** with your programs’ domains, like **united.com** and **email-marriott.com**.' },
              { title: 'Only statements', text: 'Add a second condition, **Subject includes**, with the words **statement**, **account summary** and **account update**. Both conditions have to match, so ads stay put.' },
              { title: 'Redirect it', text: 'For the action, pick **Redirect to** and paste your Wallet address. Redirect keeps the program as the sender, which is how we know the email is real. Click **Save**.' },
            ],
          },
          { kind: 'warn', title: 'Work email', text: 'Many companies block forwarding mail outside the company. If yours does, use a personal email for your loyalty accounts.' },
        ],
      },
      {
        heading: 'Apple Mail and iCloud',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Use iCloud.com', text: 'Rules made on iCloud.com run in iCloud, so they work even when your Mac and iPhone are off. Sign in at iCloud.com and open **Mail**.' },
              { title: 'Add a rule', text: 'Click the gear, then **Rules**, then **Add a Rule**. Pick **is from** and type the exact address a past statement came from (open one and look at the sender). Programs send statements from their own address, so ads from the same company aren’t caught.' },
              { title: 'Forward it', text: 'Pick **Forward to**, paste your Wallet address and click **Done**. Make one rule for each program.' },
            ],
          },
          { kind: 'note', title: 'Mail on a Mac', text: 'Rules in the Mail app on a Mac only run while Mail is open. If you use one, pick **Redirect Message** so the program stays the sender.' },
        ],
      },
      {
        heading: 'Who the statements come from',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Emails come from'],
            rows: STATEMENT_SENDERS.map((s) => [s.name, s.domains.join(', ')]),
            note: 'Mail from these domains or their subdomains (like news.united.com). Checked December 2026. If a program you use isn’t here, or a statement didn’t update your Wallet, [tell us](/support/contact).',
          },
          { kind: 'p', text: `Statement subject words we filter on: ${STATEMENT_SUBJECTS.join(', ')}. A Gmail filter for every program at once: ${gmailStatementQuery()}` },
          { kind: 'warn', title: 'Bank statements', text: 'Chase, Amex, Capital One and Citi often leave the points balance out of their emails. When an email shows it, we update your Wallet. When it doesn’t, nothing changes.' },
        ],
      },
      {
        heading: 'Without a filter',
        blocks: [
          {
            kind: 'p',
            text: 'You can also forward one statement by hand, from the email you sign in with, to your Wallet address or to the same plans@ address you send bookings to. We spot that it’s a statement and update your Wallet instead of a trip.',
          },
          { kind: 'checklist', items: ['The Wallet shows “Updated from email” and the statement’s date under each balance it changed', 'Typing a new balance yourself always wins until the next statement', 'An older statement never replaces a newer one', 'Get a new Wallet address any time; the old one stops working'] },
        ],
      },
    ],
    tools: [T.wallet, T.programs, T.worth],
    updated: 'December 2026',
  },
  {
    id: 'status-match',
    title: 'Status matches and challenges',
    blurb: 'Turn the status you already have into status somewhere else, often for free.',
    cover: { file: 'Cathay_Pacific_check-in_counters_at_Hong_Kong_Station_(20190129132336).jpg', path: '9/93', credit: 'N509FZ, CC BY-SA' },
    glance: [
      { icon: 'copy', label: 'Match', value: 'Status for status' },
      { icon: 'clock', label: 'Challenge', value: 'Fly or stay to keep it' },
      { icon: 'check', label: 'Often', value: 'Once per person, ever' },
      { icon: 'calendar', label: 'Best timing', value: 'Before a busy stretch' },
    ],
    sections: [
      {
        heading: 'Match or challenge?',
        blocks: [
          { kind: 'p', text: 'Airlines and hotels want frequent travellers from their rivals. So many of them will look at the status you hold somewhere else and give you a similar tier. It comes in two kinds.' },
          {
            kind: 'cards',
            items: [
              { icon: 'copy', title: 'Status match', tag: 'Straight swap', text: 'Send proof of your current status and get a similar tier right away, usually until the end of the program’s year.' },
              { icon: 'clock', title: 'Status challenge', tag: 'Earn it fast', text: 'Get the tier for a trial period, often 90 days. Keep it by flying or staying a set amount in that time, well under the normal target.' },
            ],
          },
          { kind: 'note', title: 'Some cost money', text: 'Most US programs match for free. Some airlines abroad charge a fee that depends on the tier. Work out what the perks are worth to you before you pay.' },
        ],
      },
      {
        heading: 'Who offers them',
        blocks: [
          { kind: 'p', text: 'Offers come and go, and many are never advertised: you ask, and the program decides. In December 2026, these were open:' },
          {
            kind: 'table',
            head: ['Kind', 'Programs with an open offer'],
            rows: [
              ['**US airlines**', 'American AAdvantage, Alaska Atmos Rewards, Delta SkyMiles (match or challenge, to 31 December 2026), JetBlue TrueBlue, United MileagePlus'],
              ['**Airlines abroad**', 'Virgin Atlantic Flying Club, TAP Air Portugal; Air France KLM and Etihad for a fee'],
              ['**Hotels**', 'Hilton Honors (match or challenge), Choice Privileges, Best Western Rewards, Sonesta'],
              ['**Car rental**', 'Hertz, Avis, National and Enterprise'],
            ],
            note: 'Checked December 2026 on the programs’ pages and status match trackers. Rules change often, so read the offer page before you apply.',
          },
        ],
      },
      {
        heading: 'How to apply',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Find the offer page', text: 'Search the program’s name and “status match”. Most have a form; some want an email or a call.' },
              { title: 'Get your proof', text: 'A screenshot of your account showing your name, member number, tier and expiry date. Hilton wants proof from the last 24 months; many want a recent statement too.' },
              { title: 'Send it, then wait', text: 'Answers take from a day to a few weeks. Your new tier shows in the app when it’s done.' },
              { title: 'If it’s a challenge, track it', text: 'Note the end date and how much you still need. Our [status calculator](/rewards/tools/status) helps.' },
            ],
          },
        ],
      },
      {
        heading: 'Get the timing right',
        blocks: [
          { kind: 'warn', title: 'Usually once in a lifetime', text: 'Most programs give one match per person, ever. Choice limits it to one match for life, and Virgin Atlantic turns away anyone matched in the last five years. Don’t spend it on a quiet month.' },
          {
            kind: 'checklist',
            items: [
              'Apply just before a stretch of trips with that airline or hotel, not just after',
              'Matches made late in the year may only run to the end of the next one, so read the end date',
              'A challenge started before a big trip can be done in one go',
              'Hotel status from a card counts as proof for many hotel matches',
              'Your status at home stays as it is: matching doesn’t take anything away',
            ],
          },
          { kind: 'tip', title: 'Hotel status from a card', text: 'Some cards give hotel status outright, like Hilton Gold or Marriott Gold. That status can then be matched elsewhere. See [card guides](/rewards/cards).' },
        ],
      },
    ],
    tools: [T.status, T.wallet, T.programs],
    updated: 'December 2026',
  },
  {
    id: 'alliances',
    title: 'Airline alliances, explained',
    blurb: 'Why United miles can fly you on Lufthansa, and how to use that.',
    cover: { file: 'Air_Canada_A330_Star_Alliance_Livery_Landing_At_YYZ.jpg', path: '8/8f', credit: 'Eileen dover019, CC0' },
    glance: [
      { icon: 'globe', label: 'Alliances', value: 'Star, oneworld, SkyTeam' },
      { icon: 'plane', label: 'Biggest', value: 'Star Alliance' },
      { icon: 'copy', label: 'Key idea', value: 'Earn on one, fly another' },
      { icon: 'users', label: 'Not in one', value: 'Emirates, JetBlue, Southwest' },
    ],
    sections: [
      {
        heading: 'What an alliance does',
        blocks: [
          { kind: 'p', text: 'An alliance is a group of airlines that agree to work together. For you, that means three things: you can **earn** miles in one airline’s program when you fly another, you can **spend** those miles on any member, and your **status** comes with you across the group.' },
          {
            kind: 'cards',
            items: [
              { icon: 'plus', title: 'Earn anywhere', text: 'Fly Lufthansa and put your United number on the booking. The miles land in United.' },
              { icon: 'wallet', title: 'Spend anywhere', text: 'Book an ANA or Swiss flight with United or Air Canada miles, often for fewer miles than ANA itself would charge.' },
              { icon: 'up', title: 'Status travels', text: 'Gold with one member means lounges and priority with all of them on international trips.' },
            ],
          },
        ],
      },
      {
        heading: 'The three alliances',
        blocks: [
          {
            kind: 'table',
            head: ['Alliance', 'US members', 'Some others', 'Good US programs to book with'],
            rows: [
              ['**Star Alliance**', 'United', 'Air Canada, Lufthansa, Swiss, Austrian, ANA, Singapore, Turkish, EVA, Avianca, Copa, TAP, Air New Zealand, ITA', 'United MileagePlus, Air Canada Aeroplan, Avianca LifeMiles'],
              ['**oneworld**', 'American, Alaska, Hawaiian', 'British Airways, Iberia, Qatar, Cathay Pacific, JAL, Qantas, Finnair, Royal Jordanian, Malaysia', 'AAdvantage, Atmos Rewards, British Airways Club, Qatar Privilege Club'],
              ['**SkyTeam**', 'Delta', 'Air France, KLM, Virgin Atlantic, Korean Air, Aeromexico, SAS, Saudia, Vietnam', 'Flying Blue, Virgin Atlantic Flying Club, Delta SkyMiles'],
            ],
            note: 'Checked December 2026. ITA Airways moved to Star Alliance and Hawaiian to oneworld in 2026.',
          },
          { kind: 'p', text: 'See every member and which bank points reach each one on the [Airlines tab](/rewards).' },
        ],
      },
      {
        heading: 'Partners outside the alliances',
        blocks: [
          { kind: 'p', text: 'Airlines also make deals one by one. Emirates and Etihad aren’t in any alliance but partner with several airlines; Alaska and American work with many airlines outside oneworld too. These partnerships can be the best deals of all, because few people know about them.' },
          {
            kind: 'cards',
            items: [
              { icon: 'plane', title: 'Not in any alliance', text: 'Emirates, Etihad, JetBlue, Southwest and most low-cost airlines. You can only earn and spend with them through their own deals.' },
              { icon: 'shuffle', title: 'Look at the partner list', text: 'Each program page lists its partners. Our [transfer chart](/rewards/transfers) shows which programs book each airline.' },
            ],
          },
        ],
      },
      {
        heading: 'Using it well',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Do', items: ['Pick one program per alliance and credit every flight to it', 'Search partner flights on the program’s own site, then call if a seat doesn’t show', 'Compare two programs in the same alliance: prices for one seat can differ by tens of thousands of miles'] },
            poor: { title: 'Avoid', items: ['Spreading miles over many programs you’ll never use', 'Assuming a cheap fare earns full miles on a partner: basic fares often earn little or none', 'Booking partner awards with programs that add big carrier charges'] },
          },
          { kind: 'tip', title: 'Why this matters for card points', text: 'Most bank points don’t move to United or American, but they do move to their partners. Chase points can book United flights through Air Canada Aeroplan, for example. That’s the whole trick behind [transfers](/rewards/learn/transfers).' },
        ],
      },
    ],
    tools: [T.chart, T.transfer, T.programs],
    updated: 'December 2026',
  },
  {
    id: 'stopovers',
    title: 'Stopovers and open jaws',
    blurb: 'See two places for the price of one trip, on cash fares and on points.',
    cover: { file: 'Bosphorus_skyline_1.jpg', path: '3/3f', credit: 'Jwslubbock, CC BY-SA' },
    glance: [
      { icon: 'clock', label: 'Layover', value: 'Under 24 hours' },
      { icon: 'bed', label: 'Stopover', value: 'A day or more' },
      { icon: 'shuffle', label: 'Open jaw', value: 'Fly in one city, out another' },
      { icon: 'gift', label: 'Free hotel', value: 'Turkish, Etihad' },
    ],
    sections: [
      {
        heading: 'The words',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'clock', title: 'Layover', text: 'A connection of under 24 hours (on international trips). You change planes and carry on.' },
              { icon: 'bed', title: 'Stopover', text: 'A stop of a day or more in a city on the way, before your next flight. A free second trip if the airline allows it.' },
              { icon: 'shuffle', title: 'Open jaw', text: 'Flying into one city and home from another, like into Rome and out of Paris. You make your own way between them.' },
            ],
          },
        ],
      },
      {
        heading: 'Free stopovers on cash fares',
        blocks: [
          { kind: 'p', text: 'Several airlines want you to see their home city, so they let you stop there for no extra fare. Pick the stopover when you book on their website (look for “stopover” or “multi-city”).' },
          {
            kind: 'table',
            head: ['Airline', 'City', 'How long', 'What you get'],
            rows: [
              ['**Icelandair**', 'Reykjavík', 'Up to 7 days', 'The stop itself, at no extra fare'],
              ['**TAP Air Portugal**', 'Lisbon or Porto', 'Up to 10 days', 'No extra fare, plus partner discounts'],
              ['**Iberia**', 'Madrid', 'Up to 10 days', 'A free two-day transport card and discounts'],
              ['**Turkish Airlines**', 'Istanbul', '1 night (economy), 2 (business)', 'A free hotel night on eligible tickets'],
              ['**Etihad**', 'Abu Dhabi', 'Up to 2 nights', 'Two free hotel nights on eligible tickets'],
              ['**Qatar Airways**', 'Doha', 'Up to 4 nights', 'Discounted hotels'],
            ],
            note: 'Checked December 2026. Free hotels have rules on fare, route and how far ahead you book, so read the airline’s stopover page.',
          },
        ],
      },
      {
        heading: 'Stopovers on points',
        blocks: [
          { kind: 'p', text: 'Most programs price awards one way now, so you can build your own stop by booking two one-ways. A few still allow a stopover inside one award, which can make the second city nearly free.' },
          {
            kind: 'cards',
            items: [
              { icon: 'plane', title: 'Air Canada Aeroplan', tag: 'One-way', text: 'Add a stopover to a one-way award for a small extra charge in points.' },
              { icon: 'plane', title: 'ANA Mileage Club', tag: 'Round trip', text: 'Round-trip awards allow a stopover and an open jaw.' },
              { icon: 'x', title: 'United', tag: 'Ended', text: 'The Excursionist Perk, United’s free extra flight, ended in August 2025.' },
            ],
          },
          { kind: 'tip', title: 'Use a hub on purpose', text: 'Going to India or Southeast Asia? Book through Istanbul, Doha or Abu Dhabi on a day that suits you, and spend two nights there on the way.' },
        ],
      },
      {
        heading: 'Making an open jaw work',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Search multi-city', text: 'On the airline site or in our [flight search](/flights/search), pick multi-city: home to city A, city B to home.' },
              { title: 'Compare with two one-ways', text: 'On points, two one-ways often cost the same as an open jaw, and give you more choice.' },
              { title: 'Price the gap', text: 'A train or cheap flight between the two cities usually costs less than going back the way you came.' },
            ],
          },
          { kind: 'warn', title: 'Don’t skip flights', text: 'Missing a leg of a ticket on purpose can cancel the rest of it. Book what you’ll actually fly.' },
        ],
      },
    ],
    tools: [T.search, T.spots, T.programs],
    updated: 'December 2026',
  },
  {
    id: 'expiry-pooling',
    title: 'Points expiry and family pooling',
    blurb: 'Keep points from vanishing, and put a household’s points together.',
    cover: { file: '1_minute_hourglass_by_the_shore_of_Haerlanda_Tjaern_Gothenburg_municipality_Sweden_on_November_21_2025.jpg', path: 'a/a9', credit: 'R. Henrik Nilsson, CC BY' },
    glance: [
      { icon: 'check', label: 'Never expire', value: 'Delta, United, Southwest' },
      { icon: 'clock', label: 'Usual rule', value: '24 months of no activity' },
      { icon: 'refresh', label: 'Easy fix', value: 'Earn or spend one point' },
      { icon: 'users', label: 'Free pooling', value: 'United, JetBlue, BA, Hilton' },
    ],
    sections: [
      {
        heading: 'Which points expire',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'When points expire'],
            rows: [
              ['**Delta, United, Southwest, JetBlue, Alaska**', 'Never, while your account is open'],
              ['**American AAdvantage**', 'After 24 months with no activity'],
              ['**Air Canada Aeroplan**', 'After 18 months with no activity'],
              ['**British Airways Club**', 'After 36 months with no activity'],
              ['**Flying Blue**', 'Unless you fly with them at least once every 24 months'],
              ['**Marriott, Hilton, Hyatt**', 'After 24 months with no activity'],
              ['**IHG**', 'After 12 months with no activity, unless you have status'],
              ['**Emirates, Singapore, Cathay, ANA**', 'A set time after you earn them (often 3 years), whatever you do'],
              ['**Bank points**', 'Never, while the card is open'],
            ],
            note: 'Checked December 2026. Each [program guide](/rewards) has the details.',
          },
        ],
      },
      {
        heading: 'Keep them alive',
        blocks: [
          { kind: 'p', text: 'For most programs, “activity” means earning or spending any points at all. One small action resets the clock.' },
          {
            kind: 'checklist',
            items: [
              'Buy one thing through the program’s shopping portal',
              'Link a card to its dining program and eat out once',
              'Hold the airline or hotel’s own card: spending on it counts',
              'Move a few card points in (only to programs you’ll use)',
              'Use a few points on a small reward',
            ],
          },
          { kind: 'warn', title: 'Closing a card', text: 'Bank points usually go when the card closes. Move them to another card from the same bank, or to a partner, first.' },
          { kind: 'tip', title: 'Let us watch the dates', text: 'Add balances to your [Wallet](/settings/wallet) and we show when points are due to expire.' },
        ],
      },
      {
        heading: 'Pooling points as a family',
        blocks: [
          { kind: 'p', text: 'Pooling lets a household put points into one balance, so no one is left with too few to book. It’s free with several programs.' },
          {
            kind: 'table',
            head: ['Program', 'How it works'],
            rows: [
              ['**United MileagePlus**', 'Free pool for up to 5 people'],
              ['**JetBlue TrueBlue**', 'Free pool for up to 7, led by someone aged 21 or over'],
              ['**British Airways Club**', 'Household account for up to 7 people at the same address'],
              ['**Flying Blue**', 'Family account: a leader and up to 7 others'],
              ['**Air Canada Aeroplan**', 'Family Sharing for up to 8 people'],
              ['**Hilton Honors**', 'Pool with up to 10 other people, free'],
              ['**Marriott Bonvoy**', 'Send up to 100,000 points a year to another member, free'],
              ['**Hyatt**', 'Send points to another member, free'],
            ],
            note: 'Others, like Delta and American, charge to move miles between people.',
          },
        ],
      },
      {
        heading: 'Booking for others',
        blocks: [
          { kind: 'p', text: 'Most US programs let you book flights for anyone with your miles, so pooling matters less there. A few programs abroad only let you book for people you’ve named first, such as BA’s Family and Friends list or LifeMiles’ redemption group.' },
          { kind: 'note', title: 'Bank points', text: 'Many banks let you combine points with a partner or someone in your household. Each [card guide](/rewards/cards) says how.' },
        ],
      },
    ],
    tools: [T.wallet, T.programs, T.worth],
    updated: 'December 2026',
  },
  {
    id: 'earn-without-flying',
    title: 'Earning points without flying',
    blurb: 'Shopping, eating out, rent and hotel stays that quietly add miles.',
    cover: { file: 'Galeria_shopping_mall_interior_01.jpg', path: 'a/ae', credit: 'MBH, CC BY' },
    glance: [
      { icon: 'wallet', label: 'Biggest', value: 'Card welcome offers' },
      { icon: 'tag', label: 'Shopping', value: 'Portals, on top of cards' },
      { icon: 'utensils', label: 'Dining', value: 'Link a card once' },
      { icon: 'bed', label: 'Hotels', value: 'Points or miles, pick one' },
    ],
    sections: [
      {
        heading: 'Where most points come from',
        blocks: [
          { kind: 'p', text: 'For most people, flying earns the fewest points. Everyday spending, especially a new card’s welcome offer, earns far more.' },
          {
            kind: 'cards',
            items: [
              { icon: 'wallet', title: 'Card welcome offers', tag: 'Biggest', text: 'One offer can be worth more than years of flying. Compare them on [Cards](/rewards/cards).' },
              { icon: 'check', title: 'Everyday card spend', tag: 'Steady', text: 'Put bills, groceries and dining on a card that earns extra in those groups.' },
              { icon: 'tag', title: 'Shopping portals', tag: 'Stacks', text: 'Click through the program’s shopping site before you buy online.' },
              { icon: 'utensils', title: 'Dining programs', tag: 'Set and forget', text: 'Link a card and earn miles at restaurants in the program.' },
            ],
          },
        ],
      },
      {
        heading: 'Shopping portals',
        blocks: [
          { kind: 'p', text: 'Airlines and hotels run shopping websites that link to big online stores. Start at the portal, click through to the store and buy as normal: you get miles from the portal and points from your card.' },
          {
            kind: 'steps',
            items: [
              { title: 'Sign in to the portal', text: 'Search the program’s name and “shopping”, like AAdvantage eShopping or MileagePlus Shopping.' },
              { title: 'Check the rate', text: 'Rates change often and jump around holidays. Sites that compare portals show which pays most that day.' },
              { title: 'Click through, then buy', text: 'Turn off ad blockers for the visit, or the click may not count.' },
            ],
          },
          { kind: 'note', title: 'Takes time', text: 'Portal miles often take weeks to post. Keep the receipt until they do.' },
        ],
      },
      {
        heading: 'Dining programs',
        blocks: [
          { kind: 'p', text: 'Most big US airlines, and some hotel groups, have a dining program: link your credit cards once and you earn miles whenever you eat at a restaurant in it. It’s on top of what your card earns.' },
          { kind: 'warn', title: 'One program per card', text: 'A card can usually only be linked to one dining program, so pick the one whose miles you want most.' },
        ],
      },
      {
        heading: 'More ways',
        blocks: [
          {
            kind: 'table',
            head: ['Way', 'What to know'],
            rows: [
              ['**Rent**', 'Bilt’s cards earn points on rent, with no fee for paying by card.'],
              ['**Hotel stays**', 'Most hotel groups let you earn airline miles instead of hotel points. Usually hotel points are worth more.'],
              ['**Hotel to airline**', 'Marriott points move to many airlines, usually 3 points to 1 mile, with a bonus for 60,000 at once.'],
              ['**Car rentals and rides**', 'Many airlines partner with car rental firms and ride apps. Add your number to earn.'],
              ['**Bank bonuses**', 'Watch for [transfer bonuses](/rewards/bonuses): moving points during one can add 20% to 40%.'],
            ],
          },
          { kind: 'tip', title: 'Keep it simple', text: 'Pick one airline, one hotel and one bank. Points spread thin never add up to a trip.' },
        ],
      },
    ],
    tools: [T.bonuses, T.wallet, T.chart],
    updated: 'December 2026',
  },
  {
    id: 'buying-points',
    title: 'When buying points makes sense',
    blurb: 'Buying miles is usually a bad deal. Here’s when it isn’t.',
    cover: { file: '19th_century_money_box.jpg', path: 'd/d6', credit: 'Prolete, CC0' },
    glance: [
      { icon: 'x', label: 'Usually', value: 'Not worth it' },
      { icon: 'check', label: 'Worth it', value: 'For one award you’ve found' },
      { icon: 'tag', label: 'Wait for', value: 'A sale or bonus' },
      { icon: 'sliders', label: 'Check', value: 'Price per point vs value' },
    ],
    sections: [
      {
        heading: 'Why it’s usually a bad deal',
        blocks: [
          { kind: 'p', text: 'Programs sell points for more than they’re normally worth. Buying points to keep “for later” means paying cash now for something that may cost more points next year.' },
          { kind: 'warn', title: 'Points lose value', text: 'Programs raise award prices over time, often with little warning. Points sitting in an account only lose value.' },
        ],
      },
      {
        heading: 'When it works',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Buy when', items: ['You’ve found a seat or room and are only a few points short', 'The points cost less than the cash price they replace', 'A sale or bonus brings the price under our value for those points', 'It’s a premium seat that would cost thousands in cash'] },
            poor: { title: 'Don’t buy when', items: ['You have no trip in mind yet', 'The cash fare is cheap anyway', 'You could transfer card points instead', 'The award adds big carrier charges'] },
          },
        ],
      },
      {
        heading: 'Do the maths',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Find the award first', text: 'Hold it if you can. Note the points and the fees.' },
              { title: 'Price the points', text: 'Divide the cash you’d pay by the points you’d get. A $500 purchase for 25,000 points is 2¢ a point.' },
              { title: 'Compare with the cash fare', text: 'Use [Is it worth it?](/rewards/tools/award-value) to see what each point gets you. Buy only if that’s more than you’re paying per point.' },
            ],
          },
          { kind: 'formula' },
        ],
      },
      {
        heading: 'Before you buy',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Check our [transfer chart](/rewards/transfers): card points can often fill the gap for free',
              'Look for a sale: most programs run bonuses several times a year',
              'See how many points you can buy each year, and whether points arrive at once',
              'Bought points are often charged by a separate company, so they may not earn card category bonuses',
              'Bought points usually don’t count toward status',
            ],
          },
          { kind: 'tip', title: 'Top up, don’t stock up', text: 'The best purchase is the smallest one that completes a booking you’re making today.' },
        ],
      },
    ],
    tools: [T.worth, T.chart, T.bonuses],
    updated: 'December 2026',
  },
];

/** The first 13 guides' sections (they were written before sections existed). */
const FIRST_SECTIONS: Record<string, LearnSection> = {
  basics: 'start',
  worth: 'start',
  alliances: 'start',
  'earn-without-flying': 'earn',
  'buying-points': 'earn',
  transfers: 'transfer',
  'award-seats': 'book',
  stopovers: 'book',
  status: 'status',
  'status-match': 'status',
  'hotel-points': 'hotel',
  'expiry-pooling': 'keep',
  'statement-emails': 'keep',
};

export const LEARN: LearnGuide[] = [...FIRST_LEARN.map((g) => ({ ...g, section: g.section ?? FIRST_SECTIONS[g.id] ?? 'start' })), ...MORE_LEARN];

/** Guides in one section, in reading order. */
export const learnIn = (section: LearnSection) => LEARN.filter((g) => g.section === section);

export const learnById = (id: string | undefined | null) => LEARN.find((g) => g.id === id) ?? null;

/** The cover photo at a size Wikimedia caches. */
export const learnCover = (g: LearnGuide, width = 1280) => {
  const f = encodeURIComponent(g.cover.file.replace(/ /g, '_'));
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${g.cover.path}/${f}/${width}px-${f}`;
};

export const learnCoverPage = (g: LearnGuide) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(g.cover.file.replace(/ /g, '_'))}`;

/** Rough reading time, from all the words in the guide. */
export function learnMinutes(g: LearnGuide): number {
  const words = JSON.stringify(g.sections).split(/\s+/).length;
  return Math.max(2, Math.ceil(words / 200));
}

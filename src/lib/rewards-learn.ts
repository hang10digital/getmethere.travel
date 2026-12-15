import type { LineIconName } from '@/components/line-icon';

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
  | { kind: 'table'; head: string[]; rows: string[][]; note?: string }
  /** Good uses against poor ones. */
  | { kind: 'compare'; good: { title: string; items: string[] }; poor: { title: string; items: string[] } }
  | { kind: 'checklist'; items: string[] }
  /** (cash − fees) ÷ points, worked through once. */
  | { kind: 'formula' }
  /** Our cents-a-point values, live from points.ts, as bars. */
  | { kind: 'values' }
  /** Which card points move to which airline and hotel, live from rewards-data.ts. */
  | { kind: 'transfers' }
  /** Our own tools, as link cards. */
  | { kind: 'tools'; items: Tool[] };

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
};

// The tools we link to, in one place so their wording stays the same everywhere.
const T = {
  worth: { href: '/rewards/tools/award-value', icon: 'sliders', title: 'Is it worth it?', note: 'Check what each point gets you on an award.' },
  transfer: { href: '/rewards/tools/transfers', icon: 'copy', title: 'Transfer calculator', note: 'See what your card points become with each partner.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  wallet: { href: '/wallet', icon: 'wallet', title: 'Your wallet', note: 'Your cards, points and status in one place.' },
  deals: { href: '/flights/points', icon: 'plane', title: 'Points deals', note: 'Award trips where points go furthest.' },
  hotelPoints: { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Hotels where your points go furthest.' },
  search: { href: '/flights/search', icon: 'search', title: 'Flight search', note: 'The cash price, to compare with the award.' },
  programs: { href: '/rewards', icon: 'globe', title: 'Program guides', note: 'Earning, status and good uses for 15 programs.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Which lounges your cards and status open.' },
  alerts: { href: '/pricing', icon: 'clock', title: 'Award seat alerts', note: 'Coming to the Jetsetter plan.', soon: true },
} satisfies Record<string, Tool>;

export const LEARN: LearnGuide[] = [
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
              { title: 'Add it all to your wallet', text: 'Put your cards, programs and status in [your wallet](/wallet) so we can show what you can use on each trip.' },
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
          { kind: 'tip', title: 'Count what you already have', text: 'Add your status to [your wallet](/wallet) and our [status calculator](/rewards/tools/status) shows how far you are from the next tier.' },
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
              { icon: 'calendar', title: 'A published chart', tag: 'Hyatt', text: 'Each hotel sits in a category, with off-peak, standard and peak prices. Expensive dates don’t cost more points than the chart says.' },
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
            text: 'Airlines, hotels and card programs email you a statement every month or so with your balance. Your [Wallet](/wallet) has its own private address. Tell your email to pass those statements on to it, and we read the numbers and update your Wallet. No passwords, and no logging in to your accounts.',
          },
          {
            kind: 'cards',
            items: [
              { icon: 'check', title: 'What we read', text: 'The program, your balance, your status tier and when your points expire. That’s all.' },
              { icon: 'lock', title: 'What we keep', text: 'Only those numbers, in your private Wallet. The email is read once and not stored, and we never save member numbers from it.' },
              { icon: 'sliders', title: 'What it costs', text: 'A statement uses a few Travel credits. Mail with no balance in it is skipped for free. If you run out, we still read a few more and take them from your next credits.' },
            ],
          },
          { kind: 'note', title: 'Explorer and up', text: 'Typing balances into your Wallet is free on every plan. Balances that update from email come with [Explorer, Jetsetter and Professional](/pricing).' },
        ],
      },
      {
        heading: 'Gmail',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Copy your Wallet address', text: 'Open your [Wallet](/wallet) and copy the address under **Update balances by email**. It starts with **points-**.' },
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
            note: 'Mail from these domains or their subdomains (like news.united.com). Checked December 2026. If a program you use isn’t here, or a statement didn’t update your Wallet, [tell us](/support).',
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
];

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

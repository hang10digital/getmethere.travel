import type { LineIconName } from '@/components/line-icon';

import { CHECKED_LEARN } from './rewards-learn-checked';
import { MORE_LEARN } from './rewards-learn-more';
import { LEARN_TOOLS } from './rewards-learn-tools';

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

/** A guide rewritten in the Data health pass (rewards-learn-checked.ts), kept in its place in this list. */
function checkedLearn(id: string): LearnGuide {
  const found = CHECKED_LEARN.find((g) => g.id === id);
  if (!found) throw new Error(`No checked guide ${id}`);
  return found;
}

const FIRST_LEARN: LearnGuide[] = [
  checkedLearn('basics'),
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
  checkedLearn('award-seats'),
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
  checkedLearn('statement-emails'),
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
  checkedLearn('alliances'),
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
  checkedLearn('expiry-pooling'),
  checkedLearn('earn-without-flying'),
  checkedLearn('buying-points'),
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

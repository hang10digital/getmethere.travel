import type { LearnGuide } from './rewards-learn';
import { STATUS_PROGRAMS } from './airline-status';
import { cardsWith, cardTitle, perkText } from './card-perks';
import { POINT_FLOORS, POINT_VALUES } from './points';
import { REWARDS } from './rewards-data';
import { LEARN_TOOLS as T } from './rewards-learn-tools';
import { BONUS_PATTERNS } from './transfer-bonuses';

/**
 * Data health batch 12 (December 18, 2026): the last five points how-tos, rewritten from pages read that day
 * (`sources`, `checked`): transfers (Chase's own transfer page, AwardWallet's measured transfer times),
 * what points are worth (Delta's Medallion page, The Points Guy's December 2026 valuations, AwardWallet on
 * awards that earn status), status (our 2027 airline status data and card perk data, each read on the
 * programs' and issuers' pages), status matches (American's own page, The Points Party and AwardWallet,
 * Sep–Dec 2026) and stopovers (Turkish, Etihad, Qatar, TAP, Iberia, Icelandair and Air Canada's own pages,
 * plus One Mile at a Time's award stopover guide). Swapped into FIRST_LEARN by id (rewards-learn.ts).
 */

export const LEARN_READ_2 = '2026-12-18';

const SRC = {
  chase: { label: 'Chase: how to transfer Ultimate Rewards points', url: 'https://www.chase.com/personal/credit-cards/education/basics/how-to-transfer-chase-ultimate-rewards-points' },
  times: { label: 'AwardWallet: mile transfer times by bank and partner (Dec 17, 2026)', url: 'https://awardwallet.com/mile-transfer-times' },
  marriott: { label: 'AwardWallet: Marriott transfer partners (Apr 2026)', url: 'https://awardwallet.com/blog/marriott-transfer-partners' },
  delta: { label: 'Delta: how to qualify for Medallion status', url: 'https://www.delta.com/us/en/skymiles/medallion-program/how-to-qualify' },
  tpg: { label: 'The Points Guy: monthly valuations (December 2026)', url: 'https://thepointsguy.com/news/monthly-valuations' },
  awardStatus: { label: 'AwardWallet: earning elite status on award travel (Apr 2026)', url: 'https://awardwallet.com/blog/earn-elite-status-award-travel' },
  aaMatch: { label: 'American Airlines: AAdvantage status match', url: 'https://www.aa.com/i18n/aadvantage-program/aadvantage-status/aadvantage-status-match.jsp' },
  airlineMatch: { label: 'The Points Party: airline status match and challenge offers (Oct 2026)', url: 'https://thepointsparty.com/articles/airline-status-match-challenge-offers' },
  hotelMatch: { label: 'AwardWallet: hotel status matches (Dec 15, 2026)', url: 'https://awardwallet.com/blog/hotel-status-match' },
  turkish: { label: 'Turkish Airlines: stopover in Istanbul', url: 'https://turkishairlines.com/en-int/flights/stopover' },
  etihad: { label: 'Etihad: Abu Dhabi stopover', url: 'https://www.etihad.com/stopover' },
  qatar: { label: 'Qatar Airways: Qatar stopover', url: 'https://www.qatarairways.com/en-gb/offers/qatar-stopover.html' },
  tap: { label: 'TAP Air Portugal: Portugal Stopover', url: 'https://www.flytap.com/en-ca/stopover' },
  iberia: { label: 'Iberia: Stopover Hola Madrid', url: 'https://www.iberia.com/mx/en/stopover-in-madrid/' },
  icelandair: { label: 'Icelandair: stopover in Iceland', url: 'https://www.icelandair.com/flights/campaign/more-than-a-journey/' },
  aeroplan: { label: 'Air Canada: Aeroplan flight reward policy', url: 'https://www.aircanada.com/us/en/aco/home/aeroplan/legal/aeroplan-flight-reward-policy.html' },
  awardStops: { label: 'One Mile at a Time: stopover rules on award tickets (Sep 2026)', url: 'https://onemileatatime.com/guides/stopover-rules-award-tickets/' },
  rewards: { label: 'Getmethere program guides (each checked against the program’s own pages)', url: 'https://getmetheretravel1.vercel.app/rewards/airlines' },
};

const BANK_IDS = ['chase-ur', 'amex-mr', 'citi-ty', 'capital-one-miles', 'bilt-points'] as const;
const BANK_SHORT: Record<string, string> = { 'amex-mr': 'Amex', 'chase-ur': 'Chase', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };
const program = (id: string) => REWARDS.find((r) => r.id === id);
/** Full names where the program name alone (MileagePlus, Skywards) doesn't say whose it is. */
const FULL_NAME: Record<string, string> = {
  united: 'United MileagePlus',
  american: 'American AAdvantage',
  delta: 'Delta SkyMiles',
  southwest: 'Southwest Rapid Rewards',
  alaska: 'Alaska Atmos Rewards',
  jetblue: 'JetBlue TrueBlue',
  aeroplan: 'Air Canada Aeroplan',
  'flying-blue': 'Air France KLM Flying Blue',
  'british-airways': 'British Airways Club',
  'virgin-atlantic': 'Virgin Atlantic Flying Club',
  singapore: 'Singapore KrisFlyer',
  turkish: 'Turkish Miles&Smiles',
  cathay: 'Cathay Asia Miles',
  ana: 'ANA Mileage Club',
  qatar: 'Qatar Privilege Club',
  emirates: 'Emirates Skywards',
  'chase-ur': 'Chase Ultimate Rewards',
  'amex-mr': 'Amex Membership Rewards',
  'citi-ty': 'Citi ThankYou Points',
  'capital-one-miles': 'Capital One Miles',
  'bilt-points': 'Bilt Rewards',
};
const programName = (id: string) => FULL_NAME[id] ?? program(id)?.name ?? id;
const programLink = (id: string) => (program(id) ? `[${programName(id)}](/rewards/${id})` : id);

// ---------------------------------------------------------------- Transfers

/** Which banks move points to a program, with the rate when it isn't 1:1. */
function banksWithRate(to: string): string {
  const out: string[] = [];
  for (const id of BANK_IDS) {
    const t = program(id)?.transfers?.find((x) => x.to === to);
    if (t) out.push(t.ratio === '1:1' ? BANK_SHORT[id] : `${BANK_SHORT[id]} (${t.ratio.replace(' (', '; ').replace(/\)$/, '')})`);
  }
  return out.join(', ') || 'None';
}

const REACH = ['united', 'american', 'delta', 'southwest', 'alaska', 'jetblue', 'aeroplan', 'flying-blue', 'british-airways', 'virgin-atlantic', 'singapore', 'turkish', 'hyatt', 'marriott', 'hilton', 'ihg'];

/** Every transfer that isn't 1:1, by bank, from rewards-data. */
const oddRates = (id: string) =>
  (program(id)?.transfers ?? [])
    .filter((t) => t.ratio !== '1:1')
    .map((t) => `${program(t.to) ? programName(t.to) : t.to} ${t.ratio}`)
    .join(', ');

/** Measured average transfer times (AwardWallet, Dec 17, 2026), for popular pairs that are on our partner lists. */
const TIMES: { to: string; chase?: string; amex?: string; citi?: string; capOne?: string }[] = [
  { to: 'united', chase: 'Instant' },
  { to: 'hyatt', chase: 'Instant' },
  { to: 'southwest', chase: 'Instant' },
  { to: 'delta', amex: 'Instant' },
  { to: 'flying-blue', chase: 'Instant', amex: 'Instant', citi: 'Instant', capOne: 'Instant' },
  { to: 'british-airways', chase: 'Instant', amex: 'Instant', capOne: 'Instant' },
  { to: 'virgin-atlantic', chase: 'Instant', amex: 'Instant', citi: 'Instant', capOne: 'Instant' },
  { to: 'aeroplan', chase: '47 minutes', amex: 'Instant', capOne: 'Instant' },
  { to: 'turkish', citi: '17 hours', capOne: 'Instant' },
  { to: 'singapore', chase: '1 day', amex: '11 hours', citi: '20 hours', capOne: '18 hours' },
  { to: 'cathay', amex: '8 hours', citi: 'Instant', capOne: '2 days' },
  { to: 'ana', amex: '2 days' },
  { to: 'qatar', amex: '15 hours', citi: '1 day' },
  { to: 'marriott', chase: '2 days', amex: '51 minutes' },
  { to: 'ihg', chase: '5 hours' },
];

const transfers: LearnGuide = {
  id: 'transfers',
  title: 'How to transfer credit card points to airlines and hotels',
  blurb: 'Which bank points reach which airline or hotel, the rates that aren’t 1:1, how long each transfer takes, and the rules to know before you move a single point.',
  cover: { file: 'Credit-cards.jpg', path: '4/4f', credit: 'Lotus Head, CC BY-SA' },
  glance: [
    { icon: 'copy', label: 'Usual rate', value: '1:1' },
    { icon: 'clock', label: 'Arrives', value: 'Instantly to a few days' },
    { icon: 'lock', label: 'Undo', value: 'Never: transfers are final' },
    { icon: 'gift', label: 'Bonuses', value: 'Often 25% to 40%' },
  ],
  sections: [
    {
      heading: 'How a transfer works',
      blocks: [
        { kind: 'p', text: 'Five US banks let you move card points into airline and hotel programs: **Chase**, **American Express**, **Citi**, **Capital One** and **Bilt**. Most partners take them at 1:1, so 60,000 card points become 60,000 miles. That’s why flexible card points are usually worth more than cash back: one transfer can turn them into a business class seat that would cost thousands in cash.' },
        {
          kind: 'steps',
          items: [
            { title: 'Find the award first', text: 'Search the airline or hotel site and find the exact seat or room, with the points price, before you move anything.' },
            { title: 'Link the accounts', text: 'Add your airline or hotel member number on the bank’s site. Chase says the name on both accounts must match, and even small differences can make a transfer fail.' },
            { title: 'Move only what you need', text: 'Chase moves points in blocks of 1,000. Citi and Capital One have a 1,000-point minimum and Bilt 2,000 (AwardWallet). Round up to the next block, no further.' },
            { title: 'Book as soon as they land', text: 'Award seats can go while points are on the way. Most transfers are instant, but check the times below.' },
          ],
        },
        { kind: 'warn', title: 'There’s no undo', text: 'Chase’s own page says point transfers to travel partners are final, and the other banks work the same way. If the seat disappears, the miles stay in that airline account.' },
      ],
    },
    {
      heading: 'Which card points reach each program',
      blocks: [
        { kind: 'p', text: 'The partner lists overlap a lot, but a few programs can only be reached from one or two banks. That decides which card to earn on.' },
        {
          kind: 'table',
          head: ['Program', 'Card points that transfer in'],
          rows: REACH.map((id) => [programLink(id), banksWithRate(id)]),
          note: 'From each bank’s partner list in our program guides. A rate in brackets is card points to miles or hotel points; the rest are 1:1. Citi rates are from Strata Premier and Strata Elite.',
        },
        { kind: 'tip', title: 'Only one way in', text: 'American AAdvantage is reached only from Citi, and Delta SkyMiles only from Amex. If those are your airlines, that matters more than any earning rate. The full grid is on our [transfer chart](/rewards/transfers).' },
      ],
    },
    {
      heading: 'Rates that aren’t 1:1',
      blocks: [
        {
          kind: 'table',
          head: ['Bank', 'Partners at other rates'],
          rows: BANK_IDS.map((id) => [`[${BANK_SHORT[id]}](/rewards/${id})`, oddRates(id) || 'All 1:1']),
          note: 'Card points first, then what you get: 5:4 means 5,000 card points become 4,000 miles.',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'wallet', title: 'Which card you hold matters', tag: 'Chase, Citi', text: 'Since October 2026, Hyatt transfers from Sapphire Preferred and Ink Business Preferred are 4:3; Sapphire Reserve stays 1:1. Citi’s no-fee cards transfer at 1,000 to 700 and can’t reach American.' },
            { icon: 'sliders', title: 'A small fee on US airlines', tag: 'Amex', text: 'Amex charges 0.06 cents a point, up to $99, on transfers to US airlines like Delta and JetBlue.' },
            { icon: 'copy', title: 'Our calculator does the sums', tag: 'Free', text: 'Pick a bank and a partner and the [transfer calculator](/rewards/tools/transfers) shows what your balance becomes.' },
          ],
        },
      ],
    },
    {
      heading: 'How long transfers take',
      blocks: [
        { kind: 'p', text: 'Chase says most transfers arrive by the next business day but can take up to 7 business days. In practice most popular airline transfers arrive instantly. These are the average times AwardWallet measured from its members’ transfers.' },
        {
          kind: 'table',
          head: ['Program', 'Average time by bank'],
          rows: TIMES.map((t) => [
            programLink(t.to),
            [['Chase', t.chase], ['Amex', t.amex], ['Citi', t.citi], ['Capital One', t.capOne]]
              .filter(([, v]) => v)
              .map(([b, v]) => `${b}: ${v}`)
              .join(' · '),
          ]),
          note: 'Average times, AwardWallet, December 17, 2026. A bank that isn’t listed doesn’t partner with that program, or there wasn’t enough data. Bilt: Marriott 38 minutes, Alaska 9 hours, Virgin Atlantic 15 hours.',
        },
        {
          kind: 'bars',
          items: [
            { label: 'Amex', value: 11 },
            { label: 'Capital One', value: 18 },
            { label: 'Citi', value: 20 },
            { label: 'Chase', value: 24 },
          ],
          suffix: ' h',
          note: 'Hours for points to reach Singapore KrisFlyer, one of the slower partners (AwardWallet averages, December 2026).',
        },
      ],
    },
    {
      heading: 'Transfer bonuses',
      blocks: [
        { kind: 'p', text: 'A few times a year a bank adds extra points to transfers to one partner for a few weeks. A 30% bonus turns 50,000 card points into 65,000 miles. If your trip isn’t urgent, waiting for one is free points.' },
        {
          kind: 'table',
          head: ['Transfer', 'Usual bonus'],
          rows: BONUS_PATTERNS.map((b) => [`${BANK_SHORT[b.from]} to ${programLink(b.to)}`, `${b.usual}, ${b.often}`]),
          note: 'From AwardHack’s bonus history since 2017, as kept in our bonus tracker.',
        },
        { kind: 'tip', title: 'Live bonuses', text: 'We check the bonus trackers every week: see [transfer bonuses right now](/rewards/bonuses). Never move points just for a bonus, only for an award you’ve found.' },
      ],
    },
    {
      heading: 'Hotel points to airlines',
      blocks: [
        { kind: 'p', text: 'Hotel programs move points to airlines too, but at poor rates. **Marriott Bonvoy** is the best of them: about 38 airline partners, usually **3 points to 1 mile**, plus **5,000 bonus miles** for every 60,000 points moved at once (10,000 with United). There’s no bonus to American, Delta or LifeMiles.' },
        { kind: 'p', text: 'So 60,000 Marriott points usually become 25,000 miles. It can top up an account for one award, but at our values those points are worth more on hotel nights. AwardWallet’s guide puts Marriott transfers at about a day to Alaska, 1–2 days to Delta and 1–3 days to Air France KLM and British Airways.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Can I reverse a transfer?', a: 'No. Chase says transfers to travel partners are final, and that’s true at every bank. Find and price the award before you move points.' },
            { q: 'Why did my transfer fail?', a: 'Usually a name mismatch: the name on the card account and the airline account must match exactly, middle names included. Fix the airline profile and try again.' },
            { q: 'Do I need a particular card?', a: 'Yes, for Chase: only Sapphire Preferred, Sapphire Reserve and Ink Business Preferred can transfer, so Freedom and Ink Cash points are moved to one of those first. Citi’s no-fee cards transfer at lower rates.' },
            { q: 'Do transfers cost anything?', a: 'Mostly no. Amex charges a small excise fee on transfers to US airlines (0.06 cents a point, up to $99).' },
            { q: 'How do I know which partner is best?', a: 'Price the same flight in each program you can reach. One seat can cost very different amounts with United, Aeroplan or LifeMiles. See [finding award seats](/rewards/learn/award-seats).' },
          ],
        },
      ],
    },
  ],
  tools: [T.transfer, T.chart, T.bonuses],
  updated: 'December 2026',
  checked: LEARN_READ_2,
  sources: [SRC.chase, SRC.times, SRC.marriott, SRC.rewards],
};

// ---------------------------------------------------------------- What points are worth

/** Our cautious values beside The Points Guy's December 2026 valuations (cents a point). */
const TPG: Record<string, number> = {
  'chase-ur': 2.1,
  'amex-mr': 2.0,
  'citi-ty': 1.95,
  'capital-one-miles': 1.85,
  'bilt-points': 2.2,
  alaska: 1.6,
  american: 1.45,
  united: 1.2,
  delta: 1.2,
  southwest: 1.25,
  jetblue: 1.35,
  aeroplan: 1.4,
  'flying-blue': 1.45,
  'british-airways': 1.35,
  'virgin-atlantic': 1.5,
  hyatt: 1.65,
  marriott: 0.7,
  hilton: 0.4,
  ihg: 0.55,
};

const BAR_LABEL: Record<string, string> = {
  'chase-ur': 'Chase',
  'amex-mr': 'Amex',
  'citi-ty': 'Citi',
  'capital-one-miles': 'Capital One',
  'bilt-points': 'Bilt',
  alaska: 'Alaska',
  american: 'American',
  united: 'United',
  delta: 'Delta',
  southwest: 'Southwest',
  jetblue: 'JetBlue',
  aeroplan: 'Aeroplan',
  'flying-blue': 'Flying Blue',
  'british-airways': 'Avios',
  'virgin-atlantic': 'Virgin Atlantic',
  hyatt: 'Hyatt',
  marriott: 'Marriott',
  hilton: 'Hilton',
  ihg: 'IHG',
};
const shortName = (id: string) => BAR_LABEL[id] ?? programName(id);

const worth: LearnGuide = {
  id: 'worth',
  title: 'What are points and miles worth? Cents per point, and when to pay cash',
  blurb: 'Work out what each point gets you on an award, see our values beside a leading published set, and know when an award is a poor deal and cash is better.',
  cover: { file: 'Bamboo_Airways_Business_Class_cabin_on_a_Boeing_787-9.jpg', path: '3/3e', credit: 'A320neoceo, CC0' },
  glance: [
    { icon: 'sliders', label: 'The sum', value: '(Cash − fees) ÷ points' },
    { icon: 'wallet', label: 'Card points', value: `${POINT_VALUES['capital-one-miles']}–${POINT_VALUES['chase-ur']}¢ (ours)` },
    { icon: 'check', label: 'Never take less than', value: '1¢ for card points' },
    { icon: 'x', label: 'Pay cash when', value: 'You’d get less than our value' },
  ],
  sections: [
    {
      heading: 'Cents per point',
      blocks: [
        { kind: 'p', text: 'A point has no fixed value: it’s worth whatever you book with it. The way to measure a booking is **cents per point**. Take the cash price, take off the taxes and fees you still pay on the award, and divide by the points.' },
        {
          kind: 'table',
          head: ['Example', 'Cash price', 'Award', 'Each point got'],
          rows: [
            ['Domestic economy', '$320', '25,000 + $5.60', '1.26¢'],
            ['Holiday flight, booked late', '$780', '30,000 + $5.60', '2.58¢'],
            ['Business class to Europe', '$4,800', '70,000 + $90', '6.73¢'],
            ['Hotel night', '$240', '30,000 points', '0.80¢'],
          ],
          note: 'Worked examples, not quotes. The sum for the first row: ($320 − $5.60) ÷ 25,000 = 1.26 cents.',
        },
        { kind: 'p', text: 'Try it with a real award:' },
        { kind: 'formula' },
      ],
    },
    {
      heading: 'Our values, and a published set',
      blocks: [
        { kind: 'p', text: 'To judge an award you need a benchmark: what a point usually gets when it’s used well. Ours are deliberately cautious, set where most people can get them without hunting for rare seats. The Points Guy publishes a higher set every month. If an award beats our number, it’s a good use; if it beats theirs, it’s a great one.' },
        {
          kind: 'bars',
          items: Object.keys(TPG).map((id) => ({ label: shortName(id), value: POINT_VALUES[id] ?? 0, second: TPG[id], href: `/rewards/${id}` })),
          legend: ['Our value', 'The Points Guy, Dec 2026'],
          suffix: '¢',
          note: 'Cents a point. Our values are our own estimates (December 2026); The Points Guy’s are its December 2026 valuations, which give one figure for all Avios.',
        },
        { kind: 'note', title: 'Why card points are worth more', text: 'Bank points can become many different airline and hotel points, so you can pick whichever program prices your trip lowest. That choice is what puts them above any single airline’s miles.' },
      ],
    },
    {
      heading: 'The floor: never take less than this',
      blocks: [
        { kind: 'p', text: 'Most programs have a plain, always-available use. That sets the least a point is worth, so a fancy award below it makes no sense.' },
        {
          kind: 'table',
          head: ['Program', 'Floor', 'How you get it'],
          rows: Object.entries(POINT_FLOORS).map(([id, f]) => [programLink(id), `${f.cents}¢`, f.how]),
          note: 'Gift cards, shopping and “pay with points” at checkout usually give less than these. Avoid them.',
        },
      ],
    },
    {
      heading: 'Two ways awards are priced',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'calendar', title: 'A chart', tag: 'Big swings', text: 'A set price by region or distance, whatever the cash fare: Aeroplan and United on partner flights, British Airways Avios by distance, and Hyatt hotels by category. When cash is dear, the value can be huge.' },
            { icon: 'sliders', title: 'Priced by the fare', tag: 'Steady', text: 'The award follows the cash price: Southwest, JetBlue and Delta. A point is worth about the same on any flight, so a fare sale is an award sale too.' },
            { icon: 'shuffle', title: 'Priced by demand', tag: 'In between', text: 'American and United on their own flights, and Marriott, Hilton and IHG hotels, move prices with demand. Cheap dates can still be good deals.' },
          ],
        },
        { kind: 'tip', title: 'Where the big wins are', text: 'Chart-priced programs on expensive trips: business class, holidays, last-minute travel. See [sweet spots](/rewards/sweet-spots) for awards that cost far fewer points than you’d expect.' },
      ],
    },
    {
      heading: 'Some awards still earn status',
      blocks: [
        { kind: 'p', text: 'A paid ticket earns miles and status credit; most awards earn nothing. Four programs are exceptions, which helps the sum tip toward points.' },
        {
          kind: 'table',
          head: ['Program', 'What an award earns'],
          rows: [
            ['[Delta SkyMiles](/rewards/delta)', 'MQDs equal to the miles redeemed ÷ 100, on Main Cabin or above booked with Delta (not taxes)'],
            ['[United MileagePlus](/rewards/united)', '1 PQP per 100 miles redeemed, on United and United Express flights only'],
            ['[Atmos Rewards (Alaska)](/rewards/alaska)', '1 status point per mile flown, in any cabin, partners included'],
            ['[Virgin Atlantic Flying Club](/rewards/virgin-atlantic)', '25 tier points in Economy, 50 in Premium, 100 in Upper Class'],
          ],
          note: 'Delta from its own Medallion page; the others from AwardWallet (April 2026). Awards on other programs earn no miles or status.',
        },
      ],
    },
    {
      heading: 'When to pay cash',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Use points when', items: ['The cash fare is high: holidays, last minute, business class', 'Each point gets more than our value', 'Cash is tight and points are sitting idle'] },
          poor: { title: 'Pay cash when', items: ['The fare is cheap and the award costs a lot of points', 'High fuel surcharges eat most of the saving', 'The paid fare earns status you’re close to', 'You’d get less than the floor above'] },
        },
        { kind: 'warn', title: 'Don’t hoard', text: 'Programs change award pricing, sometimes with little notice: Hyatt split every award category into five price levels in May 2026. Earn with a trip in mind and spend the points.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How much is 100,000 points worth?', a: 'It depends on the program and how you use them. At our values, 100,000 Chase or Amex points are about $1,600 used well on travel, or $1,000 as Chase cash back. 100,000 Hilton points are about $500.' },
            { q: 'Is 1 cent per point good?', a: 'For airline miles and bank points, 1 cent is the floor, not a good deal. For Hilton (about 0.5¢) or IHG (about 0.55¢), it’s excellent.' },
            { q: 'Why are Hilton points worth so little?', a: 'Hilton gives many more points per dollar (10 a dollar plus status bonuses) and charges more per night, so each point is worth less. Compare programs by what a dollar of spending earns, not by point counts.' },
            { q: 'Should I count taxes and fees?', a: 'Yes. Subtract what you still pay on the award from the cash price before dividing. Fuel surcharges on some partner awards can run to hundreds of dollars.' },
          ],
        },
      ],
    },
  ],
  tools: [T.worth, T.deals, T.spots],
  updated: 'December 2026',
  checked: LEARN_READ_2,
  sources: [SRC.delta, SRC.tpg, SRC.awardStatus, SRC.rewards],
};

// ---------------------------------------------------------------- Status

const HOTEL_TIERS = ['marriott', 'hilton', 'hyatt', 'ihg'];

const status: LearnGuide = {
  id: 'status',
  title: 'Airline and hotel elite status: what you get, how to earn it, and whether to chase it',
  blurb: 'What it takes to earn status in 2027 on the big US airlines and hotel groups, what each tier gets you, the cards that hand it out, and when it’s worth going for.',
  cover: { file: 'SAA_O.R._Tambo_Airport_Lounge_03.jpg', path: 'd/df', credit: 'TapticInfo, CC BY-SA' },
  glance: [
    { icon: 'plane', label: 'Delta entry tier', value: `${STATUS_PROGRAMS[0].tiers[0].needs}` },
    { icon: 'bed', label: 'Hotel entry tier', value: 'About 10 nights' },
    { icon: 'wallet', label: 'Fastest route', value: 'A hotel card' },
    { icon: 'check', label: 'Golden rule', value: 'One airline, one hotel' },
  ],
  sections: [
    {
      heading: 'What status gets you',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'plane', title: 'Airline status', text: 'Free checked bags, better seats and early boarding from the first tier. Higher up: free upgrades that clear earlier, lounges on international trips and priority when flights go wrong.' },
            { icon: 'bed', title: 'Hotel status', text: 'Bonus points and late checkout from the first tier. Higher up: room upgrades, breakfast or lounge access, and at the top, suites and 4 p.m. checkout.' },
            { icon: 'globe', title: 'Alliance status', text: 'Airline status carries across its alliance, so United Gold is Star Alliance Gold on Lufthansa too. See [airline alliances](/rewards/learn/alliances).' },
          ],
        },
      ],
    },
    {
      heading: 'Airline status in 2027',
      blocks: [
        { kind: 'p', text: 'US airlines now award status mostly on what you spend, not how far you fly. Here’s what the first and top tiers take for 2027.' },
        {
          kind: 'table',
          head: ['Airline', 'First tier', 'Top tier', 'Counts'],
          rows: STATUS_PROGRAMS.map((p) => {
            const first = p.tiers[0];
            const top = p.tiers[p.tiers.length - 1];
            return [`**${p.airline}**`, `${first.name}: ${first.needs}`, `${top.name}: ${top.needs}`, p.unit];
          }),
          note: 'Read on each airline’s pages or dated guides, December 2026. American’s new thresholds start March 1, 2027; Southwest’s new tiers January 1, 2027.',
        },
        { kind: 'p', text: 'Put in what you’ve earned so far and see which tier it reaches:' },
        { kind: 'widget', id: 'status' },
        { kind: 'tip', title: 'The full comparison', text: 'Bags, upgrade windows and lounges for every tier are in [airline elite status compared](/how-to/airline-status-compared).' },
      ],
    },
    {
      heading: 'Hotel status',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Tiers and what they take'],
          rows: HOTEL_TIERS.map((id) => [programLink(id), (program(id)?.tiers ?? []).map((t) => `${t.name}: ${t.needs}`).join(' · ')]),
          note: 'Nights count January to December. Perks for each tier are on the program pages and in hotel elite perks compared.',
        },
        { kind: 'tip', title: 'Which hotel tier is worth having', text: 'The perks that change a stay, like breakfast, lounges and upgrades, start at Hilton Gold, Marriott Platinum, Hyatt Globalist and IHG Platinum. See [hotel elite perks compared](/how-to/hotel-elite-perks).' },
      ],
    },
    {
      heading: 'Status from a credit card',
      blocks: [
        { kind: 'p', text: 'Hotel status is the easiest to get without travelling: several cards hand it out just for holding them.' },
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Hotel status'],
          rows: cardsWith('hotel').map((g) => [`[${cardTitle(g)}](/rewards/cards/${g.id})`, g.fee, perkText(g, 'hotel')]),
          note: 'From each issuer’s own card page, December 2026.',
        },
        { kind: 'note', title: 'Airline cards help too', text: 'Delta’s Platinum and Reserve Amex cards add MQDs every year, and from 2027 Southwest’s cards earn 1 tier point per dollar. These count toward status rather than giving it outright.' },
      ],
    },
    {
      heading: 'Is it worth chasing?',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Worth it if', items: ['You travel often, mostly with one airline or one hotel group', 'You live near that airline’s hub, so it’s your natural choice', 'Bags, seats, upgrades and lounges matter to you', 'A card gets you most of the way'] },
          poor: { title: 'Skip it if', items: ['You take a few trips a year', 'You always buy the cheapest fare on any airline', 'You’d book extra trips or pricier fares just to qualify', 'Your card already gives the perks you’d use'] },
        },
        { kind: 'tip', title: 'Try before you commit', text: 'Many programs give a tier for a trial period if you hold status elsewhere. See [status matches and challenges](/rewards/learn/status-match).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What’s the easiest airline status to get?', a: 'Status that comes with spending on a card, or a status match. Otherwise, the first tier at Delta takes $5,000 MQDs, United 6,000 PQPs and American 40,000 Loyalty Points from March 2027.' },
            { q: 'Does status carry over to other airlines?', a: 'Yes, within an alliance: United to Star Alliance, American and Alaska to oneworld, Delta to SkyTeam. Southwest isn’t in an alliance.' },
            { q: 'Which hotel status is easiest?', a: 'Hilton Gold, which comes with the Hilton Surpass and Amex Platinum cards and includes a daily food and drink credit in the US. Marriott Gold also comes with Amex Platinum.' },
            { q: 'When does status reset?', a: 'Most programs count January to December; American counts March to February. Status earned in one year usually lasts through the next.' },
          ],
        },
      ],
    },
  ],
  tools: [T.status, T.lounges, T.cards],
  updated: 'December 2026',
  checked: LEARN_READ_2,
  sources: [SRC.delta, SRC.aaMatch, SRC.rewards],
};

// ---------------------------------------------------------------- Status matches

const statusMatch: LearnGuide = {
  id: 'status-match',
  title: 'Status matches and challenges: every major airline and hotel offer',
  blurb: 'Turn the status you already hold into status with a rival, often for free. What each US airline and big hotel group offers, what you must do to keep it, and the once-only rules to plan around.',
  cover: { file: 'Cathay_Pacific_check-in_counters_at_Hong_Kong_Station_(20190129132336).jpg', path: '9/93', credit: 'N509FZ, CC BY-SA' },
  glance: [
    { icon: 'copy', label: 'Match', value: 'Status for status' },
    { icon: 'clock', label: 'Challenge', value: 'Usually 90 days to keep it' },
    { icon: 'lock', label: 'Limits', value: 'Once per 1–3 years, or life' },
    { icon: 'calendar', label: 'Best timing', value: 'Just before a busy stretch' },
  ],
  sections: [
    {
      heading: 'Match or challenge?',
      blocks: [
        { kind: 'p', text: 'Airlines and hotels want their rivals’ best customers. So many will look at the status you hold elsewhere and give you a similar tier, usually for a trial period. Almost all of today’s offers are really **challenges**: you get the tier for about three months and keep it by flying or staying a set amount in that time, far less than the normal target.' },
        {
          kind: 'cards',
          items: [
            { icon: 'copy', title: 'Status match', tag: 'Straight swap', text: 'Send proof of your status and get a similar tier for a set time, with nothing more to do. Rarer now.' },
            { icon: 'clock', title: 'Status challenge', tag: 'Earn it fast', text: 'Get the tier for a trial, often 90 days. Hit the target in that window and it stays for the rest of the year or longer.' },
          ],
        },
      ],
    },
    {
      heading: 'US airlines',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'What you get', 'To keep it', 'How often'],
          rows: [
            ['[Delta](/rewards/delta)', 'Silver, Gold or Platinum for 90 days', '$1,250 / $2,500 / $3,750 MQDs in 90 days, plus one Delta flight', 'Once every 3 years. Enrolment closes Dec 31, 2026'],
            ['[American](/rewards/american)', 'Gold to Executive Platinum for 4 months', '13,000 / 25,000 / 42,000 / 67,000 Loyalty Points every 4 months, 3 times', 'Not if you used it in the last 2 years'],
            ['[Alaska (Atmos)](/rewards/alaska)', 'Silver, Gold or Platinum for 90 days', '5,000 / 10,000 / 20,000 base points on Alaska or Hawaiian', 'Once per account, for life'],
            ['[United](/rewards/united)', 'Premier Silver to 1K, from Delta or American status', '$1,500 / $3,000 / $4,500 / $7,000 in United tickets in 90 days', 'The 2026 window closed Oct 15'],
            ['[JetBlue](/rewards/jetblue)', 'Mosaic 1 or 2 for 3 months', '10 or 25 tiles in 3 months', 'Not again for 24 months'],
            ['[Southwest](/rewards/southwest)', 'A-List or A-List Preferred for 120 days', '3 or 6 round trips, or 11,500 / 23,000 tier points', 'Once per 12 months. Registration closes Dec 30, 2026'],
          ],
          note: 'American from its own status match page; the rest from The Points Party (updated October 2026). Delta and Alaska want status earned by flying; American turns away matched, lifetime and promotional status.',
        },
        { kind: 'warn', title: 'Two close this month', text: 'Delta’s match closes on December 31, 2026 and Southwest’s registration on December 30, 2026. Southwest renames its tiers Silver, Gold and Platinum from January 1, 2027, so check its page for what comes next.' },
      ],
    },
    {
      heading: 'Hotels',
      blocks: [
        {
          kind: 'table',
          head: ['Hotel group', 'Offer', 'To keep it'],
          rows: [
            ['[Hilton Honors](/rewards/hilton)', 'Gold for 90 days, matched from another hotel program (through March 31, 2028)', '6 nights in 90 days for Gold, 12 for Diamond'],
            ['[Marriott Bonvoy](/rewards/marriott)', 'Matches from MGM, United Premier Gold+, Aeroplan 50K+ and Lufthansa Senator; or a fast-track challenge by phone (800-627-7468)', 'Challenge: 8 paid nights for Gold, 16 for Platinum, in the month plus 3'],
            ['[World of Hyatt](/rewards/hyatt)', 'No open match (the American Airlines match ended). Aeroplan members can fast-track; companies can ask for a challenge', 'Aeroplan route: 4 nights Discoverist, 10 Explorist, 20 Globalist'],
            ['[IHG One Rewards](/rewards/ihg)', 'No status match. Platinum comes with the InterContinental Ambassador program ($225 or 45,000 points)', '–'],
            ['[Wyndham Rewards](/rewards/wyndham)', 'Matches from Marriott, Hilton, Hyatt, IHG, Choice and more, for 90 days', '1 night for Gold, 4 for Platinum, 10 for Diamond'],
            ['[Choice Privileges](/rewards/choice)', 'One match per member for life, up to Platinum, by email to status_match@choicehotels.com', '–'],
          ],
          note: 'AwardWallet, updated December 15, 2026. Wyndham may turn down status that came from a credit card.',
        },
        { kind: 'tip', title: 'Card status counts for some', text: 'Hotel status from a card, like Hilton Gold from Amex Platinum, is accepted by some matches and not others. Read the offer before you rely on it. Cards that give hotel status are listed in [status, and whether to chase it](/rewards/learn/status).' },
      ],
    },
    {
      heading: 'How to apply',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Find the offer page', text: 'Search the program’s name and “status match”. Most have a form; Choice wants an email and Marriott’s challenge is by phone.' },
            { title: 'Get your proof', text: 'A screenshot of your account showing your name, member number, tier and expiry. American asks that the name on both accounts match.' },
            { title: 'Send it, then wait', text: 'United answers within days; Delta takes up to 15 business days; American and Alaska ask you to allow up to 4 weeks.' },
            { title: 'Track the challenge', text: 'The clock usually starts when you’re approved. Note the end date and how much you still need: our [status calculator](/rewards/tools/status) helps.' },
          ],
        },
      ],
    },
    {
      heading: 'Get the timing right',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Apply just before a run of trips with that airline or hotel, never just after',
            'Most offers are once in a lifetime or once every few years, so don’t spend one on a quiet month',
            'Late in the year can be best: an Alaska challenge started July to December keeps status to the end of the next year',
            'A challenge done before a big international trip can be finished in one go',
            'Your status at home stays as it is: matching takes nothing away',
          ],
        },
        { kind: 'note', title: 'Airlines abroad', text: 'Some airlines abroad sell status matches for a fee instead. Work out what the perks are worth to you before you pay.' },
      ],
    },
  ],
  tools: [T.status, T.wallet, T.programs],
  updated: 'December 2026',
  checked: LEARN_READ_2,
  sources: [SRC.aaMatch, SRC.airlineMatch, SRC.hotelMatch],
};

// ---------------------------------------------------------------- Stopovers

const stopovers: LearnGuide = {
  id: 'stopovers',
  title: 'Free stopovers and open jaws: two cities for the price of one trip',
  blurb: 'Which airlines let you stop in their home city for days at no extra fare, which throw in a free hotel, which points programs still allow stopovers on awards, and how open jaws work.',
  cover: { file: 'Bosphorus_skyline_1.jpg', path: '3/3f', credit: 'Jwslubbock, CC BY-SA' },
  glance: [
    { icon: 'clock', label: 'Layover', value: 'Under 24 hours abroad' },
    { icon: 'bed', label: 'Free hotel', value: 'Turkish, Etihad' },
    { icon: 'calendar', label: 'Longest', value: 'TAP, Iberia: 10 days' },
    { icon: 'plane', label: 'On points', value: 'Aeroplan: 5,000 points' },
  ],
  sections: [
    {
      heading: 'The words',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'clock', title: 'Layover', text: 'A connection: you change planes and carry on. On international trips airlines usually treat up to 24 hours as a connection (Aeroplan uses 24 hours abroad and 4 hours within North America).' },
            { icon: 'bed', title: 'Stopover', text: 'A planned stop of a day or more in a city on the way. On the right ticket it adds a second destination for nothing.' },
            { icon: 'shuffle', title: 'Open jaw', text: 'Flying into one city and home from another, like into Rome and out of Paris. You make your own way between them.' },
          ],
        },
      ],
    },
    {
      heading: 'Free stopovers on paid tickets',
      blocks: [
        { kind: 'p', text: 'Several airlines want you to see their home city, so they let you stop there with no extra fare. You add the stopover while booking on the airline’s own site.' },
        {
          kind: 'table',
          head: ['Airline', 'City', 'How long', 'What you get'],
          rows: [
            ['**Icelandair**', 'Reykjavík', 'Up to 7 days', 'No extra airfare, between Europe and North America'],
            ['**TAP Air Portugal**', 'Lisbon or Porto', 'Up to 10 days', 'No extra fare, partner discounts and 25% off a TAP flight within Portugal'],
            ['**Iberia**', 'Madrid', '1 to 10 days (9 nights)', 'No extra fare on any fare type, a free 2-day transport card and partner discounts'],
            ['**Turkish Airlines**', 'Istanbul', '20 hours to 7 days', 'Free hotel: 1 night (4-star) in economy, 2 nights (5-star) in business'],
            ['**Etihad**', 'Abu Dhabi or Al Ain', 'Up to 2 free nights', 'Free hotel on return Etihad tickets, plus a pass with up to 15% off attractions'],
            ['**Qatar Airways**', 'Doha', '1 to 4 nights', 'Hotel packages from US$14 a night per person'],
          ],
          note: 'Each airline’s own stopover page, read December 18, 2026. Turkish gives 2 nights in economy and 3 in business if your trip starts in the US and some Asian countries.',
        },
        {
          kind: 'bars',
          items: [
            { label: '1 night', value: 14, second: 83 },
            { label: '2 nights', value: 23, second: 162 },
            { label: '3 nights', value: 49, second: 255 },
            { label: '4 nights', value: 76, second: 348 },
          ],
          legend: ['Standard hotel', 'Luxury hotel'],
          unit: '$',
          note: 'Qatar stopover packages, from-prices in US dollars per person (Qatar Airways, December 2026). Premium and beach hotels sit in between.',
        },
      ],
    },
    {
      heading: 'The rules on the free hotels',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Turkish Airlines', 'Etihad', 'Qatar Airways'],
          rows: [
            ['**Ticket**', 'International trip via Istanbul, all on Turkish, ticket starting 235; not N or R fares', 'Return Etihad tickets via Abu Dhabi (some one-ways); not travel agent bookings', 'Qatar Airways or codeshare tickets'],
            ['**Stop length**', '20 hours to 7 days', 'Up to 2 free nights', 'At least 12 hours, up to 4 nights'],
            ['**Book by**', '72 hours before your first flight', 'Call 3+ days before you fly, or book with the flight', 'With the flight, in one booking'],
            ['**Watch for**', 'Once per trip; not for under-18s travelling alone', 'You need a UAE visa or visa on arrival', 'No refund once travel starts'],
          ],
        },
        { kind: 'warn', title: 'Check entry rules', text: 'A stopover means entering the country. Check whether you need a visa for Türkiye, the UAE or Qatar on your passport before you book. Our [country pages](/resources/countries) have the basics for US passports.' },
      ],
    },
    {
      heading: 'Stopovers on points',
      blocks: [
        { kind: 'p', text: 'Most programs now price awards one way, so you can always build your own stop from two one-way awards. A few still allow a stopover inside one award, which can make the second city nearly free.' },
        {
          kind: 'table',
          head: ['Program', 'Award stopover rule'],
          rows: [
            ['[Air Canada Aeroplan](/rewards/aeroplan)', 'One per direction, even on one-ways, for 5,000 points; up to 45 days; not within the US or Canada'],
            ['[Flying Blue](/rewards/flying-blue)', 'One free stopover per one-way award, partners included; booked by phone'],
            ['[Atmos Rewards (Alaska)](/rewards/alaska)', 'Free stopovers on awards between regions, up to two on a round trip'],
            ['[ANA Mileage Club](/rewards/ana)', 'One on a round-trip award (not if starting in Japan)'],
            ['[Singapore KrisFlyer](/rewards/singapore)', 'Saver: one on a round trip, none on one-ways. Advantage: two on a round trip or one one-way'],
            ['[Turkish Miles&Smiles](/rewards/turkish)', 'One free Istanbul stopover on a round trip, by phone'],
            ['[Emirates Skywards](/rewards/emirates)', 'Dubai stopovers on one-ways in the Flex Plus band (all first class awards)'],
            ['**United, American, Delta**', 'No award stopovers. United’s Excursionist Perk has ended'],
          ],
          note: 'Aeroplan from its own flight reward policy and AwardWallet; the rest from One Mile at a Time (September 2026).',
        },
        { kind: 'tip', title: 'Use a hub on purpose', text: 'Going to India, Africa or Southeast Asia? Route through Istanbul, Doha or Abu Dhabi on a day that suits you and spend two nights there on the way.' },
      ],
    },
    {
      heading: 'Making an open jaw work',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Search multi-city', text: 'On the airline site or in our [flight search](/flights/search), pick multi-city: home to city A, then city B to home.' },
            { title: 'Compare with two one-ways', text: 'On points, two one-ways usually cost the same as an open jaw and give you more choice.' },
            { title: 'Price the gap', text: 'A train or short flight between the two cities usually costs less than going back the way you came. See [rail passes](/how-to/rail-passes).' },
          ],
        },
        { kind: 'warn', title: 'Don’t skip flights', text: 'Missing a leg of a ticket on purpose can cancel the rest of it. Book only what you’ll fly.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What’s the difference between a layover and a stopover?', a: 'A layover is a connection, usually under 24 hours on international trips. A stopover is a planned stop of a day or more, which on many tickets would cost extra.' },
            { q: 'Which airline gives a free hotel on a stopover?', a: 'Turkish Airlines (1 night in economy, 2 in business, more from the US) and Etihad (up to 2 nights). Qatar sells low-cost packages from US$14.' },
            { q: 'Can I add a stopover to an award ticket?', a: 'With Aeroplan for 5,000 points, free with Flying Blue on one-ways, and on round trips with ANA, Singapore and Turkish. Not with United, American or Delta.' },
            { q: 'Do I leave the airport on a stopover?', a: 'Yes, you go through immigration, so you need any visa the country asks of your passport.' },
          ],
        },
      ],
    },
  ],
  tools: [T.search, T.spots, T.programs],
  updated: 'December 2026',
  checked: LEARN_READ_2,
  sources: [SRC.turkish, SRC.etihad, SRC.qatar, SRC.tap, SRC.iberia, SRC.icelandair, SRC.aeroplan, SRC.awardStops],
};

export const CHECKED_LEARN_2: LearnGuide[] = [transfers, worth, status, statusMatch, stopovers];

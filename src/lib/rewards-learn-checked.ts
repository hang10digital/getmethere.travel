import type { LearnGuide } from './rewards-learn';
import { REWARDS } from './rewards-data';
import { LEARN_TOOLS as T } from './rewards-learn-tools';
import { gmailStatementQuery, STATEMENT_SENDERS, STATEMENT_SUBJECTS } from './statement-senders';

/**
 * Data health batch 11, part 2 (December 18, 2026): seven points how-tos rewritten from pages read that day
 * (`sources`, `checked`): alliances (Wikipedia member lists, oneworld and SkyTeam benefit pages), finding award
 * seats (point.me, Thrifty Traveler, AwardWallet), points basics (Wikipedia), buying points (One Mile at a
 * Time, The Points Guy), earning without flying (AwardWallet dining, portal and Marriott guides), expiry and
 * pooling (AwardWallet, Nov–Dec 2026) and statement emails (Google, Microsoft and Apple help pages). Transfer
 * partners come from rewards-data.ts, which is checked against each program's own pages. Swapped into
 * FIRST_LEARN by id (rewards-learn.ts).
 */

export const LEARN_READ = '2026-12-18';

const wiki = (title: string) => ({ label: `Wikipedia: ${title.replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${title}` });

const SRC = {
  pointMe: { label: 'point.me: when do airlines release award seats? (Jun 2024)', url: 'https://www.point.me/insights/when-do-airlines-release-award-seats/' },
  thrifty: { label: 'Thrifty Traveler: when to book award availability (Apr 2025)', url: 'https://thriftytraveler.com/guides/points/when-to-book-award-availability' },
  surcharges: { label: 'AwardWallet: airlines without fuel surcharges on awards (Jul 2026)', url: 'https://awardwallet.com/blog/airlines-no-surcharges-award-flights/' },
  pooling: { label: 'AwardWallet: family points pooling (Dec 2026)', url: 'https://awardwallet.com/blog/family-pooling-points/' },
  expiry: { label: 'AwardWallet: points and miles expiration policies (May 2026)', url: 'https://awardwallet.com/blog/guide-points-miles-expiration-policies' },
  dining: { label: 'AwardWallet: beginner’s guide to dining programs (Dec 2026)', url: 'https://awardwallet.com/blog/beginners-guide-to-dining-programs/' },
  portals: { label: 'AwardWallet: beginner’s guide to shopping portals (Nov 2025)', url: 'https://awardwallet.com/shopping/beginners-guide-to-shopping-portals/' },
  marriott: { label: 'AwardWallet: Marriott transfer partners (Apr 2026)', url: 'https://awardwallet.com/blog/marriott-transfer-partners' },
  buyCard: { label: 'One Mile at a Time: which card to buy points with (Jan 2026)', url: 'https://onemileatatime.com/reviews/credit-cards/credit-card-buy-points/' },
  whenBuy: { label: 'The Points Guy: when to buy points and miles (Jul 2026)', url: 'https://thepointsguy.com/guide/when-to-buy-points-miles/' },
  aeroplanPolicy: { label: 'Air Canada: Aeroplan flight reward policy (CA$39 partner booking fee)', url: 'https://www.aircanada.com/us/en/aco/home/aeroplan/legal/aeroplan-flight-reward-policy.html' },
  aaTerms: { label: 'American Airlines: AAdvantage terms and conditions (sections 6.A and 6.H)', url: 'https://www.aa.com/web/i18n/aadvantage-program/aadvantage-terms-and-conditions.html' },
  oneworld: { label: 'oneworld: status benefits', url: 'https://oneworld.com/ffp/oneworld-benefits' },
  skyteam: { label: 'SkyTeam: frequent flyer benefits', url: 'https://skyteam.com/en/frequent-flyers/' },
  gmail: { label: 'Google: automatically forward Gmail messages', url: 'https://support.google.com/mail/answer/10957' },
  outlook: { label: 'Microsoft: use rules to automatically forward messages', url: 'https://support.microsoft.com/en-us/outlook/mail/use-rules-to-automatically-forward-messages' },
  icloud: { label: 'Apple: set up rules to filter email on iCloud.com', url: 'https://support.apple.com/guide/icloud/set-up-filtering-rules-mm6b1a3f8a/icloud' },
  rewards: { label: 'Getmethere program guides (each checked against the program’s own pages)', url: 'https://getmetheretravel1.vercel.app/rewards/airlines' },
};

// ---------------------------------------------------------------- Transfer partners, from rewards-data.ts

const BANKS = REWARDS.filter((r) => r.kind === 'card' && r.transfers?.length);
const bankShort: Record<string, string> = { 'amex-mr': 'Amex', 'chase-ur': 'Chase', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };

/** Which banks' points move to a program (a rewards-data id, or a partner named in the transfer lists). */
export const banksTo = (to: string): string[] => BANKS.filter((b) => b.transfers!.some((t) => t.to === to)).map((b) => bankShort[b.id] ?? b.by);
const banksText = (to: string) => banksTo(to).join(', ') || 'None';
const programName = (id: string) => REWARDS.find((r) => r.id === id)?.name ?? id;

// ---------------------------------------------------------------- Alliances

/** Members (Wikipedia member tables, read December 18, 2026). */
const MEMBERS = {
  star: ['Aegean', 'Air Canada', 'Air China', 'Air India', 'Air New Zealand', 'ANA', 'Austrian', 'Avianca', 'Brussels Airlines', 'Copa', 'Croatia Airlines', 'EgyptAir', 'Ethiopian', 'EVA Air', 'ITA Airways', 'LOT Polish', 'Lufthansa', 'Shenzhen Airlines', 'Singapore Airlines', 'South African Airways', 'Swiss', 'TAP Air Portugal', 'Thai Airways', 'Turkish Airlines', 'United'],
  oneworld: ['Alaska Airlines (with Hawaiian)', 'American', 'British Airways', 'Cathay Pacific', 'Fiji Airways', 'Finnair', 'Iberia', 'Japan Airlines', 'Malaysia Airlines', 'Oman Air', 'Qantas', 'Qatar Airways', 'Royal Air Maroc', 'Royal Jordanian', 'SriLankan'],
  skyteam: ['Aerolíneas Argentinas', 'Aeroméxico', 'Air Europa', 'Air France', 'China Airlines', 'China Eastern', 'Delta', 'Garuda Indonesia', 'Kenya Airways', 'KLM', 'Korean Air', 'Middle East Airlines', 'Saudia', 'SAS', 'TAROM', 'Vietnam Airlines', 'Virgin Atlantic', 'XiamenAir'],
};

const alliances: LearnGuide = {
  id: 'alliances',
  title: 'Airline alliances explained: Star Alliance, oneworld and SkyTeam',
  blurb: 'Who’s in each alliance, what elite status gets you across it, and which bank points book each group, so you can earn with one airline and fly another.',
  cover: { file: 'Air_Canada_A330_Star_Alliance_Livery_Landing_At_YYZ.jpg', path: '8/8f', credit: 'Eileen dover019, CC0' },
  glance: [
    { icon: 'globe', label: 'Alliances', value: 'Star, oneworld, SkyTeam' },
    { icon: 'plane', label: 'Biggest', value: `Star Alliance, ${MEMBERS.star.length} airlines` },
    { icon: 'copy', label: 'Key idea', value: 'Earn on one, fly another' },
    { icon: 'users', label: 'Not in one', value: 'Emirates, JetBlue' },
  ],
  sections: [
    {
      heading: 'What an alliance does for you',
      blocks: [
        { kind: 'p', text: 'An alliance is a group of airlines that agree to work together. Three things follow for travellers: you can **earn** miles in one member’s program when you fly another, you can **spend** those miles on flights of other members, and your **elite status** is recognised across the group.' },
        {
          kind: 'cards',
          items: [
            { icon: 'plus', title: 'Earn anywhere', text: 'Fly Lufthansa and put your United MileagePlus number on the booking: the miles go to United.' },
            { icon: 'wallet', title: 'Spend anywhere', text: 'Book a Swiss or ANA flight with United or Air Canada Aeroplan miles. Each program prices partner flights its own way, so compare.' },
            { icon: 'up', title: 'Status travels', text: 'Top-tier status with one member opens lounges and priority lanes across the alliance on international trips.' },
          ],
        },
        {
          kind: 'bars',
          items: [
            { label: 'Star Alliance', value: 762 },
            { label: 'SkyTeam', value: 630 },
            { label: 'oneworld', value: 535 },
          ],
          suffix: 'M',
          note: 'Passengers carried in 2019, in millions (Wikipedia: airline alliance). Star Alliance was founded in 1997, oneworld in 1999 and SkyTeam in 2000.',
        },
      ],
    },
    {
      heading: 'Who’s in each alliance',
      blocks: [
        {
          kind: 'table',
          head: ['Alliance', 'Members'],
          rows: [
            [`**Star Alliance** (${MEMBERS.star.length})`, MEMBERS.star.join(', ')],
            [`**oneworld** (${MEMBERS.oneworld.length})`, MEMBERS.oneworld.join(', ')],
            [`**SkyTeam** (${MEMBERS.skyteam.length})`, MEMBERS.skyteam.join(', ')],
          ],
          note: 'Wikipedia member lists, read December 18, 2026. 2026 changes: ITA Airways joined Star Alliance on April 1, Hawaiian joined oneworld on April 23, and Asiana left Star Alliance on December 17 after merging into Korean Air. Philippine Airlines is due to join oneworld in 2027.',
        },
        { kind: 'airlines', codes: ['UA', 'AA', 'DL', 'AS', 'AC', 'LH', 'BA', 'AF'] },
      ],
    },
    {
      heading: 'What your status gets you across the alliance',
      blocks: [
        {
          kind: 'table',
          head: ['Tier', 'Lounges', 'Extra checked bag', 'Also'],
          rows: [
            ['**Star Alliance Silver**', 'No', 'No', 'Priority waitlist and airport standby'],
            ['**Star Alliance Gold**', 'Yes, designated lounges', 'Yes', 'Priority check-in, bags and standby'],
            ['**oneworld Ruby**', 'No', 'No', 'Business check-in, preferred seats, priority waitlist'],
            ['**oneworld Sapphire**', 'Business lounges', '15 kg or 1 bag', 'Priority boarding and bags'],
            ['**oneworld Emerald**', 'First and business lounges', '20 kg or 1 bag', 'First check-in, fast track at some airports'],
            ['**SkyTeam Elite**', 'No', '10 kg or 1 bag', 'Priority check-in, bag drop and boarding'],
            ['**SkyTeam Elite Plus**', 'Yes, on international trips, plus a guest', '20 kg or 1 bag', 'Fast track where offered, bags off first'],
          ],
          note: 'oneworld and SkyTeam benefit pages; Star Alliance from Wikipedia (the Star Alliance site didn’t load). Each program decides which of its tiers matches.',
        },
        { kind: 'tip', title: 'Which of your tiers counts', text: 'Each program maps its own tiers to the alliance ones. See [elite status, explained](/rewards/learn/status).' },
      ],
    },
    {
      heading: 'Which bank points book each alliance',
      blocks: [
        { kind: 'p', text: 'Most bank points can’t go straight to every US airline, but they reach partners in the same alliance, which can book the same seats. Chase points, for example, move to Air Canada Aeroplan as well as United, and Aeroplan books United flights.' },
        {
          kind: 'table',
          head: ['Alliance', 'Program', 'Bank points that move there'],
          rows: [
            ['Star Alliance', programName('united'), banksText('united')],
            ['Star Alliance', programName('aeroplan'), banksText('aeroplan')],
            ['Star Alliance', programName('lifemiles'), banksText('lifemiles')],
            ['Star Alliance', programName('turkish'), banksText('turkish')],
            ['Star Alliance', programName('singapore'), banksText('singapore')],
            ['oneworld', programName('american'), banksText('american')],
            ['oneworld', programName('alaska'), banksText('alaska')],
            ['oneworld', programName('british-airways'), banksText('british-airways')],
            ['oneworld', programName('qatar'), banksText('qatar')],
            ['oneworld', programName('cathay'), banksText('cathay')],
            ['SkyTeam', programName('delta'), banksText('delta')],
            ['SkyTeam', programName('flying-blue'), banksText('flying-blue')],
            ['SkyTeam', programName('virgin-atlantic'), banksText('virgin-atlantic')],
          ],
          note: 'From our transfer chart, checked against each bank’s partner page in December 2026.',
        },
        { kind: 'tip', title: 'One program per alliance', text: 'Credit every flight in an alliance to a single program you’ll actually use, so the miles add up to a trip instead of sitting in five accounts.' },
      ],
    },
    {
      heading: 'Partners outside the alliances',
      blocks: [
        { kind: 'p', text: 'Airlines also make one-off deals. **Emirates** isn’t in an alliance but partners with airlines one by one, and **JetBlue** isn’t in one either but works with United through its Blue Sky partnership. Each [program guide](/rewards/airlines) lists its partners.' },
        {
          kind: 'compare',
          good: { title: 'Do', items: ['Search partner flights on the site of the program whose miles you’ll spend', 'Compare two programs in the same alliance: they price the same seat differently', 'Check the cash part: some programs add big surcharges on certain partners'] },
          poor: { title: 'Avoid', items: ['Spreading miles across programs you’ll never use', 'Assuming a cheap fare earns full miles on a partner', 'Moving bank points before you’ve seen the seat'] },
        },
      ],
    },
  ],
  tools: [T.chart, T.transfer, T.programs],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [
    wiki('Star_Alliance'),
    wiki('Oneworld'),
    wiki('SkyTeam'),
    wiki('Airline_alliance'),
    SRC.oneworld,
    SRC.skyteam,
    SRC.rewards,
  ],
};

// ---------------------------------------------------------------- Finding award seats

/** Days before departure each program opens award booking: point.me (Jun 2024) and Thrifty Traveler (Apr 2025). */
const WINDOWS: { name: string; href: string; pointMe: number; thrifty: number }[] = [
  { name: 'American AAdvantage', href: '/rewards/american', pointMe: 331, thrifty: 331 },
  { name: 'Delta SkyMiles', href: '/rewards/delta', pointMe: 331, thrifty: 331 },
  { name: 'Alaska (now Atmos Rewards)', href: '/rewards/alaska', pointMe: 331, thrifty: 330 },
  { name: 'United MileagePlus', href: '/rewards/united', pointMe: 337, thrifty: 337 },
  { name: 'Air Canada Aeroplan', href: '/rewards/aeroplan', pointMe: 353, thrifty: 355 },
  { name: 'British Airways Club', href: '/rewards/british-airways', pointMe: 354, thrifty: 355 },
  { name: 'Air France-KLM Flying Blue', href: '/rewards/flying-blue', pointMe: 359, thrifty: 359 },
  { name: 'Virgin Atlantic Flying Club', href: '/rewards/virgin-atlantic', pointMe: 360, thrifty: 331 },
];

const awardSeats: LearnGuide = {
  id: 'award-seats',
  title: 'Finding award seats: when they open, where to search and the fees to watch',
  blurb: 'How many days out each program opens award booking, why partners can see different seats, how to search like a pro, and which programs add fuel surcharges.',
  cover: { file: 'Departure_board_at_Geneva_Airport.jpg', path: 'c/cf', credit: 'Tiia Monto, CC BY-SA' },
  glance: [
    { icon: 'calendar', label: 'Seats open', value: '330–361 days out' },
    { icon: 'clock', label: 'Second chance', value: 'Close to departure' },
    { icon: 'search', label: 'Best trick', value: 'Flexible dates' },
    { icon: 'info', label: 'Watch for', value: 'Fuel surcharges' },
  ],
  sections: [
    {
      heading: 'Why award seats are hard to find',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'lock', title: 'Airlines choose', text: 'Each airline decides how many seats on a flight it sells for points, using the same revenue tools it uses for fares.' },
            { icon: 'users', title: 'Members can see more', text: 'Some airlines give their own members more seats than partners see: United, for example, gives its own cardmembers extra saver award seats.' },
            { icon: 'up', title: 'Premium cabins go first', text: 'Business class on popular routes is booked up soon after the calendar opens.' },
          ],
        },
      ],
    },
    {
      heading: 'When seats open',
      blocks: [
        { kind: 'p', text: 'Each program opens award booking a set number of days before the flight. On popular routes, be ready the morning they open. Points sites count these slightly differently, so both counts are below.' },
        {
          kind: 'bars',
          items: WINDOWS.map((w) => ({ label: w.name, value: w.pointMe, second: w.thrifty, href: w.href })),
          legend: ['point.me (2024)', 'Thrifty Traveler (2025)'],
          suffix: ' days',
          note: 'Days before departure. Programs change these now and then. Virgin Atlantic is where the two counts differ most.',
        },
        { kind: 'tip', title: 'Booking a partner flight?', text: 'Go by the shorter of the two windows: the program you pay with and the airline you fly both have to have opened.' },
        { kind: 'note', title: 'Missed it? Look again late', text: 'point.me says most airlines now hold seats until just before departure, and some release unsold business class close in (Air New Zealand a few weeks out, Lufthansa first class two or three days out). Thrifty Traveler says United business class is one of the most consistent last-minute finds.' },
      ],
    },
    {
      heading: 'Search like a pro',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Search a range of dates', text: 'A day either side often turns up seats a fixed-date search misses. Most award calendars show a month at a time.' },
            { title: 'Search where you’ll pay', text: 'Look in the program whose points you’ll spend, not just the airline you’ll fly. Partners see different seats.' },
            { title: 'Try connections and nearby airports', text: 'A stop at a hub, or flying from the next city, can open seats a nonstop search won’t.' },
            { title: 'Book one way at a time', text: 'Most programs price awards one way, so you can fly out on one airline and home on another.' },
            { title: 'Let a search tool watch for you', text: 'Award search sites like point.me, seats.aero and Roame search many programs at once.' },
          ],
        },
      ],
    },
    {
      heading: 'Watch the fees',
      blocks: [
        { kind: 'p', text: 'Every award has taxes. Some programs also pass on **carrier-imposed surcharges** (often called fuel surcharges), which can make a “free” flight cost hundreds of dollars.' },
        {
          kind: 'table',
          head: ['Program', 'Surcharges on awards'],
          rows: [
            ['[United MileagePlus](/rewards/united)', '**None** on United or partners'],
            ['[Air Canada Aeroplan](/rewards/aeroplan)', '**None** since 2020; CA$39 partner booking fee'],
            ['[Avianca LifeMiles](/rewards/lifemiles)', '**None**; $25 a ticket on partner flights'],
            ['[American AAdvantage](/rewards/american)', 'High on British Airways, moderate on Iberia, none on others'],
            ['[British Airways Club](/rewards/british-airways)', 'High on BA (up in Dec 2025); none on American or Alaska'],
            ['[Atmos Rewards](/rewards/alaska)', '$20 partner fee each way; taxes vary by airline'],
            ['[Delta SkyMiles](/rewards/delta)', 'On Delta, Air France, KLM, ITA and Virgin flights from Europe and some partners'],
            ['[Flying Blue](/rewards/flying-blue)', 'On every airline except Delta and Aeroméxico (up in Mar 2026)'],
            ['[Virgin Atlantic Flying Club](/rewards/virgin-atlantic)', 'On Virgin, Air France, KLM and others (up in Apr 2026)'],
          ],
          note: 'AwardWallet’s surcharge list, July 2026.',
        },
        { kind: 'tip', title: 'Every program’s fees', text: 'More in [award taxes and fuel surcharges](/rewards/learn/award-surcharges).' },
        { kind: 'warn', title: 'Check the cash before moving points', text: 'Look at the total, points and cash together, on the booking screen. If the cash part is high, try another program that books the same seat.' },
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
            'Each point is worth at least our usual value ([check it](/rewards/tools/award-value))',
            'You’ll move exactly the points you need, then book straight away: bank transfers can’t be undone',
            'The flight goes into your trip, so everyone sees it',
          ],
        },
      ],
    },
  ],
  tools: [T.deals, T.search, T.worth, T.alerts],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [SRC.pointMe, SRC.thrifty, SRC.surcharges, SRC.aeroplanPolicy, wiki('Frequent-flyer_program'), SRC.rewards],
};

// ---------------------------------------------------------------- Points basics

const basics: LearnGuide = {
  id: 'basics',
  title: 'Points and miles, the basics: the three kinds, how people earn and where they go furthest',
  blurb: 'Airline miles, hotel points and bank points, why bank points are the flexible ones, how most points are earned today, and the good and poor ways to spend them.',
  cover: { file: 'Oben_Wolken_Unten_Wolken_(237602213).jpeg', path: 'b/bf', credit: 'Falk Wussow, CC BY-SA' },
  glance: [
    { icon: 'wallet', label: 'Start with', value: 'One bank program' },
    { icon: 'plane', label: 'Best value', value: 'Long flights, premium seats' },
    { icon: 'x', label: 'Poor value', value: 'Gift cards, shopping' },
    { icon: 'calendar', label: 'Since', value: '1981 (AAdvantage)' },
  ],
  sections: [
    {
      heading: 'Three kinds of points',
      blocks: [
        { kind: 'p', text: 'Loyalty programs started with American’s AAdvantage in 1981. Today there are three kinds of points worth knowing, and the difference between them decides how flexible your balance is.' },
        {
          kind: 'cards',
          items: [
            { icon: 'plane', title: 'Airline miles', tag: 'Locked in', text: 'United MileagePlus, Flying Blue and the like. They book flights on that airline and its partners.' },
            { icon: 'bed', title: 'Hotel points', tag: 'Locked in', text: 'World of Hyatt, Marriott Bonvoy and others. They book free nights in that group’s hotels.' },
            { icon: 'wallet', title: 'Bank points', tag: 'Flexible', text: `Amex, Chase, Capital One, Citi and Bilt. They move to many airlines and hotels when you need them: Chase alone reaches ${REWARDS.find((r) => r.id === 'chase-ur')?.transfers?.length ?? 0} programs.` },
          ],
        },
        { kind: 'tip', title: 'Collect bank points first', text: 'Bank points don’t commit you to anything until you move them, so you can wait for the right trip and pick the program that prices it best. See the [transfer chart](/rewards/transfers).' },
      ],
    },
    {
      heading: 'How people earn',
      blocks: [
        { kind: 'p', text: 'Programs once gave miles for distance flown. Now most US airlines earn by what you pay, and elite status went the same way: Delta in 2014, United in 2015 and American in 2016. For many people, more points now come from co-branded and bank credit cards than from flying.' },
        {
          kind: 'table',
          head: ['Way to earn', 'Good to know'],
          rows: [
            ['**Card welcome offers**', 'A big one-time bonus after a set spend. See [card welcome offers](/rewards/cards).'],
            ['**Everyday card spending**', 'Bonus categories like dining and travel earn more. [Which card for what](/rewards/tools/best-card).'],
            ['**Flying**', 'Usually earned by what the fare costs, so cheap fares earn little.'],
            ['**Hotel stays**', 'Status adds a bonus on top.'],
            ['**Shopping and dining programs**', 'Small extras on things you’d buy anyway. [How](/rewards/learn/earn-without-flying).'],
          ],
        },
      ],
    },
    {
      heading: 'What points are worth',
      blocks: [
        { kind: 'p', text: 'A point is worth what it saves you. Our usual values for each program are below; an award that gets you more than this per point is a good use.' },
        { kind: 'values' },
        { kind: 'formula' },
      ],
    },
    {
      heading: 'Where points go furthest',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Good uses', items: ['Business class on long flights', 'Hotels in expensive cities or busy weeks', 'Flights that cost a lot in cash, like holidays or last-minute trips', 'Moving bank points to a partner for a specific award'] },
          poor: { title: 'Poor uses', items: ['Gift cards and merchandise', 'Paying at checkout in online shops', 'Cheap economy flights you could easily pay for', 'Points kept “for later”: programs can raise prices at any time'] },
        },
        { kind: 'warn', title: 'Points lose value', text: 'Program terms let airlines change award prices whenever they like (AAdvantage’s terms allow changes “even if the changes affect the value of AAdvantage Rewards and Benefits” already earned, status included). Earn with a trip in mind. See [when programs devalue](/rewards/learn/when-programs-devalue).' },
      ],
    },
    {
      heading: 'Your first five steps',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pick one bank program', text: 'Choose the bank points that fit the cards you have or want. Our [program guides](/rewards) compare them.' },
            { title: 'Join the free programs you use', text: 'Sign up for the airline and hotel programs you actually fly and stay with. It costs nothing.' },
            { title: 'Add it all to your wallet', text: 'Put your cards, programs and status in [your wallet](/settings/wallet) so we can show what you can use on each trip.' },
            { title: 'Pick a dream trip', text: 'Look at [points deals](/flights/points) to see what a trip you’d love costs in points.' },
            { title: 'Check before you book', text: 'Compare the award with the cash price. If the points are worth less than usual, pay cash.' },
          ],
        },
        { kind: 'note', title: 'The words', text: 'Saver award, transfer partner, surcharge, status: see [points words, explained](/rewards/learn/points-glossary).' },
      ],
    },
  ],
  tools: [T.programs, T.wallet, T.deals],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [wiki('Frequent-flyer_program'), SRC.aaTerms, SRC.rewards],
};

// ---------------------------------------------------------------- Buying points

const buyingPoints: LearnGuide = {
  id: 'buying-points',
  title: 'When buying points and miles makes sense (and when it doesn’t)',
  blurb: 'Buying miles “for later” is usually a poor deal. Topping up for an award you’ve found, during a sale, can be a great one. How to do the maths, and which card to pay with.',
  cover: { file: '19th_century_money_box.jpg', path: 'd/d6', credit: 'Prolete, CC0' },
  glance: [
    { icon: 'x', label: 'Usually', value: 'Not without a trip in mind' },
    { icon: 'check', label: 'Worth it', value: 'Topping up for one award' },
    { icon: 'tag', label: 'Wait for', value: 'A sale, often half price' },
    { icon: 'sliders', label: 'Rule', value: 'Price under our value' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Buy points when **the price per point is below what you’ll get out of them** on a specific award you can book now. The Points Guy puts it plainly: it “rarely makes sense to purchase points or miles if you don’t plan to redeem them immediately.” Programs run sales regularly, often at about half price, so wait for one if you can.' },
      ],
    },
    {
      heading: 'Do the maths',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Find the award first', text: 'Hold it if the program lets you. Note the points and the cash fees.' },
            { title: 'Price the points', text: 'Divide what you pay by the points you get, bonus included. 50,000 Aeroplan points at 2.6¢ with a 100% bonus is 100,000 points, or 1.3¢ each.' },
            { title: 'Compare with what they replace', text: 'Use [Is it worth it?](/rewards/tools/award-value): buy only if each point gets you more than it costs. Count the award’s taxes and fees in the cost.' },
          ],
        },
        { kind: 'formula' },
        { kind: 'values' },
      ],
    },
    {
      heading: 'When it works, and when it doesn’t',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Buy when', items: ['You’ve found a seat or room and are a few points short', 'A sale brings the price under our value for those points', 'It’s a premium seat that costs thousands in cash', 'Bank points can’t fill the gap'] },
          poor: { title: 'Don’t buy when', items: ['You have no trip in mind yet', 'The cash fare is cheap anyway', 'You could transfer bank points instead', 'The award adds big carrier surcharges'] },
        },
        { kind: 'warn', title: 'Points lose value', text: 'Programs can raise award prices at any time. Points bought today can book less next year. See [when programs devalue](/rewards/learn/when-programs-devalue).' },
      ],
    },
    {
      heading: 'Bought miles don’t earn status',
      blocks: [
        { kind: 'p', text: 'Buying miles adds to your balance, not your elite status. American’s AAdvantage terms say miles from Buy Miles, Gift Miles and Transfer Miles count only as bonus miles and earn no Loyalty Points, which is what status is based on. One small upside: a purchase counts as account activity, and on AAdvantage that keeps your miles from expiring for another 24 months.' },
      ],
    },
    {
      heading: 'Which card to pay with',
      blocks: [
        { kind: 'p', text: 'How the purchase shows on your card statement depends on who sells the points. Most programs sell through **Points.com**, so the charge usually isn’t coded as travel. American and Delta sell their own, so it codes like an airfare.' },
        {
          kind: 'table',
          head: ['Who sells them', 'Programs', 'Pay with'],
          rows: [
            ['**The airline itself**', 'American AAdvantage, Delta SkyMiles', 'A card that earns extra on airfare'],
            ['**Points.com**', 'Aeroplan, Flying Blue, Alaska, LifeMiles, British Airways, Emirates, Etihad, Finnair, Iberia, JetBlue, Qatar, Southwest, United, Choice, Hilton, IHG, Marriott, Hyatt, Wyndham', 'Your best card for everyday spending'],
          ],
          note: 'One Mile at a Time, updated January 2026.',
        },
      ],
    },
    {
      heading: 'Before you buy',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Check our [transfer chart](/rewards/transfers): bank points can often fill the gap',
            'Look for a sale or bonus: some programs, like Aeroplan, run their biggest one about once a year',
            'Check how many points you can buy a year and how fast they arrive',
            'Buy the smallest amount that completes the booking you’re making today',
          ],
        },
      ],
    },
  ],
  tools: [T.worth, T.chart, T.bonuses],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [SRC.aaTerms, SRC.whenBuy, SRC.buyCard, wiki('Frequent-flyer_program')],
};

// ---------------------------------------------------------------- Earning without flying

const earnWithoutFlying: LearnGuide = {
  id: 'earn-without-flying',
  title: 'Earning points without flying: dining programs, shopping portals, hotels and more',
  blurb: 'How airline and hotel dining programs pay up to 5 miles a dollar at restaurants, how shopping portals stack on top of your card, and how hotel points and rent turn into miles.',
  cover: { file: 'Galeria_shopping_mall_interior_01.jpg', path: 'a/ae', credit: 'MBH, CC BY' },
  glance: [
    { icon: 'wallet', label: 'Biggest', value: 'Card welcome offers' },
    { icon: 'utensils', label: 'Dining', value: 'Up to 5 miles a dollar' },
    { icon: 'tag', label: 'Shopping', value: 'Portals stack on your card' },
    { icon: 'bed', label: 'Hotel → airline', value: 'Marriott 3:1, + bonus' },
  ],
  sections: [
    {
      heading: 'Where most points come from',
      blocks: [
        { kind: 'p', text: 'For many people, more points now come from credit cards than from flying. On top of what a card earns, airlines and hotels run **dining programs** and **shopping portals** that add more miles to things you’d buy anyway.' },
        {
          kind: 'cards',
          items: [
            { icon: 'wallet', title: 'Card welcome offers', tag: 'Biggest', text: 'One offer can be worth more than years of flying. Compare them on [Cards](/rewards/cards).' },
            { icon: 'check', title: 'Everyday card spending', tag: 'Steady', text: 'Put bills, groceries and dining on a card that earns extra in those groups.' },
            { icon: 'utensils', title: 'Dining programs', tag: 'Set and forget', text: 'Link a card once and earn miles at participating restaurants.' },
            { icon: 'tag', title: 'Shopping portals', tag: 'Stacks', text: 'Start at the program’s shopping site before you buy online.' },
          ],
        },
      ],
    },
    {
      heading: 'Dining programs',
      blocks: [
        { kind: 'p', text: 'Sign up, link a credit or debit card, and pay with it at a participating restaurant: the miles come **on top of** what your card earns. Most programs have three levels: the lowest for members who opt out of emails, a middle level for those who opt in, and VIP after 11 dining visits in a calendar year.' },
        {
          kind: 'table',
          head: ['Program', 'Base / emails on / VIP'],
          rows: [
            ['**AAdvantage Dining** (American)', '1 / 3 / 5 miles a dollar'],
            ['**MileagePlus Dining** (United)', '0.5 / 3 / 5 miles a dollar'],
            ['**SkyMiles Dining** (Delta)', '0.5 / 3 / 5 miles a dollar'],
            ['**Atmos Rewards Dining** (Alaska)', '0.5 / 3 / 5 points a dollar'],
            ['**Rapid Rewards Dining** (Southwest)', '0.5 / 3 points a dollar, plus 10 a review'],
            ['**TrueBlue Dining** (JetBlue)', '1 / 3 points a dollar'],
            ['**Hilton Honors Dining**', '2 / 5 / 8 points a dollar'],
            ['**IHG Dine & Earn**', '1 / 5 / 8 points a dollar'],
            ['**Marriott Eat Around Town**', '4 points a dollar, 6 for elites'],
          ],
          note: 'AwardWallet’s dining program guide, December 2026. “0.5” = 1 mile per $2.',
        },
        { kind: 'warn', title: 'One card, one program', text: 'A card can generally be registered with only one of these programs at a time (most are run by the same company, Rewards Network). To join several, link a different card to each.' },
      ],
    },
    {
      heading: 'Shopping portals',
      blocks: [
        { kind: 'p', text: 'Stores pay the portal a commission and the portal passes part of it to you as miles. You earn those on top of your card’s points and any coupon code. Every big US airline has one: AAdvantage eShopping, MileagePlus Shopping, SkyMiles Shopping, Atmos Rewards Shopping, Rapid Rewards Shopping and TrueBlue Shopping.' },
        {
          kind: 'steps',
          items: [
            { title: 'Compare rates first', text: 'Rates change often. Cashback Monitor and evreward show what every portal pays for a store that day.' },
            { title: 'Start with an empty cart', text: 'Click through from the portal, then add items. Don’t carry over a cart from an earlier visit.' },
            { title: 'Finish in one go', text: 'Portals track you with cookies: leaving the window or coming back later can lose the miles. Keep cookies on.' },
            { title: 'Screenshot and follow up', text: 'Keep the confirmation. Travel bookings often don’t pay until after your trip.' },
          ],
        },
      ],
    },
    {
      heading: 'Hotels, rent and more',
      blocks: [
        {
          kind: 'table',
          head: ['Way', 'What to know'],
          rows: [
            ['**Marriott points to miles**', 'About 38 airline partners, usually **3 points to 1 mile**, plus **5,000 bonus miles** for every 60,000 points moved at once (10,000 with United). No bonus to American, Delta or LifeMiles.'],
            ['**Rent**', 'Bilt’s cards earn points on rent or a mortgage, up to 1.25 points a dollar depending on your other card spending.'],
            ['**Transfer bonuses**', 'Banks run limited-time bonuses on moving points to partners. [Live bonuses](/rewards/bonuses).'],
          ],
          note: 'Marriott: AwardWallet, April 2026. Bilt: our Bilt program guide.',
        },
        { kind: 'tip', title: 'Keep it simple', text: 'Pick one airline, one hotel and one bank. Points spread thin never add up to a trip.' },
      ],
    },
  ],
  tools: [T.bonuses, T.wallet, T.chart],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [SRC.dining, SRC.portals, SRC.marriott, { label: 'Marriott: how to transfer points to miles', url: 'https://www.marriott.com/loyalty/redeem/travel/points-to-miles.mi' }, wiki('Frequent-flyer_program'), SRC.rewards],
};

// ---------------------------------------------------------------- Expiry and pooling

const expiryPooling: LearnGuide = {
  id: 'expiry-pooling',
  title: 'Do points expire? Expiry rules by program, and how to pool points as a family',
  blurb: 'Which airline, hotel and bank points never expire, which go after 12 to 36 months without activity, how to keep them alive, and which programs let a household pool points for free.',
  cover: { file: '1_minute_hourglass_by_the_shore_of_Haerlanda_Tjaern_Gothenburg_municipality_Sweden_on_November_21_2025.jpg', path: 'a/a9', credit: 'R. Henrik Nilsson, CC BY' },
  glance: [
    { icon: 'check', label: 'Never expire', value: 'United, Delta, Southwest, Atmos' },
    { icon: 'clock', label: 'Usual rule', value: '24 months of no activity' },
    { icon: 'refresh', label: 'Easy fix', value: 'Earn or spend any points' },
    { icon: 'users', label: 'Free pooling', value: 'United, JetBlue, Hilton…' },
  ],
  sections: [
    {
      heading: 'Which points expire',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'When points expire'],
          rows: [
            ['**United, Delta, Southwest, JetBlue, Atmos Rewards (Alaska), Virgin Atlantic**', 'Never, while your account is open'],
            ['**American AAdvantage**', '24 months with no activity; earning with an AAdvantage card counts, and members under 21 are exempt'],
            ['**Air Canada Aeroplan**', '18 months with no activity (expiry is paused for now)'],
            ['**Cathay Asia Miles**', '18 months with no activity'],
            ['**Avianca LifeMiles**', '12 months with no earning'],
            ['**Flying Blue**', '2 years with no qualifying activity'],
            ['**British Airways Club**', '36 months with no activity; can’t be reinstated'],
            ['**Emirates, Singapore KrisFlyer, ANA**', '3 years after you earn them, whatever you do'],
            ['**Marriott, Hilton, World of Hyatt**', '24 months with no activity (Hyatt cardholders are safe)'],
            ['**IHG One Rewards**', '12 months with no activity, unless you have status'],
            ['**Wyndham, Choice**', '18 months with no activity (Wyndham points also have a 4-year limit)'],
            ['**Amex, Chase, Capital One**', 'Never, while the card is open'],
            ['**Citi ThankYou**', 'Depends on the card: 3 years, 5 years, or never while it’s open'],
          ],
          note: 'AwardWallet’s expiry guide (May 2026) and our program guides.',
        },
      ],
    },
    {
      heading: 'Keep them alive',
      blocks: [
        { kind: 'p', text: 'For most activity-based programs, earning or spending **any** points resets the clock. One small action a year or so is enough.' },
        {
          kind: 'checklist',
          items: [
            'Buy one thing through the program’s shopping portal',
            'Link a card to its dining program and eat out once ([how](/rewards/learn/earn-without-flying))',
            'Hold the airline or hotel’s own card: spending on it counts',
            'Move a few bank points in (only to programs you’ll use)',
            'Spend a few points on a small reward',
          ],
        },
        { kind: 'warn', title: 'Closing a card', text: 'Bank points usually go when the card closes. Move them to another card from the same bank, or to a partner, first. See [closing a card](/rewards/learn/closing-a-card).' },
        { kind: 'tip', title: 'Let us watch the dates', text: 'Add balances to your [Wallet](/settings/wallet) and we show when points are due to expire.' },
      ],
    },
    {
      heading: 'Pooling points as a family',
      blocks: [
        { kind: 'p', text: 'Pooling puts a household’s points into one balance, so nobody is stuck with too few to book. These programs do it for free:' },
        {
          kind: 'table',
          head: ['Program', 'How it works'],
          rows: [
            ['**United MileagePlus**', 'Shared pool for up to 5 people of any age; leader 18+. Pooled miles work on partners too.'],
            ['**JetBlue TrueBlue**', 'Pool of up to 7, led by someone 21+, who decides who can redeem.'],
            ['**British Airways Club**', 'Household account for up to 7 people at the same address.'],
            ['**Flying Blue**', 'Family account: 2 adults and up to 6 children. Only the leader moves miles.'],
            ['**Qatar Privilege Club**', 'Family & Friends: you plus up to 9 others aged 2+, no proof of relationship needed.'],
            ['**Virgin Atlantic Flying Club**', 'Household account for up to 10 people at the same address.'],
            ['**Air Canada Aeroplan**', 'Family Sharing for up to 8, but new pools can’t be started from the US site now.'],
            ['**Hilton Honors**', 'Pool with up to 11 people.'],
            ['**Marriott Bonvoy**', 'Send up to 100,000 points a year to another member, free.'],
            ['**World of Hyatt**', 'Send points free online, once a month and 6 times a year.'],
          ],
          note: 'AwardWallet’s pooling guide, December 2026.',
        },
        { kind: 'p', text: 'These don’t pool, and charge to move points to someone else:' },
        {
          kind: 'table',
          head: ['No pooling', 'Moving miles costs'],
          rows: [
            ['**Delta SkyMiles**', '1¢ a mile plus $30 a transfer'],
            ['**American AAdvantage**', '$5 per 1,000 miles'],
            ['**IHG One Rewards**', '$5 per 1,000 points (free for Diamond members, up to 100,000 a year)'],
            ['**Atmos Rewards**', 'Free only for Atmos Rewards Summit card holders'],
          ],
        },
        { kind: 'note', title: 'Booking for others', text: 'Most US programs let you book flights for anyone with your miles, so pooling matters less there. See [booking awards for other people](/rewards/learn/book-for-others).' },
      ],
    },
  ],
  tools: [T.wallet, T.programs, T.worth],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [SRC.expiry, SRC.pooling, SRC.aaTerms, { label: 'Chase: do rewards points expire?', url: 'https://www.chase.com/personal/credit-cards/education/rewards-benefits/do-credit-card-points-expire' }, SRC.rewards],
};

// ---------------------------------------------------------------- Statement emails

const statementEmails: LearnGuide = {
  id: 'statement-emails',
  title: 'Keep your Wallet balances up to date by email',
  blurb: 'Set up a mail filter once in Gmail, Outlook or iCloud, and your points, miles and status update whenever a program’s statement arrives. No passwords, no logging in to your accounts.',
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
        { kind: 'p', text: 'Airlines, hotels and card programs email you a statement every month or so with your balance. Your [Wallet](/settings/wallet) has its own private address. Tell your email to pass those statements on to it, and we read the numbers and update your Wallet. No passwords, and no logging in to your accounts.' },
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
            { title: 'Add it as a forwarding address', text: 'In Gmail on a computer, click **Settings**, then **See all settings**, then the **Forwarding and POP/IMAP** tab. Click **Add a forwarding address** and paste it.' },
            { title: 'Verify it', text: 'Gmail sends a verification message to the new address. Within a minute its confirmation code shows on your Wallet page: type it into Gmail and click **Verify**. Leave automatic forwarding off: the filter forwards only statements, not your whole inbox.' },
            { title: 'Make the filter', text: 'Copy the **Gmail filter** from your Wallet and paste it into Gmail’s search bar. Check the results are statements, open the search options, click **Create filter**, tick **Forward it to**, pick your Wallet address and click **Create filter** again.' },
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
            { title: 'Open rules', text: 'In the new Outlook or Outlook.com, open **Settings**, then **Mail**, then **Rules**, and choose **Add new rule**.' },
            { title: 'Pick the senders', text: 'Name it “Points statements”. Add a condition for the sender’s address, with your programs’ domains, like **united.com** and **email-marriott.com**.' },
            { title: 'Only statements', text: 'Add a second condition on the subject, with the words **statement**, **account summary** and **account update**.' },
            { title: 'Redirect it', text: 'For the action, pick **Redirect to** and paste your Wallet address. A redirected message keeps the program as the sender (a forwarded one looks like it came from you), which is how we know the statement is real. Click **Save**.' },
          ],
        },
        { kind: 'warn', title: 'Work email', text: 'If your employer’s account won’t send mail to outside addresses, use a personal email for your loyalty accounts.' },
      ],
    },
    {
      heading: 'iCloud Mail',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Open rules on iCloud.com', text: 'Sign in at icloud.com/mail, click the **Settings** button at the top of the mailbox list, choose **Settings**, then **Rules**, and click **Add**.' },
            { title: 'Pick the sender', text: 'Under **Message**, choose the option for who it’s from and type the exact address a past statement came from (open one and look at the sender). Programs send statements from their own address, so ads from the same company aren’t caught.' },
            { title: 'Forward it', text: 'Under **Action**, choose to forward it and paste your Wallet address. Click **Add**. Make one rule for each program.' },
          ],
        },
        { kind: 'note', title: 'Give it a few minutes', text: 'Apple says new or changed rules can take up to 15 minutes to start working on incoming mail.' },
      ],
    },
    {
      heading: 'Who the statements come from',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Emails come from'],
          rows: STATEMENT_SENDERS.map((s) => [s.name, s.domains.join(', ')]),
          note: 'Mail from these domains or their subdomains (like news.united.com).',
        },
        { kind: 'tip', title: 'Missing a program?', text: 'If a program you use isn’t here, or a statement didn’t update your Wallet, [tell us](/support/contact).' },
        { kind: 'p', text: `Statement subject words we filter on: ${STATEMENT_SUBJECTS.join(', ')}. A Gmail filter for every program at once: ${gmailStatementQuery()}` },
        { kind: 'warn', title: 'Bank statements', text: 'Bank emails don’t always show your points balance. When an email shows it, we update your Wallet. When it doesn’t, nothing changes.' },
      ],
    },
    {
      heading: 'Without a filter',
      blocks: [
        { kind: 'p', text: 'You can also forward one statement by hand, from the email you sign in with, to your Wallet address or to the same plans@ address you send bookings to. We spot that it’s a statement and update your Wallet instead of a trip.' },
        { kind: 'checklist', items: ['The Wallet shows “Updated from email” and the statement’s date under each balance it changed', 'Typing a new balance yourself always wins until the next statement', 'An older statement never replaces a newer one', 'Get a new Wallet address any time; the old one stops working'] },
      ],
    },
  ],
  tools: [T.wallet, T.programs, T.worth],
  updated: 'December 2026',
  checked: LEARN_READ,
  sources: [SRC.gmail, SRC.outlook, SRC.icloud],
};

export const CHECKED_LEARN: LearnGuide[] = [alliances, awardSeats, basics, buyingPoints, earnWithoutFlying, expiryPooling, statementEmails];

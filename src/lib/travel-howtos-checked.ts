import { AWARD_NIGHTS_READ } from './award-night-rules';
import { BAG_FEES, BAG_FEES_READ, BAG_FEES_VARY, HEAVY_BAG_FEES } from './bag-fees';
import { BASIC_FARES, BASIC_FARES_READ } from './basic-fares';
import { DAY_PASSES, LOUNGE_PASSES_READ, PP_TIERS, PP_VISIT, PP_VISIT_NOW } from './lounge-passes';
import { cheapestPlan, ESIM_READ, ESIM_SELLERS } from './esim-prices';
import { FX_READ } from './fx-fees';
import { BUDGET_BAGS, BUDGET_BAGS_READ, EU_BAG_RULE, FAR_AIRPORTS, litresCm } from './budget-bags';
import { STATUS_PROGRAMS, STATUS_READ } from './airline-status';
import { BY_GENERATION, INSURANCE_READ } from './insurance-costs';
import { cardGuide, cardGuideHref, feeDollars, type CardGuide } from './card-guides';
import { CARD_PERKS_READ, cardLinkMd, cardsWith, cardTitle, perkText } from './card-perks';
import { TTP_PROGRAMS, TTP_READ } from './trusted-travel';
import { countryByCode } from './countries';
import { countryHref } from './country-links';
import { PET_RULES, PET_RULES_READ } from './pet-rules';
import { plugsLabel, POWER_SOURCE, powerFor, powerLabel } from './power-data';
import { ROAMING_PLANS, ROAMING_READ } from './phone-roaming';
import { CARRY_ON_ABROAD, CARRY_ON_LIMITS, CARRY_ON_READ, dimsLabel } from './carry-on';
import { CITY_AIRPORTS, WORLD_WAYS_READ } from './airport-to-city';
import { BOOKING_SITES_READ, directBack, GENIUS, HOTEL_EARN, ONE_KEY, pct } from './hotel-booking-sites';
import { PLANE_WIDTHS, SEAT_WIDTH_READ, US_SEATS, WHICH_LONG, WHICH_SHORT } from './seat-widths';
import { RENTAL_COMPANIES, RENTAL_PROGRAMS, RENTAL_READ, TOLL_PLANS } from './rental-fees';
import { EURAIL_GLOBAL, JR_PASS, JR_RIDES, jrPassCheck, RAIL_READ, SWISS_PASS, yen } from './rail-passes';
import { ACCESS_READ, WHEELCHAIRS_MISHANDLED } from './accessible-travel';
import { gearCheck, SPORTS_GEAR_READ, SPORTS_RULES, type SportsRule } from './sports-gear';
import { CARRY_ON_BAGS, kgFromLb, LUGGAGE_READ, usAirlinesFor, WARRANTIES } from './luggage';
import { POINT_VALUES } from './points';
import { REWARDS } from './rewards-data';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';
import { RIGHTS_HOWTOS } from './travel-howtos-rights';
import { TRIP_HOWTOS } from './travel-howtos-trip';
import { HEALTH_HOWTOS } from './travel-howtos-health';
import { PLAN_HOWTOS } from './travel-howtos-plan';
import { ONWAY_HOWTOS } from './travel-howtos-onway';
import { PEOPLE_HOWTOS } from './travel-howtos-people';

/**
 * Articles rewritten in the Data health pass (December 2026): every fact read on the page listed in `sources`
 * on the day in `read`, and the article built to stand next to the best-ranking pages on the topic (length,
 * the points they cover, tables, charts and our own tools and cards). Each one here replaces the article of
 * the same id in ALL_HOWTOS. Recheck prices in the weekly slot and bump `read`.
 */

const link = (code: string, name: string) => `[${name}](/airlines/${code})`;
const money = (n: number | undefined) => (n === undefined ? '—' : `$${n}`);
const withLate = (ahead: number, late?: number) => (late && late !== ahead ? `${money(ahead)} ahead, ${money(late)} later` : money(ahead));

const TOOLS: Record<string, Tool> = {
  bagCalc: { href: '/resources/tools/bag-fees', icon: 'luggage', title: 'Bag fee calculator', note: 'Checked bags for the whole group, both ways.' },
  carryOn: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes by airline', note: 'What fits in the cabin, airline by airline.' },
  cards: { href: '/rewards/cards', icon: 'wallet', title: 'Airline credit cards', note: 'Free bags, lounges and trip cover compared.' },
  lost: { href: '/how-to/lost-luggage', icon: 'luggage', title: 'Lost or late luggage', note: 'What to do at the airport and after.' },
};

const checkedBagFees: TravelHowto = {
  id: 'checked-bag-fees',
  group: 'compare',
  title: 'Checked bag fees by airline',
  blurb: 'What every big US airline charges for a first, second and third bag, the weight limits and overweight fees, and the ways to pay nothing at all.',
  cover: { file: 'Halifax_Stanfield_International_Airport_check-in_hall.jpg', path: 'c/c6', credit: 'Ben MacLeod, CC BY-SA' },
  keywords: ['bag fee', 'bag fees', 'baggage fee', 'baggage fees', 'checked bag fee', 'checked bag fees', 'how much to check a bag', 'cost to check a bag', 'free checked bag', 'free bags', 'checked bag', 'checked luggage', 'luggage fee', 'cheapest bag fees', 'overweight bag', 'overweight fee', 'third bag', '50 lb', 'bag weight limit'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: BAG_FEES_READ,
  glance: [
    { icon: 'luggage', label: 'First bag', value: '$45 on most big airlines' },
    { icon: 'tag', label: 'Second bag', value: '$55 on most' },
    { icon: 'clock', label: 'Pay late', value: '$5–15 more on some' },
    { icon: 'wallet', label: 'Pay nothing', value: 'Airline card, status or fare' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'On American, United, Delta, Southwest and Alaska, a first checked bag on a flight within the US costs **$45** and a second **$55**, each way, if you pay the cheapest way. JetBlue starts at **$50** and **$70**. Low-cost airlines price bags by route and date, and charge the most at the airport.' },
        { kind: 'p', text: 'Fees went up across the industry in spring 2026, and American, United and JetBlue now charge more if you leave paying until the last day or the check-in desk. The figures below are for economy, one bag, one way, for a traveller with no airline status and no airline credit card.' },
      ],
    },
    {
      heading: 'Fees side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', '1st bag', '2nd bag', '3rd bag', 'Good to know'],
          rows: BAG_FEES.map((r) => [link(r.code, r.name), withLate(r.first, r.firstLate), withLate(r.second, r.secondLate), money(r.third), r.note]),
          note: 'Economy, within the US, one way, read on each airline’s fee page on 18 December 2026 (United from The Points Guy’s October 2026 fee guide, as united.com’s pages don’t load without a browser). The airline’s own page and your booking are final.',
        },
        {
          kind: 'bars',
          legend: ['Paid ahead', 'Paid later or at the airport'],
          unit: '$',
          items: BAG_FEES.map((r) => ({ label: r.name, value: r.first, second: r.firstLate ?? r.first, href: `/airlines/${r.code}` })),
          note: 'First checked bag, each way. Delta, Southwest and Alaska list one price, with no discount for paying ahead. JetBlue’s later price is off-peak and rises to $70 on peak days.',
        },
      ],
    },
    {
      heading: 'Work out your trip',
      blocks: [
        { kind: 'p', text: 'Bag fees are per person and per direction, so a family of four with a bag each pays the fee eight times on a round trip. Pick an airline to see the total for your group.' },
        { kind: 'widget', id: 'bag-fees' },
      ],
    },
    {
      heading: 'Low-cost airlines',
      blocks: [
        { kind: 'p', text: 'Budget airlines don’t publish one bag price. It depends on the route, the dates and, above all, when you add the bag: while booking is cheapest, the gate is dearest. Add bags when you buy the ticket if you know you need them.' },
        {
          kind: 'table',
          head: ['Airline', 'How bags are priced'],
          rows: BAG_FEES_VARY.map((r) => [link(r.code, r.name), r.text]),
        },
        { kind: 'warn', title: 'Frontier’s limit is 40 lb', text: 'A checked bag on Frontier can weigh 40 lb, not the usual 50. Anything from 41 to 50 lb costs another $75, and bags over 50 lb cost $129 more on bookings from 4 April 2026.' },
        { kind: 'note', title: 'Spirit is gone', text: 'Spirit Airlines stopped flying on 2 May 2026, so older guides that list its bag fees are out of date.' },
      ],
    },
    {
      heading: 'Weight, size and overweight fees',
      blocks: [
        { kind: 'p', text: 'Almost every US airline lets an economy bag weigh up to **50 lb (23 kg)** and measure up to **62 inches (158 cm)** when you add length, width and height. First and business class usually get **70 lb (32 kg)**. Go over and a second fee is added on top of the bag fee, often bigger than the bag fee itself. The table shows the overweight fee by the bag’s weight, and the oversize fee.' },
        {
          kind: 'table',
          head: ['Airline', '51–70 lb', '71–100 lb', 'Oversize'],
          rows: HEAVY_BAG_FEES.map((r) => [link(r.code, r.name), r.over50, r.over70, r.oversize]),
          note: 'Each way, on top of the bag fee, read on each airline’s page on 18 December 2026. A bag that is both heavy and large can pay both fees on some airlines.',
        },
        {
          kind: 'steps',
          items: [
            { title: 'Weigh it at home', text: 'A small luggage scale pays for itself the first time it saves an overweight fee. Weigh the bag packed, with everything in it.' },
            { title: 'Move weight into your carry-on', text: 'Shoes, books and chargers are dense: put them in your cabin bag or personal item. See [carry-on sizes by airline](/how-to/carry-on-sizes).' },
            { title: 'Two light bags can beat one heavy one', text: 'On Delta a second bag costs $55, while a 60 lb first bag pays $100 on top of its $45. Splitting the load is cheaper.' },
          ],
        },
      ],
    },
    {
      heading: 'How to check bags for free',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'wallet', title: 'An airline credit card', tag: 'Easiest', text: 'Most co-brand cards give the cardholder a free first bag, and many cover companions on the same booking too. See the table below.' },
            { icon: 'up', title: 'Airline status', tag: 'Frequent flyers', text: 'The first elite tier on most airlines includes at least one free bag, and higher tiers two or three.' },
            { icon: 'check', title: 'A fare that includes bags', tag: 'Compare the price', text: 'First and business class include bags on American, and Southwest’s Choice Extra and JetBlue’s BlueFirst and Mint fares include them too.' },
            { icon: 'shield', title: 'Military', tag: 'With ID or orders', text: 'American, Southwest and Alaska waive bag fees for active-duty military; Alaska allows up to five free bags, American up to five on orders.' },
          ],
        },
        { kind: 'p', text: 'Every card we cover that comes with a free checked bag, and who the bag covers:' },
        { kind: 'free-bag-cards' },
        { kind: 'card-guides', ids: ['delta-platinum', 'united-explorer', 'citi-aadvantage-executive', 'southwest-priority'] },
      ],
    },
    {
      heading: 'Free bags with status',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free checked bags with status'],
          rows: [
            [link('AA', 'American'), 'AAdvantage Gold and oneworld Ruby: 1st bag. Platinum and oneworld Sapphire: 2 bags. Platinum Pro, Executive Platinum and oneworld Emerald: 3 bags.'],
            [link('UA', 'United'), 'Premier Silver: 1st bag, for you and up to nine companions on the booking. Premier Gold: 2 bags. Platinum, 1K and Global Services: 3 bags on most routes.'],
            [link('DL', 'Delta'), 'Every Medallion member checks a first standard bag free.'],
            [link('WN', 'Southwest'), 'A-List: 1st bag free, 2nd $35. A-List Preferred: 2 bags, plus up to eight companions on the booking. From 1 January 2027 the tiers become Silver (1st bag), Gold and Platinum (2 bags).'],
            [link('AS', 'Alaska'), 'Atmos Rewards elite members keep their free bags: the first tier (and oneworld Ruby) gets a first bag free, plus companions on the booking.'],
            [link('B6', 'JetBlue'), 'Mosaic 1: 1st bag. Mosaic 2 to 4: 2 bags.'],
            [link('F9', 'Frontier'), 'Platinum: 1 checked bag. Diamond: 2. Both cover up to eight others on the booking.'],
          ],
          note: 'Read on each airline’s bag or fee page on 18 December 2026 (United from The Points Guy). Status bags are usually free on the airline’s own flights only, not on partners.',
        },
      ],
    },
    {
      heading: 'International flights',
      blocks: [
        { kind: 'p', text: 'Flights abroad follow different fee charts, and some fares include a first bag while the cheapest ones don’t. Check what your fare includes before you pay for a bag you may already have.' },
        { kind: 'p', text: 'JetBlue is a clear example: on its flights to Europe, **Main** fares include the first bag, while **Main Base** fares pay $80 for it off-peak and up to $100 on peak days within a day of departure.' },
      ],
    },
    {
      heading: 'If your bag arrives late',
      blocks: [
        { kind: 'p', text: 'US rules say a checked bag fee must be refunded when the bag is **significantly delayed**: not delivered within **12 hours** of a domestic flight landing, within **15 hours** of an international flight of 12 hours or less, or within **30 hours** of a longer one. You still have to report the bag to the airline.' },
        { kind: 'tip', title: 'Report it before you leave the airport', text: 'File the missing bag report at the airline’s desk in arrivals and keep the reference number. Our [lost luggage guide](/how-to/lost-luggage) covers what to buy while you wait and how to claim it back.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which airline has the cheapest checked bags?', a: 'Among the big US airlines, American, United, Delta, Southwest and Alaska all charge $45 for a first bag when you pay the cheapest way. Delta, Southwest and Alaska list one price with no discount for paying ahead. Low-cost airlines can be cheaper if you add the bag while booking, and much dearer if you don’t.' },
            { q: 'Is it cheaper to pay for bags online?', a: 'On American, United and JetBlue, yes: paying ahead saves $5 to $15 a bag. Delta, Southwest and Alaska list a single price.' },
            { q: 'Do I pay the bag fee each way?', a: 'Yes. Fees are per bag, per person, per direction, so a round trip doubles them.' },
            { q: 'How much does a third bag cost?', a: '$200 on American, United, Delta, Alaska and JetBlue, and $150 on Southwest.' },
            { q: 'Does an airline credit card cover my family’s bags?', a: 'Often. Delta’s and Southwest’s cards cover up to eight people on the same booking, and American’s Citi cards up to four or eight depending on the card. The cardholder usually has to be travelling on that booking.' },
            { q: 'Can I get my bag fee back if my bag is late?', a: 'Yes, in the US, if it arrives more than 12 hours after a domestic flight (15 or 30 hours after an international one).' },
          ],
        },
      ],
    },
  ],
  tools: [TOOLS.bagCalc, TOOLS.carryOn, TOOLS.cards, TOOLS.lost],
  sources: [
    ...BAG_FEES.map((r) => r.source),
    ...BAG_FEES_VARY.map((r) => r.source),
    { label: 'Delta: excess and overweight baggage', url: 'https://www.delta.com/us/en/baggage/checked-baggage/excess-overweight-baggage' },
    { label: 'American Airlines: oversize and overweight bags', url: 'https://www.aa.com/i18n/travel-info/baggage/oversize-and-overweight-baggage.jsp' },
    { label: 'US Department of Transportation: refunds', url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds' },
    { label: 'PBS NewsHour: Spirit Airlines ceases operations (May 2026)', url: 'https://pbs.org/newshour/economy/spirit-airlines-goes-out-of-business-after-34-years-ceases-operations-immediately' },
  ],
};


/** Litres a bag of these inches holds (1 cubic inch = 0.016387 litres), to one decimal. */
const litres = (d: number[]) => Math.round(d[0] * d[1] * d[2] * 0.016387);

const carryOnSizes: TravelHowto = {
  id: 'carry-on-sizes',
  group: 'compare',
  title: 'Carry-on sizes by airline',
  blurb: 'The carry-on and personal item limits on every big US airline and the airlines abroad Americans fly most, which fares leave the carry-on out, and a checker for your own bag.',
  cover: { file: 'Aboard_Air_France_plane_to_Ljubljana_(5745913505).jpg', path: '5/5d', credit: 'Eric Bréchemier, CC BY' },
  keywords: ['carry on size', 'carry-on size', 'carry on dimensions', 'carry-on dimensions', 'cabin bag size', 'personal item size', 'size limit', 'bag size', 'will my bag fit', 'overhead bin size', '22 x 14 x 9', 'under seat bag', 'carry on weight', 'cabin bag weight', 'hand luggage size', 'ryanair bag size', 'easyjet bag size'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: CARRY_ON_READ,
  glance: [
    { icon: 'luggage', label: 'Most US airlines', value: '22 × 14 × 9 in' },
    { icon: 'up', label: 'Roomiest', value: 'Southwest, Frontier, Sun Country' },
    { icon: 'x', label: 'No carry-on', value: 'United Basic, budget fares' },
    { icon: 'check', label: 'Counts', value: 'Wheels and handles' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A bag of **22 × 14 × 9 inches** (56 × 36 × 23 cm), wheels and handles included, is accepted as a carry-on by every big US airline. Southwest and Frontier take up to **24 × 16 × 10 in**, and Sun Country 24 × 16 × 11 in. On top of the carry-on, every airline lets you bring one **personal item** that fits under the seat in front of you.' },
        { kind: 'p', text: 'The catch is the fare, not the size. United’s Basic Economy and the cheapest fares on Frontier, Allegiant and Sun Country include only the personal item, and the carry-on costs extra. Abroad, airlines also set weight limits, and Europe’s low-cost airlines charge for anything bigger than an under-seat bag.' },
      ],
    },
    {
      heading: 'US airlines side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Carry-on', 'Personal item', 'Cheapest fare includes'],
          rows: CARRY_ON_LIMITS.map((a) => [link(a.code, a.name), dimsLabel(a.carryOn), a.personal ? dimsLabel(a.personal) : 'Fits under the seat', a.cheapest]),
          note: 'Inches, wheels and handles included. Read on each airline’s page on 18 December 2026 (United and Alaska from The Points Guy, June 2026; Sun Country from Thrifty Traveler). Delta also caps carry-ons at 45 inches added up.',
        },
        {
          kind: 'bars',
          legend: ['Carry-on', 'Personal item'],
          suffix: ' L',
          items: CARRY_ON_LIMITS.filter((a) => a.personal).map((a) => ({ label: a.name, value: litres(a.carryOn), second: litres(a.personal as number[]), href: `/airlines/${a.code}` })),
          note: 'How much the biggest allowed bag holds, in litres, worked out from the limits above. Airlines that only say “fits under the seat” for the personal item are left out.',
        },
      ],
    },
    {
      heading: 'Will your bag fit?',
      blocks: [
        { kind: 'p', text: 'Put in your bag’s three sides, measured packed and including wheels and handles, to see which airlines take it as a carry-on or as a free personal item.' },
        { kind: 'widget', id: 'carry-on' },
      ],
    },
    {
      heading: 'Carry-on or personal item?',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Personal item', items: ['Goes under the seat in front of you', 'Free on every fare, on every airline here', 'A purse, laptop bag, briefcase or small backpack', 'Mostly about 17–18 × 13–14 × 8–9 in where an airline gives a size'] },
          poor: { title: 'Carry-on', items: ['Goes in the overhead bin', 'Free on most fares at the big airlines; extra on basic and low-cost fares', 'A wheeled cabin bag or a large backpack', 'Usually 22 × 14 × 9 in'] },
        },
        { kind: 'tip', title: 'These don’t count', text: 'American lets you bring a diaper bag for each child, a breast pump, a small cooler of breast milk, child seats, strollers and medical or mobility devices on top of your two bags. Delta adds a jacket, an umbrella, food bought after security and a bag of duty-free shopping.' },
      ],
    },
    {
      heading: 'Fares that leave the carry-on out',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'x', title: 'United Basic Economy', tag: 'Big airline', text: 'One personal item that fits under the seat. A full-size carry-on isn’t included.' },
            { icon: 'x', title: 'Frontier, Allegiant, Sun Country', tag: 'Low cost', text: 'Every fare includes a personal item; a carry-on is extra, cheapest when added while booking. Sun Country charges about $25–40 while booking and $55 at the airport.' },
            { icon: 'x', title: 'Air Canada Economy Basic', tag: 'Canada', text: 'Personal item only on flights within Canada and to the US, Mexico and the Caribbean. Bags that turn up at the gate cost CA/US $65–78.' },
            { icon: 'x', title: 'Lufthansa Economy Basic', tag: 'Europe', text: 'On short and medium-haul flights, a 40 × 30 × 15 cm personal item only.' },
          ],
        },
        { kind: 'p', text: 'JetBlue, by contrast, says every fare includes one carry-on and one personal item, and American, Delta, Southwest and Alaska list a carry-on and a personal item for economy travellers.' },
      ],
    },
    {
      heading: 'Flying abroad',
      blocks: [
        { kind: 'p', text: 'Airlines outside the US publish limits in centimetres, and many add a weight limit that US airlines don’t have. The size is a little different on almost every airline, so check the one you’re flying.' },
        {
          kind: 'table',
          head: ['Airline', 'Cabin bag (cm)', 'Personal item (cm)', 'Weight', 'Cheapest fare'],
          rows: CARRY_ON_ABROAD.map((a) => [link(a.code, a.name), a.carryOn.replace(/ cm$/, ''), a.personal.replace(/ cm$/, ''), a.weight, a.cheapest]),
          note: 'Read on each airline’s page on 18 December 2026 (British Airways’ weight from The Points Guy; Ryanair from the Irish Times, January 2026).',
        },
        { kind: 'warn', title: 'Weight limits are checked abroad', text: 'Lufthansa allows 8 kg in economy and easyJet 15 kg. Delta caps carry-ons at 22 lb on flights to Beijing and Shanghai and 15 lb on flights to Singapore.' },
      ],
    },
    {
      heading: 'Getting it on board',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Measure it packed, wheels and all', text: 'Airlines measure from the bottom of the wheels to the top of the handle. A full front pocket can push a bag over.' },
            { title: 'Soft bags flex; hard cases don’t', text: 'A soft bag a little over the limit may still squeeze into the sizer at the gate. A hard case won’t.' },
            { title: 'Add a paid carry-on while booking', text: 'On low-cost airlines the price rises the later you add it, and it’s highest at the gate.' },
            { title: 'Know what can’t go in the bag', text: 'Liquids, power banks and spare batteries have their own rules. See [carry-on and liquids rules](/how-to/carry-on-rules).' },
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
            { q: 'What size carry-on fits every US airline?', a: '22 × 14 × 9 inches (56 × 36 × 23 cm), including wheels and handles. Every big US airline accepts it as a carry-on.' },
            { q: 'Do US airlines weigh carry-on bags?', a: 'Mostly not. JetBlue says it has no carry-on weight limit, while Frontier and Sun Country set 35 lb and Hawaiian 25 lb.' },
            { q: 'Is a backpack a personal item?', a: 'A small one, yes, if it fits under the seat in front of you. Where airlines give a size it’s about 17–18 × 13–14 × 8–9 inches; United’s is smaller at 17 × 10 × 9 in.' },
            { q: 'Can I bring a carry-on on Basic Economy?', a: 'Not on United, which allows only a personal item. JetBlue says every fare includes a carry-on, and American, Delta, Southwest and Alaska list no such limit on their carry-on pages.' },
            { q: 'What is the Ryanair free bag size?', a: '40 × 30 × 20 cm, under the seat. A bigger 10 kg cabin bag comes with Priority boarding, which costs extra.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Your bag against every airline.' },
    { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids rules', note: 'The 3-1-1 rule and batteries.' },
    { href: '/how-to/checked-bag-fees', icon: 'wallet', title: 'Checked bag fees', note: 'If it won’t fit.' },
    { href: '/how-to/packing-light', icon: 'check', title: 'Packing light', note: 'Carry-on only, without missing anything.' },
  ],
  sources: [
    ...CARRY_ON_LIMITS.map((a) => a.source).filter((src, i, all) => all.findIndex((o) => o.url === src.url) === i),
    ...CARRY_ON_ABROAD.map((a) => a.source),
  ],
};


const fareLink = (f: (typeof BASIC_FARES)[number]) => `${link(f.code, f.airline)} ${f.fare}`;

const basicEconomy: TravelHowto = {
  id: 'basic-economy-compared',
  group: 'compare',
  title: 'Basic economy compared',
  blurb: 'What the cheapest fare leaves out on American, Delta, United, Alaska, JetBlue and Southwest: carry-ons, seats, changes, miles and upgrades, and when it’s worth booking.',
  cover: { file: 'Economy_Plus_seats_inside_a_United_Boeing_737-900.jpg', path: 'b/b0', credit: 'Kevin Paniagua, CC BY-SA 4.0' },
  keywords: ['basic economy', 'basic fare', 'main basic', 'blue basic', 'main base', 'is basic economy worth it', 'basic vs main', 'main cabin vs basic', 'basic economy vs main cabin', 'cheapest fare', 'saver fare', 'alaska saver', 'southwest basic', 'wanna get away', 'fare classes', 'fare types', 'basic economy carry on', 'basic economy seats'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: BASIC_FARES_READ,
  glance: [
    { icon: 'luggage', label: 'No carry-on', value: 'United Basic Economy' },
    { icon: 'x', label: 'Changes', value: 'Almost never' },
    { icon: 'users', label: 'Seats', value: 'Assigned, or pay' },
    { icon: 'tag', label: 'Typical saving', value: '$87–113 round trip' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Basic economy is the same seat on the same plane as the regular economy fare, sold with fewer rights. On every big US airline it means **no seat choice without paying**, **boarding last** and **no changes**, and on most it now means **no miles** as well. United goes furthest: its Basic Economy doesn’t include a full-size carry-on on flights within the US.' },
        { kind: 'p', text: 'In return it’s cheaper. NerdWallet’s October 2026 comparison put the average gap to the next fare up at **$87 to $113** for a domestic round trip, depending on the airline. Whether that’s a good deal depends on what you’d otherwise pay for, so the check below runs through it for your trip.' },
      ],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Fare', 'Full-size carry-on', 'Seat', 'Changes', 'Miles'],
          rows: BASIC_FARES.map((f) => [fareLink(f), f.short.carryOn, f.short.seat, f.short.changes, f.short.miles]),
          note: 'Flights within the US, for a member with no airline status or airline credit card. Pick the airline in the check below for each rule in full. Read on each airline’s page on 18 December 2026 (United from NerdWallet’s October 2026 guide, as united.com’s pages don’t load without a browser). On tickets bought at least 7 days before departure, US rules make every airline either refund a cancellation within 24 hours or hold the fare for 24 hours.',
        },
        { kind: 'warn', title: 'United’s carry-on rule catches people out', text: 'On a United Basic Economy ticket within the US, only a personal item that fits under the seat is included. A full-size carry-on is allowed if you have Premier status or an eligible United card; otherwise it has to be checked and paid for.' },
      ],
    },
    {
      heading: 'Should you book basic?',
      blocks: [
        { kind: 'p', text: 'Pick the airline and tick what matters on this trip. The check shows which of those the cheapest fare leaves out.' },
        { kind: 'widget', id: 'basic-fare' },
      ],
    },
    {
      heading: 'What you give up',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'users', title: 'Choosing a seat', tag: 'All six', text: 'You get whatever seat is left at or after check-in unless you pay to pick one. Groups and couples can end up apart. United seats children under 12 next to an adult in their party for free on every fare.' },
            { icon: 'x', title: 'Changing plans', tag: 'Most', text: 'American, Delta, United and Alaska don’t allow changes after 24 hours. Southwest only lets you change by upgrading the fare. JetBlue charges $150.' },
            { icon: 'wallet', title: 'Miles and status', tag: 'Most', text: 'American, Delta and United (for members without status or a card) give no miles. Alaska gives 30% of the miles flown, Southwest 2 points per dollar and JetBlue 1.' },
            { icon: 'clock', title: 'Boarding', tag: 'All six', text: 'Basic fares board last, so overhead bins can be full by the time you get on.' },
          ],
        },
        {
          kind: 'table',
          head: ['Fare', 'Boarding', 'Upgrades'],
          rows: BASIC_FARES.map((f) => [fareLink(f), f.boarding, f.upgrades]),
        },
        { kind: 'note', title: 'Status doesn’t fix everything any more', text: 'From 18 May 2026, American status members on Basic Economy have to pay for seats and get no upgrades. Alaska elites on Saver fares only get upgrades in the last 2 hours before departure.' },
      ],
    },
    {
      heading: 'What it saves',
      blocks: [
        { kind: 'p', text: 'The average extra for the next fare up, for a domestic round trip. The real gap on your dates can be smaller or much bigger, and it’s usually bigger on international routes.' },
        {
          kind: 'bars',
          unit: '$',
          items: [...BASIC_FARES].sort((a, b) => b.gap - a.gap).map((f) => ({ label: f.airline, value: f.gap, href: `/airlines/${f.code}` })),
          note: 'Average gap between the basic fare and the next fare up, domestic round trip, from NerdWallet (October 2026).',
        },
        { kind: 'tip', title: 'Do the sums', text: 'Add what you’d pay on top of the basic fare: a seat for each person who wants to sit together, a checked bag on United if your carry-on won’t fit under the seat, and the ticket itself if plans might change. On American, Basic Economy tickets bought from 18 May 2026 also pay $5 more for each checked bag. If that comes close to the gap, book the next fare up.' },
      ],
    },
    {
      heading: 'When basic is a good buy',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Good fit', items: ['Solo trips where any seat will do', 'Short flights with a carry-on (or just a personal item on United)', 'Fixed plans, like a wedding or a conference', 'Airlines where you don’t collect miles anyway'] },
          poor: { title: 'Pay for the next fare up', items: ['Couples and groups who want to sit together', 'Plans that might move', 'United trips with a cabin bag and no status or card', 'Trips you’re flying to earn status'] },
        },
      ],
    },
    {
      heading: 'Getting perks back with a card',
      blocks: [
        { kind: 'p', text: 'An airline’s own credit card brings back some of what basic leaves out. United cardholders can bring a full-size carry-on on Basic Economy and board earlier. American’s cardmembers board in their usual group and keep their free first checked bag on flights within the US and Canada. These cards are the ones we cover:' },
        { kind: 'card-guides', ids: ['united-explorer', 'citi-aadvantage-executive', 'delta-platinum', 'alaska-atmos-summit'] },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Can I bring a carry-on in basic economy?', a: 'Yes on American, Delta, Alaska, JetBlue and Southwest. On United, Basic Economy within the US includes only a personal item unless you have Premier status or an eligible United card.' },
            { q: 'Can I pick my seat in basic economy?', a: 'Only by paying. Otherwise the airline assigns a seat at or after check-in, and people on the same booking can be split up. United seats children under 12 next to an adult for free.' },
            { q: 'Can I cancel a basic economy ticket?', a: 'Within 24 hours of booking you can usually cancel for a full refund, if you booked at least 7 days ahead (US rules let an airline offer a 24-hour hold instead). After that it depends: Southwest gives a credit for 6 months, Alaska a 50% credit if you cancel 14 or more days out, JetBlue a credit minus $150, and American a credit minus a fee for AAdvantage members who booked with American. United doesn’t allow it.' },
            { q: 'Do you earn miles on basic economy?', a: 'Not on American or Delta, and not on United unless you have status or a United card. Alaska gives 30% of the miles flown, Southwest 2 points per dollar and JetBlue 1 point per dollar.' },
            { q: 'Is basic economy worth it?', a: 'For a solo traveller with fixed plans and a bag that fits the rules, usually yes. For families, groups or anyone whose plans might change, the next fare up is often worth the $87 to $113 average difference.' },
          ],
        },
      ],
    },
  ],
  tools: [
    TOOLS.bagCalc,
    TOOLS.carryOn,
    { href: '/how-to/family-seating-by-airline', icon: 'users', title: 'Seating families together', note: 'Each airline’s rules for children.' },
    TOOLS.cards,
  ],
  sources: [
    ...BASIC_FARES.map((f) => f.source),
    { label: 'American Airlines newsroom: bag fees and Basic Economy (Apr 2026)', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-updates-bag-fees-and-Basic-Economy-fares-OPS-POL-04/default.aspx' },
    { label: 'United: families sitting together (Feb 2023)', url: 'https://united.mediaroom.com/2023-02-20-United-Makes-It-Easier-for-Families-to-Sit-Together' },
    { label: 'JetBlue: fares simplified', url: 'https://www.jetblue.com/flying-with-us/fares-simplified' },
    { label: 'NerdWallet: basic economy vs main cabin (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/basic-economy-vs-main-cabin' },
    { label: 'US Department of Transportation: buying a ticket (24-hour rule)', url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/buying-ticket' },
  ],
};

/** Average economy pitch on the 10 busiest US domestic routes (Upgraded Points study, updated January 2026). */
const PITCH_STUDY: { code: string; name: string; pitch: number }[] = [
  { code: 'B6', name: 'JetBlue', pitch: 32.3 },
  { code: 'WN', name: 'Southwest', pitch: 31.8 },
  { code: 'DL', name: 'Delta', pitch: 31.0 },
  { code: 'AS', name: 'Alaska', pitch: 31.0 },
  { code: 'AA', name: 'American', pitch: 30.2 },
  { code: 'UA', name: 'United', pitch: 30.1 },
  { code: 'HA', name: 'Hawaiian', pitch: 29.0 },
  { code: 'F9', name: 'Frontier', pitch: 28.0 },
];

const legroom: TravelHowto = {
  id: 'legroom-by-airline',
  group: 'compare',
  title: 'Legroom by airline',
  blurb: 'Economy seat pitch on each big US airline, what the extra-legroom seats add, and how to get a roomier seat without paying for first class.',
  cover: { file: 'Airplane_seating_(6327493213).jpg', path: '3/38', credit: 'Matthew Hurst, CC BY-SA' },
  keywords: ['legroom', 'leg room', 'seat pitch', 'pitch', 'most legroom', 'least legroom', 'extra legroom', 'economy plus', 'comfort plus', 'comfort+', 'delta comfort', 'main cabin extra', 'even more space', 'evenmore', 'premium class', 'tall', 'seat size', 'roomiest', 'exit row', 'bulkhead'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'up', label: 'Most legroom', value: 'JetBlue, 32.3 in' },
    { icon: 'down', label: 'Least', value: 'Frontier, 28 in' },
    { icon: 'sliders', label: 'Typical', value: '30–32 inches' },
    { icon: 'check', label: 'Extra-legroom seats', value: '3–6 inches more' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: '**JetBlue** gives the most legroom in economy of the big US airlines, about **32 inches** of seat pitch on average, followed by **Southwest**. **Delta** and **Alaska** sit at about 31 inches, **American** and **United** at about 30, and **Frontier** at 28. Every one of them sells extra-legroom seats that add roughly 3 to 6 inches.' },
        { kind: 'p', text: '**Seat pitch** is the distance from a point on one seat to the same point on the seat in front. More pitch usually means more room for your knees, though a thinner seat back can feel roomier than the number suggests. The same airline can differ by 2 or 3 inches between planes, so the seat map for your flight has the final word.' },
      ],
    },
    {
      heading: 'Economy legroom, ranked',
      blocks: [
        {
          kind: 'bars',
          suffix: '"',
          items: PITCH_STUDY.map((r) => ({ label: r.name, value: r.pitch, href: `/airlines/${r.code}` })),
          note: 'Average economy seat pitch in inches across each airline’s flights on the 10 busiest US domestic routes. Upgraded Points study, last updated January 2026, using late-2023 route data.',
        },
        {
          kind: 'table',
          head: ['Airline', 'Economy pitch', 'Extra-legroom seat', 'What it adds'],
          rows: [
            [link('B6', 'JetBlue'), 'About 32 in', 'EvenMore', 'Up to 38 in of legroom'],
            [link('WN', 'Southwest'), 'About 32 in', 'Extra Legroom', 'Up to 5 in more, at the front and by the exits'],
            [link('DL', 'Delta'), '30–32 in (31 on the A321neo)', 'Delta Comfort', '33–34 in, earlier boarding, free drinks on flights of 350+ miles'],
            [link('AS', 'Alaska'), 'About 31 in', 'Premium Class', '4 in more, early boarding, free drinks'],
            [link('AA', 'American'), 'About 30 in', 'Main Cabin Extra', '33–39 in on the A321neo, 33 in on the 737 MAX'],
            [link('UA', 'United'), 'About 30 in', 'Economy Plus', '3 to 6 in more'],
            [link('F9', 'Frontier'), '28 in', 'Premium seats, from 5 March 2027', 'Up to 34 in in rows 3 to 8'],
          ],
          note: 'Economy pitch is the study average, except Delta (from delta.com’s seat tables). Extra-legroom figures from each airline’s own page, except American (Upgraded Points, June 2026) and United (One Mile at a Time). Read 18 December 2026.',
        },
        { kind: 'airlines', codes: ['B6', 'WN', 'DL', 'AS', 'AA', 'UA'] },
      ],
    },
    {
      heading: 'Who gets the roomy seats free',
      blocks: [
        {
          kind: 'table',
          head: ['Seat', 'Free for'],
          rows: [
            ['Southwest Extra Legroom', 'Choice Extra fares at booking; A-List Preferred at booking; A-List and some card members within 48 hours of departure'],
            ['United Economy Plus', 'Premier 1K and Platinum at booking (plus up to 8 companions); Gold at booking and Silver at check-in (plus 1 companion); not on Basic Economy'],
            ['American Main Cabin Extra', 'Executive Platinum, Platinum Pro and Platinum at booking (plus up to 8 companions); Gold within 24 hours of departure; not on Basic Economy'],
            ['Delta Comfort', 'Sold as its own fare; Main Basic can’t pick or upgrade into it'],
          ],
          note: 'Southwest from southwest.com/seats; United from One Mile at a Time; American from The Points Guy; Delta from delta.com.',
        },
      ],
    },
    {
      heading: 'Seat width',
      blocks: [
        { kind: 'p', text: 'Width varies less than legroom. On Delta it’s **17.3 inches** on the 737-900ER and **18 inches** on the A321neo, and JetBlue lists **18 inches** on its A321neo and **17.8** on its older A320s. On American, Main Cabin Extra seats run from about 16 to 18.7 inches depending on the plane.' },
        { kind: 'tip', title: 'More on planes', text: 'Our [plane guides](/resources/planes) compare the main jets US airlines fly, and [seat width by plane](/how-to/seat-width-by-plane) lines them up side by side.' },
      ],
    },
    {
      heading: 'More room without paying much',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Exit rows often have extra legroom (American’s Main Cabin Extra reaches 38 inches at the exit rows on some 737-800s), but US rules keep anyone under 15, or anyone caring for small children, out of them, and you must be able to open the exit.',
            'Look at the plane type before you book: Delta’s own tables show 30 to 32 inches in Main on different 737-900ER layouts.',
            'Elite status often brings extra-legroom seats free (see the table above).',
            'Avoid basic fares if legroom matters: they can’t pick seats without paying, and on American status members lose free seat picks on Basic Economy too.',
          ],
        },
        { kind: 'tip', title: 'Tall? Book the seat when you buy', text: 'Extra-legroom seats sell out first on busy flights. See [basic fares compared](/how-to/basic-economy-compared) for what the cheapest tickets leave out.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which US airline has the most legroom in economy?', a: 'JetBlue, at about 32.3 inches on average on the busiest domestic routes, followed by Southwest at 31.8 inches.' },
            { q: 'Which has the least?', a: 'Frontier, at 28 inches. From 5 March 2027 Frontier adds extra-legroom seats with up to 34 inches in rows 3 to 8.' },
            { q: 'Is Delta Comfort worth it over Main?', a: 'You get 33 to 34 inches instead of 30 to 32, earlier boarding, dedicated bin space and free beer, wine and spirits on flights of 350 miles or more. On a long flight the extra 2 to 3 inches is noticeable.' },
            { q: 'What is seat pitch?', a: 'The distance from one point on a seat to the same point on the seat in front. It’s the standard way airlines describe legroom, but seat thickness also changes how much space you actually have.' },
            { q: 'How do I get an exit row?', a: 'Pick it on the seat map when booking (many airlines charge for it) or ask at check-in. On US airlines you must be at least 15, not caring for small children, and able to open the exit and follow crew instructions.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic economy compared', note: 'What the cheapest fares leave out.' },
    { href: '/resources/planes', icon: 'plane', title: 'Know your plane', note: 'The jets US airlines fly.' },
    TOOLS.carryOn,
  ],
  sources: [
    { label: 'Upgraded Points: US airline legroom study (updated Jan 2026)', url: 'https://upgradedpoints.com/travel/airlines/us-airline-legroom-data/' },
    { label: 'Delta: Boeing 737-900ER seats', url: 'https://www.delta.com/us/en/aircraft/boeing/737-900er' },
    { label: 'Delta: Airbus A321neo seats', url: 'https://www.delta.com/us/en/aircraft/airbus/a321-neo' },
    { label: 'Delta: Delta Comfort', url: 'https://www.delta.com/us/en/onboard/onboard-experience/delta-comfort' },
    { label: 'JetBlue: seats', url: 'https://www.jetblue.com/help/seats' },
    { label: 'Southwest: seats', url: 'https://www.southwest.com/seats' },
    { label: 'Alaska Airlines: Premium Class', url: 'https://www.alaskaair.com/content/travel-info/flight-experience/premium-class' },
    { label: 'Frontier: inflight experience', url: 'https://www.flyfrontier.com/inflight-experience/' },
    { label: 'Upgraded Points: American economy seats (Jun 2026)', url: 'https://upgradedpoints.com/travel/airlines/american-airlines-economy-seat-guide/' },
    { label: 'The Points Guy: American economy seats', url: 'https://thepointsguy.com/airline/beginners-guide-aa-economy-seats' },
    { label: 'One Mile at a Time: United Economy Plus', url: 'https://onemileatatime.com/guides/united-airlines-economy-plus/' },
    { label: 'eCFR: 14 CFR 121.585, exit seating', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-G/part-121/subpart-T/section-121.585' },
  ],
};

const wifi: TravelHowto = {
  id: 'wifi-by-airline',
  group: 'compare',
  title: 'Free Wi-Fi by airline',
  blurb: 'Which US airlines give free Wi-Fi now, who gets it, which planes have fast Starlink, and where there’s still none.',
  cover: { file: 'Helvetic_Airways_E90-E2_economy_class_seat.jpg', path: 'c/c4', credit: 'Stimpy, CC BY-SA' },
  keywords: ['wifi', 'wi-fi', 'free wifi', 'free wi-fi', 'internet on plane', 'starlink', 'inflight wifi', 'in-flight wifi', 'wifi on plane', 'stream on plane', 'work on the plane', 'delta sync', 'fly-fi', 't-mobile wifi', 'at&t wifi', 'which airlines have free wifi'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'wifi', label: 'Free for everyone', value: 'JetBlue' },
    { icon: 'check', label: 'Free for members', value: 'Delta, United, American, Alaska, Hawaiian, Southwest' },
    { icon: 'clock', label: 'Coming 2027', value: 'Frontier (Starlink)' },
    { icon: 'lightbulb', label: 'Tip', value: 'Join the free program first' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Seven of the biggest US airlines now give free Wi-Fi, and on six of them you only need to be a member of the airline’s loyalty program. **JetBlue** is the one that asks for nothing at all: its Fly-Fi is free at every seat on every plane.' },
        { kind: 'p', text: '2026 was the year it changed. American made Wi-Fi free for AAdvantage members in January, Alaska and Hawaiian switched on free Starlink for Atmos Rewards members by mid-July, and United, Southwest and Alaska spent the year fitting Starlink, which is fast enough to stream. Sign up before you fly and keep your member number handy.' },
      ],
    },
    {
      heading: 'Who has free Wi-Fi',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free for', 'Where it works', 'Sponsor'],
          rows: [
            [link('B6', 'JetBlue'), 'Everyone', 'Every seat, every plane', '—'],
            [link('DL', 'Delta'), 'SkyMiles members', 'Nearly all mainline flights; some regional jets still charge', 'T-Mobile'],
            [link('UA', 'United'), 'MileagePlus members, on Starlink planes', 'Over 400 Starlink planes in June 2026, close to 1,000 expected by the end of 2026', '—'],
            [link('AA', 'American'), 'AAdvantage members', 'Narrow-body and two-class regional jets from January 2026; nearly every flight by spring', 'AT&T'],
            [link('AS', 'Alaska'), 'Atmos Rewards members', 'All regional jets; mainline being fitted, done in 2027', 'T-Mobile'],
            [link('HA', 'Hawaiian'), 'Atmos Rewards members', 'Flights to North America and abroad; none between the islands', 'T-Mobile'],
            [link('WN', 'Southwest'), 'Rapid Rewards members', 'Fleetwide; Starlink on 300+ planes by the end of 2026', 'T-Mobile'],
            [link('F9', 'Frontier'), '—', 'Starlink from early 2027', '—'],
          ],
          note: 'Read on each airline’s Wi-Fi page or newsroom on 18 December 2026. Coverage depends on the plane: your booking or the app tells you before you fly.',
        },
        { kind: 'airlines', codes: ['B6', 'DL', 'UA', 'AA', 'AS', 'WN'] },
      ],
    },
    {
      heading: 'Starlink and streaming',
      blocks: [
        { kind: 'p', text: 'Starlink is SpaceX’s satellite internet, and Alaska says it is at least **7 times faster** than older airline Wi-Fi. United, Alaska, Hawaiian and Southwest are fitting it, and Frontier will start in early 2027. On Delta, streaming video and music works on planes with Delta Sync Wi-Fi, but voice and video calls are not allowed.' },
        {
          kind: 'cards',
          items: [
            { icon: 'wifi', title: 'United', tag: 'Starlink', text: 'Free for MileagePlus members on Starlink planes. You get a notice before the flight if yours has it.' },
            { icon: 'wifi', title: 'Alaska and Hawaiian', tag: 'Starlink', text: 'Free for Atmos Rewards members. Under-18s can log in with their booking details instead.' },
            { icon: 'wifi', title: 'Southwest', tag: 'Starlink', text: 'Free for Rapid Rewards members on every plane, with Starlink on more than 300 by the end of 2026.' },
            { icon: 'wifi', title: 'Frontier', tag: 'From 2027', text: 'Starlink starts on the first planes in early 2027, and USB-C power at the seat is planned across the fleet the same year.' },
          ],
        },
      ],
    },
    {
      heading: 'Where Wi-Fi drops out',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Hawaiian’s flights between the islands have no Wi-Fi.',
            'Delta has no Wi-Fi over China or Morocco, and it can drop briefly over Alaska.',
            'On flights to or from Argentina, Guatemala, Hong Kong, Saudi Arabia and South Korea, Delta switches it off below 10,000 feet.',
            'Regional jets that haven’t been fitted may still charge, or have none.',
          ],
        },
        { kind: 'tip', title: 'Download first anyway', text: 'Save films, maps and work files before you board. Free Wi-Fi is great when it works, but the plane you get decides whether it’s there.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which US airlines have free Wi-Fi?', a: 'JetBlue for everyone; Delta, United (on Starlink planes), American, Alaska, Hawaiian and Southwest for members of their loyalty programs.' },
            { q: 'Do I have to pay to join the loyalty program?', a: 'No. Delta and Alaska both say joining is free, and Delta lets you join on board.' },
            { q: 'Can I stream Netflix on the plane?', a: 'On Starlink planes and on Delta Sync Wi-Fi, yes. Video and voice calls aren’t allowed on Delta.' },
            { q: 'Does Frontier have Wi-Fi?', a: 'Frontier plans Starlink from early 2027.' },
            { q: 'Does Hawaiian have Wi-Fi between the islands?', a: 'No. Wi-Fi is on Hawaiian’s flights to North America and international routes only.' },
          ],
        },
      ],
    },
  ],
  tools: [{ href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones abroad', note: 'Data when you land.' }, { href: '/how-to/legroom-by-airline', icon: 'up', title: 'Legroom by airline', note: 'Economy and extra-legroom seats.' }, TOOLS.cards],
  sources: [
    { label: 'JetBlue: flying with us (Fly-Fi)', url: 'https://www.jetblue.com/flying-with-us' },
    { label: 'Delta: onboard Wi-Fi', url: 'https://www.delta.com/us/en/onboard/inflight-entertainment/onboard-wifi' },
    { label: 'United: Starlink rollout (Jun 2026)', url: 'https://united.mediaroom.com/2026-06-22-United-Accelerates-Starlink-Wi-Fi-Rollout-with-First-Widebody-Transatlantic-Flight' },
    { label: 'American Airlines: free Wi-Fi sponsored by AT&T (Jan 2026)', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-launches-FREE-high-speed-Wi-Fi-sponsored-by-ATT-available-on-more-aircraft-than-any-other-carrier-in-the-world/default.aspx' },
    { label: 'Alaska Airlines: free Wi-Fi on Alaska and Hawaiian (Jun 2026)', url: 'https://news.alaskaair.com/guest-experience/atmos-rewards-members-unlock-free-inflight-wi-fi-on-alaska-hawaiian-airlines-thanks-to-t-mobile/' },
    { label: 'Southwest: Starlink Wi-Fi (Feb 2026)', url: 'https://investors.southwest.com/news-events/press-releases/detail/1917/southwest-airlines-brings-starlink-ultra-fast-wifi-onboard' },
    { label: 'Frontier: inflight experience', url: 'https://www.flyfrontier.com/inflight-experience/' },
  ],
};

const familySeating: TravelHowto = {
  id: 'family-seating-by-airline',
  group: 'compare',
  title: 'Seating families together by airline',
  blurb: 'Which US airlines promise to seat children next to a parent for free, even on the cheapest fares, the rule the government says is coming, and what to do if you’re split up.',
  cover: { file: 'Airplane_to_Ljubljana_(5745904109).jpg', path: '8/86', credit: 'Eric Bréchemier, CC BY' },
  keywords: ['sit together', 'seat together', 'seated together', 'family seating', 'seats together', 'kids seat', 'sit with my child', 'sit with my kid', 'split up', 'not sitting together', 'family seats', 'seat next to my child', 'family seating rule', 'family seating fee', 'dot family seating'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'check', label: 'Free promise', value: 'Alaska, American, Frontier, Hawaiian, JetBlue' },
    { icon: 'users', label: 'Ages covered', value: '13 and under' },
    { icon: 'tag', label: 'Book', value: 'Everyone on one reservation' },
    { icon: 'clock', label: 'US rule', value: 'Promised by the end of 2026' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Five US airlines promise the Department of Transportation that a child **13 or under** sits next to an accompanying adult **at no extra cost, on every fare**: **Alaska**, **American**, **Frontier**, **Hawaiian** and **JetBlue**. **United** has its own promise for children **under 12**. **Delta** and **Southwest** try, but don’t guarantee it, and Allegiant doesn’t commit to it either.' },
        { kind: 'p', text: 'That may change soon. The government proposed a rule in August 2024 that would make free family seating the law for children 13 and under, and in December 2026 Transportation Secretary Sean Duffy told senators it would be finalized before the end of the year.' },
      ],
    },
    {
      heading: 'Who promises what',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free seats together?', 'Good to know'],
          rows: [
            [link('AS', 'Alaska'), '**Yes**, 13 and under, every fare', 'Saver fares get seats at check-in'],
            [link('AA', 'American'), '**Yes**, every fare', 'American’s own policy covers children under 15; on Basic Economy, picking seats yourself costs extra'],
            [link('F9', 'Frontier'), '**Yes**, 13 and under', 'Seated automatically with a parent, even without paying for seats'],
            [link('HA', 'Hawaiian'), '**Yes**, 13 and under, every fare', ''],
            [link('B6', 'JetBlue'), '**Yes**, 13 and under, every fare', 'Includes the cheapest fares'],
            [link('UA', 'United'), '**Yes**, under 12, every fare', 'The seat map finds free seats together, opening Preferred seats if needed; if none, a free switch to another flight'],
            [link('DL', 'Delta'), 'No guarantee', 'Says it “strives to seat family members together upon request”; Main Basic can’t pick seats ahead'],
            [link('WN', 'Southwest'), 'No guarantee', 'Does its best for children 12 and under on the same reservation; Basic fares get seats at check-in'],
          ],
          note: 'The yes/no is from the Department of Transportation’s family seating dashboard; details from each airline (United, Delta) or The Points Guy’s March 2026 guide (American, Frontier, Southwest). Read 18 December 2026.',
        },
        { kind: 'note', title: 'The conditions behind every promise', text: 'These are the Department of Transportation’s “limited conditions” for the five airlines that guarantee family seating. Read them before you rely on the promise:' },
        {
          kind: 'checklist',
          items: [
            'The child and adult must be on the **same reservation**.',
            'Adjacent seats must be open when you book, in the cabin you booked.',
            'The promise can fall through if the airline swaps to a smaller plane, or if you change your own seat choice afterwards.',
            'Where the airline assigns seats for you, it must do so by the day before the flight.',
          ],
        },
      ],
    },
    {
      heading: 'The rule that’s coming',
      blocks: [
        { kind: 'p', text: 'The August 2024 proposal would require airlines to seat a child 13 or under next to an accompanying adult for free within 48 hours of booking when adjacent seats are open, in every class, without pushing basic fares into middle seats only. If there are no seats together, families would choose between a full refund and waiting; if seats still don’t open by boarding, the airline would have to rebook them free on the next flight with seats together.' },
        { kind: 'note', title: 'Not law yet', text: 'As of 18 December 2026 the rule hadn’t been published. We’ll update this page when it is.' },
      ],
    },
    {
      heading: 'How to make sure you sit together',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Book everyone on one reservation', text: 'Every promise above depends on it.' },
            { title: 'Choose seats when you book', text: 'If your fare lets you pick seats, do it straight away while pairs are still open.' },
            { title: 'On basic fares, check the app', text: 'Alaska, Southwest and Delta assign seats on their cheapest fares at or after check-in. Check in as soon as it opens and look at what you got.' },
            { title: 'Ask before boarding', text: 'If you’re split up, talk to the gate agent before boarding starts. On United, ask about a free switch to a flight where you can sit together.' },
          ],
        },
        { kind: 'tip', title: 'Under 2?', text: 'The FAA says the safest place for a child under two is in an approved car seat or harness, not on your lap. Look for “certified for use in aircraft” on the label. Our [babies by airline](/how-to/babies-by-airline) guide covers lap infants and bassinets.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Do I have to pay to sit with my child?', a: 'Not on Alaska, American, Frontier, Hawaiian or JetBlue for children 13 and under, or on United for children under 12, as long as you meet the conditions. Delta and Southwest don’t guarantee it.' },
            { q: 'Is there a law that families must sit together?', a: 'Not yet. A rule proposed in August 2024 would require it for children 13 and under, and the Transportation Secretary said in December 2026 it would be finalized by the end of the year.' },
            { q: 'Does it work on basic economy?', a: 'On the five airlines with the DOT promise, yes: it covers every fare. United’s policy covers Basic Economy too.' },
            { q: 'What if the airline changes the plane?', a: 'A swap to a smaller plane is one of the conditions that can undo the promise. Ask the gate agent to reseat you before boarding.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and sanity.' },
    { href: '/how-to/babies-by-airline', icon: 'users', title: 'Babies by airline', note: 'Lap infants, bassinets and strollers.' },
    { href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic economy compared', note: 'What the cheapest fares leave out.' },
  ],
  sources: [
    { label: 'US Department of Transportation: family seating dashboard', url: 'https://www.transportation.gov/airconsumer/airline-family-seating-dashboard' },
    { label: 'US Department of Transportation: proposed family seating rule (Aug 2024)', url: 'https://www.transportation.gov/briefing-room/biden-harris-administration-proposes-ban-family-seating-junk-fees-charged-airlines' },
    { label: 'United: families sitting together (Feb 2023)', url: 'https://united.mediaroom.com/2023-02-20-United-Makes-It-Easier-for-Families-to-Sit-Together' },
    { label: 'Delta: children and infant travel', url: 'https://www.delta.com/us/en/children-infant-travel/overview' },
    { label: 'The Points Guy: family seating by airline (Mar 2026)', url: 'https://thepointsguy.com/guide/family-seats-together-plane/' },
    { label: 'Simple Flying: DOT to finalize family seating rule (Dec 2026)', url: 'https://simpleflying.com/us-dot-ban-airlines-charging-parents-sit-with-young-kids/' },
    { label: 'FAA: flying with children', url: 'https://www.faa.gov/travelers/fly_children' },
  ],
};

const pets: TravelHowto = {
  id: 'pets-by-airline',
  group: 'compare',
  title: 'Flying with pets by airline',
  blurb: 'What each US airline charges to bring a dog or cat in the cabin, carrier sizes, where pets can’t go, the hold, service dogs, and the paperwork for Hawaii and abroad.',
  cover: { file: 'Air_Travel_With_A_Cat.jpg', path: '6/66', credit: 'Anthony Baratier, CC BY-SA' },
  keywords: ['pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'fly with my dog', 'fly with my cat', 'pet fee', 'pet carrier', 'pet in cabin', 'puppy', 'kitten', 'pet travel', 'animal on plane', 'emotional support animal', 'service dog', 'pet policy', 'airline pet policy', 'dog in cabin', 'pet in cargo'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PET_RULES_READ,
  glance: [
    { icon: 'wallet', label: 'Cabin fee', value: '$100–$150 each way' },
    { icon: 'luggage', label: 'Counts as', value: 'Your carry-on, usually' },
    { icon: 'x', label: 'Emotional support', value: 'Flies as a pet' },
    { icon: 'globe', label: 'Abroad', value: 'Paperwork months ahead' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Every big US airline lets a small dog or cat fly in the cabin, in a carrier under the seat in front of you, for a fee each way: **$100 on Alaska and Hawaiian**, **$125 on Southwest and JetBlue**, **$149 on Frontier** and **$150 on American, Delta and United** within the US. The carrier usually takes the place of your carry-on bag, and each flight only takes a few pets, so add the pet when you book.' },
        { kind: 'p', text: 'Bigger pets are harder. **Alaska and Hawaiian** still fly pets in the baggage hold with their owner. American only does that for military and Foreign Service staff on orders, and **United, Southwest, JetBlue and Frontier** don’t at all, which leaves cargo shippers.' },
      ],
    },
    {
      heading: 'Fees and carriers side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Fee each way', 'Carrier (in)', 'Counts as'],
          rows: PET_RULES.map((r) => [link(r.code, r.airline), r.feeText, r.carrier, r.countsAs]),
          note: 'Fees for a pet in the cabin, per carrier, read 18 December 2026 on each airline’s pet page, Southwest’s and Frontier’s fee lists, and NerdWallet’s guides for United (March 2026) and JetBlue (May 2026). Southwest’s carrier size is from Upgraded Points (January 2026).',
        },
        {
          kind: 'bars',
          unit: '$',
          items: [...PET_RULES].sort((a, b) => a.fee - b.fee).map((r) => ({ label: r.airline, value: r.fee, href: `/airlines/${r.code}` })),
          note: 'Fee each way for one pet in the cabin within the mainland US. A round trip is double.',
        },
      ],
    },
    {
      heading: 'Can my pet fly?',
      blocks: [
        { kind: 'p', text: 'Pick the airline and the kind of trip to see whether your pet can ride in the cabin, what it costs and the carrier limit.' },
        { kind: 'widget', id: 'pets' },
      ],
    },
    {
      heading: 'Where pets can’t fly in the cabin',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Not in the cabin'],
          rows: [
            [link('AA', 'American'), 'Hawaii, across the Atlantic or Pacific, Jamaica, Argentina, Brazil, Chile, Colombia, Uruguay'],
            [link('DL', 'Delta'), 'Hawaii, Australia, Barbados, Hong Kong, Iceland, Jamaica, New Zealand, South Africa, the UAE, the UK'],
            [link('B6', 'JetBlue'), 'The UK and Europe, Colombia, the Dominican Republic, Ecuador, Guatemala, Guyana, Haiti, Honduras, Trinidad and Tobago'],
            [link('WN', 'Southwest'), 'Anywhere outside the US, and between the mainland and Hawaii'],
            [link('AS', 'Alaska'), 'Dogs and cats only on flights to Hawaii and abroad'],
          ],
          note: 'From each airline’s pet page, 18 December 2026. United, Hawaiian and Frontier publish their own country lists: check them for your route.',
        },
        { kind: 'tip', title: 'Rules on the seat', text: 'American and JetBlue don’t seat pets in exit rows or bulkhead seats, where there’s no seat in front to put the carrier under, and JetBlue doesn’t allow pets in Mint. Expect the same on other airlines, and pick your seat with the pet in mind.' },
      ],
    },
    {
      heading: 'Bigger pets and the baggage hold',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Alaska and Hawaiian', tag: 'In the hold', text: '$200 each way per kennel, pet and kennel up to 150 lb together. Pets often can’t go in the hold when it’s above 85°F or below 45°F at either end.' },
            { icon: 'users', title: 'American', tag: 'Orders only', text: 'Only active-duty US military and Foreign Service staff on official orders can check a pet. Everyone else uses American Airlines Cargo.' },
            { icon: 'x', title: 'United, Southwest, JetBlue, Frontier', tag: 'Cabin only', text: 'No pets in the hold with you. If the pet doesn’t fit under the seat, it needs a cargo shipper.' },
          ],
        },
      ],
    },
    {
      heading: 'Service dogs and emotional support animals',
      blocks: [
        { kind: 'p', text: 'Since the Department of Transportation’s 2020 rule, a **service animal** on a US flight is a **dog individually trained to do work or perform tasks** for a person with a disability. Service dogs fly in the cabin free. **Emotional support animals are no longer service animals**, so airlines treat them as pets, fee and carrier included. Psychiatric service dogs count as service dogs.' },
        {
          kind: 'checklist',
          items: [
            'Airlines can ask for the **DOT service animal form** about the dog’s health, behaviour and training, up to **48 hours** before the flight if you booked earlier than that.',
            'They can’t make you check in at the airport instead of online because you travel with a service dog.',
            'They can limit you to **two** service dogs and ask that the dog fits in your foot space or on your lap.',
            'The dog must be harnessed, leashed or tethered in the airport and on the plane.',
            'Airlines can’t refuse a dog for its breed alone, but they can refuse one that behaves aggressively.',
          ],
        },
      ],
    },
    {
      heading: 'Hawaii and trips abroad',
      blocks: [
        { kind: 'p', text: 'Hawaii is rabies-free and has its own rules for dogs and cats arriving from the mainland. To skip quarantine, pets go through the state’s **Five Day Or Less** program, which lets them be released at the airport if every step is done. Getting an adult pet with at least one rabies vaccination ready takes **at least four months**; a puppy or kitten takes at least ten.' },
        { kind: 'p', text: 'Coming home matters too. **Every dog entering or returning to the US needs a CDC Dog Import Form receipt**. A dog that has only been in the US, Canada and Mexico just needs the online form; other dogs must also look healthy, have a microchip and be at least six months old, with more rules after high-risk countries.' },
        { kind: 'warn', title: 'Start early', text: 'Other countries set their own rules for microchips, rabies shots, blood tests and health certificates, and some take months. Look up the country on the USDA’s pet travel pages before you book.' },
      ],
    },
    {
      heading: 'Before you fly',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Add the pet when you book', text: 'Each flight takes only a few pets in the cabin (Southwest usually 6; Alaska 3 in First and 8 in the main cabin). Some airlines want a call or chat to add one.' },
            { title: 'Buy the carrier for the airline', text: 'Soft carriers squash to fit. Check the size above, and that your pet can stand up and turn around in it.' },
            { title: 'Plan your bags', text: 'The carrier usually replaces your carry-on (JetBlue and Frontier count it as your personal item), so pack light.' },
            { title: 'Pay at check-in', text: 'Most airlines take the pet fee at the airport, so leave extra time at the counter.' },
            { title: 'Keep it in the carrier', text: 'The pet stays zipped in, under the seat in front, for the whole flight.' },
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
            { q: 'Which airline is cheapest for flying with a pet?', a: 'Alaska and Hawaiian, at $100 each way in the cabin ($35 on trips within Hawaii). Southwest and JetBlue charge $125, Frontier $149, and American, Delta and United $150.' },
            { q: 'Does my pet count as a carry-on?', a: 'Usually yes. On American, Delta, United, Alaska and Southwest the carrier takes one of your bag spots; on JetBlue and Frontier it counts as your personal item, so a carry-on still fits.' },
            { q: 'Can my emotional support animal fly free?', a: 'No. Since 2021 US airlines treat emotional support animals as pets. Only trained service dogs fly free.' },
            { q: 'Can I fly my dog to Hawaii?', a: 'Alaska and Hawaiian take pets in the cabin and the hold. American and Delta don’t take pets in the cabin to Hawaii, and Southwest only flies pets between the islands. Hawaii’s own entry program takes at least four months to prepare.' },
            { q: 'What about big dogs?', a: 'Only Alaska and Hawaiian still take pets in the hold with you. Otherwise use a pet cargo service, or drive.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/pet-fees', icon: 'heart', title: 'Pet fee checker', note: 'The checker on its own page.' },
    TOOLS.carryOn,
    { href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic economy compared', note: 'Bags and seats on the cheapest fares.' },
    { href: '/how-to/babies-by-airline', icon: 'users', title: 'Babies by airline', note: 'Lap infants, bassinets and strollers.' },
  ],
  sources: [
    { label: 'Alaska Airlines: pets in the cabin', url: 'https://www.alaskaair.com/content/travel-info/policies/pets-traveling-with-pets/pets-in-cabin' },
    { label: 'Alaska Airlines news: travelling with a dog (Aug 2026)', url: 'https://news.alaskaair.com/company/international-dog-day-2026/' },
    { label: 'American Airlines: travelling with pets', url: 'https://www.aa.com/i18n/travel-info/special-assistance/pets.jsp' },
    { label: 'Delta: pet travel', url: 'https://www.delta.com/us/en/pet-travel/overview' },
    { label: 'JetBlue: travelling with pets', url: 'https://jetblue.com/help/traveling-with-pets' },
    { label: 'Southwest: optional travel charges', url: 'https://www.southwest.com/html/customer-service/travel-fees.html' },
    { label: 'Frontier: optional services', url: 'https://www.flyfrontier.com/fees' },
    { label: 'US Department of Transportation: final rule on service animals', url: 'https://www.transportation.gov/briefing-room/us-department-transportation-announces-final-rule-traveling-air-service-animals' },
    { label: 'Hawaii Department of Agriculture: animal quarantine', url: 'https://dab.hawaii.gov/ai/aqs/' },
    { label: 'CDC: dog importation questions', url: 'https://www.cdc.gov/importation/dogs/faqs.html' },
    { label: 'NerdWallet: most pet-friendly airlines (Mar 2026)', url: 'https://www.nerdwallet.com/travel/learn/what-it-costs-to-fly-with-your-pet-in-the-plane-cabin' },
    { label: 'NerdWallet: JetBlue pet policy (May 2026)', url: 'https://www.nerdwallet.com/travel/learn/jetblue-pet-policy' },
    { label: 'Upgraded Points: Southwest pet policy (Jan 2026)', url: 'https://upgradedpoints.com/travel/airlines/southwest-airlines-pet-policy/' },
    { label: 'The Points Guy: United pet policy', url: 'https://thepointsguy.com/guide/united-airlines-pet-policy' },
  ],
};

const babies: TravelHowto = {
  id: 'babies-by-airline',
  group: 'compare',
  title: 'Flying with a baby by airline',
  blurb: 'Lap infant rules on each big US airline: how young a baby can fly, what lap infants cost abroad, bassinets, free strollers and car seats, and getting milk and formula through security.',
  cover: { file: 'Stroller&baby,japan.JPG', path: '2/22', credit: 'katorisi, CC BY' },
  keywords: ['baby', 'babies', 'infant', 'lap infant', 'lap child', 'bassinet', 'skycot', 'stroller', 'pushchair', 'car seat', 'flying with a baby', 'baby on plane', 'toddler', 'under 2', 'formula', 'breast milk', 'newborn', 'how old does a baby have to be to fly', 'infant fare', 'lap infant fee'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'users', label: 'Lap infant (US)', value: 'Free, under 2' },
    { icon: 'globe', label: 'Lap infant abroad', value: 'Taxes, sometimes ~10% of fare' },
    { icon: 'clock', label: 'Youngest', value: '2 days (American)' },
    { icon: 'luggage', label: 'Stroller + car seat', value: 'Free to check' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A baby **under 2** can fly on your lap **free on US domestic flights**, one lap infant per adult. On international trips you pay something: Alaska, JetBlue and Southwest charge only taxes and fees, while American and Delta can charge a share of the adult fare (Delta says usually about **10%**). The child must still be under 2 on the last flight home, or they need a seat.' },
        { kind: 'p', text: 'Every big US airline lets you check a **stroller and a car seat free**, at the counter or the gate. The **FAA** says the safest place for a child under two is their own seat in an approved car seat, not your lap, and buying that seat is the only way to be sure you can use one.' },
      ],
    },
    {
      heading: 'Airline by airline',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Newborns from', 'Lap infant abroad', 'Bassinets'],
          rows: [
            [link('AA', 'American'), '2 days (doctor’s letter under 7 days)', 'Taxes and a share of the adult fare', '777 and 787 jets, at the gate, up to 20 lb; not in First or Business'],
            [link('DL', 'Delta'), '7 days (younger with a doctor’s letter)', 'Usually about 10% of the adult fare', 'SkyCots on long flights, under 25 lb and 26 in, two a plane; request ahead'],
            [link('UA', 'United'), '7 days', 'Ask United', 'Polaris business and some international economy; call to check'],
            [link('AS', 'Alaska'), 'No set minimum (ask your doctor)', 'Taxes and fees, about $18 from Canada or Mexico', 'None'],
            [link('B6', 'JetBlue'), '3 days (doctor’s note under 14 days)', 'An infant fee on flights to the US', 'None'],
            [link('WN', 'Southwest'), 'Over 14 days', 'Government taxes and fees', 'None'],
          ],
          note: 'From each airline’s infant page (American, Delta, Alaska, JetBlue, Southwest) and Upgraded Points’ United guide (July 2026), read 18 December 2026. A lap infant is always one per adult, and never in an exit row.',
        },
        {
          kind: 'bars',
          suffix: ' days',
          items: [
            { label: 'American', value: 2, href: '/airlines/AA' },
            { label: 'JetBlue', value: 3, href: '/airlines/B6' },
            { label: 'Delta', value: 7, href: '/airlines/DL' },
            { label: 'United', value: 7, href: '/airlines/UA' },
            { label: 'Southwest', value: 15, href: '/airlines/WN' },
          ],
          note: 'The youngest a baby can fly, in days. American wants a doctor’s letter under 7 days, JetBlue under 14 days and Delta under 7 days. Southwest wants babies older than 14 days. Alaska sets no minimum.',
        },
      ],
    },
    {
      heading: 'Lap or their own seat?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'users', title: 'Lap infant', tag: 'Cheapest', text: 'Free in the US. You get no extra bag for the baby on most airlines (Alaska counts the diaper bag in your own carry-on; American allows one diaper bag per child). Only one lap infant per row on some planes, because of the oxygen masks.' },
            { icon: 'check', title: 'Own seat', tag: 'Safest', text: 'The only way to be sure you can use a car seat. It must say “certified for use in aircraft”, goes in a window seat, and never in an exit row or aisle seat. Delta doesn’t allow booster seats.' },
          ],
        },
        { kind: 'tip', title: 'Ask about an empty seat', text: 'If you fly with a lap infant and the flight isn’t full, ask at the gate about an open seat next to you. Delta lets you use a car seat in an open seat in your row.' },
      ],
    },
    {
      heading: 'Strollers, car seats and baby bags',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free to check', 'Good to know'],
          rows: [
            [link('AA', 'American'), '1 stroller + 1 car seat', '1 carry-on diaper bag per child'],
            [link('DL', 'Delta'), 'Stroller + car seat', 'A breast pump and cooler bag are an extra free carry-on'],
            [link('UA', 'United'), 'Stroller + car seat', 'Gate-check them, or bring a car seat on board for a seat you bought'],
            [link('AS', 'Alaska'), 'Stroller + car seat', 'Stroller-wagons too, if they fold under 90 in and 35 lb'],
            [link('B6', 'JetBlue'), '1 stroller + 1 car seat', 'One diaper bag; no car seats in most Mint suites'],
            [link('WN', 'Southwest'), '1 stroller + 1 car seat per child', 'Pack ’n plays count as a normal bag'],
          ],
          note: 'None of these count toward your bag allowance. Read 18 December 2026.',
        },
      ],
    },
    {
      heading: 'Milk, formula and security',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Formula, breast milk, toddler drinks and baby food (pouches too) can go through security in amounts over 3.4 oz, outside the quart bag.',
            'Tell the officer at the start and take them out to be screened on their own. Clear bottles are easier to screen than pouches.',
            'Ice packs and gel packs to keep them cool are allowed, with or without milk.',
            'Strollers, baby carriers and car seats go through the X-ray; bigger ones get a hand check.',
          ],
        },
      ],
    },
    {
      heading: 'Before you go',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Add the baby to the booking', text: 'Lap infants still need to be on the reservation, with the name on their ID and date of birth. On Delta you can add one in My Trips.' },
            { title: 'Bring proof of age', text: 'A birth certificate or passport. Southwest won’t take screenshots, photos or vaccination records, and makes you buy a seat without proof.' },
            { title: 'Get a passport for trips abroad', text: 'Babies need their own passport to fly internationally.' },
            { title: 'Ask for a bassinet early', text: 'On American they go first come, first served at the gate; on Delta request one through reservations.' },
            { title: 'Feed on take-off and landing', text: 'Sucking helps little ears with the pressure change.' },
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
            { q: 'How old does a baby have to be to fly?', a: 'American takes babies from 2 days old (with a doctor’s letter under 7 days), JetBlue from 3 days, Delta and United from 7 days and Southwest once they’re over 14 days old. Alaska sets no minimum but suggests asking your doctor.' },
            { q: 'Do lap infants fly free?', a: 'Yes, on US domestic flights. Internationally you pay taxes and fees, and some airlines (American, Delta) also charge a share of the adult fare, often about 10%.' },
            { q: 'What if my baby turns 2 during the trip?', a: 'On American the child must be under 2 for the whole trip, so you need a seat for the flight home. Check with your airline before you book.' },
            { q: 'Can I bring a car seat on the plane?', a: 'Yes, if it’s labelled “certified for use in aircraft” and your child has a seat. It goes by the window, never in an exit row.' },
            { q: 'Can I take breast milk or formula through security?', a: 'Yes, more than 3.4 oz, outside the quart bag. Tell the officer at the start of screening.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/family-seating-by-airline', icon: 'users', title: 'Family seating by airline', note: 'Which airlines seat kids with you free.' },
    { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and sanity.' },
    TOOLS.carryOn,
  ],
  sources: [
    { label: 'American Airlines: travelling with children', url: 'https://www.aa.com/i18n/travel-info/special-assistance/traveling-children.jsp' },
    { label: 'Delta: children and infant travel', url: 'https://www.delta.com/us/en/children-infant-travel/overview' },
    { label: 'Delta: infant air travel', url: 'https://www.delta.com/us/en/children-infant-travel/infant-travel' },
    { label: 'Delta: children and infant baggage items', url: 'https://www.delta.com/us/en/baggage/special-items/children-infant-items' },
    { label: 'Alaska Airlines: travelling with infants and children', url: 'https://www.alaskaair.com/content/travel-info/policies/traveling-with-lap-infants' },
    { label: 'JetBlue: travelling with lap infants', url: 'https://www.jetblue.com/help/traveling-with-lap-infants' },
    { label: 'Southwest: flying with infants', url: 'https://support.southwest.com/helpcenter/article/flying-with-infants' },
    { label: 'Upgraded Points: flying United with kids (Jul 2026)', url: 'https://upgradedpoints.com/travel/airlines/flying-united-with-kids/' },
    { label: 'FAA: flying with children', url: 'https://www.faa.gov/travelers/fly_children' },
    { label: 'TSA: travelling with children', url: 'https://www.tsa.gov/travel/special-procedures/traveling-children' },
    { label: 'The Points Guy: flying with a lap infant', url: 'https://thepointsguy.com/guide/flying-with-lap-infant/' },
  ],
};

const changeFees: TravelHowto = {
  id: 'seat-and-change-fees',
  group: 'compare',
  title: 'Seat selection and change fees by airline',
  blurb: 'What it costs to change or cancel a flight on each US airline, same-day changes, how long credits last, what you’re owed when the airline changes your flight, and what seats cost.',
  cover: { file: 'Airplane_seat_belt_1.jpg', path: 'b/bc', credit: 'Daniel Schwen, CC BY-SA' },
  keywords: ['seat selection', 'seat fee', 'seat fees', 'pick a seat', 'choose my seat', 'change fee', 'change fees', 'cancel fee', 'cancellation fee', 'change my flight', 'cancel my flight', 'flight credit', 'future flight credit', 'ecredit', 'same day change', 'same-day standby', 'refund', 'airline refund', 'travel credit expire'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'check', label: 'Normal economy', value: 'No change fee (US trips)' },
    { icon: 'x', label: 'Cheapest fares', value: 'Fee, or no changes' },
    { icon: 'clock', label: 'Same day', value: '$50–$100, or free' },
    { icon: 'wallet', label: 'Airline cancels', value: 'Cash refund if you ask' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'On a normal economy ticket for a trip starting in the US, **American, Delta, United, Alaska, JetBlue and Southwest don’t charge a change fee**: you pay only any difference in fare, and if you cancel you get a travel credit. The **cheapest fares** are different: some can’t be changed at all, and others cost **$99–$199** to cancel (American) or **$150** to change or cancel (JetBlue).' },
        { kind: 'p', text: 'Two rules protect every ticket. You can cancel within **24 hours** of booking for a full refund on most US bookings, and if the **airline** cancels or significantly changes your flight and you don’t accept the new plan, you’re owed your money back, not a credit.' },
      ],
    },
    {
      heading: 'Changing or cancelling, airline by airline',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Normal economy', 'Same-day change', 'Cheapest fare'],
          rows: [
            [link('AA', 'American'), 'No fee from North or South America; up to $400 elsewhere', 'From $60', BASIC_FARES[0].short.changes],
            [link('DL', 'Delta'), 'No fee from the US and Canada', 'From $75', 'No changes on most routes; a fee where allowed'],
            [link('UA', 'United'), 'No fee on most domestic flights', 'Free standby for everyone', 'No changes; partial credit if you cancel'],
            [link('AS', 'Alaska'), 'No fee', '$50 ($25 within California)', BASIC_FARES[3].short.changes],
            [link('B6', 'JetBlue'), 'No fee', '$100 switch or standby', '$150 to change or cancel; $100 same-day switch'],
            [link('WN', 'Southwest'), 'No fee (Choice fares)', 'Free on Choice fares', 'Only by upgrading the fare; 6-month credit'],
            [link('F9', 'Frontier'), 'Free 60+ days out, $49 at 7–59 days, $99 within 6 days', 'Counts as within 6 days ($99)', 'Same fees; $99 to cancel. Bundles change free'],
          ],
          note: 'You always pay any difference in fare. Read 18 December 2026 on American’s fee list, Delta’s change page, JetBlue’s fee list and Southwest’s fare page; United from NerdWallet (October 2026); Alaska and Frontier from Upgraded Points (June 2026).',
        },
        { kind: 'p', text: 'Not sure the cheapest fare is worth the risk? Pick your airline below and tick “plans might change” to see what you’d give up.' },
        { kind: 'widget', id: 'basic-fare' },
      ],
    },
    {
      heading: 'How long travel credits last',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Credit from a cancelled ticket'],
          rows: [
            [link('WN', 'Southwest'), '12 months from booking on Choice fares (and transferable); **6 months** on Basic'],
            [link('DL', 'Delta'), '1 year from the original ticket date'],
            [link('UA', 'United'), '1 year from issue'],
            [link('AS', 'Alaska'), '12 months from the original ticket, or 30 days from cancelling if later'],
            [link('B6', 'JetBlue'), '12 months from the original booking'],
            [link('AA', 'American'), '1 year for AAdvantage members; 6 months if you’re not a member'],
            [link('F9', 'Frontier'), 'Book within 90 days of getting it'],
          ],
          note: 'Southwest from its fare page (18 December 2026); others from The Points Guy’s April 2025 guide. Credits usually have to be used, not just booked, by the date: check yours in the airline app.',
        },
        { kind: 'tip', title: 'Join the loyalty program first', text: 'On American, a credit lasts twice as long if you’re an AAdvantage member, and only members can cancel Basic Economy for credit at all. Joining is free.' },
      ],
    },
    {
      heading: 'What you’re owed when the airline changes things',
      blocks: [
        { kind: 'p', text: 'Under the Department of Transportation’s 2024 refund rule, you’re owed a **refund** if the airline **cancels** your flight, whatever the reason, or makes a **significant change** you don’t accept, and you don’t take another flight it offers.' },
        {
          kind: 'checklist',
          items: [
            'A significant change means leaving or arriving **3+ hours** off schedule in the US, or **6+ hours** on international flights.',
            'Also: a different departure or arrival airport, more connections, or a lower class of service.',
            'Refunds are due within **7 business days** to a credit card, or **20 days** for other payment methods.',
            'The airline can’t give you a voucher or credit instead of cash unless you choose to take it.',
            'If you report a checked bag as mishandled and it’s badly late, you get the bag fee back too.',
          ],
        },
        { kind: 'tip', title: 'The 24-hour rule', text: 'If you book a US flight at least 7 days before departure, you can cancel within 24 hours for a full refund (or hold the fare for 24 hours without paying, depending on the airline). It works on every fare, basic included.' },
      ],
    },
    {
      heading: 'Picking a seat',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'On the cheapest fare', 'Extra-legroom seats'],
          rows: [
            [link('AA', 'American'), BASIC_FARES[0].short.seat, 'Main Cabin Extra $20–$280; Preferred seats $4–$139 a flight'],
            [link('DL', 'Delta'), BASIC_FARES[1].short.seat, 'Comfort, sold by flight'],
            [link('UA', 'United'), BASIC_FARES[2].short.seat, 'Economy Plus, sold by flight'],
            [link('AS', 'Alaska'), BASIC_FARES[3].short.seat, 'Premium Class, sold by flight'],
            [link('B6', 'JetBlue'), BASIC_FARES[4].short.seat, 'EvenMore; price varies by route and fare'],
            [link('WN', 'Southwest'), BASIC_FARES[5].short.seat, 'Extra Legroom seats, if available'],
          ],
          note: 'On normal economy fares a standard seat is free to choose on all six. American’s prices are from its fee list; the rest of the cheapest-fare rules are from our basic economy comparison, read 18 December 2026.',
        },
        { kind: 'note', title: 'Travelling with kids?', text: 'Several airlines seat children next to a parent for free even on the cheapest fares. See [family seating by airline](/how-to/family-seating-by-airline).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Do airlines still charge change fees?', a: 'Not on normal economy tickets for trips from the US on American, Delta, United, Alaska, JetBlue or Southwest. You pay only the fare difference. Cheapest fares and some international tickets still have fees, and Frontier charges by how close to the flight you change.' },
            { q: 'Can I get a refund instead of a credit?', a: 'If you cancel a non-refundable ticket yourself after 24 hours, you usually get a credit. If the airline cancels or significantly changes your flight and you don’t accept the alternative, you’re owed a cash refund.' },
            { q: 'How much is a same-day change?', a: 'From $60 on American, from $75 on Delta, $50 on Alaska and $100 on JetBlue. Southwest includes it on Choice fares, and United lets anyone stand by for an earlier flight free.' },
            { q: 'Do I have to pay to pick a seat?', a: 'Not for a standard seat on normal economy. On the cheapest fares you usually pay to choose, or get a seat free at check-in. Extra-legroom seats always cost extra unless your status covers them.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic economy compared', note: 'What the cheapest fares leave out.' },
    { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch and extra-legroom seats.' },
    { href: '/resources/tools/compensation', icon: 'shield', title: 'Delay and cancellation rights', note: 'What you’re owed in the US and EU.' },
  ],
  sources: [
    { label: 'American Airlines: optional service fees', url: 'https://www.aa.com/i18n/customer-service/support/optional-service-fees.jsp' },
    { label: 'Delta: change and cancel', url: 'https://www.delta.com/us/en/change-cancel/overview' },
    { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
    { label: 'Southwest: fare types and benefits', url: 'https://www.southwest.com/airfare-types-benefits' },
    { label: 'US Department of Transportation: the automatic refund rule', url: 'https://www.transportation.gov/briefing-room/what-airline-passengers-need-know-about-dots-automatic-refund-rule' },
    { label: 'US Department of Transportation: buying a ticket (24-hour rule)', url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/buying-ticket' },
    { label: 'NerdWallet: United fees (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/what-you-need-to-know-about-united-airlines-baggage-and-other-fees' },
    { label: 'Upgraded Points: change and cancellation fees (Jun 2026)', url: 'https://upgradedpoints.com/travel/airlines/airline-ticket-change-cancellation-fees-cash-tickets/' },
    { label: 'The Points Guy: cancellation policies by airline (Apr 2025)', url: 'https://thepointsguy.com/guide/airline-change-and-cancellation-policies' },
  ],
};

const premiumEconomy: TravelHowto = {
  id: 'premium-economy-compared',
  group: 'compare',
  title: 'Premium economy compared',
  blurb: 'What American Premium Economy, Delta Premium Select and United Premium Plus actually give you: seat sizes, recline, meals, bags and kits, how it differs from extra-legroom economy, and when it’s worth paying for.',
  cover: { file: 'Lucky_Air.A320-200.aircraft_cabin.2013.jpg', path: '9/95', credit: 'FRED, CC BY-SA' },
  keywords: ['premium economy', 'premium select', 'premium plus', 'delta premium select', 'united premium plus', 'american premium economy', 'comfort plus', 'delta comfort', 'economy plus', 'extra legroom', 'main cabin extra', 'is premium economy worth it', 'upgrade from economy', 'premium economy vs economy'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'expand', label: 'Legroom', value: '38 in pitch (vs 31–33)' },
    { icon: 'clock', label: 'Recline', value: 'Up to 6–7 in, leg rests' },
    { icon: 'utensils', label: 'Food', value: 'Better meals, kits on long flights' },
    { icon: 'x', label: 'Not included', value: 'Lie-flat seat or lounge' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Premium economy is a **separate cabin** between economy and business: a wider seat (about **18.5–19 inches** on Delta and United), **38 inches** of seat pitch instead of 31–33, deeper recline and a **leg rest**, better meals, noise-cancelling headphones and an amenity kit on long flights. It is **not** a lie-flat bed, and it doesn’t come with lounge access.' },
        { kind: 'p', text: 'Don’t confuse it with **extra-legroom economy** (Delta Comfort, United Economy Plus, American Main Cabin Extra): that’s the normal economy seat with a few more inches of legroom, on almost every plane. On Delta’s A350, Comfort gets 34 inches of pitch to Premium Select’s 38, with the same 17.4-inch seat as Main.' },
      ],
    },
    {
      heading: 'The three US cabins side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'American Premium Economy', 'Delta Premium Select', 'United Premium Plus'],
          rows: [
            ['**Seat width**', 'Not published', 'Up to 19 in (18.5 in on A350 and A330-900)', 'Up to 20 in (19 in on the 767-400)'],
            ['**Pitch**', 'Not published', 'Up to 38 in', '38 in'],
            ['**Recline**', 'Not published', 'Up to 7 in', '6 in'],
            ['**Leg and foot rest**', 'Yes', 'Yes, on widebodies (not the 757)', 'Yes'],
            ['**Meals**', 'Chef-inspired meal, free alcohol where there’s full drink service', 'Not listed on Delta’s page', 'One or two hot mains with salad, fruit and dessert; pre-order up to 5 days ahead'],
            ['**Kit and headphones**', 'Noise-reducing headphones; kit on international and some LA and New York flights', 'Kit with LE LABO mist, noise-cancelling headphones', 'Wellness kit and noise-reducing headphones on international flights'],
            ['**Checked bags**', '2 free', 'Check your fare', '2 free'],
            ['**Where**', '777 and 787 jets, select international and domestic flights', 'A350, A330-900 and select widebodies; some 757 routes', 'Every widebody international flight and select transcontinental routes'],
          ],
          note: 'Read 18 December 2026 on American’s Premium Economy and bag pages, Delta’s Premium Select and aircraft pages, and NerdWallet’s United Premium Plus guide (September 2026). American doesn’t publish seat sizes for Premium Economy.',
        },
      ],
    },
    {
      heading: 'How much more room?',
      blocks: [
        {
          kind: 'bars',
          suffix: ' in',
          items: [
            { label: 'Delta Main', value: 31 },
            { label: 'Delta Comfort', value: 34 },
            { label: 'Delta Premium Select', value: 38 },
            { label: 'United Economy', value: 31 },
            { label: 'United Economy Plus', value: 34 },
            { label: 'United Premium Plus', value: 38 },
          ],
          note: 'Seat pitch, the distance from one seat to the same point on the seat in front: Delta on the A350, United on the 767-400. Delta’s figures are from its A350 page (Main is 31–32 in); United’s from NerdWallet’s seat table.',
        },
        {
          kind: 'table',
          head: ['United 767-400', 'Pitch', 'Recline', 'Width'],
          rows: [
            ['Economy', '31 in', '2 in', '18–18.5 in'],
            ['Economy Plus', '34 in', '3 in', '18.5 in'],
            ['**Premium Plus**', '**38 in**', '**6 in**', '**19 in**'],
          ],
          note: 'From NerdWallet’s United Premium Plus review (February 2026). Recline triples from economy, which matters most on a night flight.',
        },
      ],
    },
    {
      heading: 'Premium economy or extra legroom?',
      blocks: [
        {
          kind: 'compare',
          good: {
            title: 'Premium economy',
            items: ['Its own cabin, with 6 to 8 seats across instead of 9 or 10', 'Wider seat, 38 in pitch, leg rest', 'Better meals, kit and headphones on long flights', 'Priority check-in, security and boarding', 'Mostly on long-haul widebody jets'],
          },
          poor: {
            title: 'Extra-legroom economy',
            items: ['The normal economy seat, about 3–4 in more legroom', 'Same seat width as economy', 'The economy meal service', 'Sold seat by seat, often cheaply', 'On almost every plane, short flights too'],
          },
        },
        { kind: 'tip', title: 'Short flight? Buy legroom, not the cabin', text: 'On a flight of a few hours, an extra-legroom seat gets you most of the comfort for a fraction of the price. Premium economy earns its price on long overnight flights, where recline and the leg rest help you sleep.' },
      ],
    },
    {
      heading: 'Is it worth it?',
      blocks: [
        { kind: 'p', text: 'On cash fares, premium economy can cost **nearly double** economy on long-haul routes, so it’s worth it mainly on long overnight flights or when someone else is paying. On **miles** the gap can be much smaller: NerdWallet found Zurich to Washington for **39,600 miles in economy and 50,000 in Premium Plus**, only 10,400 more, with the same $62 in taxes.' },
        {
          kind: 'checklist',
          items: [
            'Worth it: overnight flights of 8 hours or more, when you need to work or sleep on arrival.',
            'Worth it: when the miles price is close to economy, or an upgrade with miles is cheap.',
            'Not worth it: daytime flights under about 5 hours, where extra legroom does the job.',
            'Not worth it: if you want to lie flat or use a lounge. That’s business class.',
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
            { q: 'What’s the difference between Delta Comfort and Premium Select?', a: 'Comfort is a normal economy seat with more legroom (34 in on the A350). Premium Select is a separate cabin with a wider seat (18.5 in), 38 in of pitch, up to 7 in of recline and a leg rest.' },
            { q: 'Does premium economy include lounge access?', a: 'No, not on American, Delta or United. United sometimes sells discounted United Club passes to Premium Plus passengers on long international flights.' },
            { q: 'Do you get free checked bags?', a: 'American and United give premium economy two free checked bags. Check your fare on Delta.' },
            { q: 'Is premium economy available on domestic flights?', a: 'On some routes: United on select coast-to-coast flights, American on some domestic flights with 777s and 787s, and Delta on some routes. Most domestic flights only have extra-legroom economy.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Economy pitch and extra-legroom seats.' },
    { href: '/how-to/long-haul-flights', icon: 'moon', title: 'Surviving a long-haul flight', note: 'Seats, sleep and food.' },
    { href: '/rewards/sweet-spots', icon: 'lightbulb', title: 'Sweet spots', note: 'Upgrades that cost fewer points.' },
  ],
  sources: [
    { label: 'American Airlines: Premium Economy', url: 'https://www.aa.com/i18n/travel-info/experience/seats/premium-economy.jsp' },
    { label: 'American Airlines: checked bags', url: 'https://www.aa.com/i18n/travel-info/baggage/checked-baggage-policy.jsp' },
    { label: 'Delta: Premium Select', url: 'https://pro.delta.com/content/agency/us/en/products-and-services/in-flight/delta-premium-select.html' },
    { label: 'Delta: Airbus A350-900', url: 'https://www.delta.com/us/en/aircraft/airbus/a350' },
    { label: 'Delta: Airbus A330-900neo', url: 'https://www.delta.com/us/en/aircraft/airbus/a330-900' },
    { label: 'NerdWallet: United premium economy (Sep 2026)', url: 'https://www.nerdwallet.com/travel/learn/united-premium-economy-guide' },
    { label: 'NerdWallet: is United Premium Plus worth it? (Feb 2026)', url: 'https://www.nerdwallet.com/travel/learn/is-united-premium-plus-worth-it' },
  ],
};

const meals: TravelHowto = {
  id: 'airline-meals',
  group: 'compare',
  title: 'Food and drinks on board by airline',
  blurb: 'What’s free to eat and drink in economy on each big US airline in 2026, the flight lengths that count, pre-ordering meals, what a drink costs, and what food you can bring yourself.',
  cover: { file: 'An_Airline_Meal_by_KLM.jpg', path: 'f/fd', credit: 'Miyuki Meinaka, CC BY-SA' },
  keywords: ['airline food', 'plane food', 'free food', 'food on board', 'food on the plane', 'snacks on', 'meal on plane', 'meals on plane', 'free snacks', 'free food on plane', 'in-flight meal', 'inflight meal', 'free drinks', 'free alcohol', 'bring food on plane', 'pre-order meal', 'preorder meal', 'delta snacks', 'hawaiian free meal'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'utensils', label: 'Economy, in the US', value: 'Free snack and soft drink' },
    { icon: 'x', label: 'Short flights', value: 'Delta: nothing under 350 mi' },
    { icon: 'clock', label: 'Hot meals', value: 'Pre-order in the app' },
    { icon: 'wallet', label: 'A drink', value: '$7–$12.50' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'In economy on US flights, the big airlines give you a **free snack and a soft drink**, but only above a certain flight length, and meals cost extra. 2026 brought three big changes: **Delta** stopped all food and drink service in economy on flights **under 350 miles** (from 19 May), **United** now sells fresh meals in economy **only by pre-order** (flights over 900 miles), and **Hawaiian** ended its free sandwich in Main Cabin between Hawaii and the mainland (from 1 July).' },
      ],
    },
    {
      heading: 'What’s free in economy',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free', 'To buy'],
          rows: [
            [link('AA', 'American'), 'A snack: Biscoff or Goldfish in the morning, Tate’s cookies or snack mix later (since October 2026)', 'More snacks'],
            [link('DL', 'Delta'), 'Snacks and drinks on flights of **350 miles or more**; nothing under 350 miles', 'Check the Fly Delta app for your flight'],
            [link('UA', 'United'), 'A snack on flights over about 300 miles', 'Snack boxes and drinks on board; fresh meals by pre-order only'],
            [link('WN', 'Southwest'), 'Snacks and soft drinks on flights of **251+ miles**; Oreos on 1,551+ miles', 'Alcohol only: no food for sale, no cash'],
            [link('AS', 'Alaska'), 'Pretzels or Biscoff and a drink; drinks on flights over 350 miles', 'Meals and snack boxes; hot meals by pre-order on 1,100+ mile flights'],
            [link('B6', 'JetBlue'), 'Brand-name snacks and drinks', 'Alcohol (Mosaic members get one free drink)'],
            [link('HA', 'Hawaiian'), 'A welcome drink, a local snack and a sweet before landing', 'Pre-ordered meals, snack boxes and the snack cart'],
          ],
          note: 'Read 18 December 2026 on Southwest’s, Alaska’s and Hawaiian’s own pages and JetBlue’s fact sheet; Delta from CBS News (May 2026); American from One Mile at a Time (August 2026); United’s snack from The Points Guy (2023) and its meals from United’s newsroom (2026). Very short flights may get no service.',
        },
        {
          kind: 'bars',
          suffix: ' mi',
          items: [
            { label: 'Southwest', value: 251, href: '/airlines/WN' },
            { label: 'United', value: 300, href: '/airlines/UA' },
            { label: 'Delta', value: 350, href: '/airlines/DL' },
            { label: 'Alaska (drinks)', value: 350, href: '/airlines/AS' },
          ],
          note: 'The shortest flight that gets the free snack or drink service. Below it, expect nothing.',
        },
      ],
    },
    {
      heading: 'Pre-ordering a meal',
      blocks: [
        { kind: 'p', text: 'Fresh meals in economy are moving to the app. Order before you fly and the meal is held for you; wait until you board and it may be gone, or not sold at all.' },
        {
          kind: 'table',
          head: ['Airline', 'Flights', 'Order window', 'Prices'],
          rows: [
            [link('UA', 'United'), 'Over 900 miles (US, Canada, Mexico, Caribbean)', '5 days to 24 hours before', 'Not published; snack boxes still sold on board'],
            [link('AS', 'Alaska'), 'Hot meals on 1,100+ mile flights', '2 weeks to 20 hours before', 'Hot $10.50–$11.50, cold $8–$11.50'],
            [link('HA', 'Hawaiian'), 'Between Hawaii and the mainland', '2 weeks to 20 hours before', '$10.99–$16.99'],
          ],
          note: 'United from its newsroom (January and October 2026); Alaska from its food page and The Points Guy (prices updated January 2026); Hawaiian from Alaska Air Group’s newsroom (May 2026). Hawaiian still serves a free meal in Main Cabin between Honolulu and New York JFK.',
        },
        { kind: 'tip', title: 'Status helps', text: 'Alaska’s top Atmos Titanium members can pre-order a free meal or snack in Main Cabin, and Hawaiian’s Huakaʻi members get their first two items free from 1 July 2026.' },
      ],
    },
    {
      heading: 'What a drink costs',
      blocks: [
        {
          kind: 'table',
          head: ['Drink', 'Southwest', 'Alaska'],
          rows: [
            ['Beer', '$7', '$8.50'],
            ['Wine', '$8', '$9.50'],
            ['Spirits', '$9', '$9.50'],
            ['Canned cocktails and seltzers', '$9', '$12.50'],
          ],
          note: 'Main cabin prices from each airline’s food and drink page, 18 December 2026. Southwest takes cards, Apple Pay, Google Pay and drink coupons, never cash. Alaska’s Premium Class drinks are free.',
        },
      ],
    },
    {
      heading: 'Bringing your own food',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Solid food is fine in your carry-on through US security.',
            'Liquid or gel foods over 3.4 oz (yogurt, soups, dips, drinks) aren’t allowed in carry-on bags. Bring an empty bottle and fill it after security.',
            'Flying from Hawaii, Puerto Rico or the US Virgin Islands to the mainland, you can’t bring most fresh fruit and vegetables.',
            'Arriving in another country, eat fresh food on board: many don’t let fruit, meat or dairy in.',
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
            { q: 'Does Delta still give free snacks?', a: 'Yes on flights of 350 miles or more, in Main and Comfort. Since 19 May 2026 there’s no food or drink service in economy on Delta flights under 350 miles, like New York to Boston. First class always gets full service.' },
            { q: 'Does Hawaiian still serve free meals?', a: 'Not in Main Cabin between Hawaii and the mainland since 1 July 2026, except Honolulu to New York JFK. You get a welcome drink, a local snack and a sweet treat, and can pre-order a meal.' },
            { q: 'Can I buy food on Southwest?', a: 'No. Southwest gives free snacks and soft drinks on flights of 251 miles or more and sells only alcohol.' },
            { q: 'How do I get a hot meal in economy?', a: 'Pre-order it: on United for flights over 900 miles, on Alaska for flights of 1,100 miles or more, and on Hawaiian between the islands and the mainland.' },
            { q: 'Can I bring food through security?', a: 'Solid food, yes. Liquids and gels over 3.4 oz, no.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/long-haul-flights', icon: 'moon', title: 'Surviving a long-haul flight', note: 'Seats, sleep and food.' },
    { href: '/how-to/premium-economy-compared', icon: 'expand', title: 'Premium economy compared', note: 'Better meals and a bigger seat.' },
    { href: '/how-to/wifi-by-airline', icon: 'wifi', title: 'Wi-Fi by airline', note: 'Who has free Wi-Fi on board.' },
  ],
  sources: [
    { label: 'Southwest: inflight drinks and snacks', url: 'https://www.southwest.com/help/on-the-plane/food-and-drinks' },
    { label: 'Alaska Airlines: food and drink', url: 'https://www.alaskaair.com/content/travel-info/flight-experience/main-cabin/food-and-drink' },
    { label: 'Alaska Airlines news: Main Cabin snacks unchanged (Sep 2025)', url: 'https://news.alaskaair.com/guest-experience/iceland-is-calling-alaska-airlines-launches-new-route-to-reykjavik-and-unveils-elevated-comfort-and-care-across-737-fleet/' },
    { label: 'Alaska Air Group news: Hawaiian onboard service (May 2026)', url: 'https://news.alaskaair.com/guest-experience/hawaiian-airlines-elevates-onboard-service/' },
    { label: 'United newsroom: economy meal pre-order (Jan 2026)', url: 'https://united.mediaroom.com/2026-01-14-United-Customers-Can-Now-Order-Fresh,-United-Economy-Meals-Before-Their-Flight' },
    { label: 'TSA: fresh fruits and vegetables', url: 'https://www.tsa.gov/travel/security-screening/whatcanibring/items/fresh-fruits-and-vegetables' },
    { label: 'CBS News: Delta cuts service under 350 miles (May 2026)', url: 'https://www.cbsnews.com/news/delta-cuts-food-drink-service-short-flights-350-miles/' },
    { label: 'One Mile at a Time: American’s new economy snacks (Aug 2026)', url: 'https://onemileatatime.com/news/american-airlines-economy-snacks/' },
    { label: 'The Points Guy: Alaska’s main cabin menu (prices Jan 2026)', url: 'https://thepointsguy.com/news/alaska-airlines-hot-menu-returns-to-main-cabin/' },
    { label: 'The Points Guy: free snacks by airline (2023)', url: 'https://thepointsguy.com/airline/airline-best-free-snacks' },
    { label: 'View from the Wing: JetBlue Mosaic drinks (Oct 2025)', url: 'https://viewfromthewing.com/?p=236624' },
    { label: 'JetBlue fact sheet: the JetBlue experience', url: 'https://s202.q4cdn.com/521076508/files/doc_downloads/factsheets/2025/JetBlue-Experience.pdf' },
  ],
};

const ppNow = (t: (typeof PP_TIERS)[number]) =>
  `$${t.feeNow} a year; ${t.includedNow === 'unlimited' ? 'unlimited visits' : t.includedNow ? `${t.includedNow} visits, then $${PP_VISIT_NOW}` : `$${PP_VISIT_NOW} a visit`}`;
const ppNew = (t: (typeof PP_TIERS)[number]) => `$${t.fee} a year; ${t.included ? `${t.included} visits + 1 guest visit, then $${PP_VISIT}` : `$${PP_VISIT} a visit`}`;

const loungePasses: TravelHowto = {
  id: 'lounge-day-passes',
  group: 'services',
  title: 'Airport lounge passes compared',
  blurb: 'How to get into an airport lounge without a premium card: airline day passes, Priority Pass tiers and their 2027 prices, the rules that get people turned away, and which option is cheapest for how often you fly.',
  cover: { file: 'Inside_an_American_Airlines_Admirals_Club.jpg', path: 'e/e8', credit: 'MasonJ0890, CC BY' },
  keywords: ['lounge pass', 'lounge day pass', 'day pass', 'priority pass', 'priority pass price', 'priority pass prestige', 'admirals club day pass', 'united club pass', 'united club one-time pass', 'sky club day pass', 'alaska lounge pass', 'pay for lounge', 'lounge access', 'get into a lounge', 'buy lounge access', 'is priority pass worth it'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: LOUNGE_PASSES_READ,
  glance: [
    { icon: 'wallet', label: 'Airline day pass', value: '$59–$79' },
    { icon: 'x', label: 'Delta Sky Club', value: 'No day passes' },
    { icon: 'refresh', label: 'Priority Pass', value: `From $99 + $${PP_VISIT} a visit` },
    { icon: 'clock', label: 'United and Delta', value: 'Within 3 hours of your flight' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Without a card that includes lounges, you have two ways in. Buy a **day pass** for an airline club: **$59 for a United Club**, **$65 for an Alaska Lounge** and **$79 for an Admirals Club**, each only when you fly that airline or a partner the same day. **Delta no longer sells Sky Club passes.** Or buy **Priority Pass**, which opens independent lounges worldwide: **$99 a year plus $38 a visit** from 6 January 2027, with bigger tiers that include visits.' },
        { kind: 'p', text: 'If you fly more than a few times a year, a travel card that includes Priority Pass or club access usually costs less than paying your way in. Add your cards to your [Wallet](/settings/wallet) and each lounge page shows whether you already get in.' },
      ],
    },
    {
      heading: 'Airline club day passes',
      blocks: [
        {
          kind: 'table',
          head: ['Club', 'Day pass', 'Rules'],
          rows: DAY_PASSES.map((d) => [link(d.code ?? '', d.club), d.price ? `$${d.price}` : 'Not sold', d.rule]),
          note: 'Read 18 December 2026 on American’s and Alaska’s club pages and Delta’s Sky Club access page; United’s price from The Points Guy (June 2026) and its rules from NerdWallet. Clubs can turn pass holders away when they’re full.',
        },
        { kind: 'warn', title: 'The 3-hour rule', text: 'United Club passes work only within 3 hours of your flight’s scheduled departure, and Delta Sky Clubs let most visitors in only within 3 hours too (no limit when you’re connecting). Arriving early for a long wait won’t get you in sooner.' },
      ],
    },
    {
      heading: 'Priority Pass tiers',
      blocks: [
        {
          kind: 'table',
          head: ['Tier', 'Until 6 Jan 2027', 'From 6 Jan 2027'],
          rows: PP_TIERS.map((t) => [`**${t.name}**`, ppNow(t), ppNew(t)]),
          note: 'Memberships bought directly from Priority Pass. New prices apply to visits from 6 January 2027 and to annual fees at renewal; buying before then locks in the current price. From Priority Pass and Upgraded Points (November 2026).',
        },
        { kind: 'p', text: 'Guests pay the same visit fee. A Priority Pass that comes with a credit card has its own rules for visits and guests, set by the card. [What’s changing in 2027](/news/priority-pass-2027-changes).' },
      ],
    },
    {
      heading: 'Which is cheapest for you?',
      blocks: [
        { kind: 'p', text: 'Pick how many lounge visits you expect in a year. The cheapest airline day pass (United Club) is shown for comparison, but it only works when you fly United.' },
        { kind: 'widget', id: 'lounge-pass' },
        {
          kind: 'checklist',
          items: [
            'Up to 4 visits a year: $59 United Club passes cost less than Priority Pass Standard, if you fly United. Otherwise Standard ($99 + $38 a visit) is the cheapest way in.',
            '7 to 13 visits: Standard Plus ($349 with 10 visits) costs less than Standard.',
            '14 to 20 visits: Prestige ($499 with 20 visits) is cheapest.',
            'More than that, or with someone travelling with you: look at a travel card that includes lounges.',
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
            { q: 'Can I buy a day pass to a Delta Sky Club?', a: 'No. Delta has stopped selling single-visit passes. You need a membership, an eligible card, status on an international trip, or a Delta One or partner premium ticket.' },
            { q: 'How much is an Admirals Club day pass?', a: '$79 or 7,900 AAdvantage miles. You need a same-day American or oneworld flight, and it lasts 24 hours once you use it.' },
            { q: 'How much is a United Club pass?', a: '$59, in the United app or at the club. It works within 3 hours of your United or Star Alliance flight and doesn’t include guests.' },
            { q: 'Is Priority Pass worth it?', a: 'If you pay for it yourself and fly a few times a year, Standard at $99 plus $38 a visit is the cheapest way in. If a card you’d use anyway includes it, that’s cheaper still.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Lounges at US airports, with how to get in.' },
    { href: '/how-to/lounge-access-compared', icon: 'sliders', title: 'Lounge networks compared', note: 'Priority Pass, Centurion and bank lounges.' },
    { href: '/rewards/cards', icon: 'wallet', title: 'Travel cards', note: 'Cards that include lounges.' },
  ],
  sources: [
    { label: 'American Airlines: Admirals Club membership and day pass', url: 'https://www.aa.com/i18n/travel-info/clubs/admirals-club-membership.html' },
    { label: 'Alaska Airlines: Alaska Lounge passes', url: 'https://www.alaskaair.com/en-gb/content/airport-lounge/day-pass' },
    { label: 'Delta: Sky Club access', url: 'https://www.delta.com/skyclubaccess' },
    { label: 'Priority Pass: visit fee changes', url: 'https://www.prioritypass.com/en/visitfeeincrease' },
    { label: 'Upgraded Points: Priority Pass 2027 prices (Nov 2026)', url: 'https://upgradedpoints.com/news/priority-pass-raising-prices-cutting-perks-2027/' },
    { label: 'The Points Guy: the United Club (Jun 2026)', url: 'https://thepointsguy.com/glossary/what-is-the-united-club/' },
    { label: 'NerdWallet: United Club access rules', url: 'https://www.nerdwallet.com/travel/news/united-club-lounge-access-just-got-more-expensive-and-limited' },
  ],
};

/** Bank lounges by airport, read 18 December 2026 (Chase and Capital One lounge pages, NerdWallet's Centurion guide). */
const BANK_LOUNGES: { code: string; city: string; centurion?: string; sapphire?: string; capitalOne?: string }[] = [
  { code: 'ATL', city: 'Atlanta', centurion: 'Yes' },
  { code: 'BOS', city: 'Boston', sapphire: 'Terminal B', centurion: 'Coming 2029' },
  { code: 'CLT', city: 'Charlotte', centurion: 'Yes' },
  { code: 'DCA', city: 'Washington National', centurion: 'Yes', capitalOne: 'Landing' },
  { code: 'DEN', city: 'Denver', centurion: 'Yes', capitalOne: 'Lounge' },
  { code: 'DFW', city: 'Dallas Fort Worth', centurion: 'Yes', sapphire: 'Terminal D', capitalOne: 'Lounge' },
  { code: 'IAD', city: 'Washington Dulles', capitalOne: 'Lounge' },
  { code: 'IAH', city: 'Houston', centurion: 'Yes' },
  { code: 'JFK', city: 'New York JFK', centurion: 'Yes', sapphire: 'Terminal 4', capitalOne: 'Lounge' },
  { code: 'LAS', city: 'Las Vegas', centurion: 'Yes, plus a Sidecar', sapphire: 'Terminal 1', capitalOne: 'Lounge' },
  { code: 'LAX', city: 'Los Angeles', centurion: 'Yes', sapphire: 'Coming soon' },
  { code: 'LGA', city: 'New York LaGuardia', centurion: 'Yes', sapphire: 'Terminal B', capitalOne: 'Landing' },
  { code: 'MIA', city: 'Miami', centurion: 'Yes' },
  { code: 'PHL', city: 'Philadelphia', centurion: 'Yes', sapphire: 'D/E connector' },
  { code: 'PHX', city: 'Phoenix', centurion: 'Yes', sapphire: 'Terminal 4' },
  { code: 'SAN', city: 'San Diego', sapphire: 'Terminal 2' },
  { code: 'SEA', city: 'Seattle', centurion: 'Yes' },
  { code: 'SFO', city: 'San Francisco', centurion: 'Yes' },
  { code: 'SLC', city: 'Salt Lake City', centurion: 'Yes' },
];

const loungeAccess: TravelHowto = {
  id: 'lounge-access-compared',
  group: 'services',
  title: 'Lounge access compared: Priority Pass, Centurion, airline clubs and bank lounges',
  blurb: 'The lounge networks side by side: which card gets you into Centurion, Chase Sapphire and Capital One lounges, which airports have them, what guests cost, and the time limits that catch people out.',
  cover: { file: 'American Express Centurion Lounge - JFK Terminal 4 (54984753321).jpg', path: '5/55', credit: 'Ajay Suresh, CC BY' },
  keywords: ['priority pass vs centurion', 'centurion lounge', 'centurion vs priority pass', 'chase sapphire lounge', 'sapphire lounge', 'capital one lounge', 'capital one landing', 'sky club access', 'lounge guest policy', 'lounge guests', 'which lounge network', 'best lounge card', 'lounge networks', 'how to get lounge access', 'centurion lounge locations', 'centurion guest fee'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'globe', label: 'Most lounges', value: 'Priority Pass (1,300+)' },
    { icon: 'luggage', label: 'Best US lounges', value: 'Centurion, Sapphire, Capital One' },
    { icon: 'users', label: 'Free guests', value: 'Sapphire Reserve: 2' },
    { icon: 'clock', label: 'Time limit', value: 'Within 3 hours of departure' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: '**Priority Pass** has by far the most lounges, more than 1,300 worldwide, and comes with most premium travel cards. The **bank lounges** are nicer but only at big US hubs: **Amex Centurion** (Platinum card) at 17 US airports and a dozen abroad, **Chase Sapphire Lounges** (Sapphire Reserve) at 8 airports, and **Capital One Lounges and Landings** (Venture X) at 7. All of them let you in only within about **3 hours** of your flight.' },
        { kind: 'p', text: 'Guests are where they differ most: **Sapphire Reserve** brings 2 guests free; **Amex Platinum** charges **$50** an adult and **Venture X $45**, unless you spend **$75,000** on the card in a year.' },
      ],
    },
    {
      heading: 'The networks side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Network', 'How you get in', 'Guests', 'Time limit'],
          rows: [
            ['**Amex Centurion**', 'Amex Platinum, Business Platinum, Centurion; Delta Reserve cards when flying Delta (US, Hong Kong, Tokyo, London)', '$50 an adult, $30 a child 2–17; 2 free after $75,000 a year on Platinum', '3 hours before departure, 5 when connecting; Sidecars 90 minutes'],
            ['**Chase Sapphire Lounge**', 'Sapphire Reserve (and Reserve for Business, J.P. Morgan Reserve, Ritz-Carlton); not Sapphire Preferred', '2 free, then $27 each', 'Same-day boarding pass'],
            ['**Capital One Lounge / Landing**', 'Venture X primary cardholders; authorised users for $125 a year', '$45 an adult, $25 under 18; 2 free in Lounges (1 in Landings) after $75,000 a year', '3 hours before departure'],
            ['**Priority Pass**', 'Most premium travel cards, or a paid membership', 'Depends on the card (2 free on Sapphire Reserve; $35 each on Venture X)', '3 hours before departure on Chase cards'],
            ['**Delta Sky Club**', 'Membership, Delta Reserve, status on international trips, Delta One; Amex Platinum when flying Delta', 'Amex Platinum: 10 visits a year, then $50; guests $50', '3 hours before departure, any time when connecting'],
          ],
          note: 'Read 18 December 2026 on Chase’s, Capital One’s and Delta’s lounge pages; Centurion from NerdWallet (October 2026); Venture X’s Priority Pass guest fee from The Points Guy (2026). Children under 2 get in free everywhere.',
        },
      ],
    },
    {
      heading: 'Which airports have bank lounges',
      blocks: [
        { kind: 'p', text: 'A bank lounge only matters if it’s at your airport. These are the US airports with a Centurion, Chase Sapphire or Capital One lounge, open or announced.' },
        {
          kind: 'table',
          head: ['Airport', 'Centurion', 'Sapphire', 'Capital One'],
          rows: BANK_LOUNGES.map((a) => [`[${a.city} (${a.code})](/airports/${a.code})`, a.centurion ?? '—', a.sapphire ?? '—', a.capitalOne ?? '—']),
          note: 'Centurion also has lounges in London, Hong Kong, Tokyo, Sydney, Melbourne, Delhi, Mumbai, Mexico City, Monterrey, Buenos Aires and Stockholm, with Newark and Amsterdam due in 2026. Chase also runs the Etihad Lounge at Washington Dulles for Reserve cardholders.',
        },
        {
          kind: 'bars',
          items: [
            { label: 'Centurion (US)', value: BANK_LOUNGES.filter((a) => a.centurion && !a.centurion.startsWith('Coming')).length },
            { label: 'Chase Sapphire', value: BANK_LOUNGES.filter((a) => a.sapphire && !a.sapphire.startsWith('Coming')).length },
            { label: 'Capital One', value: BANK_LOUNGES.filter((a) => a.capitalOne).length },
          ],
          note: 'US airports with an open lounge from each bank, from the table above.',
        },
      ],
    },
    {
      heading: 'Which suits you',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'You fly all over', tag: 'Priority Pass', text: 'Nothing else comes close abroad, and most premium cards include it.' },
            { icon: 'users', title: 'You travel with others', tag: 'Sapphire Reserve', text: 'Two free guests at Sapphire Lounges and Priority Pass, with no spending target.' },
            { icon: 'luggage', title: 'You use one big US hub', tag: 'Bank lounge', text: 'If your airport has a Centurion, Sapphire or Capital One lounge, that card’s lounge will usually beat the Priority Pass options there.' },
            { icon: 'plane', title: 'You fly one airline', tag: 'Airline club', text: 'An airline card with club access covers you at every hub, but usually only when you fly that airline.' },
          ],
        },
        { kind: 'tip', title: 'Check before you go', text: 'Add your cards to the [Wallet](/settings/wallet) and every lounge page shows whether you get in. No premium card? See [lounge passes compared](/how-to/lounge-day-passes).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is the Centurion Lounge better than Priority Pass?', a: 'Usually, where there is one: Centurion Lounges are bigger and serve full meals. But there are 17 US airports with one against more than 1,300 Priority Pass lounges worldwide, and the Amex Platinum includes both.' },
            { q: 'How much does a guest cost at a Centurion Lounge?', a: '$50 an adult and $30 a child aged 2–17, unless you spend $75,000 a year on a Platinum card, which unlocks 2 free guests.' },
            { q: 'Does the Chase Sapphire Preferred get lounge access?', a: 'No. Only the Sapphire Reserve (and Chase’s Reserve for Business, J.P. Morgan Reserve and Ritz-Carlton cards).' },
            { q: 'How early can I get into a lounge?', a: 'Within 3 hours of departure at Centurion, Capital One and Sky Clubs (Centurion allows 5 hours when connecting), and only 90 minutes at Centurion Sidecars.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Find lounges at your airport.' },
    { href: '/how-to/lounge-day-passes', icon: 'tag', title: 'Lounge passes', note: 'Paying your way in.' },
    { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Which of your cards open lounges.' },
  ],
  sources: [
    { label: 'Chase: Sapphire Lounges', url: 'https://www.chase.com/sapphire-cards/lounges' },
    { label: 'Capital One: lounges', url: 'https://www.capitalone.com/credit-cards/lounges/' },
    { label: 'Delta: Sky Club access', url: 'https://www.delta.com/skyclubaccess' },
    { label: 'NerdWallet: Centurion Lounges (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/everything-you-need-to-know-about-amex-centurion-lounges' },
    { label: 'The Points Guy: card guest policies for lounges (2026)', url: 'https://thepointsguy.com/guide/credit-card-guest-policies-for-airport-lounges' },
  ],
};

const roamingCost = (id: string, days: number) => {
  const p = ROAMING_PLANS.find((x) => x.id === id);
  return p ? Math.round(p.cost(days, days)) : 0;
};

const phoneAbroad: TravelHowto = {
  id: 'phone-plans-abroad',
  group: 'services',
  title: 'Using your phone abroad: carrier plans vs eSIMs',
  blurb: 'What Verizon, AT&T, T-Mobile and Google Fi charge to use your phone abroad, how much fast data each gives you, a cost check for your trip, and when a travel eSIM or local SIM is the better deal.',
  cover: { file: '202504 Sim cards sold in Sham Shui Po, Hong Kong 01.jpg', path: '7/73', credit: 'Jonashtand, CC BY-SA' },
  keywords: ['phone abroad', 'phone plan abroad', 'international phone plan', 'international roaming', 'roaming charges', 'verizon travelpass', 'travelpass', 'att international day pass', 'international day pass', 't-mobile international', 'tmobile abroad', 'google fi abroad', 'roaming vs esim', 'cell phone abroad', 'data abroad', 'avoid roaming charges', 'phone in europe', 'phone in mexico', 'phone in canada'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ROAMING_READ,
  glance: [
    { icon: 'wifi', label: 'Included', value: 'T-Mobile, Google Fi Premium' },
    { icon: 'tag', label: 'Verizon / AT&T', value: '$12 a day' },
    { icon: 'check', label: 'Week abroad, Verizon', value: `$${roamingCost('vz', 7)}` },
    { icon: 'lightbulb', label: 'Before you fly', value: 'Check your plan name' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'It depends almost entirely on your carrier and plan. **T-Mobile** (Experience More and Beyond) and **Google Fi** (Unlimited Premium) include data in 200+ countries at no extra cost. **Verizon** and **AT&T** charge **$12 a day** for each day you use your phone abroad, so a week costs about **$84 a line** before taxes. AT&T stops charging after 10 days on one bill; Verizon doesn’t.' },
        { kind: 'p', text: 'If your plan charges by the day and your trip is longer than a few days, a **travel eSIM** for data is usually cheaper, and you can keep your own number on for texts and sign-in codes. Prices below are for most countries outside the US; Canada and Mexico have their own rules (see further down).' },
      ],
    },
    {
      heading: 'What each carrier charges abroad',
      blocks: [
        {
          kind: 'table',
          head: ['Plan', 'Cost abroad', 'Fast data', 'After that'],
          rows: [
            ['**Verizon** TravelPass', '$12 a day per line', '5 GB a day', '3G speeds'],
            ['**AT&T** International Day Pass', '$12 a day; extra lines $6', 'Your home plan', 'Home plan rules'],
            ['**T-Mobile** Experience More', 'Included', '5 GB', '256 kbps'],
            ['**T-Mobile** Experience Beyond', 'Included', '15 GB', '256 kbps'],
            ['**Google Fi** Unlimited Premium', 'Included', '50 GB', '256 kbps'],
            ['**Google Fi** Flexible', '$10 a GB', 'Pay as you go', '—'],
          ],
          note: 'Plus taxes. Read 18 December 2026 on Verizon’s TravelPass page, AT&T’s Day Pass terms, T-Mobile’s travel page and Google Fi’s international rates. Covers 200+ countries each; Canada and Mexico differ.',
        },
        {
          kind: 'bars',
          legend: ['1 week', '2 weeks'],
          unit: '$',
          items: [
            { label: 'Verizon TravelPass', value: roamingCost('vz', 7), second: roamingCost('vz', 14) },
            { label: 'AT&T Day Pass', value: roamingCost('att', 7), second: roamingCost('att', 14) },
            { label: 'Google Fi Flexible', value: roamingCost('fi-flex', 7), second: roamingCost('fi-flex', 14) },
            { label: 'T-Mobile More / Beyond', value: 0, second: 0 },
            { label: 'Google Fi Premium', value: 0, second: 0 },
          ],
          note: 'Extra cost for one line, using the phone every day and about 1 GB a day. AT&T stops at 10 day fees a bill, which is why its two-week cost is lower than Verizon’s.',
        },
      ],
    },
    {
      heading: 'Check your trip',
      blocks: [
        { kind: 'p', text: 'Pick how long you’re away and how you use your phone. The check shows the extra cost on each plan and whether the fast data lasts.' },
        { kind: 'widget', id: 'roaming' },
      ],
    },
    {
      heading: 'Carrier by carrier',
      blocks: [
        { kind: 'p', text: '**Verizon TravelPass.** $12 a day in 210+ countries, charged only on a day you use your phone (a call, a text or data). Each day gives 5 GB of fast data, then 3G for the rest of that day. The Verizon Visa card adds 2 free TravelPass days a year.' },
        { kind: 'p', text: '**AT&T International Day Pass.** $12 for each 24 hours in 210+ destinations, $6 for each extra line on the account. You use your home plan’s data, talk and text. You pay for at most 10 days in one bill period; after that, the rest of the days on that bill are free. On a cruise ship at sea it’s $20 a day with no cap.' },
        { kind: 'p', text: '**T-Mobile.** Experience More includes 5 GB of fast data in 215+ countries and Experience Beyond 15 GB; after that, data keeps working at 256 kbps (fine for messages and maps, slow for photos). Texts are free and calls cost $0.50 a minute; Wi-Fi calls to the US are free. Older and cheaper plans vary, so check yours in the T-Mobile app.' },
        { kind: 'p', text: '**Google Fi.** Unlimited Premium includes 50 GB in 200+ destinations, then slows to 256 kbps. Flexible charges $10 a GB, the same as at home. Unlimited Standard covers only Canada and Mexico, and Unlimited Essentials has no international data. Texts are free; calls are 20¢ a minute.' },
      ],
    },
    {
      heading: 'Carrier plan, travel eSIM or local SIM',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'wifi', title: 'Your carrier’s plan', tag: 'Easiest', text: 'Nothing to set up and your number works as normal. Free on T-Mobile and Fi Premium; on Verizon and AT&T it’s fine for a short trip but adds up fast.' },
            { icon: 'check', title: 'Travel eSIM', tag: 'Cheapest data', text: 'Buy a data plan in an app before you go and switch it on when you land. Your own line can stay on for texts and codes. Needs an unlocked phone that takes eSIMs. See [eSIMs compared](/how-to/esim-providers).' },
            { icon: 'pin', title: 'Local SIM or eSIM', tag: 'Long stays', text: 'Best for a month or more in one country, and you get a local number. Some countries ask for your passport to register it.' },
          ],
        },
        {
          kind: 'compare',
          good: { title: 'Your carrier’s plan makes sense when', items: ['You’re on T-Mobile or Google Fi Premium', 'It’s a short trip on Verizon or AT&T', 'You need calls on your US number'] },
          poor: { title: 'Get an eSIM instead when', items: ['You’re away over a week on a day-pass plan', 'You use lots of data or a hotspot', 'Several people would each need day passes'] },
        },
        { kind: 'p', text: 'Travel eSIM sellers, each with plans for single countries and regions (prices side by side in [travel eSIMs compared](/how-to/esim-providers)):' },
        { kind: 'widget', id: 'esim-sellers' },
      ],
    },
    {
      heading: 'Canada and Mexico',
      blocks: [
        { kind: 'p', text: 'Most US plans treat Canada and Mexico more kindly. Verizon TravelPass is **$6 a day** there instead of $12. AT&T charges no Day Pass fee in Canada and Mexico if your plan includes them. T-Mobile’s Experience plans give more fast data there (15 GB on More, 30 GB on Beyond), and Google Fi’s Unlimited Standard includes Canada and Mexico but no other countries.' },
      ],
    },
    {
      heading: 'Avoid a surprise bill',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Check your plan’s name in your carrier’s app before you go: what it includes abroad depends on the plan, not just the carrier.',
            'On Verizon or AT&T, remember a call, a sent text or background data can start a $12 day.',
            'Using a travel eSIM for data? Set it as the data line and switch off data roaming on your home line.',
            'Turn on Wi-Fi calling so calls and texts work over hotel Wi-Fi.',
            'Download offline maps and translation packs before you fly.',
            'On a cruise ship, keep the phone in airplane mode at sea unless you’ve checked the ship rate (AT&T: $20 a day).',
          ],
        },
        { kind: 'warn', title: 'Turn off data roaming on your main line', text: 'If you rely on Wi-Fi or an eSIM, switch off data roaming for your home line in the phone’s settings. Otherwise one app update can start a day charge.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How much is Verizon TravelPass?', a: '$12 a day per line in 210+ countries and $6 a day in Canada and Mexico, charged only on days you use the phone. You get 5 GB of fast data a day, then 3G.' },
            { q: 'How much is the AT&T International Day Pass?', a: '$12 a day for the first line and $6 a day for each extra line, charged for at most 10 days in one bill period. You use your home plan’s data, talk and text.' },
            { q: 'Does T-Mobile charge for international roaming?', a: 'Not on Experience More or Beyond: both include data in 215+ countries (5 GB and 15 GB fast, then 256 kbps). Calls are $0.50 a minute; texts are free.' },
            { q: 'Does Google Fi work abroad?', a: 'Yes. Unlimited Premium includes 50 GB in 200+ destinations and Flexible charges $10 a GB, the same as at home. Unlimited Standard covers only Canada and Mexico.' },
            { q: 'Can I keep my number and use an eSIM for data?', a: 'Yes, on a phone that takes two lines. Leave your home line on for calls and texts, set the travel eSIM as the data line, and turn off data roaming on the home line.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/phone-abroad', icon: 'phone', title: 'Roaming vs eSIM cost', note: 'Both checkers on one page.' },
    { href: '/how-to/esim-providers', icon: 'wifi', title: 'Travel eSIMs compared', note: 'Airalo, Saily, Yesim and more.' },
    { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
    { href: '/resources/tools/world-clock', icon: 'clock', title: 'World clock', note: 'Know when to call home.' },
  ],
  sources: [
    { label: 'Verizon: TravelPass', url: 'https://www.verizon.com/travelpass' },
    { label: 'AT&T: International Day Pass terms', url: 'https://att.com/international/day-pass/terms-conditions' },
    { label: 'T-Mobile: Travel abroad', url: 'https://www.t-mobile.com/benefits/travel' },
    { label: 'Google Fi: International rates', url: 'https://fi.google.com/about/international-rates' },
  ],
};

const esimFrom = (id: string, days: number, gb: number) => {
  const s = ESIM_SELLERS.find((x) => x.id === id);
  const p = s ? cheapestPlan(s, days, gb) : undefined;
  return p?.price ?? 0;
};
const usd = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;
const unlimitedFor = (s: (typeof ESIM_SELLERS)[number]) =>
  s.plans.filter((p) => p.gb === Infinity).map((p) => `${p.days} days ${usd(p.price)}`).join(' · ') || '—';
const fixedFor = (s: (typeof ESIM_SELLERS)[number]) =>
  s.plans.filter((p) => p.gb !== Infinity).map((p) => `${p.gb} GB ${usd(p.price)}`).join(' · ') || 'Not on Europe page';

const esims: TravelHowto = {
  id: 'esim-providers',
  group: 'services',
  title: 'Travel eSIMs compared: Airalo, Holafly, Saily and Nomad',
  blurb: 'What a travel eSIM costs for a trip around Europe from Airalo, Holafly, Saily, Nomad and Yesim, plus GigSky and Drimsim, unlimited vs pay-by-GB plans, a cheapest-plan check for your trip, and how to set one up without a roaming bill.',
  cover: { file: 'Young_people_texting_on_smartphones_using_thumbs.JPG', path: 'd/d0', credit: 'Tomwsulcer, CC0' },
  keywords: ['esim', 'e-sim', 'esims', 'travel esim', 'airalo', 'holafly', 'saily', 'nomad esim', 'yesim', 'gigsky', 'drimsim', 'best esim', 'best travel esim', 'esim europe', 'europe esim', 'unlimited data abroad', 'airalo vs holafly', 'travel sim', 'data abroad', 'international data', 'is an esim worth it', 'how to set up esim'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ESIM_READ,
  glance: [
    { icon: 'wifi', label: '1 week unlimited, Europe', value: `$${esimFrom('airalo', 7, Infinity)}–$${esimFrom('holafly', 7, Infinity)}` },
    { icon: 'tag', label: '10 GB for 30 days', value: `From $${Math.min(...ESIM_SELLERS.map((s) => cheapestPlan(s, 30, 10)?.price ?? Infinity)).toFixed(2).replace(/\.00$/, '')}` },
    { icon: 'x', label: 'Carrier day pass, 1 week', value: '$84' },
    { icon: 'check', label: 'First check', value: 'Phone is unlocked' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A travel eSIM is a data plan you buy in an app and add to your phone without a physical SIM card. For a week around Europe, unlimited data costs **$25 on Airalo** and **$27.50 on Holafly**, against **$84 on a Verizon or AT&T day pass**. If you don’t need unlimited, a fixed pack is cheaper still: **Yesim sells 10 GB for 30 days for $17.60** (Nomad $20), and Yesim’s 1 GB for 30 days is $2.75.' },
        { kind: 'p', text: 'Pick **unlimited by the day** if you stream, video call or share a hotspot. Pick **a fixed number of GB** if you mostly use maps, messages and the odd photo upload. If you’re on a T-Mobile Experience plan or Google Fi Unlimited Premium, check what your own plan includes first: you may not need an eSIM at all (see [phone plans abroad](/how-to/phone-plans-abroad)).' },
      ],
    },
    {
      heading: 'Europe prices side by side',
      blocks: [
        {
          kind: 'table',
          head: ['eSIM', 'Unlimited plans', 'Fixed-GB plans', 'Countries', 'Hotspot'],
          rows: ESIM_SELLERS.map((s) => [`[${s.name}](${s.url})`, unlimitedFor(s), fixedFor(s), String(s.countries), s.hotspot]),
          note: 'Europe regional plans in US dollars, read 18 December 2026 on each seller’s own Europe page. Fixed-GB plans last 30 days unless the price says otherwise (Saily and Nomad 1 GB: 7 days; Saily 50 GB: 90 days). Prices change often.',
        },
        {
          kind: 'bars',
          unit: '$',
          items: [
            { label: 'Yesim 10 GB', value: esimFrom('yesim', 7, 10) },
            { label: 'Nomad 10 GB', value: esimFrom('nomad', 7, 10) },
            { label: 'Airalo', value: esimFrom('airalo', 7, Infinity) },
            { label: 'Holafly', value: esimFrom('holafly', 7, Infinity) },
            { label: 'Saily 10 GB', value: esimFrom('saily', 7, 10) },
            { label: 'Carrier day pass', value: 84 },
          ],
          note: 'One week in Europe for one phone. Airalo and Holafly: unlimited for 7 days. Yesim, Nomad and Saily: 10 GB lasting 30 days. Day pass: $12 a day on Verizon TravelPass or AT&T International Day Pass.',
        },
      ],
    },
    {
      heading: 'Find the cheapest plan for your trip',
      blocks: [
        { kind: 'p', text: 'Pick your trip length and how you use your phone. The check finds each seller’s cheapest single Europe plan that covers it.' },
        { kind: 'widget', id: 'esim' },
      ],
    },
    {
      heading: 'Seller by seller',
      blocks: [
        { kind: 'p', text: '**Airalo.** Sells plans for single countries (like Japan) and regions (like Europe). Its Europe page lists unlimited plans from **$11 for 3 days to $60 for 30 days**, covering 41 countries. Its Japan unlimited plans run from $10 for 3 days to $60 for 30 days.' },
        { kind: 'p', text: '**Holafly.** Sells unlimited data by the day: **$11.90 for 3 days to $76.50 for 30 days** in 33 European countries. You can share **1 GB a day** as a hotspot. There’s no local phone number, and the network can slow you down for up to a day under its fair-use rules.' },
        { kind: 'p', text: '**Saily.** Fixed packs from **$4.99 for 1 GB (7 days)** up to 50 GB, plus unlimited plans (15 days for $49.99) that give 5 GB a day at full speed, then up to 1 Mbps. Includes an ad and tracker blocker, which Saily says cuts data use.' },
        { kind: 'p', text: '**Nomad.** Low-priced fixed packs in Europe: **$15 for 5 GB, $20 for 10 GB, $29 for 20 GB** (30 days each). Unlimited is sold only as 5 days ($19) or 10 days ($35). Hotspot is allowed.' },
        {
          kind: 'cards',
          items: [
            { icon: 'wifi', title: 'Unlimited by the day', tag: 'Heavy use', text: 'Streaming, video calls or sharing a hotspot on a trip of up to about two weeks, without watching your data.' },
            { icon: 'tag', title: 'A fixed GB pack', tag: 'Light use', text: 'Maps, messages and photos on a longer trip. Top up in the app if you run low.' },
          ],
        },
      ],
    },
    {
      heading: 'More sellers worth a look',
      blocks: [
        { kind: 'p', text: '**Yesim.** Europe & UK packs covering 33 countries: **$2.75 for 1 GB, $10.56 for 5 GB, $17.60 for 10 GB, $30.80 for 30 GB** (30 days each). Sharing a hotspot is allowed at no extra charge. The prices are shown as discounts off higher list prices, so check them before you buy.' },
        { kind: 'p', text: '**GigSky.** Sells Europe, world and cruise plans in its app, with unlimited hotspot sharing, and gives a **free 100 MB plan** when you sign up, which is enough to check it works when you land.' },
        { kind: 'p', text: '**Drimsim.** Works differently: one SIM (physical or eSIM) for almost every country, charged only for the data you use, with no plans. In Germany that’s **€0.01 per MB** (about €10 a GB), and the SIM costs €10. Handy for short stops in many countries; a pack is cheaper for a week of normal use.' },
        { kind: 'p', text: 'Plans for one country (Japan, the UK, Thailand…) usually cost less than a regional plan. Each seller’s page for a country is linked from that country’s page here, under Phone data.' },
        { kind: 'widget', id: 'esim-sellers' },
      ],
    },
    {
      heading: 'Setting one up',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Check your phone', text: 'iPhones need an XS, XR or later, and the phone must not be locked to your carrier. On iPhone, Settings › General › About shows “No SIM restrictions” next to Carrier Lock if it’s unlocked.' },
            { title: 'Buy and install at home', text: 'Install the eSIM on Wi-Fi before you leave, then switch it on when you land. Check on the seller’s page when your plan’s days start counting.' },
            { title: 'Keep your home line for texts', text: 'Leave your normal line on for calls and sign-in codes, and set the travel eSIM as the line for mobile data.' },
            { title: 'Turn off data roaming on your home line', text: 'Apple warns you can still be charged roaming fees by your home line if both are on. Data roaming off on that line stops it.' },
          ],
        },
        { kind: 'warn', title: 'No phone number with most travel eSIMs', text: 'Holafly says its plans have no local number for normal calls or texts. Use WhatsApp, FaceTime or your home line for calls.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which eSIM is cheapest for Europe?', a: 'For a fixed amount of data, Yesim (10 GB for $17.60, 30 days), then Nomad ($20). For unlimited data for a week, Airalo ($25 for 7 days) is a little cheaper than Holafly ($27.50). Prices read December 2026.' },
            { q: 'Airalo or Holafly?', a: 'Both sell unlimited Europe plans by the day. Airalo is cheaper at every length on its Europe page ($25 vs $27.50 for a week; $60 vs $76.50 for 30 days) and covers 41 countries to Holafly’s 33. Holafly states a 1 GB-a-day hotspot allowance; Airalo’s page doesn’t say.' },
            { q: 'Is a travel eSIM cheaper than my carrier?', a: 'Than Verizon or AT&T, almost always: their day passes cost $12 a day, so a week is $84 per phone. T-Mobile Experience plans and Google Fi Unlimited Premium already include data abroad.' },
            { q: 'Does my iPhone support eSIM?', a: 'iPhone XS, XS Max, XR and later do, as long as the phone isn’t locked to a carrier.' },
            { q: 'Can I keep my number with an eSIM?', a: 'Yes. Keep your home line on for calls and texts, use the travel eSIM for data, and turn off data roaming on the home line.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/phone-abroad', icon: 'phone', title: 'Roaming vs eSIM cost', note: 'Both checkers on one page.' },
    { href: '/how-to/phone-plans-abroad', icon: 'wifi', title: 'Phone plans abroad', note: 'What your US carrier charges.' },
    { href: '/how-to/money-abroad', icon: 'banknote', title: 'Money abroad', note: 'Cards, cash and fees.' },
    { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
  ],
  sources: [
    { label: 'Airalo: Europe eSIM', url: 'https://www.airalo.com/europe-esim' },
    { label: 'Airalo: Japan eSIM', url: 'https://www.airalo.com/japan-esim' },
    { label: 'Holafly: Europe eSIM', url: 'https://esim.holafly.com/esim-europe/' },
    { label: 'Saily: Europe eSIM', url: 'https://saily.com/esim-europe/' },
    { label: 'Nomad: Europe eSIM', url: 'https://www.nomadesim.com/europe-esim' },
    { label: 'Yesim: Europe & UK eSIM', url: 'https://yesim.app/regions/europe-esim/' },
    { label: 'GigSky: eSIM in Europe', url: 'https://www.gigsky.com/region/esim-in-europe' },
    { label: 'Drimsim: Europe', url: 'https://drimsim.com/en/continent/europe' },
    { label: 'Drimsim: Germany rates', url: 'https://drimsim.com/en/country/germany' },
    { label: 'Apple: Use eSIM while travelling', url: 'https://support.apple.com/en-us/118227' },
    { label: 'Verizon: TravelPass', url: 'https://www.verizon.com/travelpass' },
  ],
};

const HOTEL_PROGRAMS: { id: string; hotels: string; base?: number; awards: string }[] = [
  { id: 'marriott', hotels: '9,400+ (2025)', base: 10, awards: 'Priced by demand; 5th night free' },
  { id: 'hilton', hotels: '9,158 (2025)', base: 10, awards: 'Varies by hotel and date; 5th night free with status' },
  { id: 'hyatt', hotels: '1,335 (2023)', base: 5, awards: 'Set chart: 3,000–75,000 a night' },
  { id: 'ihg', hotels: '7,109 (2026)', base: 10, awards: 'Priced by demand; 4th night free with an IHG card' },
  { id: 'accor', hotels: '5,700 (2025)', awards: 'Fixed: 2,000 points = €40 off' },
  { id: 'wyndham', hotels: '9,286 (2024)', base: 10, awards: 'From 5,000 a bedroom a night' },
  { id: 'choice', hotels: '7,586 (2024)', base: 10, awards: 'Varies by hotel and date' },
];
const hotelProgram = (id: string) => REWARDS.find((r) => r.id === id);
const tierAt = (id: string, i: number) => {
  const t = hotelProgram(id)?.tiers;
  if (!t?.length) return '—';
  const x = i < 0 ? t[t.length + i] : t[i];
  return x ? `${x.name}: ${x.needs}` : '—';
};
const programLink = (id: string) => `[${hotelProgram(id)?.name ?? id}](/rewards/${id})`;

const hotelPrograms: TravelHowto = {
  id: 'hotel-programs-compared',
  group: 'services',
  title: 'Hotel loyalty programs compared',
  blurb: 'Marriott Bonvoy, Hilton Honors, World of Hyatt, IHG One Rewards, ALL Accor, Wyndham Rewards and Choice Privileges side by side: how many hotels, what you earn, what points are worth, how award nights are priced and how many nights each status tier takes.',
  cover: { file: 'Hotel_Lobby_20080327_large.jpg', path: 'd/df', credit: 'WiNG, CC BY' },
  keywords: ['hotel loyalty', 'hotel program', 'hotel programs', 'best hotel program', 'best hotel loyalty program', 'hotel points', 'marriott vs hilton', 'hilton vs marriott', 'hyatt vs marriott', 'hyatt vs hilton', 'ihg vs marriott', 'which hotel chain', 'hotel status', 'bonvoy vs honors', 'hotel rewards compared', 'wyndham rewards', 'choice privileges', 'all accor'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'trending', label: 'Most back per dollar', value: 'Hyatt and Wyndham' },
    { icon: 'globe', label: 'Most hotels', value: 'Marriott, Wyndham, Hilton' },
    { icon: 'up', label: 'Easiest first tier', value: 'Wyndham, Choice: 5 nights' },
    { icon: 'lightbulb', label: 'Tip', value: 'Pick one and stick to it' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'The best hotel program is the one with hotels where you actually stay. If that’s anywhere, **Marriott Bonvoy** and **Hilton Honors** have over 9,000 hotels each. If you can choose, **World of Hyatt** gives the most back: fewer hotels (about 1,300), but its points are worth more than twice as much and it publishes an award chart, so you know the price before you book. **Wyndham** and **Choice** are strongest for road trips and simpler hotels, and their first status tier takes only 5 nights.' },
        { kind: 'p', text: 'Points counts aren’t comparable across programs: Hilton gives 10 points a dollar but each is worth about half a cent, while Hyatt gives 5 points a dollar worth nearly 2 cents each. The chart below turns that into what you get back for each dollar.' },
      ],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Hotels', 'Base earning', 'Award nights', 'Point worth'],
          rows: HOTEL_PROGRAMS.map((p) => [
            programLink(p.id),
            p.hotels,
            p.base ? `${p.base} a dollar` : 'By brand, per €10',
            p.awards,
            POINT_VALUES[p.id] ? `${POINT_VALUES[p.id]}¢` : '—',
          ]),
          note: 'Hotel counts from each company’s Wikipedia entry (year in brackets). Earning and award rules from each program’s own pages, read December 2026. Point worth is our estimate for good, typical uses (the same values our calculators use).',
        },
        {
          kind: 'bars',
          unit: '',
          suffix: '¢',
          items: HOTEL_PROGRAMS.filter((p) => p.base && POINT_VALUES[p.id])
            .map((p) => ({ label: hotelProgram(p.id)?.name ?? p.id, value: Math.round((p.base ?? 0) * POINT_VALUES[p.id] * 10) / 10, href: `/rewards/${p.id}` }))
            .sort((a, b) => b.value - a.value),
          note: 'Base points for each dollar spent at the hotel, times our value per point. Before status bonuses and credit card points. Accor’s earning depends on the brand, so it’s left out.',
        },
      ],
    },
    {
      heading: 'Status: how many nights each tier takes',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'First tier', 'Mid tier', 'Top tier'],
          rows: HOTEL_PROGRAMS.map((p) => [programLink(p.id), tierAt(p.id, 0), tierAt(p.id, 1), tierAt(p.id, -1)]),
          note: 'Nights in one calendar year, from each program’s own pages. Marriott’s top tier, Ambassador, also needs $23,000 of spending. Accor counts Status Points (25 per €10 spent); Diamond needs 26,000.',
        },
        { kind: 'tip', title: 'Status the easy way', text: 'Hotel credit cards hand out status without the nights: the Marriott Bonvoy Brilliant card gives Platinum, and Wyndham’s Earner Business card gives Diamond. Check our [program guides](/rewards/hotels) for which cards give what.' },
      ],
    },
    {
      heading: 'Program by program',
      blocks: [
        { kind: 'p', text: `${programLink('marriott')}. ${hotelProgram('marriott')?.summary ?? ''} ${hotelProgram('marriott')?.earn[0] ?? ''} Book five award nights and pay points for four.` },
        { kind: 'p', text: `${programLink('hilton')}. ${hotelProgram('hilton')?.summary ?? ''} ${hotelProgram('hilton')?.earn[0] ?? ''} Status now counts spending as well as nights.` },
        { kind: 'p', text: `${programLink('hyatt')}. ${hotelProgram('hyatt')?.summary ?? ''} ${hotelProgram('hyatt')?.uses[0] ?? ''} Top-tier Globalists get club lounge or full breakfast and no resort fees.` },
        { kind: 'p', text: `${programLink('ihg')}. ${hotelProgram('ihg')?.summary ?? ''} ${hotelProgram('ihg')?.earn[0] ?? ''} Milestone Rewards from 20 nights let you pick perks like breakfast or lounge access.` },
        { kind: 'p', text: `${programLink('accor')}. ${hotelProgram('accor')?.summary ?? ''}` },
        { kind: 'p', text: `${programLink('wyndham')}. ${hotelProgram('wyndham')?.summary ?? ''} Free nights start at 5,000 points a bedroom a night.` },
        { kind: 'p', text: `${programLink('choice')}. ${hotelProgram('choice')?.summary ?? ''} For 2026 every tier needs 5 fewer nights, with a new top tier, Titanium, at 55 nights.` },
      ],
    },
    {
      heading: 'Which one is for you',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'trending', title: 'World of Hyatt', tag: 'Most value', text: 'Fewer hotels, but points go furthest and top status includes breakfast and lounges. Best if Hyatts are where you travel, or you earn Chase or Bilt points.' },
            { icon: 'globe', title: 'Marriott, Hilton or IHG', tag: 'Hotels everywhere', text: 'A hotel in almost every city. Points are worth less each, but free fifth or fourth nights on awards help.' },
            { icon: 'bed', title: 'Wyndham or Choice', tag: 'Road trips', text: 'Lots of simple hotels along highways and in small towns, and status after 5 nights.' },
            { icon: 'pin', title: 'ALL Accor', tag: 'Europe', text: 'Strongest in Europe. Points take a fixed €40 per 2,000 off any bill, so they’re easy to value.' },
          ],
        },
      ],
    },
    {
      heading: 'Moving card points to hotels',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Card points that transfer in'],
          rows: HOTEL_PROGRAMS.map((p) => [
            programLink(p.id),
            (hotelProgram(p.id)?.earn[1] ?? '').split(/(?<=\.)\s/).filter((x) => /transfer/i.test(x)).join(' ') || '—',
          ]),
          note: 'From each program’s own pages and the card issuers’ transfer lists, December 2026.',
        },
        { kind: 'warn', title: 'Hilton and Marriott transfers rarely pay', text: 'Hilton and Marriott points are worth well under a cent each, so moving bank points (worth about 1.5¢ or more) into them usually loses value unless there’s a transfer bonus. Hyatt at 1:1 is the usual exception.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which hotel loyalty program is best?', a: 'For value per dollar, World of Hyatt; for the most hotels, Marriott Bonvoy or Hilton Honors; for road trips and quick status, Wyndham Rewards or Choice Privileges. Pick the one whose hotels you’ll use most and keep your stays there.' },
            { q: 'Marriott or Hilton?', a: 'Both earn 10 points a dollar at most hotels, and award prices at both vary by hotel and date. Marriott points are worth a little more each by our estimate (0.75¢ vs 0.5¢). Hilton’s mid tier, Gold, includes a daily food and drink credit or breakfast, and since 2026 counts spending toward status.' },
            { q: 'Do hotel points expire?', a: 'Marriott, Hilton and Hyatt points expire after 24 months with no activity. IHG points expire after 12 months with no activity unless you have status. Choice points don’t expire while you’re Elite.' },
            { q: 'How many nights do I need for hotel status?', a: 'First tiers take 5 nights (Wyndham, Choice) to 10 (Marriott, Hilton, Hyatt, IHG, Accor). Top tiers take 40 nights at Wyndham to 100 nights plus $23,000 at Marriott (Ambassador).' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Earning, status and best uses.' },
    { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Where your points go furthest.' },
    { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  ],
  sources: [
    { label: 'Marriott Bonvoy', url: 'https://www.marriott.com/loyalty.mi' },
    { label: 'Hilton Honors', url: 'https://www.hilton.com/en/hilton-honors/' },
    { label: 'World of Hyatt', url: 'https://world.hyatt.com' },
    { label: 'IHG One Rewards', url: 'https://www.ihg.com/onerewards' },
    { label: 'ALL Accor', url: 'https://all.accor.com' },
    { label: 'Wyndham Rewards: member levels and terms', url: 'https://www.wyndhamhotels.com/wyndham-rewards/terms/member-levels' },
    { label: 'Choice Privileges: 2026 changes', url: 'https://www.choicehotels.com/choice-privileges/new-rewards' },
    { label: 'NerdWallet: Hilton award pricing (Jul 2026)', url: 'https://www.nerdwallet.com/travel/learn/your-guide-to-the-hilton-honors-award-chart' },
    { label: 'NerdWallet: Wyndham Rewards elite status (Jan 2026)', url: 'https://www.nerdwallet.com/travel/learn/the-complete-guide-to-wyndham-rewards-elite-status' },
    { label: 'Wikipedia: Marriott, Hilton, Hyatt, IHG, Accor, Wyndham and Choice hotel counts', url: 'https://en.wikipedia.org/wiki/Marriott_International' },
  ],
};

const PERK_ROWS: { id: string; breakfast: string; checkout: string; lounge: string; upgrades: string }[] = [
  { id: 'marriott', breakfast: 'Platinum (50 nights), as a welcome gift', checkout: 'Gold 2 p.m.; Platinum 4 p.m.', lounge: 'Platinum', upgrades: 'Gold and up' },
  { id: 'hilton', breakfast: 'Gold (25 nights): food and drink credit or breakfast', checkout: 'Diamond Reserve 4 p.m.', lounge: 'Diamond', upgrades: 'Gold and up' },
  { id: 'hyatt', breakfast: 'Globalist (60 nights): breakfast or club lounge', checkout: 'Discoverist 2 p.m.; Globalist 4 p.m.', lounge: 'Globalist', upgrades: 'Explorist and up' },
  { id: 'ihg', breakfast: 'A Milestone Reward choice from 20 nights', checkout: 'Not stated', lounge: 'A Milestone Reward choice', upgrades: 'Platinum and up' },
  { id: 'accor', breakfast: 'Diamond: weekend breakfast', checkout: 'Silver and up', lounge: 'Platinum', upgrades: 'Gold and up' },
  { id: 'wyndham', breakfast: '—', checkout: 'Gold and up, when available', lounge: '—', upgrades: 'Diamond: suites when available' },
  { id: 'choice', breakfast: 'Diamond: at some Radisson hotels', checkout: 'Gold and up, when available', lounge: '—', upgrades: 'Gold and up, some hotels' },
];
const CARD_STATUS: [string, string, string, string][] = [
  ['Hilton Honors (Amex)', 'No fee', 'Hilton Silver', 'hilton'],
  ['Hilton Honors Surpass (Amex)', '$150', 'Hilton Gold', 'hilton'],
  ['Hilton Honors Business (Amex)', '$195', 'Hilton Gold', 'hilton'],
  ['Hilton Honors Aspire (Amex)', '$550', 'Hilton Diamond', 'hilton'],
  ['Marriott Bonvoy Bold (Chase)', 'No fee', 'Marriott Silver + 5 night credits', 'marriott'],
  ['Marriott Bonvoy Boundless (Chase)', 'Not listed', 'Marriott Silver + 15 night credits', 'marriott'],
  ['Marriott Bonvoy Business (Amex)', '$125', 'Marriott Gold + 15 night credits', 'marriott'],
  ['Marriott Bonvoy Bevy (Amex)', '$250', 'Marriott Gold + 15 night credits', 'marriott'],
  ['Marriott Bonvoy Brilliant (Amex)', '$650', 'Marriott Platinum + 25 night credits', 'marriott'],
];

const elitePerks: TravelHowto = {
  id: 'hotel-elite-perks',
  group: 'services',
  title: 'Hotel elite perks compared: breakfast, upgrades and late checkout',
  blurb: 'What each status tier actually gets you at Marriott, Hilton, Hyatt, IHG, Accor, Wyndham and Choice, how many nights it takes, where breakfast and lounges start, and which credit cards hand out status without the nights.',
  cover: { file: '20190129 Sheraton 8950 (40392056993).jpg', path: 'e/e5', credit: 'Ray Swi-hymn, CC BY-SA' },
  keywords: ['hotel elite perks', 'hotel status perks', 'hotel status benefits', 'free breakfast status', 'hotel status breakfast', 'late checkout status', 'room upgrade status', 'globalist', 'hilton gold', 'hilton diamond', 'marriott platinum', 'marriott gold', 'ihg diamond', 'accor platinum', 'is hotel status worth it', 'hotel elite status', 'elite perks', 'status from credit card', 'hotel status credit card'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'check', label: 'Breakfast built in soonest', value: 'Hilton Gold (25 nights)' },
    { icon: 'clock', label: '4 p.m. checkout', value: 'Marriott Platinum, Hyatt Globalist' },
    { icon: 'up', label: 'Quickest status', value: 'Wyndham, Choice: 5 nights' },
    { icon: 'wallet', label: 'Shortcut', value: 'Hotel credit cards' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'The perks worth having are **breakfast**, **late checkout**, **lounge access** and **upgrades**, and each program puts them at different tiers. **Hilton Gold** is the lowest tier with breakfast built in: a daily food and drink credit or breakfast after 25 nights (IHG lets you pick breakfast as a 20-night Milestone Reward instead). Marriott makes you wait for Platinum (50 nights) and Hyatt for Globalist (60). **Hyatt Globalist** is the richest top tier, with breakfast or club lounge, 4 p.m. checkout and no resort fees.' },
        { kind: 'p', text: 'You don’t always need the nights: **hotel credit cards hand out status**. The Hilton Surpass card gives Gold and the Aspire card Diamond; the Marriott Bonvoy Brilliant card gives Platinum.' },
      ],
    },
    {
      heading: 'The perks that matter, program by program',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Breakfast', 'Late checkout', 'Lounge', 'Room upgrades'],
          rows: PERK_ROWS.map((r) => [`[${REWARDS.find((x) => x.id === r.id)?.name ?? r.id}](/rewards/${r.id})`, r.breakfast, r.checkout, r.lounge, r.upgrades]),
          note: 'From each program’s own tier pages, read December 2026. Upgrades, late checkout “when available” and lounges depend on the hotel. “—” means no tier lists it.',
        },
        {
          kind: 'bars',
          items: [
            { label: 'IHG (Milestone choice)', value: 20, href: '/rewards/ihg' },
            { label: 'Hilton Gold', value: 25, href: '/rewards/hilton' },
            { label: 'Marriott Platinum', value: 50, href: '/rewards/marriott' },
            { label: 'Hyatt Globalist', value: 60, href: '/rewards/hyatt' },
          ],
          note: 'Nights a calendar year before you can get breakfast. IHG’s 20-night Milestone Reward lets you pick breakfast among other perks.',
        },
      ],
    },
    {
      heading: 'Every tier side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Tier', 'Needs', 'What you get'],
          rows: PERK_ROWS.flatMap(({ id }) => {
            const r = REWARDS.find((x) => x.id === id);
            if (!r?.tiers?.length) return [];
            return r.tiers.map((t, i) => [i === 0 ? `[${r.name}](/rewards/${r.id})` : '', `**${t.name}**`, t.needs, t.perks]);
          }),
          note: 'Nights in one calendar year. Perks are each program’s own promises, read December 2026; “when available” perks depend on the hotel that night.',
        },
      ],
    },
    {
      heading: 'Status from a credit card',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Status it gives'],
          rows: CARD_STATUS.map(([card, fee, status, id]) => [`[${card}](/rewards/${id})`, fee, status]),
          note: 'From Hilton’s and Marriott’s own credit card pages. Night credits count toward the next tier. Wyndham’s Earner card gives Gold and its Earner Business card Diamond; Chase Sapphire Reserve cardholders can get Hyatt Explorist.',
        },
        { kind: 'tip', title: 'Card status plus a few stays', text: 'The Marriott cards’ 15 night credits get you most of the way to Gold (25 nights), and the Brilliant’s 25 take you halfway to Platinum.' },
      ],
    },
    {
      heading: 'Is chasing status worth it?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Worth it', tag: '25+ nights a year', text: 'You stay 25 or more nights anyway, mostly with one chain, and breakfast for two would cost you real money each morning.' },
            { icon: 'x', title: 'Not worth it', tag: 'A few nights', text: 'You stay a handful of nights a year, or you’d pay more just to stay with one brand. A card that gives you the tier is simpler.' },
            { icon: 'wallet', title: 'The shortcut', tag: 'Hotel cards', text: 'A card’s yearly fee can buy you a mid or top tier outright. Weigh the fee against perks you’ll really use.' },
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
            { q: 'Which hotel status gives free breakfast?', a: 'Hilton Gold (25 nights) gives a daily food and drink credit or breakfast; Marriott Platinum (50 nights) offers breakfast as a welcome gift; Hyatt Globalist (60 nights) gets breakfast or club lounge access; IHG lets you pick breakfast as a Milestone Reward from 20 nights; Accor Diamond gets weekend breakfast; Choice Diamond gets breakfast at some Radisson-brand hotels in the Americas.' },
            { q: 'Which status is easiest to get?', a: 'Wyndham Gold and Choice Gold take 5 nights. Among the big four, Hilton Gold is the easiest to get without stays: the Hilton Surpass card ($150 a year) includes it.' },
            { q: 'What’s the best top-tier hotel status?', a: 'Hyatt Globalist is the usual pick: 30% bonus points, club lounge or full breakfast, 4 p.m. checkout and no resort fees, at 60 nights a year.' },
            { q: 'Does late checkout come with status?', a: 'Marriott Gold and Hyatt Discoverist promise 2 p.m.; Marriott Platinum, Hyatt Globalist and Hilton Diamond Reserve promise 4 p.m. Others list late checkout when available.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Earning, status and best uses.' },
    { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
    { href: '/how-to/hotel-programs-compared', icon: 'bed', title: 'Hotel programs compared', note: 'Earning, value and award pricing.' },
  ],
  sources: [
    { label: 'Marriott Bonvoy: member benefits', url: 'https://www.marriott.com/loyalty.mi' },
    { label: 'Marriott Bonvoy credit cards', url: 'https://www.marriott.com/credit-cards.mi' },
    { label: 'Hilton Honors', url: 'https://www.hilton.com/en/hilton-honors/' },
    { label: 'Hilton Honors credit cards', url: 'https://www.hilton.com/en/hilton-honors/credit-cards/' },
    { label: 'World of Hyatt', url: 'https://world.hyatt.com' },
    { label: 'IHG One Rewards', url: 'https://www.ihg.com/onerewards' },
    { label: 'ALL Accor', url: 'https://all.accor.com' },
    { label: 'Wyndham Rewards: member levels', url: 'https://www.wyndhamhotels.com/wyndham-rewards/terms/member-levels' },
    { label: 'Choice Privileges: 2026 changes', url: 'https://www.choicehotels.com/choice-privileges/new-rewards' },
    { label: 'The Points Guy: Choice elite status perks (Sep 2025)', url: 'https://thepointsguy.com/loyalty-programs/choice-elite-status/' },
  ],
};

const awardNights: TravelHowto = {
  id: 'hotel-award-nights',
  group: 'services',
  title: 'Free hotel nights compared: fifth night free and resort fees on points',
  blurb: 'Which hotel programs give a night free on longer points stays (Marriott, Hilton, IHG), who qualifies, a check of what your stay costs in points, and which programs still charge resort fees when you pay with points.',
  cover: { file: 'Beaches Resort Pool - Turks & Caicos (6709609799).jpg', path: 'a/a5', credit: 'Britt Reints, CC BY' },
  keywords: ['points stay', 'resort fees', 'award stay', 'fifth night free', '5th night free', 'fourth night free', '4th night free', 'stay 5 pay 4', 'resort fee on award', 'resort fees on points', 'resort fee points stay', 'award stay resort fee', 'hotel award night', 'longer award stay', 'marriott fifth night free', 'hilton fifth night free', 'ihg fourth night free', 'do you pay resort fees on points'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: AWARD_NIGHTS_READ,
  glance: [
    { icon: 'bed', label: 'Free 5th night', value: 'Marriott (all), Hilton (Silver+)' },
    { icon: 'bed', label: 'Free 4th night', value: 'IHG cardholders' },
    { icon: 'check', label: 'No resort fee on points', value: 'Hilton, Hyatt' },
    { icon: 'x', label: 'Still charged', value: 'Marriott, IHG, Accor, Choice' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Three big programs knock a night off longer points stays. **Marriott** gives every member one free night for every five booked on points. **Hilton** gives every fifth night free to members with Silver status or higher (10 nights a year, or the no-fee Hilton Honors card), up to four free nights a stay. **IHG** gives every fourth night free, but only if you hold an IHG credit card.' },
        { kind: 'p', text: 'Resort fees are the other half of a points stay’s cost. **Hilton** and **Hyatt** waive them when you pay with points. **Marriott**, **IHG**, **Accor** and **Choice** don’t, so a “free” night can still cost a fee that runs from a few dollars to over $150 a night.' },
      ],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Free night on points stays', 'Who gets it', 'Resort fee on points'],
          rows: [
            ['[Marriott Bonvoy](/rewards/marriott)', '1 in every 5 nights; the cheapest nights are free', 'Every member', 'Charged'],
            ['[Hilton Honors](/rewards/hilton)', 'Every 5th night, up to 4 a stay', 'Silver and up', '**Waived**'],
            ['[World of Hyatt](/rewards/hyatt)', 'None', '—', '**Waived**, on points and free night awards'],
            ['[IHG One Rewards](/rewards/ihg)', 'Every 4th night', 'IHG cardholders', 'Charged'],
            ['[ALL Accor](/rewards/accor)', 'None: points come off the bill like cash', '—', 'Charged, unless part of a prepaid rate'],
            ['[Wyndham Rewards](/rewards/wyndham)', 'None', '—', 'Meant to be waived; some hotels charge, and Caesars hotels always do'],
            ['[Choice Privileges](/rewards/choice)', 'None', '—', 'Charged'],
          ],
          note: 'Free nights from The Points Guy (6 Dec 2026) and AwardWallet on Marriott (May 2026); resort fees from AwardWallet (Apr 2026). Standard rooms booked fully on points; points-and-cash and premium rooms don’t get the free night.',
        },
      ],
    },
    {
      heading: 'Check your stay',
      blocks: [
        { kind: 'p', text: 'Pick how many nights and roughly what a night costs in points. The check shows how many nights each program gives you free.' },
        { kind: 'widget', id: 'award-nights' },
      ],
    },
    {
      heading: 'How each one works',
      blocks: [
        { kind: 'p', text: '**Marriott: stay for 5, pay for 4.** Open to every member, no card or status needed. Book five or more nights on points and Marriott takes off the cheapest night; on a 10-night stay it takes off the two cheapest, wherever they fall. Nights paid with free night certificates don’t count toward the five, and on an upgraded room the free night only covers the standard room’s price.' },
        { kind: 'p', text: '**Hilton: fifth night free.** For Silver members and up, every fifth night of a standard room reward is free, shown as zero points, up to four free nights a stay and as often as you like. Paid stays, premium room rewards and points-and-money stays don’t qualify.' },
        { kind: 'p', text: '**IHG: fourth night free.** With an IHG credit card, every fourth night of a standard room reward of four or more nights in a row is free. On the Premier card, the benefit ends after 31 December unless you’ve spent $5,000 on the card that year.' },
      ],
    },
    {
      heading: 'Making the most of it',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Book the whole stay as one reservation', text: 'The free night counts nights in the same stay. Book all of them together, on points only.' },
            { title: 'Pick standard rooms', text: 'Hilton and IHG give the free night only on standard room rewards, and Marriott’s covers only the standard room price.' },
            { title: 'Look for the resort fee before you book', text: 'At Marriott, IHG, Accor and Choice you still pay it on points stays. Compare the total, not just the points.' },
          ],
        },
        { kind: 'tip', title: 'Resorts on points', text: 'For resort stays where fees are high, Hilton and Hyatt points stays skip the fee, which can be worth as much as a cheap room.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Does Marriott give the fifth night free?', a: 'Yes, to every member: book five or more nights on points and the cheapest night in each five is free. Free night certificates don’t count toward the five.' },
            { q: 'Who gets Hilton’s fifth night free?', a: 'Silver members and higher. Silver comes after 10 nights a year, or with any Hilton Honors Amex card (the basic one has no yearly fee). It’s up to 4 free nights a stay, on standard rooms only.' },
            { q: 'Do you pay resort fees on points stays?', a: 'At Hilton and Hyatt, no. At Marriott, IHG, Accor and Choice, yes. Wyndham’s policy waives them, but some hotels still charge and Caesars hotels always do.' },
            { q: 'Does IHG give a free night on points stays?', a: 'Only to IHG credit cardholders: every fourth night of a standard room reward is free. On the Premier card you need $5,000 of spending a year to keep it.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Where your points go furthest.' },
    { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Earning, status and best uses.' },
    { href: '/how-to/hotel-programs-compared', icon: 'bed', title: 'Hotel programs compared', note: 'Earning, value and award pricing.' },
  ],
  sources: [
    { label: 'The Points Guy: free nights on hotel award stays (Dec 2026)', url: 'https://thepointsguy.com/loyalty-programs/free-nights-hotel-award-stays/' },
    { label: 'AwardWallet: Marriott fifth night free on long stays (May 2026)', url: 'https://awardwallet.com/blog/marriott-5th-night-free-long-stays' },
    { label: 'AwardWallet: resort fees on award stays (Apr 2026)', url: 'https://awardwallet.com/blog/resort-fees-on-award-stays/' },
    { label: 'Hilton Honors credit cards', url: 'https://www.hilton.com/en/hilton-honors/credit-cards/' },
  ],
};

const noFxCards: TravelHowto = {
  id: 'no-foreign-fee-cards',
  group: 'services',
  title: 'Cards with no foreign transaction fee',
  blurb: 'Which credit and debit cards don’t charge a fee when you pay abroad, what the fee costs on cards that do (2.7% at Amex, 3% at most banks), why you should never pay in dollars abroad, and the best card for cash.',
  cover: { file: 'Credit_card_terminal_in_Laos.jpg', path: 'b/b2', credit: 'Basile Morin, CC BY-SA' },
  keywords: ['no foreign transaction fee', 'foreign transaction fee', 'foreign transaction fees', 'no foreign fee', 'no fx fee', 'fx fee', 'card abroad', 'use my card abroad', 'card overseas', 'best card for travel abroad', 'debit card abroad', 'atm fees abroad', 'dynamic currency conversion', 'pay in local currency', 'pay in dollars abroad', 'does chase freedom have foreign transaction fee', 'capital one foreign transaction fee'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: FX_READ,
  glance: [
    { icon: 'banknote', label: 'Usual fee', value: '2.7% (Amex) or 3%' },
    { icon: 'check', label: 'No fee on every card', value: 'Capital One, Discover' },
    { icon: 'wallet', label: 'Best for cash', value: 'Schwab debit card' },
    { icon: 'x', label: 'Always say no to', value: 'Paying in dollars abroad' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A foreign transaction fee is a charge on every purchase you make in another currency or through a bank abroad: **3%** at Bank of America, Barclays, Chase, Citi, U.S. Bank and Wells Fargo, and **2.7%** at American Express. On $2,500 of trip spending that’s about $75 for nothing.' },
        { kind: 'p', text: '**Every Capital One and Discover credit card** skips it, and so do most travel cards from the other banks: Chase Sapphire Preferred and Reserve, Amex Platinum and Gold, Citi Strata Premier, Wells Fargo Autograph and Bank of America Travel Rewards among them. Some cash-back cards do charge it: Chase Freedom Unlimited and Citi Double Cash both charge it.' },
      ],
    },
    {
      heading: 'Issuer by issuer',
      blocks: [
        {
          kind: 'table',
          head: ['Issuer', 'No foreign fee', 'Charges a fee'],
          rows: [
            ['**Capital One**', 'Every credit card (Venture, Venture X, Quicksilver, Savor)', '—'],
            ['**Discover**', 'Every credit card', '—'],
            ['**Chase**', 'Sapphire Preferred and Reserve, Ink Business Preferred, United, Southwest, Marriott, Hyatt, IHG, British Airways, Aer Lingus, Iberia, Aeroplan, Prime Visa', 'Freedom Unlimited (3%)'],
            ['**American Express**', 'Platinum, Gold', 'Blue Business Plus (2.7%)'],
            ['**Citi**', 'Strata Premier, AAdvantage Platinum Select', 'Double Cash (3%)'],
            ['**Wells Fargo**', 'Autograph, Autograph Journey', 'Its fee cards: 3%'],
            ['**Bank of America**', 'Travel Rewards, Premium Rewards', 'Its fee cards: 3%'],
            ['**U.S. Bank**', 'Altitude Connect', 'Its fee cards: 3%'],
          ],
          note: 'From Capital One’s and Chase’s own lists and NerdWallet’s no-foreign-fee guide (7 Dec 2026); Freedom Unlimited, Blue Business Plus and Double Cash from our card guides. Discover is taken in fewer places abroad, so carry a Visa or Mastercard too.',
        },
        { kind: 'card-guides', ids: ['capital-one-venture-x', 'chase-sapphire-preferred', 'capital-one-venture', 'amex-gold', 'chase-sapphire-reserve', 'citi-strata-premier'] },
      ],
    },
    {
      heading: 'What the fee costs on your trip',
      blocks: [
        { kind: 'p', text: 'Pick roughly what you’ll spend abroad on cards. The check shows what each kind of card adds.' },
        { kind: 'widget', id: 'fx-fee' },
      ],
    },
    {
      heading: 'Always pay in the local currency',
      blocks: [
        { kind: 'p', text: 'Card machines and ATMs abroad often offer to charge you in US dollars. That’s **dynamic currency conversion**, and its exchange rate usually costs you **3% to 5%**, on top of any foreign fee your card charges. A no-fee card doesn’t protect you from it. It works the same way at ATMs.' },
        { kind: 'warn', title: 'Choose the local currency', text: 'When the screen asks “USD or EUR?” (or yen, pesos, pounds), pick the local currency. If a waiter or shop runs the card in dollars without asking, ask them to run it again.' },
      ],
    },
    {
      heading: 'Cash: the best debit card',
      blocks: [
        { kind: 'p', text: '**Schwab Bank Investor Checking** charges no foreign transaction fee and refunds ATM fees on cash withdrawals worldwide, with no monthly fee. It comes linked to a Schwab One brokerage account, which has no minimum balance. **Capital One** also charges no foreign fee on its debit cards, though the ATM’s owner may still charge one.' },
        {
          kind: 'checklist',
          items: [
            'Decline the ATM’s offer to convert to dollars.',
            'Take out fewer, larger amounts if your bank doesn’t refund ATM fees.',
            'Carry two cards and keep them in different places.',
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
            { q: 'Do Capital One cards have foreign transaction fees?', a: 'No. Capital One says none of its US-issued credit cards charge one, including travel, cash back and student cards, and it doesn’t add fees to foreign debit card purchases either.' },
            { q: 'Does Chase Freedom Unlimited have a foreign transaction fee?', a: 'Yes, 3%. Chase’s Sapphire cards and its airline and hotel cards don’t.' },
            { q: 'How much is the American Express foreign transaction fee?', a: '2.7% on cards that charge it. Amex Platinum and Gold charge none.' },
            { q: 'Should I pay in dollars or the local currency abroad?', a: 'Always the local currency. Paying in dollars (dynamic currency conversion) usually costs 3% to 5% more, even on a card with no foreign fee.' },
            { q: 'Which debit card is best for travel?', a: 'Schwab Bank Investor Checking: no foreign transaction fee and ATM fees refunded worldwide.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/money-abroad', icon: 'banknote', title: 'Money abroad', note: 'Cards, cash and tipping.' },
    { href: '/rewards/cards', icon: 'wallet', title: 'Travel credit cards', note: 'Our card guides side by side.' },
    { href: '/how-to/travel-card-perks', icon: 'wallet', title: 'What travel cards include', note: 'Lounges, bags and hotel status.' },
  ],
  sources: [
    { label: 'Capital One: no foreign transaction fee cards', url: 'https://capitalone.com/learn-grow/money-management/no-foreign-transaction-fee-credit-card' },
    { label: 'Capital One: foreign transaction fees (debit)', url: 'https://www.capitalone.com/learn-grow/money-management/foreign-transaction-fees' },
    { label: 'Chase: no foreign transaction fee cards', url: 'https://creditcards-ndc.chase.com/no-foreign-transaction-fee-credit-cards' },
    { label: 'NerdWallet: no foreign transaction fee cards (Dec 2026)', url: 'https://www.nerdwallet.com/the-best-credit-cards/no-foreign-transaction-fee' },
    { label: 'Schwab Bank Investor Checking', url: 'https://www.schwab.com/checking' },
    { label: 'The Points Guy: avoid dynamic currency conversion', url: 'https://thepointsguy.com/guide/avoid-dynamic-currency-conversion/' },
  ],
};

const PLUG_PLACES = ['US', 'CA', 'MX', 'GB', 'IE', 'FR', 'DE', 'IT', 'ES', 'CH', 'GR', 'JP', 'TH', 'CN', 'IN', 'AU', 'ZA', 'BR'];

const adapters: TravelHowto = {
  id: 'adapters-and-power-banks',
  group: 'services',
  title: 'Plug adapters, chargers and power banks',
  blurb: 'Which plug adapter you need country by country, when you need a voltage converter instead, a checker for your trip, and the power bank rules for flying: the 100 Wh limit, carry-on only, and the airlines that now limit how many you bring or ban using them on board.',
  cover: { file: 'Charging_a_smartphone_with_a_USB_power_bank.jpg', path: '5/53', credit: 'Mk2010, CC BY-SA' },
  keywords: ['adapter', 'adapters', 'plug adapter', 'travel adapter', 'power adapter', 'converter', 'voltage converter', 'voltage', 'power bank', 'power banks', 'bring a power bank', 'power bank on the plane', 'power bank rules', 'portable charger', 'battery pack', 'hair dryer abroad', 'hair straightener abroad', 'which plug', 'plug type', 'mah', 'lithium battery', 'southwest power bank', 'do i need an adapter'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: '2026-12-18',
  glance: [
    { icon: 'globe', label: 'Adapter', value: 'Changes the plug shape' },
    { icon: 'check', label: 'Chargers', value: 'Work on 100–240 V' },
    { icon: 'x', label: 'Hair tools', value: 'Need dual voltage' },
    { icon: 'luggage', label: 'Power banks', value: 'Carry-on only, up to 100 Wh' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Outside North America, Japan and a few other places you’ll need a **plug adapter**: type C/F for most of Europe, G for the UK and Ireland, I for Australia and China. An adapter only changes the plug’s shape. Phone, laptop and camera chargers marked **100–240 V** then work anywhere. US hair dryers and straighteners made for 120 V only can overheat on 230 V, so pack dual-voltage ones.' },
        { kind: 'p', text: '**Power banks go in your carry-on, never in checked bags**, and each must be 100 Wh or less (bigger ones up to 160 Wh need the airline’s OK). Some airlines go further: Southwest allows one power bank and American two, and several airlines ban using them during the flight.' },
      ],
    },
    {
      heading: 'Plugs and voltage by country',
      blocks: [
        {
          kind: 'table',
          head: ['Country', 'Plugs', 'Power'],
          rows: PLUG_PLACES.flatMap((c) => {
            const p = powerFor(c);
            return p ? [[`[${countryByCode(c)?.name ?? c}](${countryHref(c)})`, plugsLabel(p), powerLabel(p)]] : [];
          }),
          note: `From ${POWER_SOURCE.name}, checked ${POWER_SOURCE.checked}. Every country is in our [plug and voltage checker](/resources/tools/plugs).`,
        },
        { kind: 'widget', id: 'plugs' },
      ],
    },
    {
      heading: 'Adapter or converter?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Adapter only', tag: 'Most things', text: 'Anything marked INPUT 100–240 V on the plug or brick, which is what phone, tablet, laptop and camera chargers usually say. Check the label.' },
            { icon: 'x', title: 'Needs a converter', tag: '120 V only', text: 'US hair dryers, straighteners, curling irons and kettles made for 120 V. On 230 V they can overheat. Buying a dual-voltage version is usually simpler than carrying a converter.' },
            { icon: 'globe', title: 'Universal adapter', tag: 'Easiest', text: 'One adapter that covers A, C, G and I plugs, ideally with USB-C ports, handles almost every trip. Type D, M and N countries (India, South Africa, Brazil) need checking.' },
          ],
        },
      ],
    },
    {
      heading: 'Power banks on planes',
      blocks: [
        {
          kind: 'table',
          head: ['Battery size', 'Allowed?'],
          rows: [
            ['Up to 100 Wh', 'Yes, carry-on only'],
            ['101–160 Wh', 'Only with the airline’s approval; two spares at most'],
            ['Over 160 Wh', 'Not as a spare battery'],
          ],
          note: 'FAA rules for spare lithium-ion batteries, read December 2026. If a bag is checked at the gate, take power banks and spare batteries out and keep them with you.',
        },
        {
          kind: 'bars',
          suffix: ' Wh',
          items: [
            { label: '10,000 mAh pack', value: 37 },
            { label: '20,000 mAh pack', value: 74 },
            { label: '26,800 mAh pack', value: 99 },
          ],
          note: 'At the 3.7 V most packs print. Wh = mAh ÷ 1,000 × volts, the FAA’s formula. Most power banks print the Wh rating; it must be 100 or less.',
        },
        {
          kind: 'table',
          head: ['Airline', 'Extra rule'],
          rows: [
            ['[Southwest](/airlines/WN)', 'One power bank per person (from 20 April 2026); visible if in use; never in the overhead bin'],
            ['[American](/airlines/AA)', 'Two power banks per person (from 1 May 2026); visible if in use; never in the overhead bin'],
            ['[Emirates](/airlines/EK)', 'You can carry a power bank, but not use or charge it on board (from 1 October 2025)'],
            ['[Singapore Airlines](/airlines/SQ) and Scoot', 'No using power banks on board'],
            ['[Etihad](/airlines/EY), flydubai', 'No using power banks on board'],
          ],
          note: 'Southwest and American from U.S. PIRG (April 2026); Emirates, Singapore, Etihad and flydubai from Khaleej Times (August 2025). Rules are tightening quickly, so check your airline before you fly.',
        },
        { kind: 'warn', title: 'Never in checked bags', text: 'Spare lithium batteries and power banks must travel in the cabin, with the terminals protected (in a case, or taped) so they can’t short.' },
      ],
    },
    {
      heading: 'What to pack',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'A universal adapter, or one for each plug type on your route.',
            'Chargers marked 100–240 V (check the small print).',
            'Dual-voltage hair tools, or plan to use the hotel’s.',
            'A power bank of 100 Wh or less, in your carry-on, within your airline’s limit.',
            'A short charging cable for the plane.',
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
            { q: 'What plug adapter do I need for Europe?', a: 'Type C works in most of mainland Europe (it fits F and E sockets too). The UK and Ireland use type G, and Switzerland and Italy have their own sockets that also take C plugs.' },
            { q: 'Do I need a voltage converter?', a: 'Only for things that say 120 V and nothing higher on their label, like many US hair dryers and straighteners. Chargers marked 100–240 V just need a plug adapter.' },
            { q: 'Can I bring a power bank on a plane?', a: 'Yes, in your carry-on only, up to 100 Wh each (about 27,000 mAh). 101–160 Wh needs airline approval, two at most. Southwest allows one power bank and American two.' },
            { q: 'Can I use a power bank during the flight?', a: 'On Southwest and American yes, as long as it stays in view. Emirates, Singapore Airlines, Scoot, Etihad and flydubai don’t allow using them on board.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/plugs', icon: 'globe', title: 'Plug and voltage checker', note: 'Every country’s plugs and power.' },
    { href: '/how-to/phone-plans-abroad', icon: 'wifi', title: 'Phone plans abroad', note: 'What your US carrier charges.' },
    { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes by airline', note: 'What fits in the cabin.' },
  ],
  sources: [
    { label: 'Wikipedia: Mains electricity by country (IEC World Plugs data)', url: 'https://en.wikipedia.org/wiki/Mains_electricity_by_country' },
    { label: 'FAA PackSafe: lithium batteries', url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries' },
    { label: 'U.S. PIRG: Southwest and American power bank limits (Apr 2026)', url: 'https://pirg.org/updates/southwest-airliness-new-policy-allows-only-one-portable-phone-charger/' },
    { label: 'Khaleej Times: Emirates power bank ban and other airlines (Aug 2025)', url: 'https://www.khaleejtimes.com/business/aviation/emirates-bans-power-banks-on-board-what-rules-do-other-airlines-follow' },
  ],
};


const trustedTravel: TravelHowto = {
  id: 'trusted-traveller-programs',
  group: 'services',
  title: 'PreCheck vs Global Entry vs CLEAR vs NEXUS: costs and what each skips',
  blurb: 'Every US fast-lane program side by side: what it costs, how long it lasts, which line it gets you past, the rules for kids, which credit cards pay for it, and a quick picker for which one to get.',
  cover: { file: 'APC and Global Entry Kiosks (15587088629).jpg', path: 'a/a3', credit: 'U.S. Customs and Border Protection, public domain' },
  keywords: ['precheck vs global entry', 'global entry vs precheck', 'clear vs precheck', 'precheck vs clear', 'nexus vs global entry', 'sentri', 'global entry cost', 'precheck cost', 'clear cost', 'nexus cost', 'trusted traveller programs', 'trusted traveler programs', 'mobile passport control', 'which is better precheck or global entry', 'is clear worth it', 'does global entry include precheck', 'precheck for kids', 'global entry kids', 'precheck renewal', 'global entry credit card', 'touchless id'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: TTP_READ,
  glance: [
    { icon: 'check', label: 'Best value', value: 'Global Entry: $120 for 5 years' },
    { icon: 'plane', label: 'US flights only', value: 'PreCheck: $77.95–85' },
    { icon: 'wallet', label: 'CLEAR+', value: '$219 a year' },
    { icon: 'tag', label: 'Free', value: 'Mobile Passport Control' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: '**TSA PreCheck** gets you into the shorter security line, where your laptop and liquids stay in your bag. **Global Entry** costs $120 for five years, includes PreCheck, and also gets you past the passport line when you fly home to the US. If you leave the country even now and then, Global Entry is the better buy: it costs only about $35–42 more than PreCheck on its own.' },
        { kind: 'p', text: '**NEXUS** ($120) is Global Entry plus the US–Canada border, and **SENTRI** ($120) is for the US–Mexico land border. **CLEAR+** is different: a private company that checks your ID with your face or fingerprints so you skip the ID line, for $219 a year. It doesn’t replace PreCheck, it sits in front of it. **Mobile Passport Control** is a free CBP app that gets you a shorter passport line at supported airports.' },
      ],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Cost', 'Lasts', 'Gets you past', 'PreCheck'],
          rows: TTP_PROGRAMS.map((p) => [`**${p.name}**`, p.cost, p.lasts, p.skips, p.precheck ? 'Yes' : 'No']),
          note: 'PreCheck fees by enrollment company from TSA: IDEMIA $78, Telos $85, CLEAR $77.95 to join; renewing online costs $68.95–70. Global Entry, NEXUS and SENTRI fees from CBP (since 1 October 2024). CLEAR+ price from The Points Guy (July 2026). NEXUS and SENTRI members get PreCheck by adding their PASS ID to bookings, and TSA doesn’t guarantee it on every trip.',
        },
      ],
    },
    {
      heading: 'What each costs over five years',
      blocks: [
        {
          kind: 'bars',
          unit: '$',
          items: [...TTP_PROGRAMS].sort((a, b) => b.fiveYears - a.fiveYears).map((p) => ({ label: p.id === 'mpc' ? 'Mobile Passport' : p.name, value: p.fiveYears })),
          note: 'One adult, highest listed price. CLEAR+ at $219 a year for five years. PreCheck at Telos’s $85.',
        },
        { kind: 'p', text: 'Per year, Global Entry and NEXUS work out to $24 and PreCheck to about $16–17. CLEAR+ costs more in one year than Global Entry does in five, so it’s best value when a card pays for it.' },
      ],
    },
    {
      heading: 'Which one should you get?',
      blocks: [
        { kind: 'widget', id: 'trusted-pick' },
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'You fly abroad, even once a year', tag: 'Global Entry', text: 'Includes PreCheck and the passport line home, for $120. Card credits for “Global Entry or PreCheck” cover it in full.' },
            { icon: 'plane', title: 'You only fly in the US', tag: 'PreCheck', text: 'The cheapest way to the faster security line. Enroll with IDEMIA, Telos or CLEAR.' },
            { icon: 'car', title: 'You drive to Canada', tag: 'NEXUS', text: 'Global Entry kiosks plus NEXUS lanes at the land border and faster security at many Canadian airports. Same $120.' },
            { icon: 'car', title: 'You cross into Mexico by land', tag: 'SENTRI', text: 'Dedicated lanes at US land and sea crossings from Mexico; US citizen members can also use Global Entry kiosks.' },
          ],
        },
      ],
    },
    {
      heading: 'CLEAR+ and PreCheck: different lines',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'CLEAR+ does', items: ['Check your ID with your face, eyes or fingerprints at its own lane', 'Walk you past the ID line to screening', 'Let children 17 and under come along free', 'Let you add up to 3 adults for $125 each'] },
          poor: { title: 'CLEAR+ doesn’t', items: ['Get you a lighter screening: that’s PreCheck', 'Help at customs coming home: that’s Global Entry', 'Come cheap: $219 a year without a card credit'] },
        },
        { kind: 'tip', title: 'Using both', text: 'With CLEAR+ and PreCheck, you verify at the CLEAR+ pod and then go straight to the PreCheck lane. That’s the fastest way through at busy airports. CLEAR also runs PreCheck enrollment and renewals, so you can sign up for both in one place.' },
      ],
    },
    {
      heading: 'Credit cards that pay for it',
      blocks: [
        { kind: 'p', text: 'Many travel cards give a statement credit for the Global Entry or PreCheck fee about every four years: pay with the card and the charge is refunded. Because Global Entry includes PreCheck, use the credit on Global Entry. The American Express Platinum Card covers CLEAR+ up to $219 a year, and Hilton Honors Aspire covers it too.' },
        { kind: 'card-guides', ids: ['capital-one-venture-x', 'chase-sapphire-reserve', 'chase-sapphire-preferred', 'capital-one-venture', 'united-explorer', 'amex-platinum'] },
      ],
    },
    {
      heading: 'Kids and families',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Children'],
          rows: [
            ['**TSA PreCheck**', 'Children 17 and under can go through with a PreCheck parent when TSA PreCheck shows on the child’s boarding pass.'],
            ['**Global Entry**', 'Every child needs their own membership to use the kiosks. The $120 fee is waived for under-18s when a parent is a member or applies at the same time.'],
            ['**NEXUS**', 'Free under 18. Both parents consent in writing or come to the interview.'],
            ['**CLEAR+**', 'Children 17 and under join free with a member.'],
          ],
          note: 'From TSA, CBP’s fee notice, Wikipedia’s NEXUS article and clearme.com.',
        },
      ],
    },
    {
      heading: 'How to sign up',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'PreCheck: pick a company, then a short visit', text: 'Apply online with IDEMIA, Telos or CLEAR (prices above), then finish with a short in-person visit. You get a Known Traveler Number (KTN) to add to every booking. Renewals are online and take about 5 minutes, and you keep your KTN whichever company you renew with.' },
            { title: 'Global Entry: apply, then interview', text: 'Apply and pay $120 on CBP’s Trusted Traveler Programs site. Once conditionally approved, do the interview at an enrollment centre or with Enrollment on Arrival at participating airports when you land back in the US from abroad. Some renewals skip the interview.' },
            { title: 'NEXUS: two officers', text: 'Same online application, but the interview is with both a US (CBP) and a Canadian (CBSA) officer.' },
            { title: 'Add your number everywhere', text: 'Put your KTN or PASS ID in each airline profile so PreCheck prints on your boarding pass. No PreCheck on the pass means the regular line.' },
          ],
        },
        { kind: 'tip', title: 'Free option for trips abroad', text: 'Mobile Passport Control is a free app from CBP for US citizens, green card holders, Canadian visitors and returning ESTA travellers. You send your passport details and a selfie before landing and use a shorter line. You still show your passport to an officer.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Does Global Entry include TSA PreCheck?', a: 'Yes. Global Entry members get PreCheck for the five years of their membership: add your Global Entry number as your Known Traveler Number when you book.' },
            { q: 'Is Global Entry worth it over PreCheck?', a: 'If you fly abroad at all, yes. It costs $120 against $77.95–85 for PreCheck, includes PreCheck, and gets you past the passport line every time you come home.' },
            { q: 'Is CLEAR worth it?', a: 'At $219 a year, mostly when a card pays for it (Amex Platinum, Hilton Aspire) or you fly often from airports with long ID lines. It only skips the ID check, so pair it with PreCheck.' },
            { q: 'How long does each last?', a: 'PreCheck, Global Entry, NEXUS and SENTRI last five years. CLEAR+ renews every year.' },
            { q: 'Do my kids need their own Global Entry?', a: 'Yes, to use the kiosks, but there’s no fee for under-18s when a parent is a member or applying. For PreCheck, children 17 and under can go with a PreCheck parent when PreCheck shows on their boarding pass.' },
            { q: 'What is PreCheck Touchless ID?', a: 'An optional face check at security in place of showing your ID, run with CBP. TSA lists it with Delta and United at airports including Atlanta, Detroit, Los Angeles, Chicago O’Hare, JFK and LaGuardia, and you opt in through the airline’s app.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/precheck-or-global-entry', icon: 'shield', title: 'PreCheck or Global Entry?', note: 'The picker on its own page.' },
    { href: '/how-to/precheck-global-entry-clear', icon: 'check', title: 'PreCheck, Global Entry and CLEAR', note: 'How to sign up, step by step.' },
    { href: '/rewards/cards', icon: 'wallet', title: 'Compare travel cards', note: 'Which ones pay the fee.' },
    { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Security and terminals, airport by airport.' },
  ],
  sources: [
    { label: 'TSA: PreCheck (fees by enrollment company, children)', url: 'https://www.tsa.gov/precheck' },
    { label: 'TSA: PreCheck renewals', url: 'https://www.tsa.gov/precheck/renew' },
    { label: 'CBP: Trusted Traveler Programs fee changes', url: 'https://www.cbp.gov/newsroom/national-media-release/cbp-announces-trusted-traveler-programs-fee-changes' },
    { label: 'TSA: facial identification at checkpoints (Touchless ID)', url: 'https://www.tsa.gov/biometrics-technology/evaluating-facial-identification-technology' },
    { label: 'Mobile Passport Control on the App Store (CBP)', url: 'https://apps.apple.com/us/app/mobile-port-control/id1520656722' },
    { label: 'CLEAR (children, lanes)', url: 'https://www.clearme.com/' },
    { label: 'The Points Guy: CLEAR+ fee rise (Jul 2026)', url: 'https://thepointsguy.com/news/clear-membership-fee-hike-2026/' },
    { label: 'The Points Guy: Global Entry, things to know (Sep 2026)', url: 'https://thepointsguy.com/guide/things-to-know-global-entry/' },
    { label: 'NerdWallet: PreCheck vs CLEAR+ (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/tsa-precheck-vs-clear' },
    { label: 'Wikipedia: NEXUS', url: 'https://en.wikipedia.org/wiki/NEXUS' },
    { label: 'Wikipedia: SENTRI', url: 'https://en.wikipedia.org/wiki/Secure_Electronic_Network_for_Travelers_Rapid_Inspection' },
  ],
};


const feeCell = (g: CardGuide) => (feeDollars(g) === 0 ? 'None' : `$${feeDollars(g)}`);

const cardPerks: TravelHowto = {
  id: 'travel-card-perks',
  group: 'services',
  title: 'Travel credit card perks compared: lounges, free bags and status',
  blurb: 'Which travel cards open airport lounges, which check your bags free (and for how many people), and which hand you hotel or airline status, read from each issuer’s own page, with a finder to match a card to the perks you want.',
  cover: { file: 'Bunch of credit cards (49860171753).jpg', path: '4/44', credit: 'Yuri Samoilov, CC BY' },
  keywords: ['free checked bag', 'credit cards', 'card perks', 'travel card perks', 'credit card perks', 'credit card lounge access', 'card with lounge access', 'card with free checked bag', 'free checked bag card', 'card hotel status', 'which card for lounges', 'best travel card', 'travel credit card benefits', 'compare travel cards', 'priority pass card', 'cheapest card with lounge access', 'credit card with free bags for companions', 'credit card hotel elite status', 'sky club card', 'united club card', 'admirals club card'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: CARD_PERKS_READ,
  glance: [
    { icon: 'luggage', label: 'Lounges', value: `${cardsWith('lounges').length} cards we cover` },
    { icon: 'check', label: 'Free bags', value: 'Airline cards, up to 9 people' },
    { icon: 'bed', label: 'Hotel status', value: 'Hotel cards, Amex Platinum' },
    { icon: 'wallet', label: 'Cheapest lounges', value: `$${feeDollars(cardsWith('lounges').filter((g) => /Priority Pass/.test(perkText(g, 'lounges')))[0])} a year` },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: '**Lounges** come with the premium cards: Priority Pass on the Chase Sapphire Reserve, Capital One Venture X, Amex Platinum, Citi Strata Elite and Bilt Palladium, plus each bank’s own lounges. The airline cards that include a full club membership are the United Club Infinite and Citi AAdvantage Executive; Delta’s Reserve gives 15 Sky Club visits a year.' },
        { kind: 'p', text: '**Free checked bags** are the airline cards’ big perk, and they reach further than most people think. Delta, Southwest and Citi’s Executive card cover the first bag for you and up to eight others on the same booking. United covers you and one companion; Alaska’s Summit card, you and six others.' },
        { kind: 'p', text: '**Hotel status** comes from the hotel cards (Hilton Diamond on the Aspire, Marriott Platinum on the Brilliant) and from the Amex Platinum, which gives Hilton Gold and Marriott Gold. Chase’s Sapphire Reserve adds IHG Platinum through 2027.' },
      ],
    },
    {
      heading: 'Find a card by perk',
      blocks: [{ kind: 'widget', id: 'card-perks' }],
    },
    {
      heading: 'Cards that open lounges',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Lounges'],
          rows: cardsWith('lounges').map((g) => [cardLinkMd(g), feeCell(g), perkText(g, 'lounges')]),
          note: 'From each issuer’s card page, December 2026. Priority Pass and bank lounges are for the main cardholder; guest rules differ by card and network. The Marriott Brilliant’s Priority Pass is from NerdWallet (Nov 2026), as Amex’s own page says both yes and no.',
        },
        {
          kind: 'bars',
          unit: '$',
          items: cardsWith('lounges').filter((g) => /^Lounges/.test(g.perks.find((p) => /^Lounge|^United Club/.test(p.title))?.title ?? '')).map((g) => ({ label: cardTitle(g), value: feeDollars(g), href: cardGuideHref(g.id) })),
          note: 'Yearly fee of each card with lounge access on every trip (not just a few passes).',
        },
        { kind: 'tip', title: 'Bringing guests?', text: 'Each lounge network has its own guest rules and fees. See [lounge access compared](/how-to/lounge-access-compared) and [lounge day passes](/how-to/lounge-day-passes).' },
      ],
    },
    {
      heading: 'Cards that check a bag free',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Free bags'],
          rows: cardsWith('bags').map((g) => [cardLinkMd(g), feeCell(g), perkText(g, 'bags')]),
          note: 'On the card’s own airline. Delta: up to nine bags per booking, and the second bag only for the cardholder on domestic Delta flights (from June 2026). United and Southwest: put your frequent flyer number on the booking; United also wants the ticket paid with the card. Citi AAdvantage Platinum Select terms from Thrifty Traveler (Oct 2026).',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'luggage', title: 'A family of four, round trip', tag: '$360', text: 'Four first bags each way at $45 is $360. A Delta, Southwest or Citi AAdvantage card covers all of it, so one family trip pays a $150 fee twice over.' },
            { icon: 'check', title: 'Just you and a partner', tag: '$180', text: 'Two bags each way at $45. Any of these cards covers both of you.' },
          ],
        },
        { kind: 'tip', title: 'Bag fees by airline', text: 'What each airline charges without a card: see [checked bag fees by airline](/how-to/checked-bag-fees).' },
      ],
    },
    {
      heading: 'Cards that give hotel status',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Status'],
          rows: cardsWith('hotel').map((g) => [cardLinkMd(g), feeCell(g), perkText(g, 'hotel')]),
          note: 'From each issuer’s card page, December 2026. Elite night credits count towards the next tier up.',
        },
        { kind: 'tip', title: 'What the tiers get you', text: 'Breakfast, upgrades and late checkout by tier: see [hotel elite perks compared](/how-to/hotel-elite-perks).' },
      ],
    },
    {
      heading: 'Cards that help you earn airline status',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Yearly fee', 'Status help'],
          rows: [
            ...cardsWith('airline').map((g) => [cardLinkMd(g), feeCell(g), perkText(g, 'airline')]),
            ...['delta-platinum', 'delta-reserve'].map((id) => cardGuide(id)).filter((g): g is CardGuide => !!g).map((g) => [cardLinkMd(g), feeCell(g), '$2,500 Medallion Qualification Dollars a year, plus more from spending.']),
          ],
          note: 'Delta’s MQD Headstart and MQD Boost, United’s Premier Qualifying Points, Southwest’s tier points, Alaska’s status points and American’s Loyalty Points, from each card’s page.',
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What’s the cheapest card with lounge access?', a: `Among the cards we cover, the ${cardTitle(cardsWith('lounges').filter((g) => /Priority Pass/.test(perkText(g, 'lounges')))[0])} at $${feeDollars(cardsWith('lounges').filter((g) => /Priority Pass/.test(perkText(g, 'lounges')))[0])} a year, with Priority Pass and Capital One Lounges. The United Explorer ($0 the first year, then $150) gives two United Club passes a year rather than a membership.` },
            { q: 'Which card gets the most people free bags?', a: 'Delta’s Gold, Platinum and Reserve cards, the Southwest cards and the Citi AAdvantage Executive: your first bag and those of up to eight others on the same booking. Alaska’s Summit covers six others; United’s cards, one companion.' },
            { q: 'Does the Amex Platinum get me into Delta Sky Clubs?', a: 'Ten visits a year when you’re flying Delta. The Delta Reserve gives 15, and unlimited after $75,000 spent in a year.' },
            { q: 'Do authorized users get these perks?', a: 'Usually not the bag and status perks: Delta, United and Southwest all give them to the main cardholder (and people on their booking), not to authorized users on their own. Lounge rules for added cards vary by issuer.' },
            { q: 'Which card gives hotel status with more than one chain?', a: 'The Amex Platinum and Business Platinum: Hilton Gold and Marriott Gold. The Chase Sapphire Reserve gives IHG Platinum through 2027.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/rewards/cards', icon: 'wallet', title: 'Compare cards', note: 'Fees, earning, credits and lounges, side by side.' },
    { href: '/how-to/card-trip-protection', icon: 'check', title: 'Trip cover from your card', note: 'Delays, lost bags and rental cars.' },
    { href: '/how-to/no-foreign-fee-cards', icon: 'globe', title: 'Cards with no foreign fee', note: 'What to pay with abroad.' },
  ],
  sources: [
    { label: 'Chase: Sapphire Reserve', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve' },
    { label: 'American Express: Platinum Card', url: 'https://www.americanexpress.com/us/credit-cards/card/platinum/' },
    { label: 'Capital One: Venture X', url: 'https://www.capitalone.com/credit-cards/venture-x/' },
    { label: 'Citi: Strata Elite', url: 'https://www.citi.com/credit-cards/citi-strata-elite-credit-card' },
    { label: 'Bilt: cards', url: 'https://www.bilt.com/card' },
    { label: 'Delta: first checked bag free with Delta Amex cards', url: 'https://www.delta.com/us/en/baggage/checked-baggage/first-checked-bag-free' },
    { label: 'American Express: Delta SkyMiles Reserve', url: 'https://www.americanexpress.com/us/credit-cards/card/delta-skymiles-reserve-american-express-card/' },
    { label: 'Chase: United Explorer', url: 'https://creditcards.chase.com/travel-credit-cards/united/united-explorer' },
    { label: 'Chase: United Club Card', url: 'https://creditcards.chase.com/travel-credit-cards/united/united-club' },
    { label: 'Chase: United Quest', url: 'https://creditcards.chase.com/travel-credit-cards/united/united-quest' },
    { label: 'Chase: Southwest Priority', url: 'https://creditcards.chase.com/travel-credit-cards/southwest/priority' },
    { label: 'Citi: AAdvantage Executive', url: 'https://www.citi.com/credit-cards/citi-aadvantage-executive-world-legend-mastercard' },
    { label: 'American Express: Hilton Honors Aspire', url: 'https://www.americanexpress.com/us/credit-cards/card/hilton-honors-aspire/' },
    { label: 'American Express: Marriott Bonvoy Brilliant', url: 'https://www.americanexpress.com/us/credit-cards/card/marriott-bonvoy-brilliant/' },
    { label: 'Chase: Marriott Bonvoy Boundless', url: 'https://creditcards.chase.com/travel-credit-cards/marriott-bonvoy/boundless' },
    { label: 'Chase: World of Hyatt', url: 'https://creditcards.chase.com/travel-credit-cards/world-of-hyatt-credit-card' },
    { label: 'Chase: IHG Premier', url: 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier' },
    { label: 'NerdWallet: Atmos Rewards Summit (Nov 2026)', url: 'https://www.nerdwallet.com/credit-cards/reviews/atmos-rewards-summit' },
    { label: 'Thrifty Traveler: Citi AAdvantage Platinum Select changes (Oct 2026)', url: 'https://thriftytraveler.com/news/credit-card/citi-aadvantage-platinum-select-changes-2026/' },
  ],
};


const insuranceTypes: TravelHowto = {
  id: 'travel-insurance-types',
  group: 'services',
  title: 'Types of travel insurance compared: what each covers and costs',
  blurb: 'Trip cancellation, travel medical, evacuation, cancel for any reason, baggage, annual plans and card cover: what each pays for, what it costs, what it leaves out, and a cost estimator for your trip.',
  cover: { file: 'Flughafenfest Innsbruck 2018 (45862061822).jpg', path: '4/49', credit: 'Neuwieser, CC BY-SA' },
  keywords: ['types of travel insurance', 'kinds of travel insurance', 'cancel for any reason', 'cfar', 'travel medical insurance', 'medical evacuation insurance', 'evacuation cover', 'annual travel insurance', 'multi trip insurance', 'trip cancellation insurance', 'trip interruption', 'does medicare cover abroad', 'medicare abroad', 'health insurance abroad', 'what travel insurance do i need', 'how much is travel insurance', 'travel insurance cost', 'is travel insurance worth it', 'what does travel insurance not cover', 'pre-existing conditions travel insurance'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: INSURANCE_READ,
  glance: [
    { icon: 'shield', label: 'Most bought', value: 'Trip cancellation (95%)' },
    { icon: 'wallet', label: 'Typical price', value: '4–10% of the trip' },
    { icon: 'refresh', label: 'Cancel for any reason', value: '50–75% back' },
    { icon: 'plane', label: 'Medicare abroad', value: 'Almost never pays' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Travel insurance is a bundle of separate covers. **Trip cancellation and interruption** pays back prepaid, non-refundable costs when a reason listed in the policy, such as a serious illness, stops or cuts short your trip. It’s what 94.7% of buyers get, according to the US Travel Insurance Association figures the NAIC quotes. **Travel medical** pays doctors and hospitals abroad, and **medical evacuation** gets you to a hospital that can treat you, a bill the CDC says can pass $100,000.' },
        { kind: 'p', text: 'A comprehensive plan that bundles them typically costs **4% to 10%** of what you’ve prepaid, about 6% on average (Squaremouth, 2026). Medical-only plans average about **$5 a day**. **Cancel for any reason** is an add-on that pays back 50% to 75% whatever the reason, for about 40% to 50% more.' },
        { kind: 'p', text: 'If you’re leaving the US, medical cover matters most: the State Department says Medicare and Medicaid don’t pay for care abroad, and the US government doesn’t pay Americans’ medical bills overseas.' },
      ],
    },
    {
      heading: 'What each kind pays for',
      blocks: [
        {
          kind: 'table',
          head: ['Kind', 'Pays for', 'Who needs it'],
          rows: [
            ['**Trip cancellation and interruption**', 'Prepaid, non-refundable costs when a reason listed in the policy stops or cuts short the trip; often delays that need an overnight stay', 'Anyone with big non-refundable bookings'],
            ['**Cancel for any reason (CFAR)**', 'An add-on: 50–75% back whatever the reason, if you cancel 48+ hours before leaving', 'Trips you might call off for reasons a normal policy won’t take'],
            ['**Travel medical**', 'Doctors and hospitals abroad, usually after any health plan you have', 'Anyone leaving the US'],
            ['**Medical evacuation**', 'Emergency transport to a hospital that can treat you, or home', 'Remote trips, cruises, places with limited care'],
            ['**Baggage loss and delay**', 'Lost, stolen, damaged or late bags, after the airline pays its part', 'Nice to have: home and card cover may already pay'],
            ['**Annual (multi-trip)**', 'Mainly medical and evacuation for every trip in a year, each trip up to 30–70 days (45 is most common); cancellation limits are low and CFAR isn’t offered', 'Three or more trips a year'],
          ],
          note: 'From the NAIC’s travel insurance guide (updated April 2026), InsureMyTrip’s CFAR guide (June 2026) and Squaremouth’s annual plan guide (December 2026). Every policy lists its own covered reasons and limits: read yours.',
        },
      ],
    },
    {
      heading: 'What it costs',
      blocks: [
        { kind: 'widget', id: 'insurance-cost' },
        {
          kind: 'bars',
          unit: '$',
          items: BY_GENERATION.map((g) => ({ label: g.label, value: g.premium })),
          note: 'Average policy price by age group in 2026, from Squaremouth. Trips averaged 13–16 days and $6,600–8,500. Older travellers pay the most.',
        },
        {
          kind: 'table',
          head: ['Plan', 'Average price', 'Average trip', 'Per day'],
          rows: [
            ['**Medical only**', '$87', '16 days', '$5'],
            ['**Comprehensive**', '$456', '13 days', '$35'],
            ['**All plans**', '$314', '15 days', '$21'],
          ],
          note: 'Squaremouth’s 2026 averages across policies sold on its site.',
        },
      ],
    },
    {
      heading: 'Cancel for any reason: the fine print',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Buy it within **14 to 21 days** of your first trip payment, depending on the plan.',
            'Insure **100%** of your prepaid, non-refundable costs.',
            'Cancel at least **48 hours** before you leave (some plans say 72).',
            'Expect **50% to 75%** back, not all of it.',
            'It adds about **40% to 50%** to the premium: a $300 plan becomes about $420.',
          ],
        },
        { kind: 'tip', title: 'When it’s worth it', text: 'Big prepaid trips where the likely reason to cancel isn’t on a normal policy’s list: a work clash, a change of heart, worry about where you’re going.' },
      ],
    },
    {
      heading: 'What most policies leave out',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'What policies pay for', items: ['Prepaid costs when a reason on the policy’s list stops the trip', 'Delays that need an overnight stay', 'Emergency medical care abroad', 'Emergency transport to a hospital (evacuation cover)', 'Lost, stolen or damaged bags (after the airline)'] },
          poor: { title: 'Common exclusions', items: ['Pre-existing conditions (unless you get a waiver)', 'Pandemics', 'Civil and political unrest where you’re going', 'Pregnancy and childbirth', 'Risky sports: bungee, backcountry skiing, snowboarding'] },
        },
        { kind: 'warn', title: 'Pre-existing conditions', text: 'Plans that waive this exclusion usually want you to buy within 14 to 21 days of your first trip payment, insure the full trip cost and be medically stable when you buy. They look back 60 to 180 days for changes in your condition. On Squaremouth, plans with the waiver averaged $662 against $448 without it.' },
        { kind: 'note', title: 'Not everything sold with it is insurance', text: 'Plans are often bundled with cancellation fee waivers and assistance services (translation, medical referrals, help with lost documents). The NAIC notes those aren’t overseen by state insurance departments.' },
      ],
    },
    {
      heading: 'Medicare, health plans and card cover',
      blocks: [
        { kind: 'p', text: '**Medicare** usually doesn’t pay for care outside the US. The exceptions are narrow: a foreign hospital closer than the nearest US one during an emergency in the US, driving through Canada between Alaska and another state, or a cruise ship within six hours of a US port. Medigap policies may cover emergency care abroad. Check your plan before you go.' },
        { kind: 'p', text: '**Your own health plan** may or may not cover you abroad. The CDC suggests checking what it covers and excludes (pre-existing conditions, adventure sports), and buying a short-term policy that pays hospitals directly if it falls short.' },
        { kind: 'p', text: '**Credit cards** you pay with often cover delays, lost bags and rental cars, and some premium cards add trip cancellation and emergency medical. See what yours includes in [trip cover from your card](/how-to/card-trip-protection) before you buy a policy that pays twice for the same thing.' },
      ],
    },
    {
      heading: 'Picking what you need',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Check what you already have', text: 'Your card, your health plan (or Medigap) and your home insurance can each cover part of it.' },
            { title: 'Leaving the US? Get medical cover', text: 'It’s the gap US health plans and Medicare leave, and it’s cheap: about $5 a day for medical-only plans.' },
            { title: 'Remote place or a cruise? Add evacuation', text: 'The State Department strongly recommends it where care is limited. It can be bought alone or with a medical policy.' },
            { title: 'Big prepaid trip? Add cancellation', text: 'Insure the non-refundable part, and buy within 14 to 21 days of your first payment if you want a pre-existing condition waiver or CFAR.' },
            { title: 'Three or more trips a year? Price an annual plan', text: 'Squaremouth found annual plans the best value from three trips a year, averaging $433. They suit medical cover more than expensive trips you’d need to cancel.' },
            { title: 'Look for a 24-hour help line', text: 'Both the State Department and the CDC say to check for one before you buy.' },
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
            { q: 'How much does travel insurance cost?', a: 'A comprehensive plan typically costs 4% to 10% of your prepaid, non-refundable trip cost, about 6% on average. Medical-only plans average about $5 a day. Squaremouth’s 2026 average across all plans was $314 for a 15-day trip.' },
            { q: 'Does Medicare cover me abroad?', a: 'Almost never. Medicare usually doesn’t pay for care outside the US, with narrow exceptions (a closer foreign hospital in an emergency in the US, travel through Canada to Alaska, cruise ships within six hours of a US port). Some Medigap policies cover emergency care abroad.' },
            { q: 'Is cancel for any reason worth it?', a: 'For big prepaid trips you might call off for a reason a normal policy won’t cover. It costs about 40% to 50% more and pays back 50% to 75%, and you must buy it within 14 to 21 days of your first payment.' },
            { q: 'What does travel insurance not cover?', a: 'Common exclusions are pre-existing conditions (unless waived), pandemics, unrest where you’re going, pregnancy and childbirth, and risky sports like bungee jumping or backcountry skiing.' },
            { q: 'Do I need evacuation insurance?', a: 'For remote trips or places where care may not meet US standards, yes: the CDC says an evacuation could otherwise cost more than $100,000.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/travel-insurance-cost', icon: 'shield', title: 'Travel insurance cost estimator', note: 'The estimator on its own page.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance, step by step', note: 'When to buy and how to claim.' },
    { href: '/how-to/travel-insurance-providers', icon: 'search', title: 'Travel insurance companies compared', note: 'Who sells which kind of plan.' },
    { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Trip cover from your card', note: 'What your card already pays for.' },
  ],
  sources: [
    { label: 'NAIC: travel insurance (Apr 2026)', url: 'https://content.naic.org/insurance-topics/travel-insurance' },
    { label: 'Medicare: travel outside the US', url: 'https://www.medicare.gov/coverage/travel-outside-the-u.s.' },
    { label: 'State Department: insurance for travel abroad', url: 'https://travel.state.gov/en/international-travel/planning/guidance/insurance.html' },
    { label: 'CDC: travel insurance', url: 'https://wwwnc.cdc.gov/travel/page/insurance' },
    { label: 'Squaremouth: how much travel insurance costs (Dec 2026)', url: 'https://www.squaremouth.com/travel-advice/how-much-should-you-pay-for-travel-insurance' },
    { label: 'InsureMyTrip: cancel for any reason (Jun 2026)', url: 'https://www.insuremytrip.com/learn/coverages/cancel-for-any-reason.html' },
    { label: 'Squaremouth: pre-existing condition waiver (Nov 2026)', url: 'https://www.squaremouth.com/travel-advice/what-is-a-pre-existing-conditions-exclusion-waiver' },
    { label: 'Squaremouth: annual travel insurance (Dec 2026)', url: 'https://www.squaremouth.com/plans/annual' },
  ],
};


const insuranceProviders: TravelHowto = {
  id: 'travel-insurance-providers',
  group: 'services',
  title: 'Travel insurance companies compared: who sells which kind of plan',
  blurb: 'Big trip insurers (Allianz, Travel Guard, Travelex, IMG), medical-only plans (Blue Cross Blue Shield Global Solutions, IMG Patriot), adventure cover (World Nomads), nomad subscriptions (SafetyWing, Genki), evacuation memberships (Medjet, Global Rescue) and comparison sites, with what each one’s own site says it covers.',
  cover: { file: 'Russell_square_ambulances.jpg', path: 'b/b3', credit: 'Francis Tyers, CC BY-SA' },
  keywords: ['allianz', 'travel guard', 'travelex', 'world nomads', 'safetywing', 'geoblue', 'blue cross global solutions', 'img', 'patriot travel insurance', 'squaremouth', 'insuremytrip', 'medjet', 'global rescue', 'genki', 'which travel insurance', 'best travel insurance', 'travel insurance company', 'travel insurance companies', 'compare travel insurance', 'nomad insurance', 'digital nomad insurance', 'adventure travel insurance', 'evacuation membership'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: INSURANCE_READ,
  glance: [
    { icon: 'search', label: 'See many at once', value: 'Squaremouth, InsureMyTrip' },
    { icon: 'shield', label: 'Medical only', value: 'BCBS Global Solutions, IMG Patriot' },
    { icon: 'refresh', label: 'Long trips', value: 'SafetyWing from $62.72 / 4 weeks' },
    { icon: 'plane', label: 'Flown home', value: 'Medjet from $99' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'There are three ways to buy. A **comparison site** (Squaremouth lists over 100 plans from 20 insurers) shows many policies side by side at the same price as buying direct. A **big trip insurer** (Allianz, Travel Guard, Travelex, IMG) sells comprehensive plans with cancellation, medical and bags, in tiers. And **specialists** cover one need well: medical-only plans, subscriptions for long trips, adventure sports, or a membership that flies you home.' },
        { kind: 'p', text: 'Which is best depends on what you’re protecting. For an expensive prepaid trip, compare comprehensive plans. For a cheap or refundable trip abroad, a medical-only plan costs a fraction (about $5 a day on average). For months on the road, a monthly subscription. For remote places, add evacuation.' },
      ],
    },
    {
      heading: 'Who sells what',
      blocks: [
        {
          kind: 'table',
          head: ['Company', 'Kind', 'What stands out'],
          rows: [
            ['**Allianz**', 'Trip plans, annual, rental car', 'Single-trip plans from $27; underwritten by BCS or Jefferson Insurance depending on your state'],
            ['**Travel Guard**', 'Trip plans: Essential, Preferred, Deluxe; annual', 'Buy up to 24 hours before you leave; 15-day refund window; says cost is typically 5–7% of the trip'],
            ['**Travelex**', 'Trip plans: Essential, Advantage, Ultimate', 'One child 17 or under included per adult; CFAR and pre-existing waiver on Ultimate'],
            ['**IMG**', 'iTravelInsured trip plans; Patriot medical plans', 'Trip plans and medical-only plans from one company; 35 years in business'],
            ['**BCBS Global Solutions** (was GeoBlue)', 'Medical: single trip and multi-trip', 'Single trip up to 182 days with $1,000,000 cover; multi-trip covers each trip’s first 70 days'],
            ['**World Nomads**', 'Trip plans: Standard, Explorer', '250+ activities on Standard, 300+ on Explorer'],
            ['**SafetyWing**', 'Monthly medical subscription', '$62.72 every 4 weeks (ages 10–39), US extra; stop paying to cancel'],
            ['**Genki**', 'Monthly medical for nomads and expats', 'Any licensed doctor or hospital, sports included; sign up from abroad'],
            ['**Medjet**', 'Air medical transport membership', 'Flies you to a hospital of your choice at home if you’re in hospital 150+ miles away; from $99'],
            ['**Global Rescue**', 'Rescue and evacuation membership', 'Field rescue and evacuation included; not insurance; from $139'],
          ],
          note: 'From each company’s own site, December 2026. Prices are starting prices; yours depend on age, trip and cover. We don’t take payment for listings here.',
        },
      ],
    },
    {
      heading: 'How plan tiers differ: Travelex as an example',
      blocks: [
        {
          kind: 'table',
          head: ['Cover', 'Essential', 'Advantage', 'Ultimate'],
          rows: [
            ['Medical', '$25,000', '$50,000', '$250,000'],
            ['Trip cancellation', '$10,000', '$10,000', '$50,000'],
            ['Trip interruption', '$10,000', '$12,500', '$75,000'],
            ['Travel delay', '$600', '$1,000', '$2,000'],
            ['Baggage', '$750', '$1,000', '$2,000'],
          ],
          note: 'Travelex’s own plan limits, December 2026. Pre-existing condition waiver and cancel for any reason are on Ultimate only (buy within 21 days of your first trip payment for the waiver).',
        },
        { kind: 'tip', title: 'Look past the name', text: 'Two plans both called “comprehensive” can have medical limits ten times apart. Compare the numbers for medical, evacuation and cancellation, not the tier name.' },
      ],
    },
    {
      heading: 'Long trips and remote work',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'refresh', title: 'SafetyWing Essential', tag: '$62.72 / 4 weeks', text: 'Medical up to $250,000 and evacuation up to $100,000 (lifetime), ages 10–39. No trip cancellation; US cover costs extra. Works like a subscription.' },
            { icon: 'shield', title: 'SafetyWing Complete', tag: '$177.50 / month', text: 'Medical up to $1,500,000 and a small cancellation benefit, on a 12-month commitment (ages 18–39).' },
            { icon: 'globe', title: 'Genki', tag: 'Monthly', text: 'Treatment at any licensed doctor or hospital worldwide, sports included, from one month to open-ended. You can sign up once you’re already abroad.' },
            { icon: 'calendar', title: 'Annual multi-trip plans', tag: 'About $433 a year', text: 'Squaremouth’s average. Best from three trips a year; each trip is usually capped at 30–70 days.' },
          ],
        },
      ],
    },
    {
      heading: 'Evacuation memberships',
      blocks: [
        { kind: 'p', text: 'Travel medical plans often include evacuation to a better-equipped hospital nearby (SafetyWing’s does, up to $100,000). **Medjet** and **Global Rescue** go further: they’re memberships, not insurance. Medjet arranges and pays for air medical transport to a hospital you choose in your home country if you’re in hospital more than 150 miles from home, at home or abroad. Global Rescue includes field rescue from where you are, with no deductibles or claim forms.' },
        {
          kind: 'compare',
          good: { title: 'Travel medical plan', items: ['Pays doctors and hospital bills', 'Often evacuation to a better-equipped hospital nearby', 'Priced per trip or per day'] },
          poor: { title: 'Evacuation membership', items: ['Doesn’t pay hospital bills', 'Gets you home, or out of the field', 'Priced per year or per trip, from $99 (Medjet) or $139 (Global Rescue)'] },
        },
        { kind: 'tip', title: 'Use both for remote trips', text: 'The CDC says an evacuation from a remote area can cost more than $100,000. A medical plan pays the hospital; a membership gets you home.' },
      ],
    },
    {
      heading: 'Comparison sites',
      blocks: [
        {
          kind: 'table',
          head: ['Site', 'What it lists', 'Worth knowing'],
          rows: [
            ['**Squaremouth**', '100+ plans from 20 insurers, incl. 8 annual and 5 cruise plans', 'Same price as buying direct; claims help from its Zero Complaints team; filters for 400+ activities'],
            ['**InsureMyTrip**', 'Plans from insurers incl. IMG, Travel Insured, WorldTrips, Berkshire Hathaway, AXA, Travelex', '25+ years; licensed agents in all 50 states'],
          ],
          note: 'From each site’s home page, December 2026.',
        },
      ],
    },
    {
      heading: 'Comparing like for like',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'The **medical limit** and the **evacuation limit**, and whether medical pays first or after your own health plan.',
            'A **pre-existing condition waiver**, and the deadline to buy for it (usually 14–21 days after your first trip payment).',
            'The **activities** you’ll do: surfing, skiing and diving are often excluded unless listed.',
            '**Cancel for any reason**, if you want it (not offered on annual plans).',
            'A **24-hour help line**: the State Department and CDC both say to check.',
            'Whether it’s **insurance or a service**: cancellation fee waivers and assistance services aren’t regulated as insurance.',
          ],
        },
        { kind: 'widget', id: 'insurance-cost' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which travel insurance company is best?', a: 'It depends on what you need covered. For expensive prepaid trips, compare comprehensive plans (Allianz, Travel Guard, Travelex, IMG and others) on a comparison site. For medical cover only, look at plans like BCBS Global Solutions or IMG Patriot. For long trips, a subscription like SafetyWing or Genki.' },
            { q: 'Is it cheaper to buy from a comparison site?', a: 'Squaremouth says its prices are the same as buying direct from the insurer; the benefit is seeing many plans at once.' },
            { q: 'What’s the difference between Medjet and travel insurance?', a: 'Medjet is a membership, not insurance. It flies you to a hospital of your choice at home if you’re in hospital 150+ miles from home, but doesn’t pay hospital bills. Travel medical insurance pays the bills.' },
            { q: 'Does SafetyWing cover the US?', a: 'Only as an extra on the Essential plan. The base price ($62.72 every 4 weeks for ages 10–39) covers travel outside the US.' },
            { q: 'Can I buy travel insurance after I’ve left?', a: 'Some plans allow it: Genki lets you sign up from abroad. Others don’t: BCBS Global Solutions single-trip plans must be bought before you leave the US.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/travel-insurance-cost', icon: 'shield', title: 'Travel insurance cost estimator', note: 'What each kind of plan costs for your trip.' },
    { href: '/how-to/travel-insurance-types', icon: 'shield', title: 'Types of travel insurance', note: 'What each kind covers.' },
    { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Trip cover from your card', note: 'What your card already pays for.' },
    { href: '/how-to/medication-abroad', icon: 'clip', title: 'Medication abroad', note: 'What to bring and declare.' },
  ],
  sources: [
    { label: 'Allianz Travel Insurance', url: 'https://www.allianztravelinsurance.com/' },
    { label: 'Travel Guard', url: 'https://www.travelguard.com/' },
    { label: 'Travelex Insurance', url: 'https://www.travelexinsurance.com/' },
    { label: 'IMG', url: 'https://www.imglobal.com/' },
    { label: 'Blue Cross Blue Shield Global Solutions', url: 'https://bcbsglobalsolutions.com/individuals-and-families/' },
    { label: 'World Nomads (US)', url: 'https://www.worldnomads.com/usa/travel-insurance' },
    { label: 'SafetyWing Nomad Insurance', url: 'https://safetywing.com/nomad-insurance' },
    { label: 'Genki', url: 'https://genki.world/' },
    { label: 'Medjet', url: 'https://www.medjetassist.com/' },
    { label: 'Global Rescue', url: 'https://www.globalrescue.com/' },
    { label: 'Squaremouth', url: 'https://www.squaremouth.com/' },
    { label: 'InsureMyTrip', url: 'https://www.insuremytrip.com/' },
    { label: 'Squaremouth: annual travel insurance (Dec 2026)', url: 'https://www.squaremouth.com/plans/annual' },
    { label: 'CDC: travel insurance', url: 'https://wwwnc.cdc.gov/travel/page/insurance' },
  ],
};


const airlineStatus: TravelHowto = {
  id: 'airline-status-compared',
  group: 'compare',
  title: 'Airline elite status compared: Delta, United, American, Alaska and Southwest',
  blurb: 'What it takes to earn status on each big US airline in 2027, and what every tier gets you: free bags, upgrades, alliance status and lounges, with a checker to see where your year’s flying gets you.',
  cover: { file: 'Mobile_boarding_pass_KLM.JPG', path: '5/5f', credit: 'Mtcv, CC BY-SA' },
  keywords: ['elite status', 'airline status', 'medallion', 'silver medallion', 'diamond medallion', 'premier silver', 'premier gold', 'premier 1k', 'aadvantage gold', 'aadvantage platinum pro', 'executive platinum', 'atmos status', 'atmos titanium', 'southwest silver', 'southwest platinum', 'a-list', 'status perks', 'upgrades', 'is status worth it', 'oneworld emerald', 'star alliance gold', 'skyteam elite plus', 'how to get airline status', 'mqd', 'pqp', 'loyalty points', 'easiest airline status'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: STATUS_READ,
  glance: [
    { icon: 'luggage', label: 'Entry tier', value: '1 free bag on all five' },
    { icon: 'up', label: 'Delta entry', value: '$5,000 MQDs' },
    { icon: 'up', label: 'United entry', value: '6,000 PQPs' },
    { icon: 'wallet', label: 'Earned by', value: 'Spend, not miles flown' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'The big US airlines now give status mostly for **what you spend**, not how far you fly. Delta’s first tier needs **$5,000 MQDs** (about $5,000 of Delta tickets, or less with a Delta Amex card), United’s **6,000 PQPs** with at least four United flights, American’s **40,000 Loyalty Points** (miles earned from flying, cards and partners all count), Alaska’s **20,000 status points**, and Southwest’s new Silver **35,000 tier points or 25 flights**.' },
        { kind: 'p', text: 'Every entry tier gets you **one free checked bag** and better seats or upgrades. The middle tiers add a second bag and the alliance status that opens partner lounges on international trips. The top tiers add a third bag and the first pick of upgrades.' },
        { kind: 'p', text: 'Big changes land in 2027: United goes to PQPs only and raises 1K to 32,000; American raises Platinum, Platinum Pro and Executive Platinum from March 1 and adds a Silverbird tier; and Southwest swaps A-List for Silver, Gold and Platinum, with the Companion Pass tied to Platinum.' },
      ],
    },
    {
      heading: 'Where does your year get you?',
      blocks: [{ kind: 'widget', id: 'status' }],
    },
    {
      heading: 'What it takes, tier by tier',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Entry', 'Second', 'Third', 'Top'],
          rows: STATUS_PROGRAMS.map((p) => [link(p.code, p.airline), ...[0, 1, 2, 3].map((i) => (p.tiers[i] ? `${p.tiers[i].name}: ${p.tiers[i].needs}` : '–'))]),
          note: 'For status earned in 2026 for 2027, or the 2027 rules where they change. American’s figures apply from March 1, 2027. Southwest has three tiers.',
        },
      ],
    },
    {
      heading: 'Free checked bags',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free bags by tier'],
          rows: STATUS_PROGRAMS.map((p) => [link(p.code, p.airline), p.tiers.map((t) => `${t.name.replace(/ Medallion$/, '').replace(/^Premier /, '')} ${t.bags}`).join(' · ')]),
          note: 'Domestic flights in economy. Delta adds one more free bag on international flights at every tier. Alaska’s free bags cover companions on the same booking too.',
        },
        { kind: 'tip', title: 'Or just get the card', text: 'A co-brand card gets a free first bag without status, often for the whole booking: see [travel card perks compared](/how-to/travel-card-perks).' },
      ],
    },
    {
      heading: 'Upgrades, alliances and lounges',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Upgrades'],
          rows: [
            [link('DL', 'Delta'), 'Unlimited at every tier, clearing 24 hours out for Silver up to 120 hours for Platinum and Diamond'],
            [link('UA', 'United'), 'From the day you fly (Silver) to 96 hours out (1K); Platinum and 1K also get PlusPoints'],
            [link('AA', 'American'), 'From 24 hours out (Gold) to 100 hours out (Executive Platinum)'],
            [link('AS', 'Alaska'), 'First class at booking on more fares at each tier; Titanium adds global flights'],
            [link('WN', 'Southwest'), 'No upgrades: better seats at booking (Extra Legroom from Gold)'],
          ],
          note: 'Delta, United and American upgrades are for flights within North America and clear in order of status.',
        },
        {
          kind: 'table',
          head: ['Airline', 'Alliance status by tier', 'Partner lounges from'],
          rows: STATUS_PROGRAMS.map((p) => {
            const lounge = p.tiers.find((t) => t.lounges !== 'None');
            return [link(p.code, p.airline), p.tiers.map((t) => t.alliance).join(' · '), lounge ? lounge.name : 'None'];
          }),
          note: 'Alliance lounges are for international trips on a partner airline. Southwest isn’t in an alliance.',
        },
      ],
    },
    {
      heading: 'Which tier is the sweet spot?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'The middle tier', tag: 'Best value', text: 'Delta Gold, United Gold, American Platinum and Alaska Gold all bring the alliance status that opens partner lounges on international trips, plus a second free bag.' },
            { icon: 'luggage', title: 'The entry tier', tag: 'Often not worth chasing', text: 'One free bag and some upgrades. A co-brand card gets you the bag (often for everyone on the booking) for less than the extra spend.' },
            { icon: 'up', title: 'The top tier', tag: 'For road warriors', text: 'Upgrades cleared days ahead, Choice Benefits on Delta, PlusPoints on United and the first pick everywhere. Delta Diamond needs $28,000 MQDs.' },
          ],
        },
        {
          kind: 'compare',
          good: { title: 'Worth chasing if', items: ['You fly one airline from your home airport anyway', 'You’ll reach the middle tier and fly abroad', 'A co-brand card already gets you part of the way'] },
          poor: { title: 'Skip it if', items: ['You fly a few times a year', 'You’d pay more for flights just to stay loyal', 'A card with free bags and lounges does the job'] },
        },
        { kind: 'tip', title: 'Status match', text: 'Some airlines will match status from a rival for a trial period. See [status matches](/rewards/learn/status-match).' },
      ],
    },
    {
      heading: 'Notes airline by airline',
      blocks: [
        {
          kind: 'cards',
          items: STATUS_PROGRAMS.map((p) => ({ icon: 'plane' as const, title: p.airline, tag: p.year, text: `${p.earn} ${p.note}` })),
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which airline status is easiest to get?', a: 'In spend terms, Delta Silver ($5,000 MQDs) and United Premier Silver (6,000 PQPs) both need roughly $5,000–6,000 of tickets, and Delta’s Platinum and Reserve Amex cards add $2,500 MQDs a year. Southwest Silver can also come from 25 one-way flights.' },
            { q: 'Can I earn status with a credit card?', a: 'On every one of these, partly. Delta Platinum and Reserve Amex cards give a $2,500 MQD head start plus MQDs from spending; United cards earn PQPs; American counts Loyalty Points from AAdvantage card spending; Alaska’s Atmos cards add status points; and Southwest cards earn 1 tier point per $1 from 2027.' },
            { q: 'Does status get me into lounges?', a: 'Mostly not into the airline’s own clubs on domestic trips (Delta Diamonds can pick a Sky Club membership as a Choice Benefit). The middle tiers bring alliance status (SkyTeam Elite Plus, Star Alliance Gold, oneworld Sapphire) that opens partner lounges on international trips.' },
            { q: 'What changes in 2027?', a: 'United status becomes PQP-only and 1K rises to 32,000 PQPs. American’s Platinum, Platinum Pro and Executive Platinum need 80,000, 140,000 and 225,000 Loyalty Points from March 1, 2027, and Silverbird starts May 4. Southwest replaces A-List with Silver, Gold and Platinum, and the unlimited Companion Pass comes with Platinum.' },
            { q: 'How many free bags does status get me?', a: 'One at the entry tier, two at the second and three at the third and top tiers, on all five airlines.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/rewards/tools/status', icon: 'up', title: 'Status tracker', note: 'Track your own progress.' },
    { href: '/rewards/airlines', icon: 'plane', title: 'Airline rewards programs', note: 'Every program, earning and using.' },
    { href: '/how-to/travel-card-perks', icon: 'wallet', title: 'Travel card perks', note: 'Free bags and lounges without status.' },
  ],
  sources: [
    { label: 'Delta: how to qualify for Medallion status', url: 'https://www.delta.com/us/en/skymiles/medallion-program/how-to-qualify' },
    { label: 'Delta: Medallion benefits', url: 'https://www.delta.com/us/en/skymiles/medallion-program/medallion-benefits' },
    { label: 'Delta: Medallion baggage allowance', url: 'https://www.delta.com/us/en/baggage/checked-baggage/medallion-baggage-allowance' },
    { label: 'Southwest: status tiers explained', url: 'https://www.southwest.com/rapid-rewards/guides/status-tiers-explained/' },
    { label: 'The Points Guy: United Premier shake-up (Oct 2026)', url: 'https://thepointsguy.com/news/united-airlines-premier-elite-status-shakeup/' },
    { label: 'NerdWallet: United Premier status guide (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/guide-to-united-airlines-premier-elite-status' },
    { label: 'NerdWallet: American Airlines elite status guide (Dec 2026)', url: 'https://www.nerdwallet.com/travel/learn/guide-to-american-airlines-elite-status' },
    { label: 'NerdWallet: Atmos Rewards status (Nov 2026)', url: 'https://www.nerdwallet.com/travel/learn/atmos-rewards-elite-status-benefits' },
    { label: 'NerdWallet: Southwest 2027 changes (Oct 2026)', url: 'https://nerdwallet.com/travel/news/southwest-rapid-rewards-2027-changes' },
  ],
};


const budgetAirlines: TravelHowto = {
  id: 'budget-airlines-europe-asia',
  group: 'services',
  title: 'Budget airlines in Europe and Asia: free bags, fees and far-out airports',
  blurb: 'Ryanair, easyJet, Wizz Air, Volotea, Vueling and Eurowings in Europe, and AirAsia, Scoot, Jetstar, IndiGo, Cebu Pacific and more in Asia: what the free bag is, what a bigger one costs, the fees that catch people out, and a check to see if your bag flies free.',
  cover: { file: 'Ryanair_B737-800_Cabin.jpg', path: '2/2f', credit: 'Ruthann, CC BY' },
  keywords: ['ryanair', 'easyjet', 'wizz', 'wizz air', 'vueling', 'transavia', 'volotea', 'eurowings', 'airasia', 'air asia', 'scoot', 'jetstar', 'cebu pacific', 'vietjet', 'indigo', 'peach', 'hk express', 'budget airline', 'budget airlines', 'low cost airline', 'low-cost airline', 'cheap flights in europe', 'cheap flights in asia', 'ryanair bag size', 'easyjet bag size', 'wizz air bag size', 'under seat bag size', 'beauvais', 'girona', 'bergamo', 'eu hand luggage rule'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: BUDGET_BAGS_READ,
  glance: [
    { icon: 'luggage', label: 'Free in Europe', value: 'Under-seat bag only' },
    { icon: 'luggage', label: 'Most generous', value: 'easyJet 45 × 36 × 20 cm' },
    { icon: 'tag', label: 'Biggest trap', value: 'Paying for bags at the airport' },
    { icon: 'pin', label: 'Watch for', value: 'Airports 45–75 km out' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'On Europe’s low-cost airlines the cheapest fare includes **one small bag that fits under the seat**, usually **40 × 30 × 20 cm**. easyJet’s is the biggest at 45 × 36 × 20 cm. A wheelie cabin bag for the overhead bin costs extra, usually by buying Priority or a bundle, and it costs most at the airport (easyJet charges £60 there).' },
        { kind: 'p', text: 'In Asia, budget airlines like AirAsia, IndiGo and HK Express usually include a **carry-on of about 7 kg**, often with a small personal item too, and some weigh it strictly. The other catch is the airport: Paris Beauvais is 69 km from Paris and Barcelona Girona 74 km from Barcelona, so add the coach to the fare.' },
        { kind: 'p', text: 'Change is coming: the EU plans to make an under-seat bag and a cabin bag part of every standard ticket, from **October 2027 at the earliest**.' },
      ],
    },
    {
      heading: 'Will your bag fly free?',
      blocks: [{ kind: 'widget', id: 'budget-bag' }],
    },
    {
      heading: 'Europe: the free bag and the paid one',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Free bag (cm)', 'Weight', 'Bigger cabin bag'],
          rows: BUDGET_BAGS.map((a) => [`**${a.name}**`, a.free.join(' × '), a.kg, a.cabin]),
          note: 'Wizz Air and easyJet from their own baggage pages; Ryanair from the Irish Times (January 2026); Volotea, Vueling and Eurowings from The Flight Club (February 2026). Measure the bag packed: airlines check sizes at the gate.',
        },
        {
          kind: 'bars',
          suffix: ' L',
          items: BUDGET_BAGS.map((a) => ({ label: a.name, value: litresCm(a.free) })),
          note: 'How much the biggest free under-seat bag holds, worked out from each airline’s maximum size.',
        },
        { kind: 'note', title: 'The EU rule on hand luggage', text: `${EU_BAG_RULE} Airlines can set the cabin bag size, and Ryanair says it will allow the extra bag on all its flights. easyJet and Wizz Air hadn’t decided (Which?, September 2026).` },
      ],
    },
    {
      heading: 'The airport may not be the city',
      blocks: [
        {
          kind: 'table',
          head: ['Airport', 'From the city', 'Getting in'],
          rows: FAR_AIRPORTS.map((a) => [`**${a.airport}**`, `${a.km} km from ${a.city}`, a.coach]),
          note: 'From Wikipedia. All three are big Ryanair and Wizz Air bases.',
        },
        { kind: 'tip', title: 'Price the whole trip', text: 'Add the coach fare and time to each leg before you pick the cheaper flight. A flight into the main airport can cost less door to door.' },
      ],
    },
    {
      heading: 'Asia: who flies where',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Based in', 'Free carry-on', 'Checked bag from'],
          rows: [
            ['**AirAsia**', 'Malaysia, flying across Asia', 'Carry-on + personal item, 7 kg, strictly weighed', '$24 (20 kg)'],
            ['**IndiGo**', 'India, adding Southeast Asia', 'Carry-on + personal item, 7 kg', 'First bag included'],
            ['**HK Express**', 'Hong Kong', 'Carry-on up to 7 kg', '$30 (20 kg)'],
            ['**Spring Airlines**', 'China', 'One carry-on up to 7 kg', '$72 (20 kg)'],
            ['**flydubai**', 'Dubai', 'Carry-on up to 7 kg + personal item', '$30'],
            ['**Air Arabia**', 'Sharjah, UAE', 'Carry-on up to 10 kg + personal item', '$10'],
            ['**Jetstar**', 'Australia, Asia, Hawaii', 'Carry-on + personal item', '$39 ahead, $61 at the airport (20 kg)'],
            ['**Scoot**', 'Singapore', 'Carry-on, strict on size', '$21'],
            ['**Cebu Pacific**', 'The Philippines', 'Carry-on', '$17 (20 kg)'],
            ['**Peach**', 'Japan (Osaka, Okinawa)', 'Carry-on + personal item', '$15 (20 kg)'],
          ],
          note: 'From Going’s Asia budget airline guide (March 2026). Prices are starting prices in US dollars and move with the route.',
        },
      ],
    },
    {
      heading: 'How to keep it cheap',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Add bags when you book', text: 'The airport price is the highest: Jetstar’s checked bag is $39 ahead and $61 at the airport, and easyJet’s large cabin bag £60 at the airport.' },
            { title: 'Pack to the free bag', text: 'A soft 40 × 30 × 20 cm bag works on all six European airlines above. Check yours with the tool above.' },
            { title: 'Weigh it in Asia', text: 'AirAsia is strict on its 7 kg limit, so weigh the bag at home.' },
            { title: 'Watch the extras', text: 'Seats, meals and other extras add up. Going found taxes and fees nearly double some Spring Airlines fares, and Cebu Pacific adds extras at booking that you need to untick.' },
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
            { q: 'What size bag is free on Ryanair?', a: 'One small bag up to 40 × 30 × 20 cm that fits under the seat. A 10 kg cabin bag comes with Priority, from €9.49.' },
            { q: 'Which European budget airline has the biggest free bag?', a: 'easyJet: 45 × 36 × 20 cm and up to 15 kg, about a third more space than the 40 × 30 × 20 cm bag on Ryanair, Wizz Air, Volotea and Vueling.' },
            { q: 'Is the EU making cabin bags free?', a: 'It plans to: an under-seat bag and a cabin bag included with standard tickets on EU airlines and flights from EU airports, from October 2027 at the earliest. The start date hasn’t been set.' },
            { q: 'How far is Beauvais from Paris?', a: '69 km. The coach to Porte Maillot takes about 75 minutes.' },
            { q: 'What is the carry-on limit on Asian budget airlines?', a: 'Usually about 7 kg for the carry-on (AirAsia, IndiGo, HK Express, Spring Airlines, flydubai), and several add a small personal item. Air Arabia allows 10 kg.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'US and budget airlines, one bag.' },
    { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes by airline', note: 'Every big US airline.' },
    { href: '/how-to/checked-bag-fees', icon: 'tag', title: 'Checked bag fees', note: 'What US airlines charge.' },
  ],
  sources: [
    { label: 'Wizz Air: baggage', url: 'https://wizzair.com/en-gb/information-and-services/travel-information/baggage' },
    { label: 'easyJet: cabin bags', url: 'https://www.easyjet.com/en/help/baggage/cabin-bags' },
    { label: 'Irish Times: Ryanair and Aer Lingus hand luggage (Jan 2026)', url: 'https://www.irishtimes.com/transport/2026/01/09/hand-luggage-rules-aer-lingus-ryanair' },
    { label: 'The Flight Club: free bag sizes on low-cost airlines (Feb 2026)', url: 'https://www.theflightclub.it/en/2026/02/free-baggage-low-cost-size/' },
    { label: 'Which?: hand luggage rules for 2027 (Sep 2026)', url: 'https://www.which.co.uk/news/article/hand-luggage-rules-asJod7l44izZ' },
    { label: 'Going: Asia budget airlines (Mar 2026)', url: 'https://www.going.com/guides/asia-budget-airlines' },
    { label: 'Wikipedia: Beauvais–Tillé Airport', url: 'https://en.wikipedia.org/wiki/Beauvais%E2%80%93Till%C3%A9_Airport' },
    { label: 'Wikipedia: Girona–Costa Brava Airport', url: 'https://en.wikipedia.org/wiki/Girona%E2%80%93Costa_Brava_Airport' },
    { label: 'Wikipedia: Milan Bergamo Airport', url: 'https://en.wikipedia.org/wiki/Orio_al_Serio_International_Airport' },
  ],
};

const luggageCompared: TravelHowto = {
  id: 'carry-on-luggage-compared',
  group: 'services',
  title: 'Carry-on luggage compared: sizes, weights and warranties',
  blurb: 'Four popular carry-ons from Monos, Away, Travelpro and Briggs & Riley measured against every big US airline’s limit, hard shell vs soft side, spinners vs two wheels, and what each brand’s warranty really covers when an airline breaks your bag.',
  cover: { file: 'All_our_luggage.jpg', path: 'e/e4', credit: 'Kathryn Greenhill, CC BY-SA' },
  keywords: ['luggage', 'suitcase', 'best carry on', 'best carry-on', 'best carry on luggage', 'carry on bag', 'carry-on suitcase', 'hard shell', 'hardside', 'hard sided', 'softside', 'soft sided', 'spinner', 'two wheel', 'away luggage', 'away carry on', 'monos', 'monos carry on', 'samsonite', 'travelpro', 'platinum elite', 'briggs and riley', 'briggs & riley', 'baseline', 'luggage warranty', 'lifetime warranty', 'airline damaged my bag', 'which suitcase', 'carry on that fits all airlines'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: LUGGAGE_READ,
  glance: [
    { icon: 'luggage', label: 'Size that fits every US airline', value: '22 × 14 × 9 in' },
    { icon: 'globe', label: 'Fits Europe too', value: '55 × 35 × 22 cm' },
    { icon: 'shield', label: 'Covers airline damage for life', value: 'Briggs & Riley' },
    { icon: 'check', label: 'Measure it yourself', value: 'Labels run big' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Buy a bag that measures **22 × 14 × 9 inches or less with the wheels and handles included**. That is the carry-on limit on American, Delta, United, Alaska and JetBlue, and the roomiest airlines (Southwest, Frontier, Sun Country) allow more. If you fly in Europe too, **55 × 35 × 22 cm** (21.7 × 13.8 × 8.7 in) also meets the 55 × 40 × 23 cm limit of Lufthansa and Air Canada.' },
        { kind: 'p', text: 'Then pick by how you travel. A hard shell protects what’s inside and wipes clean; a soft bag gives a little, often expands and usually has outside pockets. Four spinner wheels glide on airport floors; two bigger wheels cope better with kerbs and cobbles. And if you check bags often, the warranty matters more than the brand: only some cover damage done by an airline.' },
      ],
    },
    {
      heading: 'Will it fit? Four popular carry-ons against the rules',
      blocks: [
        {
          kind: 'table',
          head: ['Bag', 'Size (in)', 'Weight', 'Holds', 'Price', 'Carry-on on'],
          rows: CARRY_ON_BAGS.map((b) => {
            const ok = usAirlinesFor(b.inches);
            return [
              `[${b.brand} ${b.name}](${b.url})`,
              `${b.inches.join(' × ')}${b.expanded ? ` (${b.expanded} deep expanded)` : ''}`,
              `${b.lb} lb`,
              `${b.litres} L`,
              `$${b.price}`,
              ok.length === CARRY_ON_LIMITS.length ? 'Every US airline we track' : ok.length ? ok.join(', ') : 'None of the big US airlines',
            ];
          }),
          note: 'Sizes, weights and list prices from each brand’s own page, read December 18, 2026. Monos, Away and Travelpro say their sizes include wheels and handles; Briggs & Riley doesn’t say. “Carry-on on” compares the listed size with each airline’s limit in our carry-on size table; an expanded bag can go over.',
        },
        { kind: 'p', text: 'Two things stand out. Away’s Carry-On is listed at 22 × 14.4 × 9.1 in, a fraction over the 22 × 14 × 9 in limit on paper, and Travelpro’s “21-inch” Platinum Elite measures 23.5 in tall with its wheels, so it only meets the larger limits at Southwest, Frontier and Sun Country. A gate agent with a sizer can check, and a bag too big for the cabin has to go in the hold.' },
        { kind: 'warn', title: 'Labels aren’t measurements', text: 'In a Consumer Reports test, 9 of 11 carry-ons were bigger than their makers said. “Nothing is official,” it found: measure the bag yourself, packed, wheels and handles included.' },
        { kind: 'widget', id: 'carry-on' },
      ],
    },
    {
      heading: 'The weight you have left',
      blocks: [
        { kind: 'p', text: 'US airlines mostly don’t weigh carry-ons, but many abroad do, and the empty bag counts. Lufthansa allows 8 kg in economy, Wizz Air and Volotea 10 kg, and Asian budget airlines like AirAsia about 7 kg.' },
        {
          kind: 'bars',
          suffix: ' kg',
          legend: ['Empty bag', 'Left for your things'],
          items: CARRY_ON_BAGS.map((b) => ({ label: `${b.brand}`, value: kgFromLb(b.lb), second: Math.round((8 - kgFromLb(b.lb)) * 10) / 10 })),
          note: 'Empty weight from each brand’s page, against Lufthansa’s 8 kg economy limit.',
        },
        { kind: 'tip', title: 'Light matters most on strict airlines', text: 'The Monos weighs about 1.6 kg less than the Briggs & Riley.' },
      ],
    },
    {
      heading: 'Hard shell or soft side?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'shield', title: 'Hard shell', tag: 'Protection', text: 'Protects fragile things better, wipes clean and keeps rain out better, and can’t be slit open with a blade. Polypropylene is the lightest plastic, polycarbonate the toughest.' },
            { icon: 'luggage', title: 'Soft side', tag: 'Flexibility', text: 'Gives a little in a sizer or bin, more often expands, usually has outside pockets for a laptop or liquids, and is usually lighter and cheaper.' },
          ],
        },
        { kind: 'p', text: 'Which? found in its lab tests that both kinds can be durable, so pick by use. Hard shells can scratch and, if handled roughly, dent or crack; polycarbonate resists knocks better than polypropylene, and aluminium is the toughest but heaviest and dearest. Soft bags protect fragile things less and are easier to overfill: an expanded soft carry-on is often too deep for the cabin.' },
      ],
    },
    {
      heading: 'Four wheels or two?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Spinner (four wheels)', tag: 'Airports', text: 'Turns 360° and is easiest to steer down aisles and across smooth airport floors. On a slope it can roll away, and the wheels stick out where they can snap off.' },
            { icon: 'pin', title: 'Upright (two wheels)', tag: 'Cobbles and kerbs', text: 'Only rolls forward and back, but its bigger, recessed wheels handle kerbs and rough streets better and are protected from knocks.' },
          ],
        },
      ],
    },
    {
      heading: 'Warranties: who pays when an airline breaks it',
      blocks: [
        {
          kind: 'table',
          head: ['Brand', 'How long', 'Airline damage', 'Not covered', 'Shipping'],
          rows: WARRANTIES.map((w) => [`[${w.brand}](${w.url})`, w.length, w.airline, w.excludes, w.shipping]),
          note: 'From each brand’s own warranty page, read December 18, 2026; Samsonite’s from Luggage Pros, a Samsonite dealer. Terms differ by collection and date of purchase: check the page for your bag.',
        },
        { kind: 'p', text: 'The difference that matters is the airline column. **Briggs & Riley** repairs any functional damage for the life of the bag, airline damage included. **Travelpro** covers defects for life and airline damage through its Trusted Companion Promise for a period set by the collection. **Away** fixes defects and rough-travel damage free for five years on bags bought from April 14, 2026, then charges a reasonable fee. **Monos** only covers airline damage if you buy a plan within 30 days, and **Samsonite** excludes it.' },
        { kind: 'tip', title: 'Claim from the airline too', text: 'If a bag is damaged on a flight, report it to the airline before you leave the airport. Briggs & Riley itself suggests filing with the carrier first. See our lost and damaged luggage guide for the steps.' },
      ],
    },
    {
      heading: 'What to check before you buy',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Measure it, packed, with wheels and handle: the size on the tag may not be the outside size.',
            'Zips: chain zips are stronger than coil zips, which Consumer Reports found can be pulled apart with a ballpoint pen.',
            'Wheels: they should roll smoothly and feel solid; on spinners, Consumer Reports suggests wheels held on with screws rather than rivets.',
            'Handle: little wobble, and it should slide in and out smoothly.',
            'Weight: if you fly airlines with a 7–10 kg limit, every kilogram of bag is a kilogram you can’t pack.',
            'Warranty: read whether airline damage is covered and who pays shipping.',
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
            { q: 'What size carry-on fits every airline?', a: '22 × 14 × 9 in, wheels and handles included, fits every big US airline. For Europe too, choose 55 × 35 × 22 cm (21.7 × 13.8 × 8.7 in), which also meets Lufthansa’s and Air Canada’s 55 × 40 × 23 cm. Budget airlines in Europe only include a small under-seat bag.' },
            { q: 'Is the Away Carry-On allowed on United and Delta?', a: 'Away lists it at 22 × 14.4 × 9.1 in with wheels, a fraction over the 22 × 14 × 9 in limit on paper. It fits the larger limits at Southwest, Frontier, Allegiant and Sun Country.' },
            { q: 'Is a hard or soft suitcase better for carry-on?', a: 'Hard shells protect fragile things and keep rain out better; soft bags give a little in a sizer, often have outside pockets and usually weigh less. Which? found both can be durable.' },
            { q: 'Which luggage warranty covers airline damage?', a: 'Briggs & Riley covers it for the life of the bag. Travelpro covers it for a time set by the collection, and Away for 5 years on bags bought from April 14, 2026. Monos only with a paid plan, and Samsonite excludes it.' },
            { q: 'Are spinner or two-wheel bags better?', a: 'Spinners are easiest on smooth airport floors and in aisles; two-wheel bags handle kerbs and cobbles better and their recessed wheels are less likely to snap off.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Type your bag’s size, see which airlines take it.' },
    TOOLS.carryOn,
    { href: '/how-to/budget-airlines-europe-asia', icon: 'luggage', title: 'Budget airlines in Europe and Asia', note: 'Free bag sizes and weight limits.' },
    TOOLS.lost,
  ],
  sources: [
    ...CARRY_ON_BAGS.map((b) => ({ label: `${b.brand}: ${b.name}`, url: b.url })),
    ...WARRANTIES.map((w) => ({ label: w.source, url: w.url })),
    { label: 'Which?: 5 things to look for when buying a suitcase (Jan 2026)', url: 'https://www.which.co.uk/reviews/suitcases/article/hard-vs-soft-sided-suitcase-plus-two-wheels-vs-four-wheels-a6lAb3O05UHa' },
    { label: 'Consumer Reports: how to buy luggage', url: 'https://www.consumerreports.org/luggage-stores/how-to-buy-luggage' },
    { label: 'Lufthansa: carry-on baggage', url: 'https://www.lufthansa.com/gb/en/carry-on-baggage' },
    { label: 'Air Canada: carry-on baggage', url: 'https://www.aircanada.com/ca/en/aco/home/plan/baggage/carry-on.html' },
  ],
};

const cheapestUs = CITY_AIRPORTS.filter((a) => a.region === 'us');
const worldCity = CITY_AIRPORTS.filter((a) => a.region !== 'us');

const airportToCity: TravelHowto = {
  id: 'airport-to-city',
  group: 'services',
  title: 'Airport to city: the fastest and cheapest ways in from 28 big airports',
  blurb: 'Train, bus or taxi from the 17 busiest US airports and 11 big airports abroad (Heathrow, Paris CDG, Schiphol, Rome, Barcelona, Narita, Haneda, Hong Kong, Changi, Sydney and Dubai), with times and fares, plus what changed in 2026.',
  cover: { file: 'The_Narita_Express_train_running_a_natural_woodland.JPG', path: '2/29', credit: 'Nanashinodenshaku, CC BY-SA' },
  keywords: ['airport to city', 'airport to downtown', 'get from the airport', 'get to the city', 'airport train', 'airport express', 'heathrow express', 'elizabeth line', 'narita express', 'skyliner', 'keikyu', 'monorail', 'airtrain', 'rer b', 'roissybus', 'cdg express', 'leonardo express', 'aerobus', 'bart', 'blue line', 'marta', 'how do i get from', 'taxi from airport', 'uber from airport', 'jfk to manhattan', 'heathrow to london', 'cdg to paris', 'narita to tokyo', 'haneda to tokyo'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: WORLD_WAYS_READ,
  glance: [
    { icon: 'train', label: 'Fastest into London', value: 'Heathrow Express, 15 min' },
    { icon: 'train', label: 'Paris CDG', value: 'RER B, €14' },
    { icon: 'bus', label: 'Gone in 2026', value: 'Paris RoissyBus' },
    { icon: 'tag', label: 'Free rides in', value: 'Boston, San Diego' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'At most big airports a train is the fastest way into the centre at rush hour and costs a fraction of a taxi. In the US, it’s quickest at Atlanta (MARTA, 20 minutes), Miami (15 minutes by Metrorail) and Boston (Blue Line, 15 minutes), and **two rides are free**: the Silver Line SL1 at Boston and the San Diego Flyer. Abroad, the express trains save the most time: Heathrow Express reaches Paddington in 15 minutes, and Hong Kong’s Airport Express reaches Central in 24.' },
        { kind: 'p', text: 'Taxis and rideshares win for groups with bags, late at night, and where transit is slow or missing: Las Vegas has only buses (30–60 minutes) and Orlando has no train into town. Two changes to know: Paris’s **RoissyBus stopped on March 1, 2026**, and the **CDG Express** non-stop train is due to start on March 28, 2027.' },
      ],
    },
    {
      heading: 'Find your airport',
      blocks: [{ kind: 'widget', id: 'airport-to-city' }],
    },
    {
      heading: 'The 17 busiest US airports',
      blocks: [
        {
          kind: 'table',
          head: ['Airport', 'Train or bus', 'Taxi or rideshare'],
          rows: cheapestUs.map((a) => {
            const transit = a.ways.find((w) => w.mode !== 'car' && !/Brightline|ferry/i.test(w.name));
            const car = a.ways.find((w) => w.mode === 'car');
            return [
              `[${a.name}](/airports/${a.code})`,
              transit ? `${transit.name}${transit.time ? `, ${transit.time}` : ''}${transit.cost ? `, ${transit.cost}` : ''}` : '—',
              car?.time ?? '—',
            ];
          }),
          note: 'From our airport guides, checked against each airport’s and transit agency’s own site on December 14, 2026. Times are typical, and rideshare prices change with demand.',
        },
        { kind: 'tip', title: 'Find the pick-up spot first', text: 'Some airports send taxis, Uber and Lyft to one lot: at Los Angeles it’s LAX-it, next to Terminal 1, with a free shuttle from every terminal. Each airport guide says where to go.' },
      ],
    },
    {
      heading: 'Big airports abroad',
      blocks: [
        {
          kind: 'table',
          head: ['Airport', 'Best way in', 'Time', 'Fare'],
          rows: worldCity.map((a) => {
            const w = a.ways.find((x) => x.time && x.cost) ?? a.ways.find((x) => x.time || x.cost) ?? a.ways[0];
            return [`[${a.name}](/airports/${a.code})`, w.name, w.time ?? '—', w.cost ?? '—'];
          }),
          note: 'Read December 18, 2026 on each train operator’s or airport’s own page where it loaded, otherwise Wikipedia; each airport in the checker above lists its own source. Adult one-way fares. Haneda’s times are the airport’s own estimates.',
        },
        {
          kind: 'bars',
          suffix: ' min',
          items: [
            { label: 'Heathrow Express', value: 15, href: '/airports/LHR' },
            { label: 'Haneda Keikyu', value: 18, href: '/airports/HND' },
            { label: 'HK Airport Express', value: 24, href: '/airports/HKG' },
            { label: 'Elizabeth line', value: 27, href: '/airports/LHR' },
            { label: 'Leonardo Express', value: 32, href: '/airports/FCO' },
            { label: 'Paris RER B', value: 35, href: '/airports/CDG' },
            { label: 'Narita Skyliner', value: 41, href: '/airports/NRT' },
            { label: 'Heathrow Tube', value: 49, href: '/airports/LHR' },
          ],
          note: 'Minutes from the airport to the main city stop, the quickest trip each official page gives (Paris RER B takes 35–50).',
        },
      ],
    },
    {
      heading: 'London Heathrow: three trains, three prices',
      blocks: [
        {
          kind: 'table',
          head: ['Train', 'To', 'Time', 'Fare'],
          rows: [
            ['**Heathrow Express**', 'Paddington, non-stop', '15 min (21 from T5)', '£26 on the day, £10 booked 30+ days ahead'],
            ['**Elizabeth line**', 'Paddington, central London and east', '27 min', '£14.60 contactless'],
            ['**Piccadilly line (Tube)**', 'West End and King’s Cross', '49 min', '£5.90 contactless'],
          ],
          note: 'From Heathrow Express’s own comparison, read December 18, 2026.',
        },
        { kind: 'p', text: 'Heathrow Express only goes to Paddington, so it wins when Paddington is close to where you’re going or you book far ahead. The Elizabeth line runs straight through central London for little over half the price, and the Tube is cheapest if time doesn’t matter.' },
      ],
    },
    {
      heading: 'Paris CDG after the RoissyBus',
      blocks: [
        { kind: 'p', text: 'The RoissyBus from Opéra ran from 1992 until **March 1, 2026**; Île-de-France Mobilités ended it because traffic made journeys unpredictable and riders had fallen by almost 40% since 2023. The **RER B** train is now the main way in: it serves all terminals, runs every 6 to 15 minutes from about 4:50 a.m. to midnight, and costs **€14**. Four trains an hour run non-stop to Gare du Nord.' },
        { kind: 'p', text: 'The ride takes 35 to 50 minutes to Gare du Nord or Châtelet. Taxis charge fixed fares: €56 to the Right Bank and €65 to the Left Bank. Buses 350 (from Porte de la Chapelle, 60–80 minutes) and 351 (from Nation, 70–90 minutes) cost €2.05. From **March 28, 2027**, CDG Express is due to run non-stop to Gare de l’Est in 20 minutes every half hour, and Metro line 17 is planned to reach the airport by 2030.' },
      ],
    },
    {
      heading: 'Tokyo: Narita or Haneda?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'plane', title: 'Haneda', tag: 'Closer', text: 'About 18 minutes to Shinagawa, 30 to Tokyo Station and 45–50 to Shibuya or Shinjuku by Keikyu or Monorail, by the airport’s own estimates.' },
            { icon: 'train', title: 'Narita', tag: 'Further out', text: 'The Keisei Skyliner reaches Ueno in 41 minutes for ¥2,470; the JR Narita Express takes 55 minutes to an hour to Tokyo Station and runs on to Shinjuku, Shibuya and Yokohama.' },
          ],
        },
      ],
    },
    {
      heading: 'Tips that save money and time',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pay by tapping a card', text: 'London, Amsterdam and many US systems take a contactless bank card at the gate, so you don’t need a local ticket. At Schiphol, tap in at the check-in poles and remember to check out in Amsterdam.' },
            { title: 'Book express trains ahead', text: 'Heathrow Express drops from £26 to £10 when booked 30 or more days ahead.' },
            { title: 'Travel as a group', text: 'Rome’s Leonardo Express sells four tickets for €40 instead of €56, and one child aged 4–11 rides free with each adult.' },
            { title: 'Count the extras', text: 'Sydney’s airport stations add a station access fee of A$18.61 to the normal Opal fare, and JFK’s AirTrain costs about $8.50 on top of the subway or LIRR.' },
            { title: 'Use the official rank', text: 'Take taxis from the marked rank or the rideshare zone, not from anyone offering a ride inside the terminal.' },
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
            { q: 'What is the cheapest way from Heathrow to central London?', a: 'The Piccadilly line on the Tube: £5.90 with a contactless card, about 49 minutes. The Elizabeth line is £14.60 and 27 minutes.' },
            { q: 'Does the RoissyBus still run in Paris?', a: 'No. It stopped for good on March 1, 2026. Take the RER B (€14) or buses 350 and 351.' },
            { q: 'How much is the Leonardo Express from Fiumicino?', a: '€14 one way, 32 minutes non-stop to Roma Termini, every 15 minutes.' },
            { q: 'How do I get from JFK to Manhattan?', a: 'AirTrain to Jamaica, then the LIRR (45–50 minutes) or the subway (60–75 minutes, the cheapest way). A taxi has a $70 flat fare plus extras and takes 45–75 minutes.' },
            { q: 'Which US airports have a free ride into town?', a: 'Boston Logan (the Silver Line SL1) and San Diego (the San Diego Flyer shuttle to the Old Town Transit Center).' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/airport-to-city', icon: 'train', title: 'Airport to city', note: 'Every way in from 28 airports.' },
    { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Terminals, lounges, parking and more.' },
    { href: '/resources/tools/drive-time', icon: 'car', title: 'Drive time', note: 'How long the drive takes.' },
  ],
  sources: [
    ...worldCity.flatMap((a) => a.sources).filter((s, i, all) => all.findIndex((o) => o.url === s.url) === i),
  ],
};

const classicLoop = jrPassCheck({ 'tyo-kyo': 1, 'kyo-hij': 1, 'tyo-hij': 1 });
const railPasses: TravelHowto = {
  id: 'rail-passes',
  group: 'services',
  title: 'Rail passes vs single tickets: Japan Rail Pass, Swiss Travel Pass, Eurail and Amtrak',
  blurb: 'What each big rail pass costs now, what it covers and what it doesn’t, and the maths on whether it beats buying tickets one by one, with a Japan Rail Pass check for your own trip.',
  cover: { file: 'Mount_Ibuki_and_N700_Series_Shinkansen.jpg', path: '7/73', credit: 'kazu2011, CC BY-SA' },
  keywords: ['rail pass', 'jr pass', 'japan rail pass', 'is the jr pass worth it', 'jr pass price', 'eurail', 'eurail pass', 'eurail global pass', 'interrail', 'swiss travel pass', 'swiss pass', 'train pass', 'shinkansen', 'bullet train', 'nozomi', 'hikari', 'train in europe', 'train in japan', 'train in switzerland', 'amtrak pass', 'usa rail pass', 'seat reservation'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RAIL_READ,
  glance: [
    { icon: 'train', label: 'JR Pass, 7 days', value: '¥50,000 online, ¥53,000 via agents' },
    { icon: 'x', label: 'Tokyo–Kyoto–Hiroshima loop', value: `${yen(classicLoop.singles)} in single tickets` },
    { icon: 'tag', label: 'Swiss Travel Pass, 3 days', value: 'CHF 254' },
    { icon: 'calendar', label: 'Eurail extras', value: 'Seat reservations on fast trains' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: `A rail pass pays off when you ride a lot of long trips in a short time and want to change plans freely. For many trips it no longer does. The 7-day **Japan Rail Pass** costs ¥50,000 on the official website and ¥53,000 through travel agents since October 1, 2026, while the classic Tokyo, Kyoto, Hiroshima and back loop costs about ${yen(classicLoop.singles)} in reserved bullet train tickets. Add a second long trip, like Tokyo to Osaka and back, and the pass wins.` },
        { kind: 'p', text: 'The **Swiss Travel Pass** is the easiest to justify, because it also covers buses, boats, city transport in over 90 towns and more than 500 museums. **Eurail** suits long, flexible trips across Europe, but fast and night trains need paid seat reservations on top. Amtrak’s **USA Rail Pass** gives 10 rides in 30 days for $499, and sometimes goes on sale for much less.' },
      ],
    },
    {
      heading: 'Is the JR Pass worth it for your trip?',
      blocks: [{ kind: 'widget', id: 'jr-pass' }],
    },
    {
      heading: 'Japan Rail Pass prices',
      blocks: [
        {
          kind: 'table',
          head: ['Pass', 'Official site', 'Travel agent', 'Green car (site)'],
          rows: JR_PASS.map((p) => [`**${p.days} days**`, yen(p.online), yen(p.agent), yen(p.greenOnline)]),
          note: 'Adult prices in yen from japanrailpass.net, read December 18, 2026; children 6–11 pay half. Agent prices rose on October 1, 2026; the official site kept the old prices for a limited time, with no end date announced (JNTO, April 2026).',
        },
        {
          kind: 'table',
          head: ['Bullet train, one way', 'Reserved seat', 'Nozomi ticket for pass holders'],
          rows: JR_RIDES.map((r) => [r.label, yen(r.yen), r.nozomi ? yen(r.nozomi) : '—']),
          note: 'Reserved Nozomi fares in regular season from Tokyo Cheapo’s fare table, matching Ekitan’s 2026 route pages (Tokyo–Osaka about ¥14,700). Kyoto–Hiroshima is Ekitan’s lowest reserved fare (up to ¥11,740). Nozomi tickets for pass holders from japan-guide.com (October 2026).',
        },
        { kind: 'warn', title: 'The pass doesn’t cover the fastest trains', text: 'On the Tokaido, Sanyo and Kyushu shinkansen, Nozomi and Mizuho trains need a special ticket only pass holders can buy: ¥4,960 from Tokyo to Kyoto or Osaka, ¥6,500 to Hiroshima. Or ride the Hikari, which is included: Tokyo to Kyoto takes about 2 hours 30 minutes on a Hikari against 2 hours 10–20 on a Nozomi.' },
        {
          kind: 'bars',
          unit: '¥',
          items: [
            { label: 'Tokyo–Kyoto return', value: 14170 * 2 },
            { label: 'Tokyo–Kyoto–Hiroshima loop', value: classicLoop.singles },
            { label: '7-day pass (site)', value: 50000 },
            { label: '7-day pass (agent)', value: 53000 },
            { label: 'Loop + Osaka day trip', value: classicLoop.singles + 14720 * 2 },
          ],
          note: 'Single reserved tickets against the 7-day pass, in yen.',
        },
      ],
    },
    {
      heading: 'Swiss Travel Pass',
      blocks: [
        {
          kind: 'table',
          head: ['Days', '2nd class', '1st class', 'Flex, 2nd class'],
          rows: SWISS_PASS.map((p) => [`**${p.days}**`, `CHF ${p.second}`, `CHF ${p.first}`, `CHF ${p.flexSecond}`]),
          note: 'Adults 25 and over, from SBB, valid to December 31, 2026. Consecutive days, or Flex days used any time within a month. Under-25s pay 30% less with the Youth pass.',
        },
        { kind: 'p', text: 'The pass covers unlimited trains, buses and boats, public transport in more than 90 towns and cities, free entry to more than 500 museums, the Rigi, Stanserhorn and Stoos mountain trips, and up to 50% off many other mountain excursions. Children aged 6 to 15 travel free with a parent who holds a pass, using the free Swiss Family Card.' },
        { kind: 'tip', title: 'Pick consecutive days if you’re moving daily', text: 'The Flex pass costs CHF 20–40 more for the same number of days, so it only pays when you’ll stay put on some days.' },
      ],
    },
    {
      heading: 'Eurail Global Pass',
      blocks: [
        {
          kind: 'table',
          head: ['Pass', 'Price', 'Sale price'],
          rows: EURAIL_GLOBAL.map((p) => [`**${p.label}**`, `$${p.full}`, `$${p.sale}`]),
          note: 'Adult prices from eurail.com, read December 18, 2026, during a 15% sale. Youth passes are for ages 12–27 and senior passes for 60 and over.',
        },
        { kind: 'p', text: 'The Global Pass covers trains in 33 countries. Seat reservations aren’t included: most high-speed and night trains need one at extra cost, and popular trains fill up, so book them early. Most local and regional trains don’t need one.' },
      ],
    },
    {
      heading: 'Amtrak USA Rail Pass',
      blocks: [
        { kind: 'p', text: 'Ten one-way rides in coach within 30 days of your first trip, to about 500 destinations, for $499. Amtrak has run short sales, like $250 for passes bought January 14–20, 2026. You must use it within 120 days of buying, and confirm each ride with Amtrak’s RideReserve before you board. Amtrak stopped selling the California Rail Pass on August 26, 2026.' },
      ],
    },
    {
      heading: 'How to do the maths',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'List your long rides', text: 'Only count trips you’re sure of.' },
            { title: 'Price them one by one', text: 'Use the rail operator’s own site. In Japan, reserved bullet train fares move only a few hundred yen between off-peak and peak season.' },
            { title: 'Add the extras', text: 'Seat reservations on Eurail, Nozomi tickets on the JR Pass, and the price difference if you buy the pass from an agent.' },
            { title: 'Then add the freedom', text: 'A pass lets you hop on without planning. If that matters to you, a small gap can be worth paying.' },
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
            { q: 'How much is the Japan Rail Pass now?', a: '7 days ¥50,000, 14 days ¥80,000, 21 days ¥100,000 on the official website. Through travel agents it’s ¥53,000, ¥84,000 and ¥105,000 since October 1, 2026.' },
            { q: 'Is the JR Pass worth it for Tokyo, Kyoto and Hiroshima?', a: `Usually not on its own: those three bullet train rides cost about ${yen(classicLoop.singles)} as reserved single tickets, less than the ¥50,000 7-day pass. Add another long trip, like a day trip to Osaka from Tokyo, and the pass comes out ahead.` },
            { q: 'Can I ride the Nozomi with a JR Pass?', a: 'Only with a special ticket for pass holders, ¥4,960 from Tokyo to Kyoto or Osaka. The Hikari is included and is only about 20 minutes slower to Kyoto.' },
            { q: 'What does the Swiss Travel Pass include?', a: 'Unlimited trains, buses and boats, public transport in over 90 towns, more than 500 museums, the Rigi, Stanserhorn and Stoos, and up to 50% off many other mountain trips.' },
            { q: 'Do I need seat reservations with Eurail?', a: 'On most high-speed and night trains, yes, at extra cost. Most local and regional trains don’t need one.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/jr-pass', icon: 'train', title: 'JR Pass check', note: 'Your bullet train rides against the pass.' },
    { href: '/resources/tools/trip-cost', icon: 'wallet', title: 'Trip cost estimator', note: 'A rough budget for any city.' },
    { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'Plan a rail trip in a minute.' },
  ],
  sources: [
    { label: 'Japan Rail Pass: types and prices', url: 'https://japanrailpass.net/en/purchase/price' },
    { label: 'JNTO: Japan Rail Pass price rise, October 2026 (Apr 2026)', url: 'https://www.japan.travel/en/ca/news/price-increases-are-coming-to-the-nationwide-japan-rail-pass-2026/' },
    { label: 'japan-guide.com: Japan Rail Pass (Oct 2026)', url: 'https://japan-guide.com/e/e2361.html' },
    { label: 'Tokyo Cheapo: how much the shinkansen costs', url: 'https://tokyocheapo.com/travel/transport/how-much-does-it-cost-to-ride-the-shinkansen' },
    { label: 'Ekitan: Tokyo to Osaka by shinkansen (Apr 2026)', url: 'https://ekitan.com/en/article/tokyo-to-osaka-shinkansen' },
    { label: 'Ekitan: Tokyo to Kyoto by shinkansen (Apr 2026)', url: 'https://ekitan.com/en/article/tokyo-to-kyoto-shinkansen' },
    { label: 'Ekitan: Kyoto to Hiroshima by shinkansen (Jul 2026)', url: 'https://ekitan.com/en/article/kyoto-to-hiroshima-shinkansen' },
    { label: 'SBB: Swiss Travel Pass prices', url: 'https://www.sbb.ch/en/offers/buy-swiss-travel-pass' },
    { label: 'MySwitzerland: Swiss Travel Pass', url: 'https://www.myswitzerland.com/en-ch/planning/transport/tickets-public-transport/swiss-travel-pass/' },
    { label: 'Eurail: Global Pass', url: 'https://eurail.com/en/eurail-passes/global-pass' },
    { label: 'Amtrak: rail passes', url: 'https://www.amtrak.com/rail-passes.html' },
    { label: 'Amtrak: $250 USA Rail Pass sale (Jan 2026)', url: 'https://media.amtrak.com/2026/01/amtrak-offers-250-usa-rail-passes-for-a-limited-time/' },
  ],
};

const rentalCars: TravelHowto = {
  id: 'rental-car-companies',
  group: 'services',
  title: 'Rental car companies compared: who owns what, young driver and toll fees, and loyalty programs',
  blurb: 'Enterprise, National, Alamo, Hertz, Avis and Budget side by side: who owns which brand, minimum ages and under-25 fees, extra driver rules, what each toll program really costs, and the free programs that let you skip the counter.',
  cover: { file: 'House_parking_and_car_rental,_Prague_Airport.jpg', path: '0/08', credit: 'Pavel Hrdlička, CC BY-SA' },
  keywords: ['rental car', 'rent a car', 'car rental', 'car hire', 'hertz', 'avis', 'enterprise', 'national', 'alamo', 'budget', 'sixt', 'europcar', 'thrifty', 'dollar', 'young driver fee', 'young renter fee', 'under 25', 'rent a car at 20', 'additional driver fee', 'spouse driver free', 'toll pass', 'platepass', 'e-toll', 'tollpass', 'emerald club', 'emerald aisle', 'gold plus rewards', 'avis preferred', 'cdw', 'collision damage waiver', 'rental car insurance credit card'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RENTAL_READ,
  glance: [
    { icon: 'car', label: 'Three groups own most brands', value: 'Enterprise, Hertz, Avis Budget' },
    { icon: 'user', label: 'Under 25 at Enterprise', value: 'About $25 a day' },
    { icon: 'route', label: 'Toll box fees', value: '$4.95–13.99 a toll day' },
    { icon: 'clock', label: 'Skip the counter', value: 'Free loyalty programs' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Three groups own most of the big US brands: **Enterprise Mobility** (Enterprise, National and Alamo), **Hertz** (Hertz, Dollar, Thrifty and Firefly) and **Avis Budget Group** (Avis, Budget, Payless and Zipcar). Prices move by the day, so compare them all, then add the fees below.' },
        { kind: 'p', text: 'Three fees catch people out. Drivers under 25 pay a **young renter fee** of roughly $20–30 a day, up to $52 at some Hertz locations (Hertz waives it for AAA members aged 20–24). A **second driver** costs $15 a day at Enterprise unless it’s your spouse or partner, and is free for Hertz Gold+ and National Emerald Club members. And the **toll box** in the car adds $4.95 to $13.99 for every day you pass a toll, on top of the tolls. Join the free loyalty programs before you rent: they skip the counter and drop the extra driver fee.' },
      ],
    },
    {
      heading: 'Who owns which brand',
      blocks: [
        {
          kind: 'table',
          head: ['Group', 'Brands'],
          rows: [
            ['**Enterprise Mobility**', 'Enterprise, National, Alamo'],
            ['**Hertz**', 'Hertz, Dollar, Thrifty, Firefly'],
            ['**Avis Budget Group**', 'Avis, Budget, Payless, Zipcar'],
            ['**Sixt**', 'Sixt, about 2,000 locations in 100+ countries'],
            ['**Europcar Mobility Group**', 'Europcar and Goldcar; owned since July 2022 by Green Mobility Holding'],
          ],
          note: 'From Wikipedia, December 2026.',
        },
      ],
    },
    {
      heading: 'Age, young driver and extra driver fees',
      blocks: [
        {
          kind: 'table',
          head: ['Company', 'Minimum age', 'Under 25 fee', 'Extra driver'],
          rows: RENTAL_COMPANIES.map((c) => [`**${c.name}**`, c.minAge, c.young, c.extraDriver]),
          note: 'Enterprise, Hertz and National from their own pages; Alamo, Avis and Budget under-25 fees from NerdWallet (October 2026), as those companies set the fee by location. “—” means we haven’t confirmed it yet.',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'user', title: 'Under 25? Join AAA', tag: 'Hertz', text: 'Hertz waives the young renter fee for eligible AAA and USAA members aged 20 to 24.' },
            { icon: 'shield', title: 'Military students', tag: 'USAA', text: 'USAA waives the fee at Avis, Budget, Enterprise and Hertz for members enrolled in military schooling, at participating US locations (NerdWallet).' },
            { icon: 'users', title: 'Spouse drives free', tag: 'Enterprise', text: 'A spouse or domestic partner who meets the age and licence rules drives free; other drivers are $15 a day ($5 in New York).' },
          ],
        },
      ],
    },
    {
      heading: 'Toll programs: what the box in the car costs',
      blocks: [
        { kind: 'widget', id: 'rental-tolls' },
        {
          kind: 'table',
          head: ['Company', 'Program', 'Fee', 'Unlimited option'],
          rows: TOLL_PLANS.map((p) => [`**${p.company}**`, p.program, `$${p.perUseDay} a toll day${p.maxFee ? `, up to $${p.maxFee}` : ''}`, p.unlimited ? `$${p.unlimited[0]}–${p.unlimited[1]} a day` : '—']),
          note: 'From Enterprise’s TollPass sheet (FY2026), Avis’s e-Toll page and PlatePass’s own site, read December 18, 2026. Fees vary by state; tolls are charged on top.',
        },
        { kind: 'tip', title: 'Skip the program', text: 'Avis says you avoid e-Toll fees by keeping the transponder box closed and paying cash, using your own compatible toll tag, paying the toll authority directly or avoiding toll roads.' },
      ],
    },
    {
      heading: 'Free loyalty programs',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'What you get', 'Higher tiers'],
          rows: RENTAL_PROGRAMS.map((p) => [`**${p.program}**`, p.perk, p.next]),
          note: 'From National’s and Hertz’s own pages and NerdWallet’s Avis Preferred guide (October 2026).',
        },
        { kind: 'p', text: 'All three are free, so join the one you’ll use before you book: skipping the counter saves time at busy airports. National’s Emerald Aisle is the best-known perk: book a midsize car, then take any car from the aisle at the midsize price.' },
      ],
    },
    {
      heading: 'Insurance: check your card first',
      blocks: [
        { kind: 'p', text: 'The counter will offer a collision damage waiver. Some travel cards cover the rental car themselves when you pay with them and decline it: Chase Sapphire Preferred and Sapphire Reserve give **primary** rental car cover, which pays before your own car insurance. Check your card’s guide to benefits before you go.' },
        { kind: 'card-guides', ids: ['chase-sapphire-preferred', 'chase-sapphire-reserve'] },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How old do you have to be to rent a car?', a: '21 at Enterprise and 20 at most Hertz locations. In Michigan and New York both rent from 18, and Hertz from 19 in Alabama and Nebraska. Under-25s pay a young renter fee.' },
            { q: 'How much is the under 25 fee?', a: 'About $25 a day at Enterprise on average ($33.25 in New York for 21–24), about $20 at Alamo and $27 at Budget. Hertz sets it by location and waives it for AAA and USAA members aged 20 to 24.' },
            { q: 'Is a spouse free as an additional driver?', a: 'At Enterprise, yes, if they meet the age and licence rules. Hertz Gold+ members and National Emerald Club members don’t pay for additional drivers.' },
            { q: 'How much do rental car toll passes cost?', a: 'Enterprise TollPass is $4.95 per toll day up to $34.65 a rental; Avis e-Toll $6.95 per toll day up to $34.95; PlatePass (Hertz, Dollar, Thrifty) $9.99–13.99 per toll day. Tolls are extra.' },
            { q: 'Do Hertz, Dollar and Thrifty belong to the same company?', a: 'Yes, along with Firefly. Enterprise owns National and Alamo, and Avis Budget Group owns Avis, Budget, Payless and Zipcar.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/drive-time', icon: 'car', title: 'Drive time', note: 'How long the drive is between two places.' },
    { href: '/resources/tools/airport-to-city', icon: 'train', title: 'Airport to city', note: 'Maybe you don’t need the car at all.' },
    { href: '/trips', icon: 'car', title: 'Need a car? on your trip', note: 'Rental links on trips with a drive.' },
  ],
  sources: [
    { label: 'Enterprise: renting under 25', url: 'https://www.enterprise.com/en/help/faqs/car-rental-under-25.html' },
    { label: 'Enterprise: additional drivers', url: 'https://www.enterprise.com/en/help/faqs/additional-driver.html' },
    { label: 'Enterprise: TollPass (FY2026)', url: 'https://www.enterprise.com/content/dam/e-links/TollPass-fy26.pdf' },
    { label: 'Hertz: young renters', url: 'https://www.hertz.com/us/en/products-and-services/value-added-services/united-states/young-renters' },
    { label: 'Hertz: Gold+ Rewards', url: 'https://www.hertz.com/us/en/gold-plus-rewards/gold-plus-rewards-explained' },
    { label: 'PlatePass: toll options', url: 'https://options.platepass.com/' },
    { label: 'Avis: e-Toll', url: 'https://www.avis.com/en/products-and-services/services/avis-e-toll' },
    { label: 'National: Emerald Club benefits', url: 'https://www.nationalcar.com/en/emerald-club/benefits.html' },
    { label: 'NerdWallet: avoiding the under-25 fee (Oct 2026)', url: 'https://www.nerdwallet.com/article/travel/avoided-paying-rental-car-underage-driver-fee' },
    { label: 'NerdWallet: Avis Preferred guide (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/the-guide-to-the-avis-preferred-loyalty-program' },
    { label: 'Wikipedia: Enterprise Mobility', url: 'https://en.wikipedia.org/wiki/Enterprise_Mobility' },
    { label: 'Wikipedia: Hertz Global Holdings', url: 'https://en.wikipedia.org/wiki/Hertz_Global_Holdings' },
    { label: 'Wikipedia: Avis Budget Group', url: 'https://en.wikipedia.org/wiki/Avis_Budget_Group' },
    { label: 'Wikipedia: Europcar', url: 'https://en.wikipedia.org/wiki/Europcar' },
  ],
};

const bookingSites: TravelHowto = {
  id: 'hotel-booking-sites',
  group: 'services',
  title: 'Hotel booking sites compared: book direct, Booking.com Genius or Expedia One Key?',
  blurb: 'What you get booking a hotel direct against Booking.com and Expedia: hotel points and elite perks, Genius discounts by level, the July 2026 One Key changes, the end of Expedia’s price guarantee, and a check that works out which pays more for your stay.',
  cover: { file: 'Digital_nomad_telecommuting_work_on_laptop_computer.jpg', path: 'f/f3', credit: 'perzon seo, CC BY' },
  keywords: ['booking.com', 'expedia', 'hotels.com', 'agoda', 'vrbo', 'one key', 'onekeycash', 'genius', 'booking.com genius', 'book direct', 'booking direct', 'where to book hotels', 'best site to book hotels', 'cheapest hotel site', 'hotel booking site', 'ota', 'third party booking', 'marriott points expedia', 'resort fees', 'junk fees', 'hotel price guarantee'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: BOOKING_SITES_READ,
  glance: [
    { icon: 'bed', label: 'Points and elite perks', value: 'Book direct' },
    { icon: 'tag', label: 'Booking.com Genius', value: '10–20% off select stays' },
    { icon: 'wallet', label: 'Expedia One Key', value: '1–3% back from July 2026' },
    { icon: 'x', label: 'Gone in 2026', value: 'Expedia’s Hotel Price Guarantee' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'At a chain hotel where you collect points, **book direct**. Marriott, for one, treats stays booked through an online travel site as non-qualifying: no points and no elite benefits. At our point values, base earn alone is worth about 5–9% of the room rate, before status bonuses.' },
        { kind: 'p', text: 'At independent hotels and apartments, a booking site can win. **Booking.com Genius** takes 10% off select stays as soon as you sign in, and up to 20% at level 3. **Expedia One Key** became less generous on July 28, 2026: base members now earn 1% in OneKeyCash (down from 2%), up to 3% at Platinum, and the Hotel Price Guarantee is gone on Expedia and Hotels.com. Since May 12, 2025, US hotel prices everywhere must show the total with mandatory fees, so comparing is easier.' },
      ],
    },
    {
      heading: 'Which pays more for your stay?',
      blocks: [{ kind: 'widget', id: 'book-direct' }],
    },
    {
      heading: 'Booking direct: what the hotel’s points are worth',
      blocks: [
        {
          kind: 'bars',
          suffix: '%',
          items: HOTEL_EARN.map((h) => ({ label: h.name, value: Math.round(directBack(h.id) * 1000) / 10 })),
          note: 'Value back on the room rate at base earn (no status), at our point values.',
        },
        { kind: 'p', text: 'Status adds more on top: a bonus of 20% to 120% at Hilton, 20% to 100% at IHG and 10% to 30% at Hyatt. At Marriott, stays booked through a travel site earn no points and get no elite benefits, so status perks like late checkout need a direct booking.' },
      ],
    },
    {
      heading: 'Booking.com Genius levels',
      blocks: [
        {
          kind: 'table',
          head: ['Level', 'How to get it', 'Stays', 'Also'],
          rows: GENIUS.map((g) => [`**Level ${g.level}**`, g.needs, `${g.discount} off`, g.perks]),
          note: 'From booking.com, read December 18, 2026. Discounts are on the room before taxes and fees, at stays that offer Genius.',
        },
      ],
    },
    {
      heading: 'Expedia One Key after July 2026',
      blocks: [
        {
          kind: 'table',
          head: ['Tier', 'How to get it', 'OneKeyCash back'],
          rows: ONE_KEY.map((k) => [`**${k.tier}**`, k.needs, pct(k.back)]),
          note: 'On eligible non-flight bookings from July 28, 2026, from AwardWallet’s report (June 2026).',
        },
        { kind: 'cards', items: [
          { icon: 'x', title: 'Price guarantee ended', tag: 'July 28, 2026', text: 'Expedia and Hotels.com dropped the Hotel Price Guarantee.' },
          { icon: 'x', title: 'No cash back on flights', tag: 'July 28, 2026', text: 'The 0.2% OneKeyCash on Expedia flights is gone.' },
          { icon: 'plane', title: 'Delay lounge access', tag: 'Gold and Platinum', text: 'Expedia said Gold and Platinum members would get lounge access, or $20 OneKeyCash, when a flight is delayed 90 minutes or more.' },
        ] },
      ],
    },
    {
      heading: 'Total prices by law',
      blocks: [
        { kind: 'p', text: 'The FTC’s rule on unfair or deceptive fees took effect on **May 12, 2025**. It covers hotels, motels, inns and short-term and vacation rentals: any advertised price must show the total, including mandatory fees like resort fees, more prominently than other prices. Optional extras you choose can still be listed separately.' },
      ],
    },
    {
      heading: 'A simple way to choose',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Search widely', text: 'Compare the total price on a booking site and on the hotel’s own site, signed in.' },
            { title: 'Chain hotel you collect with?', text: 'Book direct unless a site is clearly cheaper: you keep points, elite nights and perks.' },
            { title: 'Independent hotel or apartment?', text: 'A Genius discount or OneKeyCash is often the best extra on offer.' },
            { title: 'Prefer free cancellation', text: 'Then check again before the deadline and rebook if the price drops.' },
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
            { q: 'Do I get Marriott points if I book on Expedia?', a: 'No. Marriott treats stays booked through online travel sites as non-qualifying: no points and no elite benefits.' },
            { q: 'How do you reach Booking.com Genius level 2 and 3?', a: 'Level 2 needs 5 bookings in 2 years and level 3 needs 15. Level 1 comes with signing in.' },
            { q: 'What changed with Expedia One Key in 2026?', a: 'From July 28, 2026, Blue members earn 1% (down from 2%), Silver and Gold 2%, Platinum 3%; flights no longer earn, and the Hotel Price Guarantee ended.' },
            { q: 'Do hotel prices have to include resort fees?', a: 'Yes, in the US since May 12, 2025: the FTC’s fee rule requires the advertised price to show the total, mandatory fees included.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/book-direct', icon: 'bed', title: 'Book direct or a site?', note: 'Points against Genius and One Key for your stay.' },
    { href: '/how-to/hotel-programs-compared', icon: 'bed', title: 'Hotel programs compared', note: 'Points, status and perks.' },
    { href: '/hotels', icon: 'search', title: 'Hotels', note: 'Find a hotel.' },
  ],
  sources: [
    { label: 'Booking.com: Genius', url: 'https://www.booking.com/genius.html' },
    { label: 'AwardWallet: One Key changes (Jun 2026)', url: 'https://awardwallet.com/news/hotels/one-key-expedia-changes-2026/' },
    { label: 'The Points Guy: booking direct with Marriott (Sep 2025)', url: 'https://thepointsguy.com/loyalty-programs/booking-direct-marriott/' },
    { label: 'Federal Register: FTC Rule on Unfair or Deceptive Fees (Jan 2025)', url: 'https://www.govinfo.gov/content/pkg/FR-2025-01-10/html/2024-30293.htm' },
  ],
};

const seatWidth: TravelHowto = {
  id: 'seat-width-by-plane',
  group: 'compare',
  title: 'Seat width by plane and airline: where economy is roomiest',
  blurb: 'Economy seat width by plane and layout (A220, A330, A350, 787, A380 and more), by airline from Which?’s 2026 survey of European and long-haul airlines, and what Delta and JetBlue list on their own jets, with how to find a wider seat.',
  cover: { file: 'Qantas_Economy_Cabin_seats.jpg', path: 'd/d1', credit: 'David Lytle, CC BY' },
  keywords: ['seat width', 'wide seats', 'widest seats', 'widest economy seats', 'narrow seats', 'seat too narrow', 'plus size', 'plus-size', 'customer of size', 'roomiest economy', 'how wide are airplane seats', 'most comfortable economy', 'a220 seat width', '787 seat width', 'a350 seat width', '777 10 abreast', '9 abreast', 'seat width by airline'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: SEAT_WIDTH_READ,
  glance: [
    { icon: 'expand', label: 'Widest narrow-body', value: 'Airbus A220, 18.5 in' },
    { icon: 'shrink', label: 'Usual 787', value: '17.5 in, 9 across' },
    { icon: 'plane', label: 'Most long-haul airlines', value: '17–18 in' },
    { icon: 'lightbulb', label: 'What decides it', value: 'Seats across a row' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Economy seats are mostly **17 to 18 inches** wide between the armrests, and what decides where you land is the plane and **how many seats the airline fits across a row**. The **Airbus A220** is the roomiest narrow-body at 18.5 inches (19 in the middle seat). On long flights, the **A350** (18 inches, 9 across) and **A330** (18 inches, 8 across) beat the usual 9-across **787** at 17.5 inches.' },
        { kind: 'p', text: 'By airline, the differences are small: in Which?’s March 2026 survey of seat maps, most long-haul airlines were 17–18 inches, Delta, Aer Lingus and Cathay Pacific 18, American 17, and United 17–19 depending on the plane.' },
      ],
    },
    {
      heading: 'By plane and layout',
      blocks: [
        {
          kind: 'bars',
          suffix: ' in',
          items: PLANE_WIDTHS.map((p) => ({ label: `${p.plane} (${p.across} across)`, value: p.inches, href: p.guide ? `/how-to/${p.guide}` : undefined })),
          note: 'Economy seat width by plane and seats across, from each aircraft’s Wikipedia article.',
        },
        {
          kind: 'table',
          head: ['Plane', 'Layout', 'Seat width'],
          rows: PLANE_WIDTHS.map((p) => [p.guide ? `[${p.plane}](/how-to/${p.guide})` : p.plane, p.layout, p.note]),
          note: 'From Wikipedia’s aircraft articles, read December 18, 2026. Airlines choose their own seats, so a plane’s figure is a guide, not a promise.',
        },
        { kind: 'tip', title: 'Count the seats across', text: 'The same plane can be roomy or tight: a 787 with 8 across gives up to 19 inches, the usual 9 across 17.5. Check the seat map when you book: the number of seats in a row tells you more than the plane type.' },
      ],
    },
    {
      heading: 'US airlines on their own pages',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Plane', 'Economy width'],
          rows: US_SEATS.map((s) => [`[${s.airline}](/airlines/${s.code})`, s.plane, `${s.inches} in`]),
          note: 'From Delta’s and JetBlue’s own seat pages, read December 2026.',
        },
      ],
    },
    {
      heading: 'Long-haul economy by airline',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Pitch (in)', 'Width (in)'],
          rows: WHICH_LONG.map((r) => [`**${r[0]}**`, r[1], r[2]]),
          note: 'Which?, March 2026, from AeroLOPA seat maps. Ranges cover each airline’s different planes.',
        },
      ],
    },
    {
      heading: 'Short-haul economy in Europe',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Pitch (in)', 'Width (in)'],
          rows: WHICH_SHORT.map((r) => [`**${r[0]}**`, r[1], r[2]]),
          note: 'Which?, March 2026, from AeroLOPA seat maps.',
        },
        { kind: 'p', text: 'Low-cost airlines aren’t narrower: easyJet, Ryanair, Wizz Air and Vueling all came in at 18 inches, the same as Lufthansa. Where they save space is legroom, at 28–30 inches of pitch on Ryanair and 28–29 on Wizz Air.' },
      ],
    },
    {
      heading: 'How to get a wider seat',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pick the plane', text: 'When two flights cost about the same, choose the A220, A330 or A350 over a 9-across 787.' },
            { title: 'Check the seats across', text: 'Look at the seat map before you pay: fewer seats per row means wider seats.' },
            { title: 'Look at premium economy', text: 'It’s the cabin built for more width as well as legroom: see our premium economy comparison for each airline’s seat.' },
            { title: 'Read the policy for customers of size', text: 'If you need more room, read your airline’s policy before you fly.' },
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
            { q: 'Which plane has the widest economy seats?', a: 'Among narrow-bodies, the Airbus A220: 18.5 inches, 19 in the middle seat. On long-haul jets, an 8-across 787 reaches 19 inches, though few airlines choose it; the A350, A330 and A380 give 18.' },
            { q: 'How wide is a 787 economy seat?', a: 'About 17.5 inches in the usual 9-across layout, and up to 19 inches where an airline fits 8 across.' },
            { q: 'Are budget airline seats narrower?', a: 'Not in Europe: Which? found easyJet, Ryanair, Wizz Air and Vueling at 18 inches, like Lufthansa. They have less legroom instead.' },
            { q: 'How wide are economy seats on Delta?', a: 'Delta lists 18 inches on its A321neo and 17.3 on its 737-900ER. Which? put Delta’s long-haul economy at 18 inches.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/planes', icon: 'plane', title: 'Know your plane', note: 'Guides to the jets you’ll fly.' },
    { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
    { href: '/how-to/premium-economy-compared', icon: 'up', title: 'Premium economy compared', note: 'Wider seats, more legroom.' },
  ],
  sources: [
    { label: 'Which?: which airline has the best seats (Mar 2026)', url: 'https://www.which.co.uk/reviews/airlines/article/which-airline-has-the-best-seats-a7OR14w80BFz' },
    { label: 'Delta: Airbus A321neo', url: 'https://www.delta.com/us/en/aircraft/airbus/a321-neo' },
    { label: 'Delta: Boeing 737-900ER', url: 'https://www.delta.com/us/en/aircraft/boeing/737-900er' },
    { label: 'JetBlue: seats', url: 'https://www.jetblue.com/help/seats' },
    { label: 'Wikipedia: Airbus A220', url: 'https://en.wikipedia.org/wiki/Airbus_A220' },
    { label: 'Wikipedia: Airbus A330', url: 'https://en.wikipedia.org/wiki/Airbus_A330' },
    { label: 'Wikipedia: Airbus A350', url: 'https://en.wikipedia.org/wiki/Airbus_A350' },
    { label: 'Wikipedia: Airbus A380', url: 'https://en.wikipedia.org/wiki/Airbus_A380' },
    { label: 'Wikipedia: Boeing 787', url: 'https://en.wikipedia.org/wiki/Boeing_787_Dreamliner' },
    { label: 'Wikipedia: Boeing 777X', url: 'https://en.wikipedia.org/wiki/Boeing_777X' },
    { label: 'Wikipedia: Wide-body aircraft', url: 'https://en.wikipedia.org/wiki/Wide-body_aircraft' },
  ],
};

const gearRow = (r: SportsRule) => {
  const fee = BAG_FEES.find((b) => b.code === r.code);
  return [link(r.code, r.name), fee ? `$${fee.first}` : '—', `${r.maxIn} in ${r.measure === 'linear' ? 'added up' : 'long'}`, r.overweightText.split(';')[0]];
};

const sportsGear: TravelHowto = {
  id: 'sports-gear-by-airline',
  group: 'compare',
  title: 'Surfboards, skis and golf clubs by airline: fees, size limits and how to pack',
  blurb: 'What American, Delta, Southwest, Alaska, Hawaiian, United and JetBlue charge to fly a board bag, ski bag or golf clubs, the size and weight limits that turn a bag away, and what a heavy bag really costs one way.',
  cover: { file: 'Surfboards_in_Waikiki.JPG', path: 'e/e5', credit: 'Cristo Vlahos, CC BY-SA' },
  keywords: ['surfboard', 'surfboards', 'surf board', 'board bag', 'fly with a surfboard', 'surfboard fee', 'surfboard bag fee', 'longboard', 'paddleboard', 'skis', 'ski bag', 'snowboard', 'snowboard bag', 'boot bag', 'golf clubs', 'golf bag', 'golf travel bag', 'sports equipment', 'sporting equipment', 'sports bag', 'oversize bag', 'oversized baggage', 'surfboard on delta', 'surfboard on alaska', 'surfboard on southwest', 'surfboard on american', 'skis on southwest'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: SPORTS_GEAR_READ,
  glance: [
    { icon: 'luggage', label: 'Charged as', value: 'A normal checked bag' },
    { icon: 'sliders', label: 'Biggest bag', value: '115 in (292 cm)' },
    { icon: 'banknote', label: 'The catch', value: 'Weight over 50 lb' },
    { icon: 'check', label: 'Kindest to surfers', value: 'Alaska and Hawaiian' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'On American, Delta, Southwest and Alaska a board bag, ski bag or golf bag is charged **like any other checked bag**, with no oversize fee, as long as it measures no more than **115 inches (292 cm)**. On a US flight that is $45 for a first bag paid ahead (see [bag fees by airline](/how-to/checked-bag-fees)), and a free bag from an airline card or status counts too. Hawaiian has taken surfboards, bikes and golf clubs as standard checked bags on every flight since January 8, 2025.' },
        { kind: 'p', text: 'What costs surfers and golfers money is **weight**. Most economy tickets allow 50 lb (23 kg), and a bag with two boards, fins, a wetsuit and towels, or clubs packed with clothes, goes over fast. The overweight fee is then **$30 to $200 each way on top of the bag fee**, except on Alaska, which waives it for sports gear in its own case.' },
        { kind: 'widget', id: 'sports-gear' },
      ],
    },
    {
      heading: 'Size, weight and price side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'First bag', 'Largest bag', 'Over 50 lb'],
          rows: SPORTS_RULES.map(gearRow),
          note: 'Read December 18, 2026 on each airline’s sports equipment page; bag prices from our bag fee table (US flights, paid ahead, no status). “Added up” = length + width + height.',
        },
        {
          kind: 'bars',
          unit: '$',
          legend: ['Bag fee', 'Overweight fee'],
          items: SPORTS_RULES.map((r) => {
            const c = gearCheck(r.code, 80, 109, 60, false);
            return { label: r.name, value: c.bagFee ?? 0, second: c.overweight ?? 0, href: `/airlines/${r.code}` };
          }),
          note: 'One way, for a 60 lb board bag (two boards, a wetsuit and towels) as your first checked bag.',
        },
        { kind: 'p', text: 'The same heavy bag costs $45 on Alaska and $145 on American, Delta or Southwest. Keep it at 50 lb or less and the price is the same everywhere: just the bag fee.' },
      ],
    },
    {
      heading: 'Surfboards',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Board rules'],
          rows: SPORTS_RULES.map((r) => [link(r.code, r.name), `${r.surfboards}.${r.regional ? ` ${r.regional.text}.` : ''}${r.extra && r.code === 'WN' ? ` ${r.extra}` : ''}`]),
          note: 'From each airline’s sports equipment page, read December 18, 2026.',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Hawaiian', tag: 'Standard bag since 2025', text: 'Surfboards, bikes and golf clubs fly as standard checked bags on every Hawaiian flight, to Asia, Oceania and the mainland too, and the free bags on its World Elite Mastercard can be sports gear.' },
            { icon: 'plane', title: 'United', tag: 'Check before you book', text: 'United counts skis and snowboards as a checked bag, with no fee beyond the bag and overweight fees (TPG, Oct 2026). Its own sports page wouldn’t load for us, so we couldn’t confirm its current surfboard size limits or route rules: check it before you fly a board.' },
            { icon: 'plane', title: 'JetBlue', tag: 'Check before you book', text: 'JetBlue’s fee page charges $150 for bags 63–80 in and doesn’t take bags over 80 in; it doesn’t say whether sports gear is exempt, and its sports page wouldn’t load for us. Ask JetBlue before you book a board.' },
          ],
        },
        { kind: 'warn', title: 'Longboards and small planes', text: 'A 9′6″ board is 114 in long before the bag, so a longboard bag is at or over the 115 in limit on every airline here. On Delta Connection flights boards over 72 in (6 ft) aren’t taken at all. Fly a mainline jet, or ship or rent a longboard.' },
      ],
    },
    {
      heading: 'Skis, snowboards and golf clubs',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Skis and snowboards', 'Golf'],
          rows: SPORTS_RULES.map((r) => [link(r.code, r.name), r.skis, r.golf]),
          note: 'From each airline’s sports equipment page, read December 18, 2026.',
        },
        { kind: 'tip', title: 'Pack only ski gear in the boot bag', text: 'American, Southwest and Alaska count skis plus a boot bag as one bag and Delta weighs the two together, but Alaska charges a boot bag holding clothes as a normal bag, and American charges the two as separate bags if together they weigh over 50 lb.' },
      ],
    },
    {
      heading: 'How to pack and check in',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Use a bag made for it', text: 'Alaska only takes sports gear packed in a soft or hard case designed for it, Southwest flies boards and soft golf bags under a limited damage release, and Delta soft golf bags too, so a padded board bag, ski bag or hard golf case is worth it.' },
            { title: 'Take the fins off', text: 'American, Southwest and Alaska ask for fins and keels to come off or be protected. Pad the nose, tail and rails.' },
            { title: 'Weigh it at home', text: 'A luggage scale saves the overweight fee: 50 lb (23 kg) or less on every airline here.' },
            { title: 'Measure it', text: 'Add length, width and depth of the packed bag: 115 in or less. Use the check above for your airline.' },
            { title: 'Check the plane', text: 'Regional jets take shorter boards (Delta Connection: 72 in), so look at the aircraft before you book.' },
            { title: 'Photo it at check-in', text: 'If it arrives damaged, report it before you leave the airport. See [lost or damaged bags](/how-to/lost-luggage).' },
          ],
        },
        { kind: 'note', title: 'Wax, lighters and torches', text: 'American doesn’t allow lighters or torches for applying ski wax. Check your airline’s dangerous goods list for fuel and gas canisters.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Does a surfboard count as a checked bag?', a: 'On American, Delta, Southwest, Alaska and Hawaiian, yes: you pay the normal checked bag fee, no oversize fee, as long as the bag is 115 in or less. A free bag from a card or status counts.' },
            { q: 'How many boards can I put in one bag?', a: 'Delta and Alaska take up to 2 boards in one bag. American counts several boards in one bag as one item. Southwest doesn’t say.' },
            { q: 'What does a heavy board bag cost?', a: 'For a 60 lb bag as your first bag on a US flight: $45 on Alaska (overweight fee waived for sports gear), $145 on American, Delta or Southwest ($45 bag + $100 overweight).' },
            { q: 'Are skis and boots one bag or two?', a: 'One on American, Southwest and Alaska: skis or a board, poles and one boot bag. Delta weighs the ski bag and boot bag together against its 50 lb limit. Pack only ski gear in the boot bag, and on American keep the two under 50 lb together.' },
            { q: 'Can I fly a surfboard to Hawaii?', a: 'Yes. Hawaiian takes surfboards as standard checked bags on every flight, and Alaska and Southwest take them as normal bags. Southwest doesn’t charge Hawaiʻi residents a bag fee for a surfboard.' },
            { q: 'Who pays if my board is damaged?', a: 'Southwest flies surfboards, and Delta soft golf bags, under a limited damage release, so damage generally isn’t paid. A hard case, good padding and photos at check-in help; travel insurance or a card’s baggage cover may pay more.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/sports-gear', icon: 'luggage', title: 'Sports gear check', note: 'Your bag’s size and weight, every airline’s price.' },
    TOOLS.bagCalc,
    TOOLS.cards,
    TOOLS.lost,
  ],
  sources: [
    ...SPORTS_RULES.map((r) => r.source),
    { label: 'Southwest: flying with skis', url: 'https://support.southwest.com/helpcenter/article/flying-with-ski-snow-bag-policy' },
    { label: 'Southwest: flying with golf clubs', url: 'https://support.southwest.com/helpcenter/article/flying-with-golf-clubs' },
    { label: 'Alaska Airlines: Hawaiian now takes sports equipment as standard checked bags (Jan 2025)', url: 'https://news.alaskaair.com/releases/hawaiian-airlines-now-accepting-surfboards-bicycles-and-other-sports-equipment-as-standard-checked-baggage/' },
    { label: 'The Points Guy: United baggage fees (Oct 2026)', url: 'https://thepointsguy.com/airline/united-airlines-baggage-fees/' },
    { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
    ...BAG_FEES.filter((b) => SPORTS_RULES.some((r) => r.code === b.code)).map((b) => b.source),
  ],
};

const accessibleTravel: TravelHowto = {
  id: 'accessible-travel',
  group: 'people',
  title: 'Accessible travel: wheelchair help, your rights on planes and rooms that really work',
  blurb: 'How to book airport and wheelchair help, how far ahead to ask in the US and Europe, what US law says about wheelchairs, seats and service dogs, which airlines damage the most wheelchairs, and how to book a hotel room that works.',
  cover: { file: 'Happisburgh_Beach_Access_ramp_19_March_2014_(2).JPG', path: '7/77', credit: 'cheeseladder, CC BY' },
  keywords: ['wheelchair', 'accessible', 'accessibility', 'accessible travel', 'disability', 'disabled', 'disabled traveller', 'reduced mobility', 'mobility aid', 'mobility scooter', 'power wheelchair', 'special assistance', 'airport assistance', 'wheelchair assistance', 'wheelchair at airport', 'accessible hotel', 'accessible room', 'ada room', 'service animal', 'service dog', 'blind', 'deaf', 'hidden disabilities', 'sunflower lanyard', 'tsa cares', 'air carrier access act', 'acaa', 'damaged wheelchair', 'cpap on plane', 'oxygen concentrator'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ACCESS_READ,
  glance: [
    { icon: 'plane', label: 'Airport and boarding help', value: 'Free, US and EU' },
    { icon: 'clock', label: 'Ask ahead', value: '48 hours in the EU' },
    { icon: 'shield', label: 'TSA Cares', value: '72 hours, (855) 787-2227' },
    { icon: 'luggage', label: 'Wheelchairs damaged (US)', value: `${WHEELCHAIRS_MISHANDLED.total.per100} in 100` },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Help getting through the airport and on and off the plane is **free** on US airlines (the Air Carrier Access Act) and on flights in the EU. Wheelchairs and other assistive devices fly free and, in the US, don’t count against your carry-on allowance.' },
        { kind: 'p', text: 'Ask for help when you book. In the EU you must tell the airline at least **48 hours before you fly**. US airlines can’t make you give notice for wheelchair help, but they can ask for up to 48 hours for a few things, like using your own CPAP or oxygen concentrator, or a service dog’s forms. For the security line, TSA asks for **72 hours’** notice through TSA Cares.' },
        { kind: 'widget', id: 'access-notice' },
      ],
    },
    {
      heading: 'Booking help at the airport',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Book the help with your ticket', text: 'Add it in “manage booking” or call the airline. Say whether you can walk short distances or climb steps, and whether you need help to your seat. The airline must give help to and from the plane and between flights promptly, and can’t leave a wheelchair user who can’t move around alone unattended for more than 30 minutes.' },
            { title: 'Ask TSA for a Passenger Support Specialist', text: 'At least 72 hours before your flight, use the TSA Cares form or call (855) 787-2227. A specialist is an officer trained to help travellers with disabilities through screening; you still go through screening, and TSA doesn’t push wheelchairs (the airline does).' },
            { title: 'Tell the airline about your wheelchair', text: 'Size, weight and battery type for a powered chair. Planes with 100 or more seats must have space in the cabin for at least one folding manual wheelchair, in a closet or strapped across a row of seats.' },
            { title: 'Ask for the right seat', text: 'Airlines must find you a seat with a movable aisle armrest, a bulkhead or other seat with room for a service dog, more legroom for a leg that doesn’t bend, or a seat next to your companion, when you need it.' },
            { title: 'Board early', text: 'Tell the gate agent and you can board first. Lifts or ramps must be used where the plane isn’t level with the jet bridge, and staff may never hand-carry you except in an emergency.' },
          ],
        },
        { kind: 'tip', title: 'Hidden disabilities', text: 'The green Hidden Disabilities Sunflower lanyard, started at London Gatwick in 2016, tells staff you may need more time or help. Airports in the UK, much of Europe, Canada, Australia, Singapore, Japan, the UAE and some in the US use it.' },
      ],
    },
    {
      heading: 'Your rights on US flights',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Information about the plane', tag: 'Ask any time', text: 'The airline must tell you about the plane on your flight, and must tell a wheelchair user about any boarding limits even if they don’t ask.' },
            { icon: 'luggage', title: 'Assistive devices', tag: 'Free', text: 'Free to carry on and not counted against your allowance. Battery wheelchairs must be taken if they fit in the hold. Lost or damaged devices are paid for up to the original price.' },
            { icon: 'heart', title: 'Service dogs', tag: 'DOT forms', text: 'Airlines can refuse one only for a direct threat, real disruption or misbehaviour, a legal ban, or missing DOT forms, and only after looking at the dog itself.' },
            { icon: 'plane', title: 'On the plane', tag: 'Accessible toilet', text: 'Half the aisle seats on planes with 30+ seats have movable armrests. Planes with two aisles need an accessible toilet, and an on-board wheelchair when there is one.' },
          ],
        },
        { kind: 'p', text: 'If something goes wrong, ask for the **Complaints Resolution Official (CRO)**: every US airline must have one available, in person or by phone, whenever it’s flying. Complain in writing within 45 days and the airline must answer within 30 days. DOT takes complaints within 6 months, and its disability hotline is 1-800-778-4838 (8:30 am to 5 pm Eastern, Monday to Friday).' },
      ],
    },
    {
      heading: 'Which airlines damage the most wheelchairs',
      blocks: [
        { kind: 'p', text: `US airlines must report every wheelchair and scooter they carry in the hold and every one they mishandle (lose, damage or delay). From ${WHEELCHAIRS_MISHANDLED.period} they carried ${WHEELCHAIRS_MISHANDLED.total.carried.toLocaleString('en-US')} and mishandled ${WHEELCHAIRS_MISHANDLED.total.mishandled.toLocaleString('en-US')}, about **${WHEELCHAIRS_MISHANDLED.total.per100} in every 100**.` },
        {
          kind: 'bars',
          items: WHEELCHAIRS_MISHANDLED.rows.map((r) => ({ label: r.name, value: r.per100, href: r.code === 'G4' || r.code === 'NK' ? undefined : `/airlines/${r.code}` })),
          note: `Wheelchairs and scooters mishandled per 100 carried in the hold, ${WHEELCHAIRS_MISHANDLED.period}, each airline with its regional partners. DOT Air Travel Consumer Report, August 2026.`,
        },
        { kind: 'p', text: 'Delta mishandled about 1 in 280 wheelchairs; Frontier about 1 in 66, more than four times as often.' },
        {
          kind: 'table',
          head: ['2024 wheelchair rule', 'What it says'],
          rows: [
            ['Return a delayed chair', 'Within 24 hours (30 hours after long international flights)'],
            ['Loaner chair', 'Airline provides and pays for one that meets your needs, or pays you back for one you find'],
            ['Repair or replace', 'Airline arranges and pays, or pays the repairer you choose'],
            ['Mishandling counts as a violation', 'A chair not returned as it was handed over is presumed mishandled'],
            ['Notices at check-in and on board', 'Your rights, and whether your chair was loaded and unloaded'],
          ],
          note: 'DOT’s rule of December 2024 (in force from January 16, 2025). In August 2026 DOT said it won’t enforce four parts (liability for mishandled chairs, refresher training frequency, the pre-departure notices and fare difference refunds) until April 30, 2027 while it writes a second rule.',
        },
      ],
    },
    {
      heading: 'Flying in Europe',
      blocks: [
        { kind: 'p', text: 'On flights in the EU, help is free, including with your bags and getting on and off the plane. Tell the airline, ticket seller or tour operator **at least 48 hours** before. Two pieces of mobility equipment fly free, plus an assistance dog and medical equipment.' },
        { kind: 'p', text: 'You can’t be refused because of a disability unless the plane or its doors are physically too small, or safety rules stop it. In that case the airline can ask for a companion, who then pays a fare. A companion you bring should be seated next to you where possible. Airline staff don’t have to help with eating or taking medicine.' },
        {
          kind: 'table',
          head: ['In the EU', 'Notice', 'Be at the meeting point'],
          rows: [
            ['Plane', '48 hours', 'As the airline tells you'],
            ['Ship or ferry', '48 hours', 'As the operator tells you'],
            ['Bus or coach (250 km+)', '36 hours', 'Up to 1 hour before'],
            ['Train', '24 hours (36 in some countries)', 'Up to 1 hour before, or 30 minutes if no time given'],
          ],
          note: 'From the EU’s Your Europe page on travellers with disabilities or reduced mobility.',
        },
      ],
    },
    {
      heading: 'Hotel rooms that really work',
      blocks: [
        { kind: 'p', text: 'In the US the ADA sets rules for how hotels take bookings for accessible rooms. A hotel’s reservations service must:' },
        {
          kind: 'checklist',
          items: [
            'Let you book an accessible room the same way and at the same hours as anyone else.',
            'Describe the accessible features of the hotel and the room in enough detail for you to judge whether it works for you.',
            'Hold accessible rooms for people who need them until every other room of that type is gone.',
            'Block the room you booked and take it off every booking system.',
            'Guarantee the specific accessible room you booked.',
          ],
        },
        { kind: 'tip', title: 'Book through the hotel, then confirm', text: 'The guarantee applies to the hotel’s own reservations service. Book there, then call or email to confirm the room: ask for photos of the bathroom (roll-in shower or tub, grab bars, toilet height), the door widths and bed height, and whether there’s a step at the entrance.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is wheelchair assistance at the airport free?', a: 'Yes. US airlines must give free help to and from the plane and between flights, and EU rules make help free on flights in Europe. In the EU ask at least 48 hours ahead; US airlines can’t require notice for it, but asking when you book helps.' },
            { q: 'Can I take my wheelchair on the plane?', a: 'US planes with 100 or more seats must have room in the cabin for at least one folding manual wheelchair. Other chairs go in the hold, free.' },
            { q: 'What happens if my wheelchair is damaged?', a: 'US airlines pay up to the original price for lost or damaged assistive devices, must lend you a suitable chair, and must return a delayed chair within 24 hours (30 after long international flights). Report it before you leave the airport and ask for the CRO.' },
            { q: 'Which airline is best for wheelchair users?', a: `On DOT’s count for ${WHEELCHAIRS_MISHANDLED.period}, Delta mishandled the fewest wheelchairs (0.36 in 100) and Frontier the most (1.51 in 100).` },
            { q: 'How far ahead do I call TSA Cares?', a: 'At least 72 hours before your flight, by form or at (855) 787-2227.' },
            { q: 'Do I need notice to fly with a CPAP or oxygen concentrator?', a: 'US airlines can ask for up to 48 hours’ notice and check-in an hour early to use one on board.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Terminals, lounges and getting into town.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'What a policy covers.' },
    { href: '/how-to/airport-to-city', icon: 'route', title: 'Airport to city', note: 'Trains, buses and taxis from 28 big airports.' },
  ],
  sources: [
    { label: 'US DOT: Airline Passengers with Disabilities Bill of Rights', url: 'https://www.transportation.gov/airconsumer/disabilitybillofrights' },
    { label: '14 CFR 382.27: advance notice (Cornell LII)', url: 'https://www.law.cornell.edu/cfr/text/14/382.27' },
    { label: 'TSA: passenger support', url: 'https://tsa.gov/travel/passenger-support' },
    { label: 'US DOT: wheelchair rule announced (Dec 2024)', url: 'https://www.transportation.gov/briefing-room/secretary-buttigieg-announces-sweeping-protections-airline-passengers-disabilities' },
    { label: 'US DOT: enforcement of wheelchair rule provisions delayed (Aug 2026)', url: 'https://www.transportation.gov/regulations/federal-register-documents/2026-15835' },
    WHEELCHAIRS_MISHANDLED.report,
    { label: 'Your Europe: travellers with disabilities or reduced mobility', url: 'https://europa.eu/youreurope/citizens/travel/transport-disability/reduced-mobility/indexamp_en.htm' },
    { label: '28 CFR 36.302(e): hotel reservations (eCFR)', url: 'https://www.ecfr.gov/current/title-28/chapter-I/part-36/subpart-C' },
    { label: 'Wikipedia: Hidden Disabilities Sunflower', url: 'https://en.wikipedia.org/wiki/Hidden_Disabilities_Sunflower' },
  ],
};

export const CHECKED_HOWTOS: TravelHowto[] = [checkedBagFees, carryOnSizes, basicEconomy, legroom, wifi, familySeating, pets, babies, changeFees, premiumEconomy, meals, loungePasses, loungeAccess, phoneAbroad, esims, hotelPrograms, elitePerks, awardNights, noFxCards, adapters, trustedTravel, cardPerks, insuranceTypes, insuranceProviders, airlineStatus, budgetAirlines, luggageCompared, airportToCity, railPasses, rentalCars, bookingSites, seatWidth, sportsGear, accessibleTravel, ...RIGHTS_HOWTOS, ...TRIP_HOWTOS, ...HEALTH_HOWTOS, ...PLAN_HOWTOS, ...ONWAY_HOWTOS, ...PEOPLE_HOWTOS];

import { BAG_FEES, BAG_FEES_READ, BAG_FEES_VARY, HEAVY_BAG_FEES } from './bag-fees';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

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
          flex: [0.9, 1.1, 1.1, 0.6, 2.6],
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

export const CHECKED_HOWTOS: TravelHowto[] = [checkedBagFees];

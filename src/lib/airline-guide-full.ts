/**
 * The full airline guides: fares and what's included, cabins, the fleet, where it flies, lounges,
 * loyalty, partners, tips and a short FAQ, for the US airlines people fly most and the big international
 * ones. Every other airline gets the lighter guide built from airline-guide-data.ts (see airline-guide.ts).
 *
 * Checked December 2026 against the airlines' own fare, bag, Wi-Fi and newsroom pages (aa.com news,
 * news.delta.com, southwest.com/airfare-types-benefits, jetblue.com/flying-with-us/fares-simplified,
 * news.alaskaair.com, aircanada.com, newsroom.lufthansagroup.com, corporate.airfrance.com,
 * singaporeair.com), with dated reporting (AwardWallet, The Points Guy, One Mile at a Time, Future Travel
 * Experience) where the airline's own page needs JavaScript. Rules for this file:
 * - no fees or prices: they change every few months, so say "a fee" and point to the airline;
 * - "most", "many" or "a growing share" rather than a count, unless the airline published the count;
 * - fare tables list only what the airline itself says each fare includes.
 *
 * Text takes **bold** and [label](/path) links (article-ui Rich).
 */
import type { LineIconName } from '@/components/line-icon';

export type AirlineFull = {
  /** Month the facts were last checked against the airline's pages. */
  checked: string;
  /** The airline's own website. */
  site: string;
  /** One line: who it suits best. */
  bestFor: string;
  pros: string[];
  cons: string[];
  /** What each fare includes, as a small table: the first column is the fare's name. */
  fares: { head: string[]; rows: string[][]; note?: string };
  /** A line before the fare table. */
  faresIntro: string;
  /** Cabins, two to four cards. */
  cabins: { icon: LineIconName; title: string; tag?: string; text: string }[];
  /** On board: Wi-Fi, screens and power, food and drink. */
  wifi: string;
  /** A few words for At a glance. */
  wifiShort: string;
  screens: string;
  food: string;
  fleet: string;
  /** Aircraft families flown, for At a glance ("Boeing 737"). */
  fleetShort: string;
  where: string;
  /** Who gets into its lounges, in a few lines. */
  lounges: string;
  loyalty: string;
  partners: string;
  tips: string[];
  faq: { q: string; a: string }[];
};

const DEC = 'December 2026';

export const AIRLINE_FULL: Record<string, AirlineFull> = {
  // ── United States ───────────────────────────────────────────────────────────────────────────
  AA: {
    checked: DEC,
    wifiShort: 'Free for AAdvantage members',
    site: 'https://www.aa.com',
    bestFor: 'Flyers based at its hubs, anyone heading to Latin America, and oneworld fans who want one network to Europe and Asia.',
    pros: ['The biggest network in the US, with many small cities on American Eagle', 'Fast free Wi-Fi for AAdvantage members', 'New Flagship Suite business seats with doors on its newest widebodies'],
    cons: ['Basic Economy now charges everyone, status holders too, to pick a seat', 'Checked bag fees went up again in 2026', 'Older planes still have small overhead bins and no seatback screens'],
    faresIntro: 'Economy comes in four versions. Long-haul flights add Premium Economy and Flagship Business; domestic flights have a two-cabin "First".',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Basic Economy**', 'Carry-on and personal item. Checked bags cost extra', 'Paid seat, or assigned at check-in', 'Very limited; boards last'],
        ['**Main Cabin**', 'Carry-on included; checked bag fee on most domestic and short-haul routes', 'Free standard seat', 'No change fee; pay any fare difference'],
        ['**Main Plus**', 'One checked bag included', 'Main Cabin Extra seat with more legroom', 'As Main Cabin, and boards earlier'],
        ['**Main Select**', 'One checked bag included', 'Main Cabin Extra seat', 'Refundable to the original payment'],
      ],
      note: 'Premium cabin passengers, AAdvantage status holders and most AAdvantage cardmembers (domestic) still check bags free. Fees differ by route; check aa.com before you fly.',
    },
    cabins: [
      { icon: 'users', title: 'Main Cabin', text: 'Standard economy. **Main Cabin Extra** rows add a few inches of legroom and come with Main Plus fares or status.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Long haul', text: 'A wider recliner with a leg rest, better meals and priority boarding, on most widebody flights.' },
      { icon: 'bed', title: 'Flagship Business', tag: 'Long haul', text: 'Lie-flat seats with aisle access. The newest planes have **Flagship Suite** seats with a closing door.' },
      { icon: 'plane', title: 'First (domestic)', text: 'Wider recliners on flights within the Americas, with drinks and a meal on longer flights.' },
    ],
    wifi: 'Free, fast Wi-Fi for AAdvantage members on most narrowbody planes; joining is free.',
    screens: 'Seatback screens on widebodies and the newest narrowbodies; otherwise stream to your own device. Power at most seats on mainline planes.',
    food: 'Free soft drinks and a snack in economy; food to buy on longer domestic flights; meals included on long-haul.',
    fleet: 'Boeing 737s and Airbus A319/A320/A321 families on short and medium routes, the long-range **A321XLR** on some transatlantic and premium transcontinental routes, and Boeing 787s and 777s long-haul. **American Eagle** regional jets fly to smaller cities.',
    fleetShort: 'Boeing 737, 777, 787 · Airbus A321',
    where: 'Hubs at **Dallas/Fort Worth** (by far its biggest), Charlotte, Chicago O\'Hare, Miami, Philadelphia, Phoenix, Washington National, Los Angeles and New York JFK. Miami is its gateway to Latin America and the Caribbean; Philadelphia and New York to Europe; Dallas and Los Angeles to Asia and the Pacific.',
    lounges: '**Admirals Club** at most hubs and big airports (membership, some cards, or oneworld status on international trips). **Flagship Lounges** at its big hubs for long-haul business and top-status flyers.',
    loyalty: 'AAdvantage earns miles from what you spend, and status comes from **Loyalty Points**, which you also earn from AAdvantage credit cards and partners. Award prices move with demand on American; partner awards are cheaper and more predictable.',
    partners: 'A founding member of **oneworld**, so miles and status work on British Airways, Iberia, Qatar Airways, Japan Airlines, Cathay Pacific, Qantas, Finnair and Alaska. Joint businesses with British Airways, Iberia, Finnair and Aer Lingus across the Atlantic.',
    tips: [
      'Book Main Cabin rather than Basic Economy if you care where you sit or might change plans; the difference is often small.',
      'Children 14 and under are seated next to an adult on the same booking at no extra cost.',
      'Look for the Flagship Suite seat map (doors on business seats) when picking a long-haul flight.',
      'Add your AAdvantage number before you fly to get free Wi-Fi.',
    ],
    faq: [
      { q: 'Does American charge for carry-on bags?', a: 'No. Every fare, Basic Economy included, gets a carry-on and a personal item.' },
      { q: 'Is the Wi-Fi free?', a: 'For AAdvantage members, yes, on most planes. Joining AAdvantage is free.' },
      { q: 'Can I pick a seat in Basic Economy?', a: 'Only by paying for it, even with status. Otherwise a seat is given at check-in.' },
    ],
  },

  DL: {
    checked: DEC,
    wifiShort: 'Free for SkyMiles members',
    site: 'https://www.delta.com',
    bestFor: 'People who value running on time and a consistent experience, especially from Atlanta, Minneapolis, Detroit, Salt Lake City and the East Coast.',
    pros: ['Fast free Wi-Fi for SkyMiles members on most of the fleet', 'Seatback screens on most mainline planes', 'Sky Club and Delta One lounges are among the best in the US'],
    cons: ['Awards priced by demand, so miles are often worth less than on rivals', 'Basic fares now in premium cabins too, which can surprise people', 'Sky Club access through Amex cards is limited to a set number of visits'],
    faresIntro: 'Each cabin now comes as **Basic**, **Classic** or **Extra**. Economy is "Delta Main"; then Delta Comfort, Delta First, Premium Select and Delta One.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Miles and upgrades'],
      rows: [
        ['**Basic**', 'Assigned after check-in (you can buy one)', 'A fee and an eCredit; no same-day changes', 'Fewer miles; no upgrades'],
        ['**Classic**', 'Choose at booking', 'No change fee on most fares; pay any fare difference', 'Normal miles; upgrades for Medallions'],
        ['**Extra**', 'Choose at booking', 'Most flexible: refunds and same-day changes', 'More miles, bonus perks'],
      ],
      note: 'Carry-ons are free on every fare. Checked bag fees apply in Delta Main on most domestic routes; Basic in a premium cabin usually includes one fewer bag than Classic.',
    },
    cabins: [
      { icon: 'users', title: 'Delta Main and Delta Comfort', text: 'Economy, and Delta Comfort (formerly Comfort+) with extra legroom, early boarding and free drinks.' },
      { icon: 'plane', title: 'Delta First', text: 'Recliners on domestic and short international flights, with meals on longer ones.' },
      { icon: 'luggage', title: 'Premium Select', tag: 'Long haul', text: 'Premium economy: a wider seat, leg rest and better meals.' },
      { icon: 'bed', title: 'Delta One', tag: 'Long haul', text: 'Lie-flat business, many with a closing door. Delta One fares get the Delta One Lounges and check-in, except Basic.' },
    ],
    wifi: 'Fast, free Delta Sync Wi-Fi for SkyMiles members on most domestic and many long-haul planes; free to join.',
    screens: 'Seatback screens on most mainline planes, with power at most seats.',
    food: 'Free snacks and soft drinks in economy; meals in premium cabins and on long-haul.',
    fleet: 'Airbus A220s, A320/A321neo family and Boeing 737-900s and 757s on domestic routes; Airbus A330s and A350s and Boeing 767s long-haul. Delta Connection regional jets serve smaller cities.',
    fleetShort: 'Airbus A220, A321, A350 · Boeing 737',
    where: 'Hubs at **Atlanta** (its home and the world\'s busiest airport), Minneapolis/St. Paul, Detroit, Salt Lake City, Seattle, Los Angeles, New York (JFK and LaGuardia) and Boston. Strong to Europe with Air France–KLM and Virgin Atlantic, and to Asia from Seattle, Los Angeles and Detroit.',
    lounges: '**Delta Sky Club** at most big US airports (paid membership, Amex Platinum or Delta Reserve with limited visits, or SkyTeam Elite Plus on international trips). **Delta One Lounges** at New York JFK, Los Angeles, Boston and Seattle for Delta One passengers.',
    loyalty: 'SkyMiles miles never expire. Status (Medallion) comes from **MQDs**, the dollars you spend with Delta and on Delta Amex cards. Award prices move with the cash fare, and Delta often runs flash sales on awards.',
    partners: 'A founding member of **SkyTeam**, with joint ventures with Air France–KLM and Virgin Atlantic to Europe, Korean Air to Asia, Aeroméxico to Mexico and a close partnership with LATAM in South America.',
    tips: [
      'Basic fares give you a seat only after check-in, so families should book Classic or buy seats.',
      'Sign in with your SkyMiles number to get free Wi-Fi and saved entertainment.',
      'Check the Delta app for the "Flight Status" and bag tracking; it\'s among the best airline apps.',
      'Award prices change a lot day to day; the flexible-dates view finds the cheap ones.',
    ],
    faq: [
      { q: 'What happened to Basic Economy?', a: 'It\'s now called Delta Main Basic, and Delta added Basic fares to First, Premium Select and Delta One too.' },
      { q: 'Is Delta Wi-Fi free?', a: 'Yes for SkyMiles members on planes with Delta Sync, which is most of the fleet.' },
      { q: 'Do SkyMiles expire?', a: 'No.' },
    ],
  },

  UA: {
    checked: DEC,
    wifiShort: 'Free for MileagePlus members',
    site: 'https://www.united.com',
    bestFor: 'International travellers: United flies to more countries than any other US airline, especially across the Pacific and from Newark to Europe.',
    pros: ['The biggest international network of any US airline', 'Free Wi-Fi for MileagePlus members, and Starlink on more than half of daily flights', 'Polaris business class and Polaris lounges are excellent'],
    cons: ['Basic Economy has no full-size carry-on on most routes', 'Award prices on its own flights move with demand', 'A mix of old and new planes, so the experience varies'],
    faresIntro: 'Economy comes as **Basic Economy** or **Economy**, with Economy Plus legroom rows on top. Premium Plus and Polaris on long haul, First on domestic flights.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Basic Economy**', 'Personal item only on most routes; checked bags cost extra', 'Assigned at check-in (or pay)', 'No changes; boards last'],
        ['**Economy**', 'Carry-on included; checked bag fee on most domestic routes', 'Free standard seat', 'No change fee on most fares'],
        ['**Economy Plus**', 'As Economy', 'Extra-legroom rows near the front', 'As Economy'],
        ['**Premium Plus, First, Polaris**', 'Checked bags included', 'Choose at booking', 'Depends on the fare'],
      ],
      note: 'MileagePlus Premier members and United cardmembers get a full-size carry-on in Basic Economy and a free checked bag on most fares.',
    },
    cabins: [
      { icon: 'users', title: 'Economy and Economy Plus', text: 'Standard economy, and Economy Plus with a few more inches of legroom.' },
      { icon: 'luggage', title: 'Premium Plus', tag: 'Long haul', text: 'Premium economy with a wider seat, leg rest and better meals.' },
      { icon: 'bed', title: 'Polaris', tag: 'Long haul', text: 'Lie-flat business with direct aisle access; the new **Polaris Studio** is a bigger suite at the front of new 787s.' },
      { icon: 'plane', title: 'First (domestic)', text: 'Recliners with meals on longer flights and free drinks.' },
    ],
    wifi: 'Free for MileagePlus members. Planes with Starlink, now more than half of daily flights, are fast enough to stream.',
    screens: 'Seatback screens on most mainline planes, with Bluetooth for your own headphones on the newest; power at most seats.',
    food: 'Free snacks and soft drinks; food to buy or pre-order in economy on flights over 900 miles; meals on long-haul.',
    fleet: 'Boeing 737s (including MAX) and Airbus A319/A320/A321neo on domestic routes, and Boeing 757, 767, 777 and 787 long-haul. United Express regional jets serve smaller cities.',
    fleetShort: 'Boeing 737, 777, 787 · Airbus A321neo',
    where: 'Hubs at **Chicago O\'Hare**, Denver, Houston, Newark, San Francisco, Washington Dulles, Los Angeles and Guam. San Francisco and Los Angeles lead to Asia and Australia, Newark and Washington to Europe, Africa and India, Houston to Latin America.',
    lounges: '**United Club** at hubs and big airports (membership, the United Club card, or Star Alliance Gold on international trips). **Polaris lounges** at its biggest hubs for long-haul business passengers.',
    loyalty: 'MileagePlus miles never expire. Status (Premier) comes from **PQPs and PQFs**: spend and flights. United award prices change with demand, but Star Alliance partner awards are priced by a chart.',
    partners: 'A founding member of **Star Alliance**: Lufthansa, Air Canada, ANA, Singapore, Swiss, Turkish and many more. Joint ventures with Lufthansa Group and Air Canada, ANA and Air New Zealand, plus a "Blue Sky" tie-up with JetBlue for earning and using miles on each other.',
    tips: [
      'In Basic Economy, only a personal item fits the rules on most routes; a cheap Economy fare is often worth it.',
      'The app\'s ConnectionSaver can hold a plane a few minutes for tight connections.',
      'Children under 12 sit next to an adult free, Basic Economy included, when booked together.',
      'Link your MileagePlus number to every booking for the free Wi-Fi.',
    ],
    faq: [
      { q: 'Can I take a carry-on in United Basic Economy?', a: 'Not a full-size one on most routes, only a personal item, unless you have Premier status or a United card.' },
      { q: 'Is United Wi-Fi free?', a: 'Yes for MileagePlus members, and fastest on Starlink planes.' },
      { q: 'What is Polaris?', a: 'United\'s long-haul business class, with lie-flat seats and its own lounges.' },
    ],
  },

  WN: {
    checked: DEC,
    wifiShort: 'Free for Rapid Rewards members',
    site: 'https://www.southwest.com',
    bestFor: 'Domestic flyers who like easy changes and no cancel fees, and families flying to Florida, Hawaii, Mexico and the Caribbean.',
    pros: ['No cancel fee on any fare; flight credits instead', 'Free Wi-Fi for Rapid Rewards members on every plane', 'Free snacks and soft drinks'],
    cons: ['Checked bags now cost extra on most fares', 'No first or business class', 'Not in an alliance and few international partners'],
    faresIntro: 'Since January 2026 every seat is assigned, and there are four fares. Bags are free only on **Choice Extra** or with status or a Southwest card.',
    fares: {
      head: ['Fare', 'Bags', 'Seat and boarding', 'Changes'],
      rows: [
        ['**Basic**', 'Checked bag fees apply', 'Standard seat at check-in; boards last', 'No cancel fee; credit expires after 6 months'],
        ['**Choice**', 'Checked bag fees apply', 'Standard seat at booking', 'Pay only the fare difference; free same-day change'],
        ['**Choice Preferred**', 'Checked bag fees apply', 'Preferred seat; groups 3–4', 'Refundable'],
        ['**Choice Extra**', 'Two checked bags free', 'Extra Legroom seat; group 1', 'Refundable; a premium drink on longer flights'],
      ],
      note: 'Rapid Rewards A-List members and Southwest cardmembers check their first bag free; A-List Preferred gets two.',
    },
    cabins: [
      { icon: 'users', title: 'Standard', text: 'Every plane has one cabin of economy seats, now assigned.' },
      { icon: 'up', title: 'Extra Legroom', text: 'Rows at the front and exit rows with more legroom; included in Choice Extra, otherwise for a fee.' },
      { icon: 'check', title: 'Preferred', text: 'Seats closer to the front; included with Choice Preferred.' },
    ],
    wifi: 'Free, unlimited Wi-Fi for Rapid Rewards members on every plane, sponsored by T-Mobile; Starlink is being added.',
    screens: 'No seatback screens: free movies, TV and live TV stream to your own device. Power ports are being added across the fleet.',
    food: 'Free snacks and soft drinks; alcohol to buy.',
    fleet: 'All Boeing 737s (-700, -800 and MAX 8), which keeps the experience the same on every flight.',
    fleetShort: 'Boeing 737 only',
    where: 'Point to point across the US rather than hub and spoke, with its biggest bases at **Dallas Love Field**, Houston Hobby, Chicago Midway, Baltimore, Denver, Las Vegas, Phoenix and Orlando. Also flies between the islands in Hawai\'i and to Mexico, Central America and the Caribbean.',
    lounges: 'Southwest has no lounges. Use a lounge network such as Priority Pass at the airport instead.',
    loyalty: 'Rapid Rewards points depend on the fare: 2 per dollar on Basic up to 14 on Choice Extra. Award prices follow the cash fare. The **Companion Pass** lets a companion fly with you for just taxes on every flight for up to two years.',
    partners: 'Not in an alliance. A few international partners, starting with Icelandair, let you connect and earn points; bag and seat benefits don\'t apply on partner flights.',
    tips: [
      'Pick Choice over Basic if plans might change: same-day changes are free and credits last 12 months.',
      'Check in when it opens to get a better standard seat on Basic.',
      'Add your Rapid Rewards number to the booking to get free Wi-Fi.',
      'Bags are no longer free for everyone, so price a bag in before you compare fares.',
    ],
    faq: [
      { q: 'Does Southwest still have open seating?', a: 'No. Since January 27, 2026, all seats are assigned.' },
      { q: 'Do bags still fly free on Southwest?', a: 'Only on Choice Extra fares, or with A-List status or a Southwest card.' },
      { q: 'Does Southwest charge to cancel?', a: 'No. You get a flight credit, or your money back on Choice Preferred and Choice Extra.' },
    ],
  },

  AS: {
    checked: DEC,
    wifiShort: 'Free (Starlink, rolling out)',
    site: 'https://www.alaskaair.com',
    bestFor: 'West Coast flyers, Hawai\'i trips, and Seattle flyers heading to Europe and Asia on its new long-haul flights.',
    pros: ['Free Starlink Wi-Fi, sponsored by T-Mobile', 'Atmos Rewards is one of the best US programs for partner awards', 'Friendly service and a young fleet'],
    cons: ['A smaller network outside the West Coast', 'Saver fares are strict', 'First class is a recliner, not a flat bed, on most routes'],
    faresIntro: 'Alaska sells **Saver**, **Main**, **Premium** and **First Class**. Since joining with Hawaiian, it shares one booking system and one loyalty program.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Boarding'],
      rows: [
        ['**Saver**', 'Assigned at check-in', 'No changes; cancel for a credit only in limited cases', 'Last'],
        ['**Main**', 'Choose at booking', 'No change fee; pay any fare difference', 'Normal'],
        ['**Premium**', 'Extra-legroom seats near the front', 'As Main', 'Earlier, with free drinks'],
        ['**First Class**', 'Wider seats up front', 'As Main', 'First; checked bags included'],
      ],
      note: 'Carry-ons are free on every fare. Checked bags cost extra in Saver and Main except with status or an Alaska card.',
    },
    cabins: [
      { icon: 'users', title: 'Main and Premium', text: 'Economy, with Premium rows that add legroom and free drinks.' },
      { icon: 'plane', title: 'First Class', text: 'Recliners up front with meals on longer flights.' },
      { icon: 'bed', title: 'Long-haul business', tag: 'Seattle', text: 'Lie-flat seats on the Boeing 787s flying from Seattle to Europe and Asia, and on Hawaiian\'s widebodies.' },
    ],
    wifi: 'Free Starlink Wi-Fi sponsored by T-Mobile, rolling out across the fleet; already on Hawaiian\'s widebodies.',
    screens: 'Stream free movies to your own device on most planes; power at most seats.',
    food: 'Free soft drinks and a snack; fresh food to buy; meals in First.',
    fleet: 'Boeing 737s (including MAX), Embraer 175s on Horizon and SkyWest, Boeing 787s for long-haul from Seattle, and Hawaiian\'s Airbus A330s and A321neos and Boeing 717s between the islands.',
    fleetShort: 'Boeing 737, 787 · Airbus A330',
    where: 'Hubs at **Seattle**, Portland, San Francisco, Los Angeles, Anchorage and Honolulu. From Seattle it now flies nonstop to London, Rome, Reykjavik, Tokyo and Seoul, with Paris and Athens planned for spring 2027.',
    lounges: '**Alaska Lounges** at Seattle, Portland, San Francisco, Los Angeles, Anchorage and New York JFK (membership, First Class on some routes, or oneworld status on international trips). Hawaiian\'s lounges in Hawai\'i.',
    loyalty: '**Atmos Rewards** replaced Mileage Plan and HawaiianMiles in 2025. You can choose to earn status by miles flown, segments or spend. Partner awards still use published prices, often good value.',
    partners: 'A member of **oneworld** (Hawaiian joined in April 2026), so it connects with American, British Airways, Japan Airlines, Qantas and Cathay Pacific, plus non-alliance partners like Icelandair and Condor.',
    tips: [
      'Saver is cheapest but you can\'t change it; book Main if your plans might move.',
      'Young children are seated next to an adult at no extra cost when booked together on one reservation.',
      'The Hawaiian brand still flies; book either on alaskaair.com.',
      'Check whether your flight has Starlink in the app; it\'s fast enough to stream.',
    ],
    faq: [
      { q: 'Are Alaska and Hawaiian the same airline now?', a: 'They run under one company, one operating certificate and one loyalty program, Atmos Rewards. Both brands still fly.' },
      { q: 'Is Alaska Wi-Fi free?', a: 'Yes on planes with Starlink, sponsored by T-Mobile.' },
      { q: 'Does Alaska fly to Europe?', a: 'Yes, from Seattle to London, Rome and Reykjavik, with more coming.' },
    ],
  },

  B6: {
    checked: DEC,
    wifiShort: 'Free for everyone',
    site: 'https://www.jetblue.com',
    bestFor: 'East Coast flyers, especially from New York and Boston, and anyone after a lie-flat seat to London or Paris without a full business-class price.',
    pros: ['A seatback screen at every seat and free snacks', 'Free Wi-Fi on every flight', 'Mint is one of the best business classes for the price'],
    cons: ['Checked bags cost extra on most fares', 'A small network, mostly from the East Coast', 'Not in an alliance'],
    faresIntro: 'Since July 2026 each cabin (Main, EvenMore, Mint, and soon BlueFirst) comes as **Base**, **Standard** or **Flex**.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Points'],
      rows: [
        ['**Base**', 'Not included', 'A fee to change; cancel for credit minus a fee', '1 per dollar'],
        ['**Standard**', 'Choose at booking', 'Free changes; cancel for travel credit', '3 per dollar'],
        ['**Flex**', 'Choose at booking', 'Free changes and same-day switches; refund to your card', '3 per dollar'],
      ],
      note: 'A carry-on is included on every fare. Checked bag fees apply in Main unless you have Mosaic status or a JetBlue card.',
    },
    cabins: [
      { icon: 'users', title: 'Main and EvenMore', text: 'Economy with roomier seats than most US airlines, and EvenMore rows with extra legroom and early boarding.' },
      { icon: 'bed', title: 'Mint', tag: 'Long haul and transcon', text: 'Lie-flat suites, some with a door, on transcontinental flights and to Europe.' },
      { icon: 'plane', title: 'BlueFirst', tag: 'Coming', text: 'A domestic first class for flights without Mint, being introduced from late 2026.' },
    ],
    wifi: 'Free Wi-Fi on every plane for every passenger.',
    screens: 'A seatback screen at every seat with free live TV and films; power at every seat on most planes.',
    food: 'Free snacks and soft drinks; meals and drinks in Mint.',
    fleet: 'Airbus A320s, A321s (including the long-range A321LR and A321neo) and A220s.',
    fleetShort: 'Airbus A220, A320, A321',
    where: 'Focus cities at **New York JFK**, Boston, Fort Lauderdale, Orlando and San Juan. Big in Florida and the Caribbean, with Mint transcontinental flights and A321LR flights to London, Paris, Amsterdam, Dublin and more.',
    lounges: 'Its first lounge, **BlueHouse**, is at New York JFK Terminal 5, for Mint and top-status customers or by paid entry.',
    loyalty: 'TrueBlue points don\'t expire and award prices follow the cash fare. **Mosaic** status comes from tiles you earn by flying and spending.',
    partners: 'Not in an alliance. The **Blue Sky** partnership with United lets you earn and use points and miles on each other\'s flights, and it partners with airlines like Icelandair, Qatar Airways and Emirates.',
    tips: [
      'Base fares don\'t include a seat; families should book Standard to sit together easily.',
      'Mint "Studio" seats at the front are the biggest; they cost extra.',
      'Add your TrueBlue number so points post and Blue Sky perks apply.',
    ],
    faq: [
      { q: 'Does JetBlue have free Wi-Fi?', a: 'Yes, for everyone on every flight.' },
      { q: 'Can I take a carry-on on a JetBlue Base fare?', a: 'Yes, a carry-on is included on every fare.' },
      { q: 'Is JetBlue part of United now?', a: 'No. They are separate airlines with a partnership called Blue Sky.' },
    ],
  },

  // ── Canada ──────────────────────────────────────────────────────────────────────────────────
  AC: {
    checked: DEC,
    wifiShort: 'Free for Aeroplan members (North America)',
    site: 'https://www.aircanada.com',
    bestFor: 'Anyone flying to or through Canada, and Aeroplan collectors heading to Europe and Asia on Star Alliance.',
    pros: ['Free Wi-Fi for Aeroplan members on North American and sun flights', 'Signature Class lie-flat business on all long-haul planes', 'US preclearance in Toronto, Montréal and Vancouver'],
    cons: ['Economy Basic includes only a personal item on North American routes', 'Service can be uneven', 'Toronto connections can be busy'],
    faresIntro: 'Economy comes as **Basic**, **Standard**, **Flex**, **Comfort** and **Latitude**, then Premium Economy and Business.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Economy Basic**', 'Personal item only on North America, Mexico and Caribbean routes', 'Assigned at check-in (fee to change)', 'No changes'],
        ['**Standard and Flex**', 'Carry-on included; checked bag on most international routes', 'Choose (Flex free; Standard for a fee on some)', 'Change for a fee (Standard) or free (Flex)'],
        ['**Comfort and Latitude**', 'Two checked bags', 'Choose at booking, preferred seats', 'Free changes; Latitude refundable'],
      ],
      note: 'Aeroplan Elite, Star Alliance Gold and Aeroplan premium cardmembers keep their bag benefits on every fare.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Standard seats, with Preferred seats near the front for a fee.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Long haul', text: 'A wider seat and better meals on widebodies.' },
      { icon: 'bed', title: 'Signature Class', tag: 'Long haul', text: 'Lie-flat business with aisle access on every widebody, with Signature Suite lounges in Toronto and Vancouver.' },
      { icon: 'plane', title: 'Business (North America)', text: 'Recliners on flights within North America.' },
    ],
    wifi: 'Free for Aeroplan members on Air Canada, Rouge and Express flights in North America, Mexico and the Caribbean, sponsored by Bell; paid on long-haul.',
    screens: 'Seatback screens on most mainline planes; Rouge streams to your own device.',
    food: 'Food to buy in economy on North American flights; meals included on long-haul.',
    fleet: 'Airbus A220s and A320 family and Boeing 737 MAX on North American routes, and Boeing 777s and 787s and Airbus A330s long-haul. **Air Canada Rouge** is its leisure arm; **Air Canada Express** flies regional routes.',
    fleetShort: 'Airbus A220, A321 · Boeing 737, 777, 787',
    where: 'Hubs at **Toronto Pearson**, Montréal, Vancouver and Calgary, flying to six continents. Vancouver is the gateway to Asia and Australia, Toronto and Montréal to Europe.',
    lounges: '**Maple Leaf Lounges** across Canada and at some US and international airports, and **Signature Suite** restaurants in Toronto and Vancouver for Signature Class.',
    loyalty: '**Aeroplan** has a published partner chart by distance, one of the best for Star Alliance business-class awards, and family sharing of points.',
    partners: 'A founding member of **Star Alliance**, with a transatlantic joint venture with United and the Lufthansa Group.',
    tips: [
      'Flying to the US? Clear US immigration in Canada before you fly, so leave extra time.',
      'Economy Basic means a personal item only on North American routes; Standard is often worth it.',
      'Add your Aeroplan number for free Wi-Fi.',
    ],
    faq: [
      { q: 'Can I take a carry-on on Air Canada Basic?', a: 'Not on flights within North America, Mexico or the Caribbean: only a personal item.' },
      { q: 'Is Air Canada Wi-Fi free?', a: 'Yes for Aeroplan members on North American and sun flights.' },
      { q: 'What is Rouge?', a: 'Air Canada\'s leisure airline, flying to sun spots and some European cities.' },
    ],
  },

  // ── Europe ──────────────────────────────────────────────────────────────────────────────────
  BA: {
    checked: DEC,
    wifiShort: 'Free messaging for Club members',
    site: 'https://www.britishairways.com',
    bestFor: 'London-based travellers and anyone connecting at Heathrow, and Avios collectors.',
    pros: ['Flies to more than 200 places, mostly from Heathrow', 'Club Suite business with a door on most long-haul planes', 'Avios are easy to earn and spend across many airlines'],
    cons: ['High taxes and surcharges on award tickets', 'Short-haul economy is basic', 'Heathrow Terminal 5 can be crowded'],
    faresIntro: 'Short-haul economy is **Euro Traveller**, with hand-baggage-only and checked-bag fares; **Club Europe** is short-haul business. Long-haul has World Traveller, World Traveller Plus, Club and First.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Euro Traveller, hand baggage**', 'A cabin bag and a small personal item', 'For a fee, or free at check-in', 'Strict'],
        ['**Euro Traveller, with bag**', 'Adds one checked bag', 'For a fee, or free at check-in', 'Depends on the fare'],
        ['**World Traveller (long haul)**', 'One checked bag usually included', 'For a fee before check-in', 'Depends on the fare'],
        ['**Club Europe, Club, First**', 'Extra bags and lounge access', 'Free to choose', 'More flexible'],
      ],
      note: 'BA allows a cabin bag on every fare. Fees and allowances depend on route and status; check britishairways.com.',
    },
    cabins: [
      { icon: 'users', title: 'World Traveller', text: 'Long-haul economy with meals and drinks included.' },
      { icon: 'luggage', title: 'World Traveller Plus', tag: 'Long haul', text: 'Premium economy with a wider seat and its own cabin.' },
      { icon: 'bed', title: 'Club', tag: 'Long haul', text: 'Lie-flat business; the **Club Suite** with a door is on most of the fleet.' },
      { icon: 'plane', title: 'First', tag: 'Long haul', text: 'A small first class cabin on some 777s, 787s and A380s.' },
    ],
    wifi: 'Wi-Fi on most planes, with free messaging for British Airways Club members. Free Starlink Wi-Fi for everyone is being fitted across the fleet by 2028.',
    screens: 'Seatback screens on long-haul; stream to your own device on short-haul.',
    food: 'Free water and a snack on short-haul economy, with more to buy; meals and drinks included on long-haul.',
    fleet: 'Airbus A320 family on short-haul (A319 to A321neo), and Boeing 777, 787 and Airbus A350 and A380 long-haul. BA CityFlyer flies from London City; BA Euroflyer from Gatwick.',
    fleetShort: 'Airbus A320, A350, A380 · Boeing 777, 787',
    where: 'Mostly from **London Heathrow** Terminal 5, with leisure flights from Gatwick and short business routes from London City. It has the biggest transatlantic schedule of any European airline.',
    lounges: '**Galleries Club** and **Galleries First** at Heathrow and Gatwick, and the **Concorde Room** at Heathrow for First. oneworld Sapphire and Emerald status get in on oneworld flights.',
    loyalty: 'The **British Airways Club** earns and spends Avios, shared with Iberia, Aer Lingus, Qatar Airways and others. Use **Reward Flight Saver** to cap the taxes on short-haul awards, and **Household Accounts** to pool Avios.',
    partners: 'A founding member of **oneworld**, part of IAG with Iberia, Vueling and Aer Lingus, and a transatlantic joint business with American, Iberia, Finnair and Aer Lingus.',
    tips: [
      'Avios awards from the UK carry big surcharges on long-haul; partners like Iberia, Aer Lingus and Qatar can be cheaper.',
      'Seats are free at check-in on most fares; pay only if you need to sit together.',
      'Join the British Airways Club for free messaging on board.',
    ],
    faq: [
      { q: 'Can I take a cabin bag on BA\'s cheapest fare?', a: 'Yes. BA includes a cabin bag and a personal item on every fare, even hand-baggage-only.' },
      { q: 'What is Club Suite?', a: 'BA\'s newest business class seat, with a closing door, on most long-haul planes.' },
      { q: 'Are Avios and BA miles the same?', a: 'Yes. BA\'s points are called Avios and are shared with Iberia, Aer Lingus, Qatar and Finnair.' },
    ],
  },

  LH: {
    checked: DEC,
    wifiShort: 'Paid packages',
    site: 'https://www.lufthansa.com',
    bestFor: 'Travellers through Frankfurt and Munich, and Star Alliance flyers who want lots of connections in Europe.',
    pros: ['A huge network across Europe and beyond with its group airlines', 'Allegris, its new long-haul cabins, on more and more routes', 'The First Class Terminal in Frankfurt is one of the best airport experiences anywhere'],
    cons: ['Economy Basic and Light fares are strict on bags and changes', 'Old and new long-haul cabins side by side', 'Award tickets carry high surcharges'],
    faresIntro: 'In Europe, economy comes as **Basic**, **Light**, **Classic** and **Flex**; Business has three fares too. Long-haul adds Premium Economy and First.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Economy Basic**', 'Personal item only', 'Assigned at check-in', 'None'],
        ['**Economy Light**', 'Cabin bag; no checked bag', 'For a fee', 'For a fee'],
        ['**Economy Classic**', 'Cabin bag and a checked bag', 'Free to choose', 'For a fee'],
        ['**Economy Flex**', 'Cabin bag and a checked bag', 'Free to choose', 'Free'],
      ],
      note: 'Economy Basic is being added on selected European routes from May 2026. The same fares apply on SWISS, Austrian, Brussels and other Lufthansa Group airlines.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Standard seats; on Allegris planes, some rows have more legroom for a fee.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Long haul', text: 'A wider seat and better meals.' },
      { icon: 'bed', title: 'Business', tag: 'Long haul', text: 'Lie-flat seats; the newer **Allegris** cabin has seats with doors and extra space for a fee.' },
      { icon: 'plane', title: 'First', tag: 'Long haul', text: 'On some 747s and new Allegris planes, with the First Class Terminal in Frankfurt.' },
    ],
    wifi: 'Wi-Fi on most planes, sold in packages.',
    screens: 'Seatback screens on long-haul; stream to your own device on short-haul.',
    food: 'A free drink and snack on short-haul; meals included on long-haul.',
    fleet: 'Airbus A320 family on short-haul; Airbus A350 and A380 and Boeing 747-8 and 787-9 long-haul, with Allegris on new A350s and 787s and some retrofits.',
    fleetShort: 'Airbus A320, A350 · Boeing 747, 787',
    where: 'Hubs at **Frankfurt** and **Munich**. The Lufthansa Group adds Zurich (SWISS), Vienna (Austrian), Brussels and Rome (ITA Airways).',
    lounges: '**Business**, **Senator** and **First Class Lounges** in Frankfurt and Munich, plus the **First Class Terminal** in Frankfurt. Star Alliance Gold gets in on Star Alliance flights.',
    loyalty: '**Miles & More** is shared by Lufthansa, SWISS, Austrian and Brussels. Status depends on Points and Qualifying Points earned by flying.',
    partners: 'A founding member of **Star Alliance**, with a transatlantic joint venture with United and Air Canada.',
    tips: [
      'Check which cabin your flight has: Allegris is a big step up, but older planes still fly many routes.',
      'Economy Basic is personal item only; pick Light if you need a cabin bag.',
      'Use Frankfurt\'s Lufthansa app for gate changes; the airport is big.',
    ],
    faq: [
      { q: 'What is Allegris?', a: 'Lufthansa\'s new long-haul cabins in every class, on newer A350s and 787s and some refitted planes.' },
      { q: 'Can I take a cabin bag on Lufthansa Economy Basic?', a: 'No, only a personal item. Economy Light includes a cabin bag.' },
      { q: 'Are SWISS and Austrian the same as Lufthansa?', a: 'They\'re part of the Lufthansa Group and share Miles & More, with their own brands and service.' },
    ],
  },

  AF: {
    checked: DEC,
    wifiShort: 'Free for Flying Blue members',
    site: 'https://www.airfrance.com',
    bestFor: 'Travellers to Paris and onward to Africa, the Middle East and Asia, and Flying Blue collectors.',
    pros: ['Free fast Wi-Fi for Flying Blue members', 'Good meals, with wine and Champagne', 'La Première is one of the most exclusive first classes'],
    cons: ['Charles de Gaulle connections can be long', 'Light fares are hand baggage only', 'Award taxes can be high'],
    faresIntro: 'Economy comes as **Light**, **Standard** and **Flex**; then Premium, Business and La Première.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Light**', 'Cabin bag and accessory; no checked bag', 'For a fee', 'Limited'],
        ['**Standard**', 'Adds a checked bag', 'For a fee before check-in', 'For a fee'],
        ['**Flex**', 'Adds a checked bag', 'Free to choose', 'Free changes and refunds'],
      ],
      note: 'Flying Blue Elite and SkyTeam Elite members get extra bags on most fares.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'With meals and drinks on long-haul.' },
      { icon: 'luggage', title: 'Premium', tag: 'Long haul', text: 'Premium economy with a fixed-shell seat and better meals.' },
      { icon: 'bed', title: 'Business', tag: 'Long haul', text: 'Lie-flat seats with aisle access, newer ones with a door.' },
      { icon: 'plane', title: 'La Première', tag: 'Long haul', text: 'A four-seat first class on some Boeing 777s, with its own lounge in Paris.' },
    ],
    wifi: 'Free Starlink Wi-Fi for Flying Blue members, fitted to most of the fleet in 2026; joining is free.',
    screens: 'Seatback screens on long-haul.',
    food: 'Free snacks and drinks on short-haul; meals with wine on long-haul.',
    fleet: 'Airbus A220s and A320 family in Europe; Airbus A350s and Boeing 777s and 787s long-haul.',
    fleetShort: 'Airbus A220, A350 · Boeing 777, 787',
    where: 'Hub at **Paris Charles de Gaulle**, with domestic flights from Orly, to around 200 places. Strong in Africa, the Caribbean and French overseas territories.',
    lounges: 'Air France lounges at Charles de Gaulle (2E and 2F) and abroad, and La Première lounge in Paris. SkyTeam Elite Plus gets in on SkyTeam flights.',
    loyalty: '**Flying Blue** is shared with KLM. Monthly **Promo Rewards** cut award prices on selected routes, and miles are easy to transfer from cards.',
    partners: 'A founding member of **SkyTeam**, with a transatlantic joint venture with Delta, KLM and Virgin Atlantic.',
    tips: [
      'Allow time at Charles de Gaulle: terminals are far apart.',
      'Join Flying Blue before you fly to get the free Wi-Fi.',
      'Look at Promo Rewards each month for cheap award seats.',
    ],
    faq: [
      { q: 'Is Air France Wi-Fi free?', a: 'Yes for Flying Blue members, on planes fitted with Starlink.' },
      { q: 'Is Air France the same as KLM?', a: 'They\'re one group with one loyalty program, Flying Blue, but two airlines and hubs.' },
      { q: 'Does Light include a checked bag?', a: 'No, only a cabin bag and an accessory.' },
    ],
  },

  // ── Middle East and Asia ────────────────────────────────────────────────────────────────────
  EK: {
    checked: DEC,
    wifiShort: 'Free Starlink, rolling out',
    site: 'https://www.emirates.com',
    bestFor: 'Long-haul trips via Dubai to the Middle East, India, Africa, Asia and Australia, and anyone who wants to try the A380.',
    pros: ['The A380 experience, including showers in first class', 'Generous bags on most fares', 'Free chauffeur drive with business and first on most fares'],
    cons: ['Not in an alliance', 'High surcharges on award tickets', 'Long connections in Dubai on some routes'],
    faresIntro: 'Fares come as **Special**, **Saver**, **Flex** and **Flex Plus**, each with different bags, seats, miles and change rules.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Miles'],
      rows: [
        ['**Special**', 'For a fee', 'Fee to change; often no refund', 'Fewest'],
        ['**Saver**', 'For a fee', 'Fee to change', 'More'],
        ['**Flex**', 'Standard seat free', 'Lower change fees', 'More'],
        ['**Flex Plus**', 'Free seat choice', 'Free changes and refunds', 'Most'],
      ],
      note: 'Bags use a weight allowance on most routes and two pieces to and from the Americas and parts of Africa. The amount depends on cabin and fare.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Meals and drinks included, with a big seatback screen.' },
      { icon: 'luggage', title: 'Premium Economy', text: 'A wider seat on A380s, A350s and some 777s.' },
      { icon: 'bed', title: 'Business', text: 'Lie-flat seats; on the A380, an onboard lounge with a bar.' },
      { icon: 'plane', title: 'First', text: 'Private suites on the A380 and 777, with showers on the A380.' },
    ],
    wifi: 'Free Starlink Wi-Fi for everyone is being fitted across the fleet through 2027; elsewhere, Wi-Fi is sold in packages.',
    screens: '**ice**, a large seatback screen with thousands of channels, at every seat.',
    food: 'Meals and drinks included in every cabin.',
    fleet: 'All widebodies: Airbus A380s and Boeing 777s, plus new Airbus A350s. Its partner **flydubai** flies narrowbodies from Dubai.',
    fleetShort: 'Airbus A380, A350 · Boeing 777',
    where: 'Everything flies from **Dubai**, linking Europe, the Americas, Africa, the Middle East, India, Asia and Australia.',
    lounges: '**Emirates lounges** across Dubai\'s Terminal 3 and at many airports abroad, for business and first passengers and Skywards Gold and Platinum.',
    loyalty: '**Emirates Skywards** miles; Skywards Miles can also be earned on flydubai and partners. Surcharges on award tickets can be high.',
    partners: 'Not in an alliance, but codeshares with flydubai, Qantas, United, Air Canada and many more.',
    tips: [
      'Choose an A380 flight if you can: it\'s quieter and roomier.',
      'Business and first fares above Special usually include free chauffeur drive to and from the airport.',
      'Dubai stopovers are easy to add when you book.',
    ],
    faq: [
      { q: 'Is Emirates in an alliance?', a: 'No, but it has many partner airlines.' },
      { q: 'Is Emirates Wi-Fi free?', a: 'Free Starlink Wi-Fi is coming to the whole fleet; older planes sell packages.' },
      { q: 'How much luggage can I take?', a: 'It depends on cabin, fare and route; most routes use a weight allowance.' },
    ],
  },

  QR: {
    checked: DEC,
    wifiShort: 'Free on Starlink planes',
    site: 'https://www.qatarairways.com',
    bestFor: 'Long-haul trips through Doha to Asia, Africa, the Middle East and Australia, and anyone hunting for an excellent business class.',
    pros: ['Qsuite, a business-class suite with a door, on many routes', 'Hamad International is an easy, modern place to connect', 'Avios-based Privilege Club works with BA and Iberia'],
    cons: ['Not every route has Qsuite', 'Award surcharges are lower than some but not zero', 'Night connections in Doha are common'],
    faresIntro: 'Economy comes as **Classic**, **Convenience** and **Comfort**; Business as **Classic**, **Comfort** and **Elite**.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Avios'],
      rows: [
        ['**Economy Classic**', 'For a fee', 'Fee to change', 'Fewest'],
        ['**Economy Convenience**', 'Free standard seat', 'Lower change fee', 'More'],
        ['**Economy Comfort**', 'Free seat choice', 'Free changes', 'Most'],
      ],
      note: 'Bag allowances depend on fare and route; the Americas use pieces, most other routes a weight allowance.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Meals and drinks included and a seatback screen.' },
      { icon: 'bed', title: 'Business (Qsuite)', text: 'Lie-flat suites with doors; centre suites can join into a double or a quad.' },
      { icon: 'plane', title: 'First', text: 'On some A380 routes only.' },
    ],
    wifi: 'Free Starlink Wi-Fi on a growing share of its Boeing 777s and Airbus A350s; other planes sell packages.',
    screens: 'Seatback screens with **Oryx One** entertainment.',
    food: 'Meals and drinks included in every cabin; dine on demand in business.',
    fleet: 'Mostly widebodies: Boeing 777s and 787s and Airbus A350s and A380s, plus A320s and 737s regionally. Qsuite Next Gen is planned for the Boeing 777-9.',
    fleetShort: 'Boeing 777, 787 · Airbus A350, A380',
    where: 'Everything flies from **Doha** Hamad International to more than 170 places.',
    lounges: 'The **Al Mourjan** business lounges (including The Garden) and **Al Safwa** first lounge in Doha; oneworld status gets in on oneworld flights.',
    loyalty: '**Privilege Club** collects **Avios**, which you can move to and from British Airways, Iberia, Aer Lingus and Finnair.',
    partners: 'A member of **oneworld**, with American, British Airways, Cathay Pacific, Japan Airlines and Qantas.',
    tips: [
      'Check the seat map for Qsuite before you book business.',
      'Long connection? Doha stopover packages and the airport hotel are easy add-ons.',
      'Avios move both ways with British Airways, so look for the cheapest award on each.',
    ],
    faq: [
      { q: 'What is Qsuite?', a: 'Qatar Airways\' business class suite with a sliding door.' },
      { q: 'Is Qatar Airways in an alliance?', a: 'Yes, oneworld.' },
      { q: 'Does Qatar Airways have free Wi-Fi?', a: 'On planes with Starlink, which is a growing share of the widebody fleet.' },
    ],
  },

  SQ: {
    checked: DEC,
    wifiShort: 'Free for KrisFlyer members',
    site: 'https://www.singaporeair.com/en_UK/us/home/',
    bestFor: 'Long-haul trips to and through Singapore, and travellers after excellent service in every cabin.',
    pros: ['Free Wi-Fi for KrisFlyer members in every cabin', 'The world\'s longest nonstop flights, to New York', 'Book the Cook meals in premium cabins'],
    cons: ['Fares are often higher than rivals', 'Lite fares are strict', 'Its new cabins don\'t arrive until 2027'],
    faresIntro: 'Economy comes as **Lite**, **Standard** and **Flexi**, then Premium Economy, Business and First/Suites.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Miles'],
      rows: [
        ['**Economy Lite**', 'For a fee', 'Fee; no refund', 'Fewest'],
        ['**Economy Standard**', 'Standard seat free', 'Fee to change', 'More'],
        ['**Economy Flexi**', 'Free seat choice', 'Free changes', 'Most'],
      ],
      note: 'Checked bags are included on most fares; the amount depends on fare and route.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Meals and drinks included and seatback screens.' },
      { icon: 'luggage', title: 'Premium Economy', text: 'A wider seat with a leg rest, plus Book the Cook.' },
      { icon: 'bed', title: 'Business', text: 'Wide lie-flat seats; the newest are on A350s and 787-10s.' },
      { icon: 'plane', title: 'First and Suites', text: 'Suites with a separate bed on the A380, First on some 777s.' },
    ],
    wifi: 'Free unlimited Wi-Fi for KrisFlyer members in every cabin; Starlink is coming.',
    screens: 'Seatback screens with **KrisWorld**.',
    food: 'Meals and drinks in every cabin; Book the Cook lets premium cabins pick a dish before they fly.',
    fleet: 'Airbus A350s (including the ultra-long-range A350-900ULR), A380s, Boeing 777s and 787-10s, and 737 MAX regionally. New Boeing 777-9s with all-new cabins are due from late 2027. **Scoot** is its low-cost arm.',
    fleetShort: 'Airbus A350, A380 · Boeing 777, 787',
    where: 'Everything flies from **Singapore Changi**, to Asia, Australia, Europe, the US and Africa.',
    lounges: '**SilverKris** lounges, plus **The Private Room** at Changi for first and Suites passengers. Star Alliance Gold gets in on Star Alliance flights.',
    loyalty: '**KrisFlyer** miles expire after three years. Saver awards are priced on a chart and are much easier to find for KrisFlyer members than for partners.',
    partners: 'A member of **Star Alliance**, with close ties to Air India, which Singapore Airlines part-owns.',
    tips: [
      'Join KrisFlyer before you fly for free Wi-Fi.',
      'Changi is worth arriving early for: Jewel has the Rain Vortex waterfall.',
      'Book the Cook up to 24 hours before departure in Premium Economy and above.',
    ],
    faq: [
      { q: 'Is Singapore Airlines Wi-Fi free?', a: 'Yes, unlimited for KrisFlyer members in all cabins.' },
      { q: 'What is the world\'s longest flight?', a: 'Singapore Airlines\' nonstop from Singapore to New York on the A350-900ULR.' },
      { q: 'Is Scoot the same as Singapore Airlines?', a: 'Scoot is its low-cost airline, with paid bags and meals.' },
    ],
  },
};

export const airlineFull = (code: string): AirlineFull | undefined => AIRLINE_FULL[code];

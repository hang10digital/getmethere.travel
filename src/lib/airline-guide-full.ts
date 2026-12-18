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
  /**
   * Data health pass (Dec 2026): the day every fact was read on the pages in `sources`. With at least one of the
   * airline's own pages listed, the guide counts as verified (readConfidence).
   */
  read?: string;
  sources?: { label: string; url: string }[];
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
    read: '2026-12-18',
    sources: [
      { label: 'American Airlines: Basic Economy', url: 'https://www.aa.com/i18n/travel-info/experience/seats/basic-economy.jsp' },
      { label: 'American Airlines: checked bag policy', url: 'https://www.aa.com/i18n/travel-info/baggage/checked-baggage-policy.jsp' },
      { label: 'American Airlines: Main Cabin', url: 'https://www.aa.com/i18n/travel-info/experience/seats/main-cabin.html' },
      { label: 'American Airlines: free Wi-Fi for AAdvantage members (6 Jan 2026)', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-launches-FREE-high-speed-Wi-Fi-sponsored-by-ATT-available-on-more-aircraft-than-any-other-carrier-in-the-world/default.aspx' },
      { label: 'American Airlines: premium 777-300ER and Flagship Suite (2 Sep 2026)', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-unveils-its-premium-configured-Boeing-777-300ER-FLT-09/default.aspx' },
      { label: 'American Airlines: Admirals Club membership', url: 'https://www.aa.com/i18n/travel-info/clubs/admirals-club-membership.html' },
      { label: 'American Airlines: Flagship lounges', url: 'https://www.aa.com/web/i18n/travel-info/clubs/flagship-lounge.html' },
      { label: 'Wikipedia: American Airlines (hubs, joint businesses)', url: 'https://en.wikipedia.org/wiki/American_Airlines' },
      { label: 'Wikipedia: American Airlines fleet', url: 'https://en.wikipedia.org/wiki/American_Airlines_fleet' },
    ],
    wifiShort: 'Free for AAdvantage members',
    site: 'https://www.aa.com',
    bestFor: 'Flyers based at its ten hubs, anyone heading to Latin America and the Caribbean, and oneworld fans who want one network to Europe and Asia.',
    pros: [
      'The biggest mainline fleet in the US (about 1,030 jets), with small cities covered by American Eagle',
      'Free high-speed Wi-Fi for AAdvantage members on nearly every flight since early 2026',
      'Flagship Suite business seats with doors on its 777-300ERs, new 787-9s and A321XLRs',
      'A free carry-on on every fare, Basic Economy included',
    ],
    cons: [
      'Basic Economy no longer earns miles or Loyalty Points (tickets bought from 17 Dec 2025)',
      'Checked bags went up twice in 2026: $45 online for the first bag in Main Cabin, $50 in Basic Economy',
      'Status members lose free seats and upgrades on Basic Economy tickets bought from 18 May 2026',
    ],
    faresIntro:
      'Economy is sold as **Basic Economy**, **Main Cabin** and **Main Plus**; long-haul flights add **Premium Economy** and **Flagship Business**, and flights within the Americas have a two-cabin **First**. Every fare includes a carry-on and a personal item.',
    fares: {
      head: ['Fare', 'Checked bag (US domestic)', 'Seat', 'Changes', 'Miles'],
      rows: [
        ['**Basic Economy**', '$50 online, $55 at the airport', 'Fee, or free at check-in', 'None after 24 hours (members can cancel for a credit, minus a fee)', 'None'],
        ['**Main Cabin**', '$45 online, $50 at the airport', 'Free standard seat', 'No change fee; pay any fare difference', 'Yes'],
        ['**Main Plus**', 'One extra free bag', 'Main Cabin Extra legroom seat', 'As Main Cabin', 'Yes'],
        ['**Premium Economy, First, Business**', 'Two free bags', 'Free', 'As Main Cabin or better', 'Yes'],
      ],
      note: 'Second bag $55 online in Main Cabin, $60 in Basic Economy; a third bag is $200. Bags up to 50 lb (23 kg) and 62 in; 70 lb (32 kg) free in First and Business. Free bags also for AAdvantage status, oneworld status, eligible AAdvantage cardmembers on domestic trips and active US military. Read on aa.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Main Cabin', text: 'Standard economy with a free seat choice, free snacks and soft drinks, and free movies on screen or your device. **Main Cabin Extra** rows add legroom for a fee or with Main Plus.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Long haul', text: 'A wider recliner with a leg rest, better meals and two free checked bags.' },
      { icon: 'bed', title: 'Flagship Business and Suite', tag: 'Long haul', text: 'Lie-flat seats with aisle access. **Flagship Suite** seats with a closing door are on the 777-300ER (70 per plane), the premium 787-9 and the A321XLR.' },
      { icon: 'plane', title: 'First (domestic)', text: 'Wider recliners on flights within the Americas, with two free bags (70 lb each). Flagship First ends on the 777-300ER from 19 Nov 2026 and on transcontinental routes from 28 Mar 2027.' },
    ],
    wifi:
      'Free high-speed Wi-Fi (sponsored by AT&T) for AAdvantage members since January 2026: every narrowbody and two-class regional jet, plus the new 787s, covering more than 2 million flights a year. Log in at aainflight.com with your AAdvantage number; joining is free.',
    screens: 'Free movies and TV on seatback screens where fitted, or streamed to your own device.',
    food: 'Snacks and soft drinks are always free in Main Cabin; other food and drinks are free or for sale depending on the route.',
    fleet:
      'About **1,030 mainline jets** (June 2026), the second-largest airline fleet in the world: **Airbus A319, A320 and A321** (including the A321neo and the long-range **A321XLR**), **Boeing 737s**, and **Boeing 777s and 787s** on long-haul routes, plus regional jets flown as **American Eagle**.',
    fleetShort: 'Airbus A320 family · Boeing 737, 777, 787',
    where:
      'Ten hubs: **Dallas/Fort Worth** (its biggest), Charlotte, Chicago O\'Hare, Los Angeles, Miami, New York JFK and LaGuardia, Philadelphia, Phoenix and Washington National. Miami is its gateway to Latin America and the Caribbean, Philadelphia and JFK to Europe, and Los Angeles and Dallas to Asia and the Pacific.',
    lounges:
      '**Admirals Club**: nearly 50 lounges plus more than 60 partner lounges. Get in with a membership ($1,200 to $1,400 a year by status), the Citi / AAdvantage Executive card, or a $79 day pass on a same-day American or oneworld flight. **Flagship lounges** (Chicago O\'Hare, Dallas/Fort Worth, Los Angeles, Miami, Philadelphia) are for business and first passengers on long-haul and transcontinental flights, top AAdvantage and Atmos status on international trips, and oneworld Emerald and Sapphire; a $150 single visit pass is sold too.',
    loyalty:
      '**AAdvantage** is free to join and is what unlocks free Wi-Fi. Status comes from **Loyalty Points**, earned on flights, AAdvantage credit cards and partners, but Basic Economy tickets bought from 17 Dec 2025 earn no miles or Loyalty Points at all.',
    partners:
      'A founding member of **oneworld**, so miles and status work on British Airways, Iberia, Qatar Airways, Japan Airlines, Cathay Pacific, Qantas, Finnair and Alaska. Across the Atlantic it shares flights and revenue with **British Airways, Iberia, Finnair and Aer Lingus** (the Atlantic Joint Business).',
    tips: [
      'Book Main Cabin rather than Basic Economy if you want miles, a seat you choose or the option to change: Basic Economy now earns nothing.',
      'Pay for bags online before you reach the airport: it\'s $5 cheaper per bag.',
      'Children under 15 are seated next to at least one adult on the booking for free, even in Basic Economy.',
      'Add your AAdvantage number to the booking and log in at aainflight.com on board for free Wi-Fi.',
      'Look for the 777-300ER, premium 787-9 or A321XLR when you want a Flagship Suite with a door.',
    ],
    faq: [
      { q: 'Does American charge for carry-on bags?', a: 'No. Every fare, Basic Economy included, gets a carry-on and a personal item.' },
      { q: 'How much is a checked bag on American?', a: 'On US domestic flights, $45 online or $50 at the airport in Main Cabin, and $50 online or $55 in Basic Economy. The second bag is $10 more.' },
      { q: 'Is American Airlines Wi-Fi free?', a: 'Yes for AAdvantage members, on nearly every flight since early 2026. Joining is free.' },
      { q: 'Does Basic Economy earn miles on American?', a: 'No. Tickets bought from 17 December 2025 earn no AAdvantage miles or Loyalty Points.' },
      { q: 'How much is an Admirals Club day pass?', a: '$79 (or 7,900 miles), with a same-day American or oneworld boarding pass; up to three children under 18 come in free.' },
    ],
  },

  DL: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Delta: fares (Basic, Classic, Extra)', url: 'https://www.delta.com/us/en/booking-information/fare-classes-and-tickets/fares-and-discounts' },
      { label: 'Delta News Hub: expanded Basic fares (8 Jul 2026)', url: 'https://news.delta.com/what-know-about-deltas-expanded-basic-fare-options-available-now' },
      { label: 'Delta: baggage and travel fees', url: 'https://www.delta.com/us/en/baggage/overview' },
      { label: 'Delta News Hub: Wi-Fi across Asia-Pacific (Oct 2026)', url: 'https://news.delta.com/delta-expands-wi-fi-across-asia-pacific-routes-completing-global-connectivity-map.md' },
      { label: 'Delta: Sky Club access', url: 'https://www.delta.com/us/en/delta-sky-club/access' },
      { label: 'Delta: Delta One Lounge', url: 'https://www.delta.com/us/en/delta-sky-club/delta-one-lounge' },
      { label: 'Delta: onboard experience', url: 'https://www.delta.com/us/en/onboard/overview' },
      { label: 'Delta News Hub: Delta Sync seatback (Oct 2026)', url: 'https://news.delta.com/mediakit/delta-sync-wi-fi-and-seatback-deltas-connected-onboard-experience' },
      { label: 'Wikipedia: Delta Air Lines (hubs)', url: 'https://en.wikipedia.org/wiki/Delta_Air_Lines' },
      { label: 'Wikipedia: Delta Air Lines fleet', url: 'https://en.wikipedia.org/wiki/Delta_Air_Lines_fleet' },
      { label: 'Wikipedia: SkyMiles', url: 'https://en.wikipedia.org/wiki/SkyMiles' },
    ],
    wifiShort: 'Free for SkyMiles members',
    site: 'https://www.delta.com',
    bestFor: 'People who value a consistent experience and free Wi-Fi almost everywhere, especially from Atlanta, Minneapolis, Detroit, Salt Lake City, Seattle and New York.',
    pros: [
      'Free Delta Sync Wi-Fi for SkyMiles members on about 1,300 planes, more than 95% of the fleet',
      'SkyMiles never expire',
      'Delta One Lounges at New York JFK, Boston, Los Angeles and Seattle',
    ],
    cons: [
      'Main Basic earns no miles, has no seat until check-in and can\'t get into Sky Clubs',
      'Basic fares now exist in First, Premium Select and Delta One too, with fewer bags and no upgrades',
      'Amex Platinum cardholders get only 10 Sky Club visits a year (15 with the Delta Reserve)',
    ],
    faresIntro:
      'Every cabin (**Delta Main**, **Delta Comfort**, **Delta First**, **Delta Premium Select** and **Delta One**) is sold as **Basic**, **Classic** or **Extra**. The plane and service are the same; the fare decides your seat, bags, changes and miles.',
    fares: {
      head: ['Fare', 'Seat', 'Checked bags', 'Changes', 'Miles and upgrades'],
      rows: [
        ['**Main Basic**', 'Given after check-in (paid in some cases)', '$45 first bag, $55 second (domestic)', 'Fee to change or cancel; no same-day changes', 'No miles, no upgrades, no Sky Club'],
        ['**Basic in Comfort, First, Premium Select, Delta One**', 'Given after check-in', 'Usually one fewer than Classic', 'Fee to change or cancel', '2 miles per $1; no upgrades'],
        ['**Classic**', 'Choose when you book', 'Cabin allowance', 'No change fee', 'Full miles; upgrades'],
        ['**Extra**', 'Choose when you book', 'Cabin allowance', 'No change fee', 'Full miles and more (from the US and Canada)'],
      ],
      note: 'Bag fees are for Delta Main and Comfort on US domestic flights, under 50 lb (23 kg) and 62 in; First and Delta One allow 70 lb. Medallion members and eligible Delta SkyMiles Amex cardholders check their first bag free. Basic Business keeps Delta One Lounge access only for travel through 18 Jan 2027. Read on delta.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Delta Main and Delta Comfort', text: 'Economy, and Delta Comfort with more legroom. Both pay for checked bags on domestic flights unless you have status or a Delta card.' },
      { icon: 'plane', title: 'Delta First', text: 'Recliners on domestic and short international flights, with a 70 lb bag allowance.' },
      { icon: 'luggage', title: 'Premium Select', tag: 'Long haul', text: 'Premium economy: a wider seat and better dining service.' },
      { icon: 'bed', title: 'Delta One', tag: 'Long haul', text: 'Lie-flat seats, with Delta One check-in and Delta One Lounge access on Classic and Extra fares and Zone 1 boarding on every fare.' },
    ],
    wifi:
      'Free **Delta Sync** Wi-Fi for SkyMiles members in every cabin, on nearly 1,300 planes (more than 95% of the fleet) across its whole international network as of October 2026. The last regional jets and Boeing 717s follow by early 2027. Joining SkyMiles is free.',
    screens: 'More than 470 planes have **Delta Sync seatback**, which works like a smart TV once you sign in with SkyMiles.',
    food: 'Onboard refreshments in every cabin, premium snacks in Delta Comfort, enhanced dining in Premium Select and chef-curated meals in Delta One. What\'s served depends on the route and flight length.',
    fleet:
      'About **1,005 mainline jets** (the third-largest airline fleet in the world): **Airbus A220s**, the **A320 family**, **Boeing 717s, 737s and 757s** on shorter routes, and **Airbus A330s and A350s** and **Boeing 767s** long-haul, plus **Delta Connection** regional jets.',
    fleetShort: 'Airbus A220, A321, A330, A350 · Boeing 737, 757',
    where:
      'Hubs at **Atlanta** (its biggest, and its gateway to Latin America), Minneapolis/St. Paul and Detroit (its Asia gateway from the East), Salt Lake City, Seattle (its main West Coast hub and Asia gateway), Los Angeles, Boston, and New York JFK (its main transatlantic hub) and LaGuardia.',
    lounges:
      '**Delta Sky Club** at most big US airports. Membership is sold only to Medallion members; Amex Platinum cardholders get 10 visits a year and Delta Reserve cardholders 15 (each year runs 1 Feb to 31 Jan, unlimited after $75,000 of card spend). SkyTeam Elite Plus members get in on international SkyTeam flights. Day passes are no longer sold, and Main Basic tickets can\'t get in. **Delta One Lounges** at New York JFK (Terminal 4), Boston (Terminal E), Los Angeles (Terminals 2 and 3) and Seattle (Concourse A) are for Delta One passengers and some partner premium cabins; no membership or card gets you in.',
    loyalty:
      '**SkyMiles** never expire (Delta dropped expiry in 2011). Medallion status is earned only through **MQDs**, the dollars you spend on Delta flights and Delta Amex cards. Main Basic tickets earn no miles or MQDs.',
    partners:
      'A founding member of **SkyTeam**, with joint ventures with **Air France–KLM** and **Virgin Atlantic** across the Atlantic, **Korean Air** to Asia, **Aeroméxico** to Mexico, **LATAM** in South America and **WestJet** to Canada.',
    tips: [
      'Book Main Classic, not Main Basic, if you want miles, a seat you choose or Sky Club access: Basic gives none of them.',
      'Sign in to Delta Sync with your SkyMiles number for free Wi-Fi in any cabin.',
      'Families on Basic fares get seats only after check-in, so book Classic or pay for seats if you need to sit together.',
      'Sky Club visits from Amex cards reset on 1 February, not 1 January.',
    ],
    faq: [
      { q: 'What happened to Basic Economy on Delta?', a: 'It\'s now called Main Basic, and since July 2026 Delta also sells Basic fares in Comfort, First, Premium Select and Delta One. Basic means a seat after check-in, fewer bags and miles, and no upgrades.' },
      { q: 'How much is a checked bag on Delta?', a: '$45 for the first bag and $55 for the second on US domestic flights in Delta Main and Comfort. Medallion members and eligible Delta Amex cardholders check the first bag free.' },
      { q: 'Is Delta Wi-Fi free?', a: 'Yes for SkyMiles members, on more than 95% of the fleet, international flights included. Joining is free.' },
      { q: 'Do SkyMiles expire?', a: 'No. Delta stopped expiring miles in 2011.' },
      { q: 'Can I buy a Delta Sky Club day pass?', a: 'No. Delta stopped selling single-visit passes; you need a membership (Medallion members only), an eligible Amex card or a qualifying ticket.' },
    ],
  },

  UA: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'United: Starlink Wi-Fi rollout (22 Jun 2026)', url: 'https://united.mediaroom.com/2026-06-22-United-Accelerates-Starlink-Wi-Fi-Rollout-with-First-Widebody-Transatlantic-Flight' },
      { label: 'United: MileagePlus earning changes (19 Feb 2026)', url: 'https://united.mediaroom.com/2026-02-19-United-Gives-MileagePlus-Credit-Cardholders-More-Miles,-Exclusive-Flight-Discounts?asPDF=1' },
      { label: 'United: pre-order economy meals (14 Jan 2026)', url: 'https://united.mediaroom.com/2026-01-14-United-Customers-Can-Now-Order-Fresh,-United-Economy-Meals-Before-Their-Flight' },
      { label: 'United: families sit together free', url: 'https://united.mediaroom.com/2023-02-20-United-Makes-It-Easier-for-Families-to-Sit-Together' },
      { label: 'United: Polaris lounges (Chicago reopening)', url: 'https://united.mediaroom.com/2025-04-29-Reimagined-United-Polaris-R-Lounge-Opens-in-Chicago-with-50-More-Space-and-Crate-Barrel-Decor' },
      { label: 'NerdWallet: United Basic Economy and bag fees (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/how-to-make-the-most-of-uniteds-basic-economy' },
      { label: 'Wikipedia: SkyMiles (United matched no-expiry miles in 2019)', url: 'https://en.wikipedia.org/wiki/SkyMiles' },
      { label: 'Wikipedia: United Airlines (hubs, lounges)', url: 'https://en.wikipedia.org/wiki/United_Airlines' },
      { label: 'Wikipedia: United Airlines fleet', url: 'https://en.wikipedia.org/wiki/United_Airlines_fleet' },
    ],
    wifiShort: 'Free for MileagePlus members',
    site: 'https://www.united.com',
    bestFor: 'International travellers: United has the biggest mainline fleet in the world and hubs on both coasts, across the Pacific from San Francisco, Los Angeles and Guam, and to Europe from Newark and Washington.',
    pros: [
      'The largest mainline fleet of any airline (about 1,160 jets)',
      'Free Starlink Wi-Fi for MileagePlus members, fast enough to stream, on a fast-growing share of the fleet',
      'Children under 12 sit next to an adult free, on every fare including Basic Economy',
    ],
    cons: [
      'Basic Economy allows only a personal item on domestic flights, unless you have status or a United card',
      'Basic Economy earns no miles for members without a United card (tickets from 2 Apr 2026)',
      'Fresh economy meals are pre-order only, and only on longer flights',
    ],
    faresIntro:
      'Economy comes as **Basic Economy** or **Economy**, with **Economy Plus** extra-legroom rows on top. Long-haul flights add **Premium Plus** (premium economy) and **Polaris** business; domestic flights have **First**.',
    fares: {
      head: ['Fare', 'Bags', 'Seat', 'Changes', 'Miles'],
      rows: [
        ['**Basic Economy**', 'Personal item only on domestic flights; first checked bag $45 prepaid', 'Pay at booking, or assigned before boarding', 'None after 24 hours', 'None without a United card'],
        ['**Economy**', 'Carry-on included; first checked bag $45 prepaid, $50 later', 'Free standard seat', 'No change fee on most fares', 'Yes'],
        ['**Economy Plus**', 'As Economy', 'Extra-legroom rows', 'As Economy', 'Yes'],
        ['**Premium Plus, First, Polaris**', 'Checked bags included', 'Choose when you book', 'Depends on the fare', 'Yes'],
      ],
      note: 'Domestic bag fees for members without status or a card: second bag $55 prepaid, $60 later. Trans-Pacific flights include one bag even in Basic Economy, and some international Basic Economy fares include a carry-on. Premier members and United cardholders get a carry-on in Basic Economy and better boarding. Read December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Economy and Economy Plus', text: 'Standard economy, and Economy Plus with more legroom near the front.' },
      { icon: 'luggage', title: 'Premium Plus', tag: 'Long haul', text: 'United\'s premium economy cabin on long-haul flights, between Economy and Polaris.' },
      { icon: 'bed', title: 'Polaris', tag: 'Long haul', text: 'Lie-flat business class on long-haul flights, with Polaris lounge access at United\'s big hubs.' },
      { icon: 'plane', title: 'First (domestic)', text: 'The front cabin on flights within the US and nearby.' },
    ],
    wifi:
      'Free **Starlink** Wi-Fi for MileagePlus members: more than 400 planes had it by June 2026, close to 1,000 were due by the end of the year, and the whole widebody fleet by summer 2027.',
    screens: 'Seatback screens on many mainline planes; check the seat map for your flight.',
    food:
      'Snack boxes, packaged snacks and drinks are sold on board in economy. Fresh economy entrées must be **pre-ordered** in the app or on united.com, from five days to 24 hours before flights over 1,190 miles within the US, Canada, Mexico and the Caribbean.',
    fleet:
      'About **1,160 mainline jets** (December 2026), the largest airline fleet in the world: **Airbus A319, A320 and A321neo** and **Boeing 737s** (including the MAX) on shorter routes, and an all-Boeing widebody fleet of **757s, 767s, 777s and 787s**, with more widebodies than any other North American airline. **United Express** regional partners serve smaller cities.',
    fleetShort: 'Boeing 737, 777, 787 · Airbus A321neo',
    where:
      'Eight hubs: **Chicago O\'Hare**, Denver, Guam, Houston, Los Angeles, **Newark**, San Francisco and Washington Dulles. San Francisco, Los Angeles and Guam face the Pacific; Newark and Washington Dulles lead to Europe, Africa and India; Houston to Latin America.',
    lounges:
      '**United Club** lounges at hubs and big airports. **United Polaris lounges** at Chicago O\'Hare, Houston, Newark, San Francisco, Los Angeles and Washington Dulles, for international Polaris passengers and premium cabins on Star Alliance airlines.',
    loyalty:
      '**MileagePlus** miles don\'t expire. Since 2 April 2026, United cardholders earn far more on United flights (a general member with the Explorer card earns 9 miles per dollar, about three times a member without one), and general members need a United card to earn anything on Basic Economy.',
    partners:
      'A founding member of **Star Alliance**: Lufthansa, Air Canada, ANA, Singapore, Swiss, Turkish and more, 26 airlines in all, with access to over 1,000 lounges.',
    tips: [
      'On a domestic Basic Economy ticket only a personal item is allowed, unless you have status or a United card; a cheap Economy fare is often worth the difference.',
      'Pay for checked bags online ahead of time: it\'s $5 cheaper per bag.',
      'Pre-order an economy meal in the app five days out if your flight is over 1,190 miles; fresh food isn\'t sold on board any more.',
      'Add your MileagePlus number to the booking to get free Wi-Fi on Starlink planes.',
    ],
    faq: [
      { q: 'Can I take a carry-on in United Basic Economy?', a: 'Not on domestic flights, only a personal item, unless you have Premier status or a United card. Some international Basic Economy fares include one.' },
      { q: 'How much is a checked bag on United?', a: 'On domestic flights, $45 for the first bag if you prepay (otherwise $50) and $55 for the second ($60), for members without status or a United card.' },
      { q: 'Is United Wi-Fi free?', a: 'Starlink Wi-Fi is free for MileagePlus members, and United is fitting it to most of the fleet through 2027.' },
      { q: 'Do United Basic Economy tickets earn miles?', a: 'Only if you have a United card or Premier status, on tickets bought from 2 April 2026.' },
      { q: 'What is Polaris?', a: 'United\'s long-haul business class, with lie-flat seats and its own lounges at six hubs.' },
    ],
  },

  WN: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Southwest: fare types and benefits', url: 'https://www.southwest.com/airfare-types-benefits/' },
      { label: 'Southwest: optional travel charges (bags)', url: 'https://www.southwest.com/html/customer-service/travel-fees.html' },
      { label: 'Southwest: Rapid Rewards 2027 FAQ', url: 'https://www.southwest.com/rapid-rewards/2027/faq/' },
      { label: 'Southwest: Starlink Wi-Fi and in-seat power (11 Feb 2026)', url: 'https://investors.southwest.com/news-events/press-releases/detail/1917/southwest-airlines-brings-starlink-ultra-fast-wifi-onboard' },
      { label: 'Wikipedia: Southwest Airlines (seating, network, partners)', url: 'https://en.wikipedia.org/wiki/Southwest_Airlines' },
      { label: 'Wikipedia: Southwest Airlines fleet', url: 'https://en.wikipedia.org/wiki/Southwest_Airlines_fleet' },
    ],
    wifiShort: 'Free for Rapid Rewards members',
    site: 'https://www.southwest.com',
    bestFor: 'Domestic flyers who want no cancel fees and simple fares, and families heading to Florida, Hawaii, Mexico and the Caribbean.',
    pros: [
      'No cancel fee on any fare: a flight credit on Basic and Choice, your money back on Choice Preferred and Choice Extra',
      'Free Wi-Fi for Rapid Rewards members across the fleet, sponsored by T-Mobile',
      'Rapid Rewards points never expire while your account is open',
    ],
    cons: [
      'Checked bags now cost $45 and $55 unless you book Choice Extra, have status or hold a Southwest card',
      'No first or business class, and no lounges',
      'Not in an alliance; only a handful of interline partners abroad',
    ],
    faresIntro:
      'Since 27 January 2026 every seat is assigned. There are four fares; the higher ones add seat choice, earlier boarding, refunds and more points.',
    fares: {
      head: ['Fare', 'Bags', 'Seat and boarding', 'Changes and cancelling', 'Points per $'],
      rows: [
        ['**Basic**', '$45 first, $55 second', 'Standard seat at check-in; boards last', 'Change only by upgrading the fare; no cancel fee, credit lasts 6 months', '2'],
        ['**Choice**', '$45 first, $55 second', 'Pick a standard seat when you book', 'Pay any fare difference; free same-day change; credit lasts 12 months', '6'],
        ['**Choice Preferred**', '$45 first, $55 second', 'Preferred seat; early boarding', 'Refundable to your card', '10'],
        ['**Choice Extra**', 'Two free', 'Extra Legroom seat; group 1', 'Refundable to your card; a premium drink on flights over 250 miles', '14'],
      ],
      note: 'Bag fees are one way within the mainland US; a third bag is $150, and bags of 71 to 100 lb cost $200. A-List members and Southwest Rapid Rewards cardmembers check one bag free, A-List Preferred two. From 1 Jan 2027 the tiers become Silver (one free bag), Gold (two) and Platinum (three). Read on southwest.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Standard', text: 'Every plane has one cabin of economy seats, assigned since January 2026. Basic gets a standard seat at check-in; Choice picks one when booking.' },
      { icon: 'up', title: 'Extra Legroom', text: 'Rows with more legroom, included with Choice Extra and sold to everyone else when available.' },
      { icon: 'check', title: 'Preferred', text: 'Seats nearer the front, included with Choice Preferred and sold on other fares when available.' },
    ],
    wifi:
      'Free Wi-Fi for Rapid Rewards members on designated planes across the fleet, thanks to T-Mobile. Faster **Starlink** Wi-Fi started in summer 2026 and is due on more than 300 planes by the end of 2026.',
    screens: 'No seatback screens: free entertainment streams to your own device on select aircraft, and in-seat power is being fitted at every seat.',
    food: 'Choice Extra includes one premium drink on flights of 251 miles or more.',
    fleet:
      'An all-**Boeing 737** fleet of about 800 planes (June 2026): the world\'s largest 737 operator, flying the 737-700, 737-800, 737 MAX 8 and the newest 737 MAX 7.',
    fleetShort: 'Boeing 737 only',
    where:
      'Point to point rather than hub and spoke, from its home at **Dallas Love Field**: more than 100 destinations in 43 states, Puerto Rico, Mexico, Central America and the Caribbean, plus flights between the Hawaiian islands.',
    lounges: 'Southwest has no lounges. A lounge network such as Priority Pass, or a credit card with lounge access, is the way in at the airport.',
    loyalty:
      '**Rapid Rewards** points never expire while your account is open, and you earn 2 to 14 points per dollar depending on the fare. From 2027 the tiers are **Silver** (35,000 tier points or 25 one-way flights), **Gold** (65,000 or 50) and **Platinum** (140,000 or 100). The **Companion Pass** now comes from Platinum (unlimited trips) or the second milestone reward (three trips), rather than a points total.',
    partners:
      'Not in an alliance. Southwest has interline agreements with a handful of airlines abroad, including Icelandair, China Airlines, EVA Air, ANA, Condor and Air Premia, so you can connect onto their flights on one ticket.',
    tips: [
      'Pick Choice over Basic if plans might change: Choice credits last 12 months, Basic credits only six, and same-day changes are free.',
      'Check in as early as you can on Basic: seats are handed out at check-in.',
      'Price a bag into the fare: Choice Extra includes two, which can make it cheaper than Choice plus bags.',
      'Add your Rapid Rewards number to the booking to get free Wi-Fi on board.',
    ],
    faq: [
      { q: 'Does Southwest still have open seating?', a: 'No. Open seating ended on 26 January 2026; every seat is now assigned.' },
      { q: 'Do bags still fly free on Southwest?', a: 'Only on Choice Extra fares, with A-List status or a Southwest card. Otherwise $45 for the first bag and $55 for the second.' },
      { q: 'Does Southwest charge to cancel?', a: 'No. Basic and Choice get a flight credit (6 or 12 months); Choice Preferred and Choice Extra are refundable.' },
      { q: 'Do Southwest points expire?', a: 'No, not while your Rapid Rewards account stays open.' },
      { q: 'How do I get the Southwest Companion Pass in 2027?', a: 'Reach Platinum status (unlimited Companion Pass trips) or the second milestone reward (95,000 tier points or 75 flights, three trips). Companion Pass qualifying points end in 2027.' },
    ],
  },

  AS: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Alaska Airlines: flight experience by cabin', url: 'https://www.alaskaair.com/content/travel-info/flight-experience' },
      { label: 'Alaska Airlines: Saver fares', url: 'https://www.alaskaair.com/content/travel-info/flight-experience/saver' },
      { label: 'Alaska Airlines newsroom: London, Rome, Reykjavik and lounges (21 May 2026)', url: 'https://news.alaskaair.com/destinations/alaska-airlines-advances-global-expansion-with-launch-of-new-european-routes-and-landmark-lounge-investment/' },
      { label: 'Anchorage Daily News: Athens and Paris from Seattle (Aug 2026)', url: 'https://www.adn.com/alaska-news/aviation/2026/08/20/alaska-airlines-launches-2-more-nonstop-intercontinental-routes-from-seattle/' },
      { label: 'Wikipedia: Atmos Rewards', url: 'https://en.wikipedia.org/wiki/Atmos_Rewards' },
      { label: 'Wikipedia: Alaska Airlines fleet', url: 'https://en.wikipedia.org/wiki/Alaska_Airlines_fleet' },
      { label: 'Wikipedia: Hawaiian Airlines (oneworld, April 2026)', url: 'https://en.wikipedia.org/wiki/Hawaiian_Airlines' },
    ],
    wifiShort: 'Free Starlink for Atmos members',
    site: 'https://www.alaskaair.com',
    bestFor: 'West Coast flyers, Hawai\'i trips on Alaska or Hawaiian, and Seattle flyers heading to Europe and Asia on its new 787 flights.',
    pros: [
      'Free Starlink Wi-Fi for Atmos Rewards members, sponsored by T-Mobile',
      'Domestic First Class includes food, drinks and two free checked bags',
      'New long-haul Suites with a closing door on 787s from Seattle to Europe and Asia',
      'Atmos points work on oneworld and 31 partner airlines in all',
    ],
    cons: [
      'Saver fares earn no points (from 1 Aug 2026), get a seat only at check-in and can\'t be changed',
      'Main Cabin has no free checked bag',
      'Outside the West Coast and Hawai\'i the network is thin',
    ],
    faresIntro:
      'Alaska sells **Saver**, **Main**, **Premium Class** and **First Class** on domestic flights, and **Suites** business class on its long-haul 787s. Since merging with Hawaiian, both brands share one booking site and one loyalty program, **Atmos Rewards**.',
    fares: {
      head: ['Fare', 'Seat and boarding', 'Changes', 'Extras'],
      rows: [
        ['**Saver**', 'Seat at check-in; boards last', 'None after 24 hours; 50% credit if you cancel 14+ days out', 'Same carry-on as Main; no points'],
        ['**Main**', 'Choose when you book', 'No change fee; pay any fare difference', 'One carry-on; checked bags extra'],
        ['**Premium Class**', 'Up to 5 in more legroom', 'As Main', 'Free beer, wine and cocktails'],
        ['**First Class**', 'Wider seats up front', 'As Main', 'Food and drinks; two free bags; lounge on select flights'],
        ['**Suites (long haul)**', 'Lie-flat suite with a door', 'Depends on the fare', 'Meals, bedding; two 70 lb bags on London and Rome'],
      ],
      note: 'Saver is not recommended for groups: Alaska can\'t guarantee you\'ll sit together. Read on alaskaair.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Main', text: 'Economy with a carry-on included; checked bags, food and alcohol cost extra.' },
      { icon: 'up', title: 'Premium Class', text: 'Up to 5 inches more legroom and free beer, wine and cocktails.' },
      { icon: 'plane', title: 'First Class', text: 'Wider seats with food and drinks, two free checked bags and lounge access on select flights.' },
      { icon: 'bed', title: 'Suites', tag: 'Long haul', text: '34 lie-flat suites with closing doors on the 787-9, with a full meal, cocktails, bedding and a personal screen.' },
    ],
    wifi:
      'Starlink Wi-Fi is free to all Atmos Rewards members thanks to T-Mobile. Alaska was the first airline with Starlink on its whole regional fleet; the 737 MAX fleet was being fitted in 2026 and the 787s from autumn 2026. Planes without it sell Wi-Fi, with free texting.',
    screens: 'A tablet holder behind the seat for streaming to your own device; personal screens in long-haul Suites.',
    food: 'Food and alcohol to buy in Main; free beer, wine and cocktails in Premium Class; complimentary food and drinks in First Class and Suites.',
    fleet:
      '**351 planes** (June 2026): an all-Boeing mainline fleet of **737s** (including the 737-8 MAX) and **787-9s** for long haul, plus **Embraer 175** regional jets flown by Horizon Air and SkyWest. **Hawaiian** still flies its own planes under the Hawaiian brand.',
    fleetShort: 'Boeing 737, 787 · Embraer 175',
    where:
      'Six hubs, the main one at **Seattle–Tacoma**, flying from the West Coast, Alaska and Hawai\'i to over 100 destinations. From Seattle: **Tokyo Narita**, **Seoul**, **London Heathrow** (daily from May 2026), **Rome** (seasonal from April 2026), **Reykjavik** (seasonal, on a 737 MAX), and from May 2027 **Athens** and **Paris**.',
    lounges:
      '**Alaska Lounges** at its West Coast bases, and access with First Class on select flights. A new Portland lounge opened in summer 2026; a 41,000 sq ft lounge on Seattle\'s C Concourse, with an upper floor for long-haul passengers, is due in late 2027, and San Diego and Honolulu follow in early 2028.',
    loyalty:
      '**Atmos Rewards** replaced Alaska Mileage Plan and HawaiianMiles on 1 October 2025. You earn points on Alaska and Hawaiian flights (except Saver fares from 1 Aug 2026), the Atmos Rewards Bank of America cards and partners, and spend them on Alaska, Hawaiian, oneworld and other partner flights.',
    partners:
      'A member of **oneworld** (Hawaiian joined as an affiliate on 23 April 2026), so status and points work on American, British Airways, Japan Airlines, Qantas, Cathay Pacific and others. In all, Atmos partners with 31 airlines across oneworld, SkyTeam, Star Alliance and independents.',
    tips: [
      'Skip Saver if you\'re travelling as a group or want points: seats come only at check-in and it earns nothing.',
      'First Class on Alaska includes two free bags, which can make it close to Main plus bags on short flights.',
      'Sign in with your Atmos Rewards number on board for free Starlink Wi-Fi.',
      'Book Hawaiian and Alaska flights on alaskaair.com; both brands share Atmos Rewards.',
    ],
    faq: [
      { q: 'Are Alaska and Hawaiian the same airline now?', a: 'Alaska bought Hawaiian in September 2024. Both brands still fly, sharing one booking site and one loyalty program, Atmos Rewards.' },
      { q: 'Is Alaska Wi-Fi free?', a: 'Yes, Starlink Wi-Fi is free for Atmos Rewards members, sponsored by T-Mobile.' },
      { q: 'Does Alaska fly to Europe?', a: 'Yes, from Seattle to London Heathrow, Rome and Reykjavik, with Athens and Paris from May 2027.' },
      { q: 'Do Alaska Saver fares earn points?', a: 'No, not since 1 August 2026.' },
    ],
  },

  B6: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'JetBlue: fares simplified (Base, Standard, Flex)', url: 'https://www.jetblue.com/flying-with-us/fares-simplified' },
      { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
      { label: 'JetBlue: our experiences (Main, EvenMore, Mint)', url: 'https://www.jetblue.com/flying-with-us/our-experiences' },
      { label: 'JetBlue press release: BlueHouse opens at JFK (18 Dec 2025)', url: 'https://www.businesswire.com/news/home/20251218229606/en/JetBlue-Opens-BlueHouse%E2%84%A2-Its-New-Premium-Lounge-at-JFK-Airport/' },
      { label: 'JetBlue press release: new fares and BlueFirst (27 Jul 2026)', url: 'https://www.businesswire.com/news/home/20260727871085/en/jetblue-introduces-a-simple-intuitive-way-to-shop-for-flights-as-it-prepares-for-first-class-launch/' },
      { label: 'One Mile at a Time: BlueHouse Boston and access rules (Aug 2026)', url: 'https://onemileatatime.com/news/jetblue-bluehouse-lounge-boston/' },
      { label: 'Wikipedia: JetBlue (fleet, focus cities, Blue Sky, TrueBlue)', url: 'https://en.wikipedia.org/wiki/JetBlue' },
    ],
    wifiShort: 'Free Fly-Fi',
    site: 'https://www.jetblue.com',
    bestFor: 'East Coast flyers, especially from New York and Boston, Florida and Caribbean trips, and anyone after a lie-flat Mint seat across the US or to Europe.',
    pros: [
      'A carry-on is included on every fare, Base too',
      'Free live TV at every seat and free snacks and drinks',
      'Free high-speed Fly-Fi Wi-Fi for everyone, on every plane',
      'Mint lie-flat seats on transcontinental and Europe flights, now with BlueHouse lounges at JFK and Boston',
      'TrueBlue points never expire',
    ],
    cons: [
      'Checked bags cost $45 to $49 for the first, more in peak periods, on every Main fare',
      'Base fares have no seat choice and a $150 fee to change or cancel',
      'Not in an alliance (but Blue Sky links it to United)',
    ],
    faresIntro:
      'Since July 2026 you pick a cabin (**Main**, **EvenMore**, **Mint**, and **BlueFirst** as it arrives) and then a fare: **Base**, **Standard** or **Flex**. Mint has no Base fare.',
    fares: {
      head: ['Fare', 'Seat', 'Changes', 'Cancelling', 'Same-day switch', 'Points per $'],
      rows: [
        ['**Base**', 'Not included', '$150 fee', 'Travel credit minus $150', 'Fee', '1'],
        ['**Standard**', 'Included', 'Free', 'Travel credit (12 months)', 'Fee', '3'],
        ['**Flex**', 'Included', 'Free', 'Refund to your card', 'Free', '3'],
      ],
      note: 'A carry-on is included on every fare. Main fares pay for checked bags: first $45 off-peak or $49 peak, second $59 or $69, when added at least 24 hours before departure; a third is $200. Mint and BlueFirst include the first bag (70 lb), and their Flex fares two. Mosaic members and JetBlue Plus and Premier cardholders get free bags. Read on jetblue.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Main and EvenMore', text: 'Economy (renamed from Core in 2026), and EvenMore with extra legroom. EvenMore adds free alcoholic drinks (21+).' },
      { icon: 'bed', title: 'Mint', tag: 'Transcon and Europe', text: 'Lie-flat seats, with the first bag included (two on Mint Flex) and BlueHouse lounge access on Mint and Mint Flex fares.' },
      { icon: 'plane', title: 'BlueFirst', tag: 'New', text: 'A domestic first class for flights without Mint, rolling out from late 2026, with the first checked bag included.' },
    ],
    wifi: 'Free, high-speed **Fly-Fi** Wi-Fi for everyone on every plane, from gate to gate.',
    screens: 'Free live TV, films and more at every seat (bring wired earphones), with over 100 DIRECTV channels.',
    food: 'Free brand-name snacks and drinks on every flight; EvenMore adds free alcoholic drinks (21+), and Mint has restaurant-curated dining.',
    fleet: 'About 280 planes, all Airbus apart from the last Embraer 190s: **A220-300s**, **A320s**, **A321s** and **A321neos**, and long-range **A321LRs** that fly to Europe.',
    fleetShort: 'Airbus A220, A320, A321',
    where:
      'Six focus cities: **New York JFK** (its main base), Boston, Fort Lauderdale, Los Angeles, Orlando and San Juan. About 110 destinations across the US, the Caribbean, Latin America and Europe.',
    lounges:
      '**BlueHouse** lounges at New York JFK (opened December 2025) and Boston (across from gate C25, opened August 2026), for Mint and Mint Flex passengers, Mosaic 4 members and JetBlue Premier cardholders; some travellers can buy entry.',
    loyalty:
      '**TrueBlue** points never expire (since 2013) and you earn 1 to 3 per dollar depending on the fare, more with Mosaic status. **Mosaic** has four levels with pick-your-own perks.',
    partners:
      'Not in an alliance, but codeshares with airlines from oneworld, SkyTeam and Star Alliance. The **Blue Sky** partnership with United (2025) lets TrueBlue and MileagePlus members earn and use points on both airlines and get each other\'s elite perks.',
    tips: [
      'Base saves money only if your plans are firm: no seat choice, and $150 to change or cancel.',
      'Add bags at least 24 hours before departure to save up to $10 each.',
      'Book Mint or Mint Flex, not Mint Base, if you want the BlueHouse lounge.',
      'Add your TrueBlue number so points post and Blue Sky perks apply on United too.',
    ],
    faq: [
      { q: 'Does JetBlue have free Wi-Fi?', a: 'Yes, free high-speed Fly-Fi for everyone on every plane.' },
      { q: 'Can I take a carry-on on a JetBlue Base fare?', a: 'Yes, a carry-on is included on every fare.' },
      { q: 'How much is a checked bag on JetBlue?', a: '$45 off-peak or $49 peak for the first bag on Main fares, if added at least 24 hours before departure; $59 or $69 for the second.' },
      { q: 'Do TrueBlue points expire?', a: 'No, JetBlue made them non-expiring in 2013.' },
      { q: 'Is JetBlue part of United now?', a: 'No. They are separate airlines linked by a partnership called Blue Sky.' },
    ],
  },

  // ── Canada ──────────────────────────────────────────────────────────────────────────────────
  AC: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Air Canada: Basic and Comfort fare changes (from 3 Jan 2025)', url: 'https://www.aircanada.com/media/air-canada-to-adjust-its-basic-and-comfort-fares-beginning-january-3-2025/' },
      { label: 'Air Canada: North American fleet upgrade, free Wi-Fi (20 Nov 2025)', url: 'https://www.aircanada.com/media/air-canada-elevates-the-north-american-travel-experience-with-a-comprehensive-fleet-upgrade/' },
      { label: 'Wikipedia: Air Canada (hubs, fleet, joint ventures, Signature Class)', url: 'https://en.wikipedia.org/wiki/Air_Canada' },
      { label: 'Wikipedia: Aeroplan', url: 'https://en.wikipedia.org/wiki/Aeroplan' },
    ],
    wifiShort: 'Free for Aeroplan members',
    site: 'https://www.aircanada.com',
    bestFor: 'Anyone flying to or through Canada, and Aeroplan collectors heading to Europe and Asia on Star Alliance.',
    pros: [
      'Fast, free Wi-Fi for Aeroplan members, sponsored by Bell',
      'Comfort fares include two checked bags worldwide',
      'Signature Class lie-flat business on long-haul flights, with the Signature Suite in Toronto',
    ],
    cons: [
      'Economy Basic allows only a small personal item on North American and sun routes; a carry-on must be checked for a fee',
      'Changing the seat you\'re given at check-in on a Basic fare costs extra',
      'Aeroplan points expire after 18 months without account activity',
    ],
    faresIntro:
      'Economy is sold as **Basic**, **Standard**, **Flex**, **Comfort** and **Latitude**, then **Premium Economy** and **Business** (called **Signature Class** on long-haul flights).',
    fares: {
      head: ['Fare', 'Bags', 'Seat'],
      rows: [
        ['**Economy Basic**', 'Personal item only on North America and sun routes; checking a carry-on costs C$35 (C$65 at the gate)', 'Free at check-in; a fee to change it'],
        ['**Standard and Flex**', 'Carry-on included', 'Choose your seat'],
        ['**Comfort**', 'Two checked bags included, worldwide', 'Choose your seat'],
        ['**Latitude, Premium Economy, Business**', 'Checked bags included', 'Choose your seat'],
      ],
      note: 'Basic rules apply to tickets bought from 3 Jan 2025. Aeroplan Elite members, Star Alliance Gold and Aeroplan premium cardholders keep a carry-on on Basic fares, and families are still seated together. Mobility aids, medical devices and strollers never count. Read December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Standard seats, with Preferred seats near the front. New A321 and A220 cabins add personal screens and bigger bins.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Widebodies', text: 'A step up from economy on Air Canada\'s widebodies, including North American widebody routes.' },
      { icon: 'bed', title: 'Signature Class', tag: 'Long haul', text: 'Lie-flat business on international routes, with chauffeur transfers for connections at its hubs and the Signature Suite at Toronto Pearson.' },
      { icon: 'plane', title: 'Business (North America)', text: 'Recliners on flights within North America; Rouge 737 MAX jets have 12 business seats.' },
    ],
    wifi:
      'Fast, free Wi-Fi for Aeroplan members, sponsored by Bell, on its North American fleet, Rouge included; Jazz regional planes were getting next-generation Wi-Fi (55% done by November 2025). Add your Aeroplan number to the booking.',
    screens: 'Personal on-demand screens on the refitted A321s, new A220s and Rouge 737 MAX 8s.',
    food: 'What\'s served depends on the route and cabin; Signature Class has its own menu and signature cocktail.',
    fleet:
      'About **335 planes** under its own name: **Airbus A220-300s**, **A321s** (and the long-range **A321XLR**) and **Boeing 737 MAX 8s** on shorter routes, **Boeing 777-300ERs** and **787-8, -9 and -10s** long haul. **Air Canada Rouge** is its leisure arm, and **Air Canada Express** (Jazz) flies E175s, CRJ-900s and Dash 8-400s.',
    fleetShort: 'Airbus A220, A321 · Boeing 737 MAX, 777, 787',
    where:
      'Three hubs: **Toronto Pearson** (its main global hub), **Montréal–Trudeau** (the gateway to France) and **Vancouver** (the gateway to Asia and the Pacific), serving over 220 destinations on six continents with its regional partners.',
    lounges:
      '**Maple Leaf Lounges** across Canada and at some airports abroad, and the **Signature Suite** at Toronto Pearson for Signature Class passengers.',
    loyalty:
      '**Aeroplan** points expire only after 18 months with no account activity, so any earning or spending keeps them alive. Many members collect through Canadian Aeroplan credit cards.',
    partners:
      'A founding member of **Star Alliance**, with joint ventures with **United** across the border and **Lufthansa** across the Atlantic.',
    tips: [
      'On a Basic fare to the US or the sun, bring only a personal item, or check your bag before security: it\'s C$35, against C$65 at the gate.',
      'Comfort includes two checked bags, which can make it cheaper than Standard plus bags on a long trip.',
      'Add your Aeroplan number to the booking to get free Wi-Fi.',
      'Keep a little Aeroplan activity every 18 months so your points don\'t expire.',
    ],
    faq: [
      { q: 'Can I take a carry-on on Air Canada Basic?', a: 'Not on flights within North America or to sun destinations: only a small personal item, unless you have status or an Aeroplan premium card.' },
      { q: 'Is Air Canada Wi-Fi free?', a: 'Yes for Aeroplan members, sponsored by Bell.' },
      { q: 'Do Aeroplan points expire?', a: 'Only after 18 months with no activity in your account.' },
      { q: 'What is Air Canada Rouge?', a: 'Air Canada\'s leisure airline, now flying 737 MAX 8s with 12 business and 165 economy seats.' },
    ],
  },

  // ── Europe ──────────────────────────────────────────────────────────────────────────────────
  BA: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'British Airways: baggage essentials', url: 'https://www.britishairways.com/content/information/baggage-essentials.html' },
      { label: 'British Airways: hand baggage allowances', url: 'https://www.britishairways.com/en-tc/information/baggage-essentials/hand-baggage-allowances' },
      { label: 'British Airways: free Starlink Wi-Fi', url: 'https://www.britishairways.com/content/en/gb/information/entertainment/wifi-on-board/starlink' },
      { label: 'British Airways Club: tier points', url: 'https://britishairways.com/content/the-british-airways-club/about-tier-points' },
      { label: 'Wikipedia: British Airways (hubs, cabins, lounges)', url: 'https://en.wikipedia.org/wiki/British_Airways' },
    ],
    wifiShort: 'Free Starlink for Club members (rolling out)',
    site: 'https://www.britishairways.com',
    bestFor: 'London-based travellers, anyone connecting at Heathrow, and Avios collectors.',
    pros: [
      'A full-size cabin bag and a handbag on every fare, even hand-baggage-only',
      'Free, unlimited Starlink Wi-Fi for British Airways Club members, rolling out from long haul first',
      'Club Suite business seats with a door, first on the A350',
      'About 215 destinations from Heathrow and Gatwick',
    ],
    cons: [
      'Hand-baggage-only economy fares include no checked bag',
      'Status now depends on what you spend, not how far you fly (since April 2025)',
      'Heathrow Terminal 5 can be crowded at peak times',
    ],
    faresIntro:
      'Economy (**Euro Traveller** short haul, **World Traveller** long haul) comes with or without a checked bag. **World Traveller Plus** is premium economy, **Club** (Club Europe and Club World) is business, and **First** flies on long-haul routes.',
    fares: {
      head: ['Cabin', 'Cabin bags', 'Checked bags'],
      rows: [
        ['**Economy, hand baggage only**', 'Cabin bag (56 × 45 × 25 cm) + handbag', 'None'],
        ['**Economy**', 'Cabin bag + handbag', '1 × 23 kg'],
        ['**Premium Economy (World Traveller Plus)**', 'Cabin bag + handbag', '2 × 23 kg (1 on some routes)'],
        ['**Business (Club)**', 'Cabin bag + handbag', '2 × 32 kg'],
        ['**First**', 'Cabin bag + handbag', '3 × 32 kg'],
      ],
      note: 'Cabin bags must fit 56 × 45 × 25 cm with wheels and handles; the handbag 40 × 30 × 15 cm under the seat. Checked bags up to 90 × 75 × 43 cm. Silver and Gold members (and oneworld equivalents) get more and heavier bags; overweight bags cost £65 each way. Read on britishairways.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Euro Traveller and World Traveller', text: 'Economy on short and long haul, with or without a checked bag depending on the fare.' },
      { icon: 'luggage', title: 'World Traveller Plus', tag: 'Long haul', text: 'Premium economy with wider seats, on every BA long-haul plane, and two checked bags on most routes.' },
      { icon: 'bed', title: 'Club World and Club Suite', tag: 'Long haul', text: 'Lie-flat business seats; **Club Suite**, with a closing door, arrived on the A350 in 2019.' },
      { icon: 'plane', title: 'First', tag: 'Long haul', text: 'Suites with a 6 ft 6 in bed and a 15-inch screen, and the Concorde Room at Heathrow.' },
    ],
    wifi:
      'Free, unlimited **Starlink** Wi-Fi in every cabin for British Airways Club members (and eligible partner members who add their number), with no data caps. It\'s being fitted across the fleet over about two years, long-haul planes first. Joining the Club is free.',
    screens: 'Seatback screens on long-haul planes; First suites have 15-inch screens.',
    food: 'What\'s served depends on the route and cabin; check britishairways.com for your flight.',
    fleet:
      'About 250 planes (2026): **Airbus A320 family** short haul, **Embraer E190s** at BA CityFlyer, and long-haul **Airbus A350s and A380s** and **Boeing 777s and 787s**.',
    fleetShort: 'Airbus A320, A350, A380 · Boeing 777, 787',
    where:
      'Hubs at **London Heathrow** (Terminal 5) and **London Gatwick**, flying to about 215 destinations. BA CityFlyer flies from London City and BA EuroFlyer from Gatwick.',
    lounges:
      '**Galleries** lounges at its main airports, **Galleries First** at some, and the **Concorde Room** at Heathrow Terminal 5 for First, reached by a private door from security.',
    loyalty:
      'The **British Airways Club** (formerly the Executive Club) collects **Avios**. Since 1 April 2025, Avios and tier points on BA, American and Iberia flights depend on what you spend, not distance. Tier points to April 2027: Bronze 3,500, Silver 7,500, Gold 20,000 (8,000 and 21,000 from April 2027); 25 BA flights also earn Bronze and 50 earn Silver.',
    partners:
      'A founding member of **oneworld**, part of **IAG** with Iberia, Vueling and Aer Lingus, and in the transatlantic joint business with American, Iberia, Finnair and Aer Lingus.',
    tips: [
      'Hand-baggage-only fares still include a full-size cabin bag and a handbag, so they suit short trips.',
      'Join the British Airways Club before you fly to get free Starlink Wi-Fi where it\'s fitted.',
      'Tier points expire every 31 March; plan big trips so they count in one year.',
      'Flying 25 BA flights in a year gets you Bronze even on cheap fares.',
    ],
    faq: [
      { q: 'Can I take a cabin bag on BA\'s cheapest fare?', a: 'Yes. Every fare includes a cabin bag (56 × 45 × 25 cm) and a handbag, even hand-baggage-only.' },
      { q: 'How many checked bags does BA include?', a: 'One 23 kg bag in economy (none on hand-baggage-only fares), two 23 kg in premium economy, two 32 kg in business and three 32 kg in First.' },
      { q: 'Is British Airways Wi-Fi free?', a: 'Starlink Wi-Fi is free for British Airways Club members on planes that have it; it\'s being fitted fleet-wide over about two years.' },
      { q: 'What is Club Suite?', a: 'BA\'s business class seat with a closing door, first introduced on the A350 in 2019.' },
    ],
  },

  LH: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Lufthansa Group: our European fares (as at 22 July 2026)', url: 'https://business.lufthansagroup.com/us/en/travel-solutions/our-european-fares' },
      { label: 'Lufthansa: free baggage rules', url: 'https://www.lufthansa.com/ar/en/freigepaeck-regeln' },
      { label: 'Lufthansa Group: new Light fare in Business and Premium Economy', url: 'https://business.lufthansagroup.com/al/en/news/new-light-fare-in-business-class-and-premium-economy-class' },
      { label: 'Lufthansa Group newsroom: first Starlink flight (19 Aug 2026)', url: 'https://newsroom.lufthansagroup.com/en/lufthansa-takes-off-with-starlink-high-speed-internet-for-the-first-time/' },
      { label: 'Lufthansa Group: Starlink on long haul (2 Dec 2026)', url: 'https://business.lufthansagroup.com/us/en/program/experts/news/lufthansa-group-wi-fi-powered-by-starlink-launches-on-long-haul-' },
      { label: 'Lufthansa: Allegris Business Class', url: 'https://www.lufthansa.com/us/en/discover-lufthansa/allegris/business-class.html' },
      { label: 'Lufthansa: access to our lounges', url: 'https://www.lufthansa.com/us/en/admission-rules' },
      { label: 'Wikipedia: Lufthansa, Lufthansa fleet, Miles & More', url: 'https://en.wikipedia.org/wiki/Lufthansa' },
    ],
    wifiShort: 'Free Starlink for Miles & More members (rolling out)',
    site: 'https://www.lufthansa.com',
    bestFor: 'Travellers through Frankfurt and Munich, and Star Alliance flyers who want lots of connections in Europe.',
    pros: [
      'A huge network across Europe and beyond with SWISS, Austrian, Brussels and ITA',
      'Allegris long-haul cabins: every business seat has aisle access, some with a 2.2 m bed',
      'Free Starlink Wi-Fi for Miles & More members as planes are fitted (about 850 group planes by 2029)',
      'A First Class Terminal in Frankfurt for First passengers and HON Circle members',
    ],
    cons: [
      'Economy Basic in Europe is a personal item only, with no changes or refunds',
      'Economy Light (Europe and long haul) has no free checked bag',
      'Old and new long-haul cabins fly side by side, so check the seat map',
    ],
    faresIntro:
      'In Europe, economy comes as **Basic**, **Light**, **Comfort** and **Flex** (plus **Impact** versions that add a climate contribution and 20% more miles). Long haul has Economy Light and Economy, then Premium Economy, Business (each with a Light fare on many routes) and First.',
    fares: {
      head: ['Fare (Europe)', 'Bags', 'Seat', 'Changes'],
      rows: [
        ['**Economy Basic**', 'Personal item (40 × 30 × 15 cm) only', 'For a fee', 'No changes or refunds'],
        ['**Economy Light**', 'Personal item + 8 kg cabin bag', 'Given at check-in', '€100 to rebook; no refund'],
        ['**Economy Comfort**', 'Adds 1 × 23 kg checked', 'Free at check-in', '€80 to rebook; no refund'],
        ['**Economy Flex**', 'Adds 1 × 23 kg checked', 'Free to reserve', 'Free rebooking; refund for €150'],
        ['**Business Comfort**', '2 × 8 kg cabin + 1 × 32 kg', 'Free to reserve', 'No changes or refunds'],
        ['**Business Flex**', '2 × 8 kg cabin + 2 × 32 kg', 'Free to reserve', 'Free changes and refunds'],
      ],
      note: 'European fares as of 22 July 2026; the same fares apply across the Lufthansa Group. Long haul: Economy Light has no checked bag, Economy 1 × 23 kg, Premium Economy 2 × 23 kg (Light 1), Business 2 × 32 kg (Light 1), First 3 × 32 kg. Checked bags up to 158 cm in total. HON Circle, Senator and Star Alliance Gold members get extras.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Standard seats with an 8 kg cabin bag on every fare except Economy Basic in Europe.' },
      { icon: 'luggage', title: 'Premium Economy', tag: 'Long haul', text: 'On all long-haul planes: about 38 in of pitch, up to 3 in more width than economy and a bigger screen.' },
      { icon: 'bed', title: 'Business', tag: 'Long haul', text: 'Lie-flat beds. **Allegris** business has five seat types, all with aisle access, from Classic to front-row Suites and Extra Long Bed seats (2.2 m).' },
      { icon: 'plane', title: 'First', tag: 'Long haul', text: 'On A380s, 747-8s and new Allegris First Suites with a closing door, plus First Class lounges in Frankfurt and Munich.' },
    ],
    wifi:
      'Lufthansa Group Wi-Fi powered by **Starlink** is free in every class for Miles & More members. It started on an A320neo on 19 August 2026 and on long haul (an A350-1000) on 3 December 2026; about 850 group planes should have it by 2029. Older planes still sell Wi-Fi in packages.',
    screens: 'Seatback screens on long-haul planes; Premium Economy has 11 to 12-inch screens.',
    food: 'What\'s served depends on the route and cabin; on long haul meals are included in every cabin.',
    fleet:
      '**Airbus A320 family** in Europe; long haul uses **Airbus A330s, A340s, A350s and A380s** and **Boeing 747s and 787s**. Its first **A350-1000** arrived in November 2026; new A350s and 787s have Allegris, and older A350s and 747-8s are being refitted. Boeing 777-9s are delayed to at least 2027.',
    fleetShort: 'Airbus A320, A350, A380 · Boeing 747, 787',
    where:
      'Hubs at **Frankfurt** (main) and **Munich**. Group airlines add Zurich (SWISS), Vienna (Austrian), Brussels and Rome (ITA Airways, where Lufthansa is moving to 90% ownership in early 2027).',
    lounges:
      '**Business**, **Senator** and **First Class** lounges, plus the **First Class Terminal** in Frankfurt. Business lounges: business passengers, Frequent Travellers and Star Alliance Gold. Senator lounges: Senators, HON Circle and Star Alliance Gold. You need a Lufthansa Group, Star Alliance or codeshare boarding pass; there\'s no paid entry.',
    loyalty:
      '**Miles & More** is shared with SWISS, Austrian, Brussels and others. Status runs on the calendar year: Frequent Traveller needs 650 Points (325 Qualifying), Senator 2,000 Points (1,000 Qualifying) and HON Circle 6,000 HON Circle Points. Award miles last 36 months for standard members.',
    partners: 'A founding member of **Star Alliance** (1997), with a transatlantic joint venture with United and Air Canada.',
    tips: [
      'In Europe, pick Economy Light over Basic if you need a cabin bag: Basic is a personal item only.',
      'Check the seat map: Allegris is a big step up, but older cabins still fly many routes.',
      'Join Miles & More before you fly to get free Wi-Fi on Starlink planes.',
      'Business Light on many long-haul routes includes one 32 kg bag instead of two.',
    ],
    faq: [
      { q: 'Can I take a cabin bag on Lufthansa Economy Basic?', a: 'No. Economy Basic in Europe allows one personal item (40 × 30 × 15 cm); a cabin bag costs extra. Economy Light includes an 8 kg cabin bag.' },
      { q: 'How many checked bags does Lufthansa include on long haul?', a: 'None on Economy Light, one 23 kg bag in Economy, two 23 kg in Premium Economy, two 32 kg in Business and three 32 kg in First. Light fares in Premium Economy and Business include one.' },
      { q: 'Is Lufthansa Wi-Fi free?', a: 'Starlink Wi-Fi is free for Miles & More members on fitted planes, rolling out since August 2026. Others sell packages.' },
      { q: 'What is Allegris?', a: 'Lufthansa\'s new long-haul cabins in every class, on new A350s and 787s and being retrofitted to older planes.' },
    ],
  },

  AF: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Air France: free high-speed Wi-Fi now on board (9 Sep 2025)', url: 'https://corporate.airfrance.com/en/press-releases/complimentary-high-speed-wifi-now-available-board-air-france-flights' },
      { label: 'Air France: 2026 summer schedule (26 Mar 2026)', url: 'https://corporate.airfrance.com/en/press-releases/air-frances-2026-summer-schedule' },
      { label: 'Air France: new La Première cabin to San Francisco (14 Aug 2026)', url: 'https://corporate.airfrance.com/en/press-releases/air-france-launches-its-new-la-premiere-cabin-flights-san-francisco' },
      { label: 'Air France USA: fees and paid options', url: 'https://wwws.airfrance.us/information/legal/us-regulation' },
      { label: 'NerdWallet: Air France economy class (May 2026)', url: 'https://www.nerdwallet.com/travel/learn/how-to-make-the-most-of-air-france-economy-class' },
      { label: 'Wikipedia: Air France and Air France fleet (Oct 2026)', url: 'https://en.wikipedia.org/wiki/Air_France' },
    ],
    wifiShort: 'Free Starlink for Flying Blue members',
    site: 'https://www.airfrance.com',
    bestFor: 'Travellers to Paris and on to Africa, the Caribbean and Asia, and Flying Blue collectors.',
    pros: [
      'Free high-speed Starlink Wi-Fi in every cabin for Flying Blue members',
      'A hot meal with free wine and Champagne in long-haul economy',
      'A new La Première suite with a 2 m bed and its own lounge and car transfer in Paris',
      'Close to 170 destinations in 73 countries',
    ],
    cons: [
      'Light fares include no checked bag and can\'t be changed or refunded',
      'Charles de Gaulle connections can involve long walks and bus transfers',
      'Older and newer cabins fly side by side on long-haul routes',
    ],
    faresIntro:
      'Economy comes as **Light**, **Standard** and **Flex**; long-haul flights add **Premium**, **Business** and, on some routes, **La Première**.',
    fares: {
      head: ['Fare', 'Bags', 'Changes and refunds'],
      rows: [
        ['**Light**', 'Cabin bag and personal item; no checked bag', 'No changes or refunds'],
        ['**Standard**', 'Adds 1 checked bag (23 kg)', 'Change for the fare difference; no refund'],
        ['**Flex**', 'Adds 1 checked bag (23 kg)', 'Free changes (pay any fare difference); refundable'],
      ],
      note: 'Economy fares as described by NerdWallet (May 2026); airfrance.com blocks automated reading, so check the fare rules when you book. Air France caps each checked bag at 23 kg or 32 kg depending on the cabin. Extra-legroom seats cost extra.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'On long haul: a hot meal with a choice of two dishes, free beer, wine and Champagne, and a second meal on long flights.' },
      { icon: 'luggage', title: 'Premium', tag: 'Long haul', text: 'Premium economy on every long-haul flight, in its own cabin with fewer seats per row.' },
      { icon: 'bed', title: 'Business', tag: 'Long haul', text: 'Lie-flat seats about 2 m long on every long-haul plane.' },
      { icon: 'plane', title: 'La Première', tag: 'Long haul', text: 'Four suites on selected 777-300ERs, each with a seat, a day bed that turns into a 2 m flat bed and two 32-inch screens, closed by a floor-to-ceiling curtain.' },
    ],
    wifi:
      'Free, high-speed **Starlink** Wi-Fi in every cabin for **Flying Blue** members (you can join free on board). Air France aimed to have it across the whole fleet by the end of 2026; on planes still waiting, Flying Blue members get a free messaging pass.',
    screens: 'Seatback screens on long-haul planes; La Première suites have two 32-inch 4K screens.',
    food: 'On long-haul economy: a hot meal with a starter, free beer, wine and Champagne, then coffee or tea. Special meals can be ordered in advance.',
    fleet:
      'About **229 planes** (October 2026), mostly Airbus: **A220s** and the **A320 family** in Europe, and **A330s, A350s** and **Boeing 777s and 787s** on long haul.',
    fleetShort: 'Airbus A220, A320, A350 · Boeing 777, 787',
    where:
      'Hub at **Paris Charles de Gaulle**, with some flights from Orly. Close to 170 destinations across 73 countries in summer 2026, with up to 630 daily short and medium-haul flights. New in 2026: Las Vegas, a second daily Newark flight and London Gatwick.',
    lounges:
      'Air France lounges at Charles de Gaulle and at airports abroad. La Première guests get a private check-in lobby and their own lounge at CDG, and are driven to the plane.',
    loyalty: '**Flying Blue** is shared with KLM. Members get free Wi-Fi on board; Flying Blue Ultimate members also get the paid Wi-Fi option free.',
    partners: 'A founding member of **SkyTeam** (2000), with a transatlantic joint venture with Delta and KLM.',
    tips: [
      'Join Flying Blue before you fly to get the free Wi-Fi.',
      'Pick Standard over Light if you need a checked bag or might change plans.',
      'Allow plenty of time to connect at Charles de Gaulle.',
      'La Première now flies to cities including New York-JFK, Los Angeles, Miami and San Francisco.',
    ],
    faq: [
      { q: 'Is Air France Wi-Fi free?', a: 'Yes for Flying Blue members, on planes with Starlink. Joining is free and can be done on board.' },
      { q: 'Does Air France Light include a checked bag?', a: 'No. Light includes a cabin bag and a personal item only, and can\'t be changed or refunded.' },
      { q: 'Is Air France the same as KLM?', a: 'They\'re one group with one loyalty program, Flying Blue, but two airlines with hubs in Paris and Amsterdam.' },
      { q: 'What is La Première?', a: 'Air France\'s first class: four suites on selected Boeing 777-300ERs, with a 2 m bed and a private lounge in Paris.' },
    ],
  },

  // ── Middle East and Asia ────────────────────────────────────────────────────────────────────
  EK: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Emirates: checked baggage', url: 'https://www.emirates.com/english/before-you-fly/baggage/checked-baggage/' },
      { label: 'Emirates: Special, Saver, Flex and Flex Plus fares', url: 'https://www.emirates.com/in/english/help/faq-topics/emirates-business-rewards/faq/what-are-the-differences-between-special-saver-flex-and-flex-plus-fares/' },
      { label: 'Emirates: one million Starlink connections (2 Jul 2026)', url: 'https://www.emirates.com/media-centre/one-million-connections-and-counting-emirates-customers-embrace-starlink-wi-fi/' },
      { label: 'Emirates: retrofit programme', url: 'https://www.emirates.com/media-centre/emirates-retrofit-programme/' },
      { label: 'Emirates: Chauffeur-drive', url: 'https://www.emirates.com/us/english/experience/chauffeur-drive/' },
      { label: 'Emirates: paid lounge access', url: 'https://www.emirates.com/us/english/experience/our-lounges/paid-lounge-access/' },
      { label: 'Wikipedia: Emirates and Emirates fleet (Nov 2026)', url: 'https://en.wikipedia.org/wiki/Emirates_(airline)' },
    ],
    wifiShort: 'Free Starlink, rolling out',
    site: 'https://www.emirates.com',
    bestFor: 'Long-haul trips via Dubai to the Middle East, India, Africa, Asia and Australia, and anyone who wants to try the A380.',
    pros: [
      'The world\'s biggest A380 fleet (116), with showers for First and a bar for premium cabins',
      'Generous bags: 20 to 35 kg in economy depending on the fare, 40 kg in Business, 50 kg in First',
      'Free Starlink Wi-Fi for every passenger on fitted planes',
      'Free Chauffeur-drive for most Business and First passengers',
    ],
    cons: [
      'Not in any airline alliance',
      'Special and Saver economy fares pay for seat selection',
      'Every flight connects in Dubai, sometimes with long layovers',
    ],
    faresIntro:
      'Every cabin is sold as **Special**, **Saver**, **Flex** or **Flex Plus**. Special is the cheapest with the most limits; Flex allows changes and cancellations for a fee; Flex Plus is fully flexible.',
    fares: {
      head: ['Economy fare', 'Bags (most routes)', 'Bags (US and Europe pieces)', 'Seat choice'],
      rows: [
        ['**Special**', '20 kg', '1 × 23 kg', 'For a fee'],
        ['**Saver**', '25 kg (30 kg from Australia/NZ)', '1 × 23 kg', 'For a fee'],
        ['**Flex**', '30 kg', '2 × 23 kg', 'Included'],
        ['**Flex Plus**', '35 kg', '2 × 23 kg', 'Included'],
      ],
      note: 'Most routes use a total weight (no bag over 32 kg); Premium Economy 35 kg, Business 40 kg, First 50 kg. Flights to and from the Americas and Africa count pieces instead: Premium Economy 2 × 23 kg, Business and First 2 × 32 kg. On other Americas and Africa routes Saver also gets 2 × 23 kg. Read on emirates.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Meals and drinks included, with ice entertainment at every seat; new A350s add six-way adjustable headrests.' },
      { icon: 'luggage', title: 'Premium Economy', text: 'Up to 40 in of pitch and 19.5 in wide seats with a 13.3-inch screen, on A350s and refitted A380s and 777s.' },
      { icon: 'bed', title: 'Business', text: 'Lie-flat seats; on the A380, a bar and lounge on the upper deck.' },
      { icon: 'plane', title: 'First', text: 'Private suites with doors on the A380 and 777, with two shower rooms on the A380. There\'s no First on the A350.' },
    ],
    wifi:
      'Free Starlink Wi-Fi for every passenger, in all classes. By July 2026 it was on 33 Boeing 777s and three A380s, with more planes added every week; older planes still sell Wi-Fi.',
    screens: '**ice** entertainment at every seat on every plane, with thousands of channels.',
    food: 'Meals and drinks are included in every cabin.',
    fleet:
      'All widebodies, about **270 planes** (November 2026): **116 Airbus A380s**, **123 Boeing 777s** and **31 Airbus A350-900s**. Boeing 777-9s are due from 2027. A retrofit adds Premium Economy and new seats to older A380s and 777s.',
    fleetShort: 'Airbus A380, A350 · Boeing 777',
    where: 'Everything flies from **Dubai International**, linking Europe, the Americas, Africa, the Middle East, India, Asia and Australia.',
    lounges:
      'Seven Emirates lounges at Dubai across Concourses A, B and C (the Concourse C First lounge is closed; First uses Concourse B), plus Emirates lounges abroad. Skywards Gold get Business lounges, Platinum First and Business. Others can buy a Dubai Business lounge visit for $175 ($150 for Skywards members) or First for $300 ($250).',
    loyalty:
      '**Emirates Skywards** has Blue, Silver, Gold and Platinum tiers. Skywards members can also use lounges when flying flydubai, Qantas or Air Canada, depending on tier.',
    partners: 'Not in an alliance; it partners with **flydubai**, **Qantas** and **Air Canada**, among others.',
    tips: [
      'Choose an A380 flight if you can for the upper-deck bar and, in First, the showers.',
      'Book Chauffeur-drive at least 10 hours before your flight; it\'s not included on reward tickets or upgrades.',
      'Pick Flex if you want a free seat choice and a bigger bag allowance in economy.',
      'Check the route: to and from the Americas, bags are counted in pieces, not kilos.',
    ],
    faq: [
      { q: 'Is Emirates in an alliance?', a: 'No. Emirates isn\'t in Star Alliance, oneworld or SkyTeam, but partners with flydubai, Qantas and others.' },
      { q: 'Is Emirates Wi-Fi free?', a: 'Yes on Starlink planes, for every passenger in every class. Older planes still sell packages.' },
      { q: 'How much luggage can I take on Emirates economy?', a: 'From 20 kg on Special to 35 kg on Flex Plus on most routes, or one or two 23 kg bags on routes counted in pieces.' },
      { q: 'Who gets Emirates Chauffeur-drive?', a: 'Adult Business and First passengers on most fares, booked at least 10 hours ahead. Not on reward tickets or upgrades.' },
    ],
  },

  QR: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Qatar Airways: baggage allowance', url: 'https://www.qatarairways.com/en/baggage/allowance.html' },
      { label: 'Qatar Airways: 150 Starlink widebodies (20 Aug 2026)', url: 'https://www.qatarairways.com/press-releases/en-WW/269475-qatar-airways-150-starlink-equipped-widebody-aircraft-now-include-world-s-first-starlink-equipped-boeing-787-9/' },
      { label: 'Qatar Airways: Al Mourjan Business Lounge', url: 'https://www.qatarairways.com/en-gb/lounges/al-mourjan.html' },
      { label: 'Qatar Airways: Privilege Club change and cancellation fees', url: 'https://www.qatarairways.com/en/Privilege-Club/fare-conditions.html' },
      { label: 'Wikipedia: Qatar Airways and Qatar Airways fleet', url: 'https://en.wikipedia.org/wiki/Qatar_Airways' },
    ],
    wifiShort: 'Free Starlink with Privilege Club',
    site: 'https://www.qatarairways.com',
    bestFor: 'Long-haul trips through Doha to Asia, Africa, the Middle East and Australia, and anyone hunting for an excellent business class.',
    pros: [
      'Qsuite business class: suites with doors, and centre pairs that turn into a double bed or a group of four',
      'Free Starlink Wi-Fi on about 150 widebodies (August 2026), free with a Privilege Club login',
      'Generous bags: 20 to 35 kg in economy depending on the fare, 40 kg in Business, 50 kg in First',
      'oneworld member, and Privilege Club collects Avios like British Airways',
    ],
    cons: [
      'Business Lite fares don\'t include the Al Mourjan lounge in Doha',
      'Economy cabin bags are limited to 7 kg',
      'First class only on the few A380s',
    ],
    faresIntro:
      'Economy comes as **Lite**, **Classic**, **Convenience** and **Comfort**; Business as **Lite**, **Classic**, **Comfort** and **Elite**; First as **Elite**. Higher fares add bag weight and flexibility.',
    fares: {
      head: ['Fare', 'Checked bags (most routes)', 'Americas and Africa'],
      rows: [
        ['**Economy Lite**', '20 kg', '1 × 23 kg'],
        ['**Economy Classic**', '25 kg', '2 × 23 kg'],
        ['**Economy Convenience**', '30 kg', '2 × 23 kg'],
        ['**Economy Comfort**', '35 kg', '2 × 23 kg'],
        ['**Business (all fares)**', '40 kg', '2 × 32 kg'],
        ['**First Elite**', '50 kg', '2 × 32 kg'],
      ],
      note: 'Cabin bags: economy 1 × 7 kg (10 kg to and from Brazil); Business and First 2 pieces, 15 kg in total; max 50 × 37 × 25 cm. Flights from the US also allow a personal item. Read on qatarairways.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Up to 34 in of pitch, with meals, drinks and a touchscreen on A350s, A380s, 777s and 787s.' },
      { icon: 'bed', title: 'Business (Qsuite)', text: 'Flat beds with aisle access; **Qsuite** adds sliding doors, double beds in the centre and a "quad" for four people travelling together.' },
      { icon: 'plane', title: 'First', text: 'On the A380 only, with the Al Safwa First Lounge in Doha.' },
    ],
    wifi:
      'Free **Starlink** Wi-Fi when you sign in with Privilege Club (free to join). By August 2026 about 150 widebodies had it, including all 777s, A350s and 787-8s, with the 787 fleet due to be finished by the end of 2026.',
    screens: 'Touchscreen seatback entertainment on A350s, A380s, 777s and 787s.',
    food: 'Meals and drinks are included in every cabin.',
    fleet:
      'About **227 passenger planes** (late 2025): **Boeing 777s and 787s** and **Airbus A350s and A380s** for long haul, and **A320s and A321neos** for shorter flights. Boeing 777-9s and 787-10s are on order.',
    fleetShort: 'Boeing 777, 787 · Airbus A350, A380',
    where: 'Everything flies from **Doha** Hamad International, to over 170 destinations this winter.',
    lounges:
      '**Al Mourjan Business Lounge** (South is on Level 3 in Doha) for Qatar Airways and oneworld Business and First passengers; Business Lite and economy passengers can buy entry. The **Al Safwa First Lounge** is for First.',
    loyalty:
      '**Privilege Club** collects **Avios** (since 2022). Gold and Platinum members change or cancel award bookings free; Silver and Burgundy pay $25 (or $100 within 24 hours).',
    partners: 'A member of **oneworld** since 2013, with American, British Airways, Cathay Pacific, Japan Airlines and Qantas.',
    tips: [
      'Check the seat map for Qsuite before you book business: not every plane has it.',
      'Business Lite saves money but doesn\'t include the Doha lounge.',
      'Sign in to Privilege Club on board for free Starlink Wi-Fi.',
      'Economy cabin bags are 7 kg, so pack heavy items in your checked bag.',
    ],
    faq: [
      { q: 'What is Qsuite?', a: 'Qatar Airways\' business class suite with a sliding door; centre suites can become a double bed or a group of four.' },
      { q: 'Is Qatar Airways Wi-Fi free?', a: 'Yes on Starlink planes, when you sign in with Privilege Club, which is free to join.' },
      { q: 'How much luggage can I take on Qatar Airways economy?', a: 'From 20 kg on Lite to 35 kg on Comfort on most routes, or one or two 23 kg bags to and from the Americas and Africa, plus a 7 kg cabin bag.' },
      { q: 'Is Qatar Airways in an alliance?', a: 'Yes, oneworld, since 2013.' },
    ],
  },

  SQ: {
    checked: DEC,
    read: '2026-12-18',
    sources: [
      { label: 'Singapore Airlines: fare types', url: 'https://www.singaporeair.com/en_UK/us/flying-withus/fare-types/' },
      { label: 'Singapore Airlines: Starlink Wi-Fi (4 May 2026)', url: 'https://www.singaporeair.com/en_UK/sg/corporate/newsroom/press-release/2026/april---june-2026/sia_starlink/' },
      { label: 'Singapore Airlines: Book the Cook', url: 'https://www.singaporeair.com/en_UK/flying-withus/dining/book-the-cook/' },
      { label: 'Singapore Airlines: SilverKris lounges', url: 'https://www.singaporeair.com/en_UK/gb/flying-withus/before-the-flight/lounges/silverkris/' },
      { label: 'Singapore Airlines: KrisFlyer FAQ', url: 'https://www.singaporeair.com/en_UK/de/faq/krisflyer-rewards-programme/krisflyer/' },
      { label: 'AwardWallet: Do KrisFlyer miles expire? (Apr 2026)', url: 'https://awardwallet.com/airlines/do-singapore-krisflyer-miles-expire/' },
      { label: 'Wikipedia: Singapore Airlines fleet', url: 'https://en.wikipedia.org/wiki/Singapore_Airlines_fleet' },
      { label: 'Wikipedia: Singapore Airlines Flights 23 and 24', url: 'https://en.wikipedia.org/wiki/Singapore_Airlines_Flights_23_and_24' },
    ],
    wifiShort: 'Free for KrisFlyer members',
    site: 'https://www.singaporeair.com/en_UK/us/home/',
    bestFor: 'Long-haul trips to and through Singapore, travellers who want a checked bag and a meal in every fare, and anyone after the world\'s longest nonstop flight.',
    pros: [
      'Every fare, even Economy Lite, includes a checked bag (25 kg and up)',
      'Free, unlimited Wi-Fi for KrisFlyer members in every cabin',
      'Book the Cook: choose your main course ahead in Premium Economy and above',
      'Flies the world\'s longest regular nonstop, Singapore to New York JFK',
    ],
    cons: [
      'Economy Lite can\'t be changed or refunded, and seats cost extra',
      'KrisFlyer miles expire 36 months after you earn them, even if you keep earning',
      'Low-cost sister airline Scoot gets no lounge access',
    ],
    faresIntro:
      'Economy comes in four fares, **Lite**, **Value**, **Standard** and **Flexi**. Premium Economy and Business each come as Lite, Standard and Flexi, and Suites/First as one fare. Every fare includes a checked bag; the higher the fare, the more it carries, the more miles it earns and the cheaper it is to change.',
    fares: {
      head: ['Fare', 'Checked bag', 'Seat choice', 'Change / cancel', 'Miles earned'],
      rows: [
        ['**Economy Lite**', '25 kg', 'Fee', 'Not allowed', '50%'],
        ['**Economy Value**', '25 kg', 'Free standard seat', 'Fee', '50%'],
        ['**Economy Standard**', '30 kg', 'Free standard seat', 'Fee', '75%'],
        ['**Economy Flexi**', '30 kg', 'Free, incl. Forward Zone', 'Free change, fee to cancel', '100%'],
        ['**Premium Economy**', '35 kg', 'Free standard seat', 'Lite: no refund. Flexi: free change', '100–125%'],
        ['**Business**', '40 kg', 'Free', 'Lite: no refund. Flexi: free change', '125–150%'],
        ['**Suites / First**', '50 kg', 'Free', 'Free change, fee to cancel', '200%'],
      ],
      note: 'Weights are the standard allowance; flights to and from the US use pieces instead (Economy Standard shows two bags of up to 23 kg). Only Standard and Flexi fares can be upgraded with miles. Change and cancel fees are lower on higher fares. Read on singaporeair.com, December 2026.',
    },
    cabins: [
      { icon: 'users', title: 'Economy', text: 'Meals, drinks and a checked bag on every fare, with a seatback screen. **Flexi** fares can pick a Forward Zone seat near the front for free.' },
      { icon: 'luggage', title: 'Premium Economy', text: 'A wider seat with a leg rest, a 35 kg bag and Book the Cook. Extra-legroom and Solo seats cost extra on some flights.' },
      { icon: 'bed', title: 'Business', text: 'Lie-flat seats with free seat choice and a 40 kg bag. On the New York nonstop the plane has only Business and Premium Economy.' },
      { icon: 'plane', title: 'Suites and First', text: 'Suites on the A380 and First on some 777s, with The Private Room at Changi and a 50 kg bag.' },
    ],
    wifi:
      'Free, unlimited Wi-Fi in Suites, First and Business, and for KrisFlyer members in Premium Economy and Economy (add your number when you book or check in; you can join free on board). Faster **Starlink** Wi-Fi starts on the A350s and A380s from early 2027, finishing by the end of 2029.',
    screens: 'Seatback screens with the **KrisWorld** entertainment system in every cabin.',
    food:
      'Meals and drinks in every cabin. **Book the Cook** lets Premium Economy, Business and Suites/First passengers pick their main course from six weeks to 24 hours before departure, on selected flights over 1.5 hours.',
    fleet:
      'About 150 passenger jets (July 2026): **Airbus A350-900s**, including seven ultra-long-range A350-900ULRs, **A380s**, **Boeing 777-300ERs**, **787-10s** and **737 MAX 8s** on regional routes. **Boeing 777-9s** with new cabins start arriving from 2027 to replace the older A380s and 777-300ERs. **Scoot** is its low-cost arm, with paid bags and meals.',
    fleetShort: 'Airbus A350, A380 · Boeing 777, 787, 737 MAX',
    where:
      'Almost everything flies through **Singapore Changi**, across Asia, Australia and New Zealand, Europe and the US. Flights SQ23 and SQ24 between Singapore and **New York JFK** are the longest regular nonstop flights in the world, on an A350-900ULR with 67 Business and 94 Premium Economy seats and no Economy.',
    lounges:
      '**SilverKris** lounges in Singapore (Terminals 2 and 3) and eight other cities, including London Heathrow, Sydney, Melbourne, Hong Kong, Bangkok and Seoul, plus **The Private Room** at Changi for Suites and First. Access depends on your departing Singapore Airlines or Star Alliance flight and your status; Scoot flights don\'t get in.',
    loyalty:
      '**KrisFlyer** is free to join from age two. Miles expire 36 months after you earn them, and earning more doesn\'t reset the clock (PPS Club members\' miles don\'t expire). You can extend expiring miles once, by six months (12 for Elite Silver and Gold), for 1,200 miles or US$12 per 10,000 miles.',
    partners: 'A member of **Star Alliance**, so you can earn and use KrisFlyer miles on United, Lufthansa, Air Canada, ANA and the rest, and it has close ties to Air India, a quarter of which (25.1%) it owns since Vistara merged into Air India in November 2024.',
    tips: [
      'Join KrisFlyer before you fly and add your number to the booking: that\'s what unlocks free Wi-Fi in Economy.',
      'Economy Value costs a little more than Lite but adds a free seat and the option to change or cancel for a fee.',
      'Use Book the Cook from six weeks out: popular dishes can run out on board.',
      'Watch your KrisFlyer expiry dates: miles lapse 36 months after you earn them, whatever else you do.',
    ],
    faq: [
      { q: 'Does Singapore Airlines include a checked bag?', a: 'Yes, on every fare: 25 kg in Economy Lite and Value, 30 kg in Standard and Flexi, 35 kg in Premium Economy, 40 kg in Business and 50 kg in Suites/First. Flights to and from the US use pieces instead.' },
      { q: 'Is Singapore Airlines Wi-Fi free?', a: 'Yes. It\'s free and unlimited in Business and above, and for KrisFlyer members in Premium Economy and Economy.' },
      { q: 'What is the world\'s longest flight?', a: 'Singapore Airlines SQ23/SQ24 between Singapore Changi and New York JFK, on an Airbus A350-900ULR.' },
      { q: 'Do KrisFlyer miles expire?', a: 'Yes, 36 months after you earn them, unless you\'re in PPS Club. You can pay to extend them once by six months.' },
      { q: 'Is Scoot the same as Singapore Airlines?', a: 'Scoot is its low-cost airline, with paid bags and meals and no lounge access.' },
    ],
  },
};

export const airlineFull = (code: string): AirlineFull | undefined => AIRLINE_FULL[code];

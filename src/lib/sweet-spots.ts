/**
 * Sweet spots: awards where points go much further than usual, written by us. Every price and rule was
 * read on 18 December 2026 on the pages listed in each spot's `sources` (the program's own page first
 * where it prints one, then dated write-ups where it doesn't). Spots we couldn't confirm were dropped.
 * These are ideas, not live seats: saver space comes and goes. Pure data: the API imports it.
 */

export type Region = 'europe' | 'asia' | 'middle-east' | 'hawaii' | 'us' | 'latin-america' | 'africa' | 'anywhere';
export type SpotKind = 'flight' | 'hotel';

export type SweetSpot = {
  id: string;
  kind: SpotKind;
  title: string;
  /** The rewards guide id you book through. */
  program: string;
  regions: Region[];
  /** "Business", "Economy", "Any". */
  cabin: string;
  /** The headline price, e.g. "52,500 points one way". */
  price: string;
  /** What makes it good, in a line or two. */
  why: string;
  /** How to pull it off. */
  tip?: string;
  /** The catch. */
  watch?: string;
  /** Points words used on the card, explained under the price (keys of TERMS). */
  terms?: Term[];
  /** Pages every fact on the card was read on. */
  sources: SpotSource[];
};

export type SpotSource = { label: string; url: string };

/** Short, plain explanations of the points words the sweet spots use. */
export const TERMS = {
  category: 'Category: Hyatt sorts its hotels into categories 1 to 8. The lower the number, the fewer points a night.',
  fuel: 'Fuel surcharges: extra cash some airlines add to award tickets. Without them you pay only taxes.',
  zone: 'Zone chart: a set points price from one region to another, whatever the cash fare is.',
  band: 'Distance band: the points price goes up in steps with how far you fly.',
  saver: 'Saver: the cheapest award seats. Airlines release only a few on each flight.',
  avios: 'Avios: the points British Airways, Iberia, Qatar and Aer Lingus all use.',
  'off-peak': 'Off-peak: quieter dates when the award costs fewer miles.',
  upper: 'Upper Class: Virgin Atlantic’s business class.',
  standard: 'Standard award: a free night at the normal points price, not a suite or premium room.',
} as const;
export type Term = keyof typeof TERMS;

export const SWEET_SPOTS_CHECKED = 'December 2026';
/** The day every sweet spot was read on its sources. */
export const SWEET_SPOTS_READ = '2026-12-18';

export const REGION_LABELS: Record<Region, string> = {
  europe: 'Europe',
  asia: 'Asia',
  'middle-east': 'Middle East',
  hawaii: 'Hawaii',
  us: 'Within the US',
  'latin-america': 'Latin America',
  africa: 'Africa',
  anywhere: 'Anywhere',
};

/** Pages the sweet spots were read on (18 Dec 2026). Official pages first; dated write-ups where a program prints no chart. */
const S = {
  virginAna: { label: 'Virgin Atlantic: All Nippon Airways reward seats (spend table, booking)', url: 'https://www.virginatlantic.com/en-US/flying-club/airline-partners/all-nippon-airways' },
  virginSaver: { label: 'Virgin Atlantic: Saver reward seats (prices as of 15 Oct 2026)', url: 'https://www.virginatlantic.com/en-AE/flying-club/spend-points/reward-seats/saver-reward-seats' },
  anaAwards: { label: 'ANA: international flight awards (chart, one way since June 2025, rules)', url: 'https://www.ana.co.jp/en/us/amc/international-flight-awards/' },
  amexTransfer: { label: 'Amex: how to transfer points to airline partners', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
  marriottMiles: { label: 'Marriott: transfer points to airline miles', url: 'https://www.marriott.com/loyalty/redeem/travel/points-to-miles.mi' },
  aaPartners: { label: 'American Airlines: partner airline flights (award regions)', url: 'https://www.aa.com/web/i18n/aadvantage-program/use-miles/partner-airline-flights.html' },
  aaChart: { label: 'AwardWallet: AAdvantage partner award chart (5 Jul 2026)', url: 'https://awardwallet.com/airlines/american-aadvantage/aa-award-chart/?pubDate=2026-07-05' },
  citi: { label: 'NerdWallet: Citi transfer partners and ratios (29 Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/citi-transfer-partners-guide' },
  atmosTpg: { label: 'The Points Guy: Atmos Rewards guide, partner prices and fees (18 Nov 2026)', url: 'https://thepointsguy.com/guide/alaska-airlines-atmos-rewards/' },
  bilt: { label: 'Bilt: transfer partners and ratios (updated 11 Dec 2026)', url: 'https://www.bilt.com/learn/cards-that-transfer-to-united' },
  capOne: { label: 'Capital One: Venture miles transfer partners and ratios (2 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/' },
  chase: { label: 'Chase: how to transfer Ultimate Rewards points (partners, eligible cards)', url: 'https://www.chase.com/personal/credit-cards/education/basics/how-to-transfer-chase-ultimate-rewards-points' },
  combineAvios: { label: 'British Airways: transfer your Avios between programs', url: 'https://www.britishairways.com/content/the-british-airways-club/avios/combine-avios' },
  qatarChart: { label: 'InsideFlyer: Qatar award chart, US to Doha business prices (2026)', url: 'https://www.insideflyer.com/posts/qatar-award-chart-offers-value-on-select-routes/' },
  aeroplanChart: { label: 'Air Canada: Aeroplan flight reward chart (Nov 2026)', url: 'https://www.aircanada.com/content/dam/aircanada/loyalty-content/documents/flight-rewards-chart-en.pdf' },
  aeroplanPolicy: { label: 'Air Canada: Aeroplan flight reward policy (stopovers, fees)', url: 'https://www.aircanada.com/us/en/aco/home/aeroplan/legal/aeroplan-flight-reward-policy.html' },
  surcharges: { label: 'AwardWallet: airlines without fuel surcharges on awards (Jul 2026)', url: 'https://awardwallet.com/blog/airlines-no-surcharges-award-flights/' },
  iberia: { label: 'AwardWallet: Iberia award chart changes (Boston to Madrid business 40,500 off-peak)', url: 'https://awardwallet.com/news/club-iberia-plus/award-chart-devaluation/' },
  promo: { label: 'One Mile at a Time: Flying Blue Promo Rewards, December 2026 list (1 Dec 2026)', url: 'https://onemileatatime.com/news/flying-blue-promo-rewards/' },
  lifemiles: { label: 'One Mile at a Time: how to redeem LifeMiles (pricing, fees, 17 Jan 2026)', url: 'https://onemileatatime.com/guides/redeem-lifemiles/' },
  turkishChart: { label: 'AwardWallet: Turkish Miles&Smiles award chart (chart effective 6 Aug 2026)', url: 'https://awardwallet.com/airlines/turkish-airlines-award-chart/' },
  turkishHawaii: { label: 'AwardWallet: Turkish raises Hawaii award prices (Dec 2025)', url: 'https://awardwallet.com/news/airlines/turkish-hawaii-award-chart-change/' },
  southwest: { label: 'Southwest: Rapid Rewards 2027 FAQ (tiers, Companion Pass)', url: 'https://www.southwest.com/rapid-rewards/2027/faq/' },
  krisflyer: { label: 'Singapore Airlines: earning and redeeming KrisFlyer miles (fees, Saver and Advantage)', url: 'https://www.singaporeair.com/en_UK/in/faq/krisflyer-miles-earn-and-redeem/earning-and-redeeming-krisflyer-miles/' },
  hyattNews: { label: 'Hyatt newsroom: award chart update to five levels', url: 'https://newsroom.hyatt.com/awardchartupdates' },
  hyattOmaat: { label: 'One Mile at a Time: new Hyatt award prices by category (from 20 May 2026)', url: 'https://onemileatatime.com/news/world-of-hyatt-award-pricing-changes/' },
  marriott: { label: 'Marriott Bonvoy: member benefits', url: 'https://www.marriott.com/loyalty.mi' },
  marriottFifth: { label: 'AwardWallet: Marriott fifth night free on award stays (May 2026)', url: 'https://awardwallet.com/blog/marriott-5th-night-free-long-stays' },
  hilton: { label: 'Hilton Honors: tiers and benefits', url: 'https://www.hilton.com/en/hilton-honors/' },
  hiltonCard: { label: 'Amex: Hilton Honors card (no yearly fee, Silver status)', url: 'https://www.americanexpress.com/us/credit-cards/card/hilton-honors/' },
  ihgPremier: { label: 'Chase: IHG One Rewards Premier card', url: 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier' },
  hyattCard: { label: 'Chase: World of Hyatt card', url: 'https://creditcards.chase.com/travel-credit-cards/world-of-hyatt-credit-card' },
  amexNw: { label: 'NerdWallet: Amex transfer partners and ratios (24 Jul 2026)', url: 'https://www.nerdwallet.com/travel/learn/american-express-transfer-partners' },
  boundless: { label: 'Chase: Marriott Bonvoy Boundless card', url: 'https://creditcards.chase.com/travel-credit-cards/marriott-bonvoy/boundless' },
} satisfies Record<string, SpotSource>;

export const SWEET_SPOTS: SweetSpot[] = [
  // ── Asia ──
  {
    id: 'ana-via-virgin',
    terms: ['zone'],
    kind: 'flight',
    title: 'ANA business class to Japan with Virgin points',
    program: 'virgin-atlantic',
    regions: ['asia'],
    cabin: 'Business',
    price: '52,500 points one way to or from the western US',
    why: 'Virgin prices ANA flights on its own zone chart, far below what most programs charge for the same seat. Business class is 52,500 points one way between Japan and the western US or Canada, 60,000 for the central and eastern US and Mexico, and first class is 72,500 or 85,000. Economy is 30,000 or 32,500.',
    tip: 'You can’t book it online: Virgin’s Flying Club team books ANA rewards for you through the contact form on its help site.',
    watch: 'Taxes, fees and carrier surcharges are added on top of the points, and seats are subject to availability.',
    sources: [S.virginAna, S.chase, S.capOne, S.bilt],
  },
  {
    id: 'ana-round-trip',
    terms: ['off-peak'],
    kind: 'flight',
    title: 'ANA business class to Japan with ANA miles',
    program: 'ana',
    regions: ['asia'],
    cabin: 'Business',
    price: '50,000 miles one way in low season',
    why: 'ANA’s own chart is seasonal: business class between Japan and North America costs 100,000 miles round trip in low season, 105,000 in regular season and 165,000 in high season. Since June 2025 you can book half of that one way.',
    tip: 'Amex points move to ANA 1:1, and Marriott points convert to ANA miles too.',
    watch: 'ANA’s own flights add fuel surcharges, and a one-way award allows no stopover.',
    sources: [S.anaAwards, S.amexTransfer, S.marriottMiles],
  },
  {
    id: 'jal-via-american',
    kind: 'flight',
    title: 'Business class to Japan or Korea with AAdvantage',
    program: 'american',
    regions: ['asia'],
    cabin: 'Business',
    price: '60,000 miles one way',
    why: 'American prices partner flights on a fixed chart by region, not by cash fare. Asia Region 1 is Japan and Korea, and it costs 60,000 miles one way in business or 35,000 in economy from the lower 48 and Canada, so a pricey Japan Airlines business seat costs the same miles as a cheap one.',
    tip: 'Citi points move to AAdvantage 1:1. Be flexible on dates, since partner award seats are limited.',
    watch: 'Check the taxes and fees on the booking page: they vary by partner.',
    sources: [S.aaPartners, S.aaChart, S.citi],
  },
  {
    id: 'cathay-via-atmos',
    kind: 'flight',
    title: 'Cathay Pacific business class to Hong Kong with Atmos',
    program: 'alaska',
    regions: ['asia'],
    cabin: 'Business',
    price: '75,000 points one way from the US',
    why: 'Atmos Rewards (Alaska and Hawaiian’s program) prices partner awards from a published list by region and cabin, and Cathay Pacific business class from the US to Hong Kong is 75,000 points.',
    tip: 'Bilt points move to Atmos 1:1.',
    sources: [S.atmosTpg, S.bilt],
  },
  // ── Middle East ──
  {
    id: 'qsuites',
    terms: ['avios'],
    kind: 'flight',
    title: 'Qatar Qsuites to Doha',
    program: 'qatar',
    regions: ['middle-east'],
    cabin: 'Business',
    price: '70,000 Avios one way, off-peak',
    why: 'Qsuites is Qatar’s business class with closing doors. From the US to Doha it costs 70,000 Avios one way on off-peak dates and 94,500 on peak dates. Amex, Capital One, Citi and Bilt points move to Qatar, and Chase points can reach it through British Airways, since Avios move between the two programs.',
    tip: 'Link your British Airways and Qatar accounts before you need to move Avios between them.',
    watch: 'Taxes and carrier charges are added on top of the Avios.',
    sources: [S.qatarChart, S.combineAvios, S.capOne, S.citi, S.bilt, S.chase],
  },
  // ── Europe ──
  {
    id: 'aeroplan-europe',
    terms: ['band', 'fuel'],
    kind: 'flight',
    title: 'Star Alliance business class to Europe with Aeroplan',
    program: 'aeroplan',
    regions: ['europe'],
    cabin: 'Business',
    price: '75,000 points one way (4,001–6,000 miles)',
    why: 'Aeroplan prices partner flights on a chart by region and distance flown, and adds no fuel surcharges, so Star Alliance airlines like Lufthansa and Swiss cost points plus taxes and a CA$39 partner booking fee.',
    tip: 'A one-way award can include a stopover of up to 45 days outside Canada and the US, for some extra points.',
    sources: [S.aeroplanChart, S.aeroplanPolicy, S.surcharges, S.chase, S.capOne, S.bilt],
  },
  {
    id: 'iberia-madrid',
    terms: ['avios', 'off-peak'],
    kind: 'flight',
    title: 'Off-peak business class to Madrid with Iberia',
    program: 'iberia',
    regions: ['europe'],
    cabin: 'Business',
    price: '40,500 Avios one way from Boston, off-peak',
    why: 'Iberia’s own off-peak business price from Boston to Madrid is 40,500 Avios one way, one of the lowest prices across the Atlantic in a flat bed.',
    tip: 'Chase and Bilt points move to Iberia 1:1, Amex at 5:4, and Avios move over from British Airways.',
    watch: 'Peak dates cost about 59,000 Avios on the same route.',
    sources: [S.iberia, S.chase, S.bilt, S.amexTransfer, S.combineAvios],
  },
  {
    id: 'flying-blue-promo',
    kind: 'flight',
    title: 'Flying Blue Promo Rewards',
    program: 'flying-blue',
    regions: ['europe'],
    cabin: 'Any',
    price: '25% off, new routes each month',
    why: 'Air France and KLM put a list of routes on sale every month at 25% off the lowest saver price. December 2026’s list has Air France business class from New York, Houston, Miami, Phoenix and Seattle to Europe from 45,000 miles one way, and economy from 18,750.',
    tip: 'Chase, Amex, Capital One, Citi and Bilt points all move to Flying Blue. Children aged 2 to 12 get 25% off awards too.',
    watch: 'The sale prices are for the Light fare, which has no flexibility and no lounge access.',
    sources: [S.promo, S.chase, S.capOne, S.bilt, S.citi, S.amexNw],
  },
  {
    id: 'virgin-london',
    terms: ['saver', 'upper'],
    kind: 'flight',
    title: 'Virgin Atlantic from London for very few points',
    program: 'virgin-atlantic',
    regions: ['europe'],
    cabin: 'Any',
    price: '6,000 points one way in economy, 29,000 in Upper Class',
    why: 'Virgin’s lowest Saver prices between London and New York are 6,000 points in economy, 10,500 in premium and 29,000 in Upper Class, one way. London to Los Angeles is 9,000, 16,500 and 41,000.',
    watch: 'Taxes are high leaving London: Virgin quotes about £243 in economy and £720 in Upper Class from Heathrow to New York, so compare the total with cash.',
    sources: [S.virginSaver, S.chase, S.capOne, S.bilt],
  },
  {
    id: 'lifemiles-star',
    terms: ['fuel'],
    kind: 'flight',
    title: 'Star Alliance business with LifeMiles',
    program: 'lifemiles',
    regions: ['europe', 'asia', 'africa'],
    cabin: 'Business',
    price: 'No fuel surcharges on partners',
    why: 'Avianca’s LifeMiles doesn’t pass fuel surcharges on to members, so Star Alliance airlines like Lufthansa, Swiss, ANA and Turkish cost miles plus taxes. Amex, Capital One, Citi and Bilt points all move in 1:1.',
    watch: 'LifeMiles no longer publishes an award chart, and some partner seats may not show online.',
    sources: [S.lifemiles, S.capOne, S.citi, S.bilt, S.amexTransfer],
  },
  {
    id: 'united-partners',
    terms: ['saver', 'fuel'],
    kind: 'flight',
    title: 'Star Alliance saver seats with United miles',
    program: 'united',
    regions: ['europe', 'asia', 'anywhere'],
    cabin: 'Business',
    price: 'Saver prices, no fuel surcharges',
    why: 'MileagePlus adds no fuel surcharges, even on partners like ANA, Lufthansa, Swiss and Singapore Airlines, and Chase and Bilt points move in 1:1.',
    sources: [S.chase, S.bilt, S.surcharges],
  },
  // ── Within the US and Hawaii ──
  {
    id: 'turkish-domestic',
    kind: 'flight',
    title: 'United flights across the US with Turkish miles',
    program: 'turkish',
    regions: ['us'],
    cabin: 'Economy or business',
    price: '15,000 miles economy, 22,500 business, one way',
    why: 'Turkish charges one flat price for a United flight within the US (not Hawaii), whatever the distance, even with a connection. So coast to coast costs the same as a short hop.',
    tip: 'Capital One, Citi and Bilt points transfer in 1:1.',
    watch: 'You need United saver space, and seats Turkish’s site doesn’t show have to be booked by phone.',
    sources: [S.turkishChart, S.capOne, S.citi, S.bilt],
  },
  {
    id: 'turkish-hawaii',
    kind: 'flight',
    title: 'Hawaii on United with Turkish miles',
    program: 'turkish',
    regions: ['hawaii'],
    cabin: 'Economy or business',
    price: '25,000 economy, 40,000 business, each way',
    why: 'Hawaii has its own flat price on Turkish’s chart, whatever mainland city you leave from.',
    watch: 'Turkish raised this price in December 2025 (it was 10,000 and 15,000), and you still need United saver space.',
    sources: [S.turkishHawaii, S.turkishChart, S.capOne],
  },
  {
    id: 'atmos-short',
    kind: 'flight',
    title: 'Short flights with Atmos points',
    program: 'alaska',
    regions: ['us'],
    cabin: 'Economy',
    price: 'From 4,500 points',
    why: 'Alaska and Hawaiian flights within North America start at 4,500 points one way, which can be cheap for a short hop that costs a lot in cash.',
    watch: 'Alaska and Hawaiian awards are priced by demand, so 4,500 is the starting price, not a fixed one.',
    sources: [S.atmosTpg, S.bilt],
  },
  {
    id: 'avios-short',
    terms: ['avios'],
    kind: 'flight',
    title: 'Short nonstops with Avios',
    program: 'british-airways',
    regions: ['us', 'europe'],
    cabin: 'Economy',
    price: 'Priced by distance',
    why: 'Avios prices go by the distance of each flight, so short nonstops on American, Alaska or BA can cost far fewer points than the airline’s own miles.',
    watch: 'Each flight is priced on its own, so connections add up. Stick to nonstops.',
    sources: [S.combineAvios, S.chase, S.capOne, S.bilt],
  },
  {
    id: 'southwest-companion',
    kind: 'flight',
    title: 'Southwest Companion Pass',
    program: 'southwest',
    regions: ['us', 'latin-america'],
    cabin: 'Any',
    price: 'A second person flies for taxes only',
    why: 'Once you earn it, one person you choose flies with you on your Southwest flights for just the taxes, on cash or points tickets.',
    watch: 'The way to earn it changes in 2027, and Platinum members get it built in: see the Southwest guide.',
    sources: [S.southwest, S.chase],
  },
  // ── Other regions ──
  {
    id: 'singapore-suites',
    terms: ['saver'],
    kind: 'flight',
    title: 'Singapore Airlines Suites and business',
    program: 'singapore',
    regions: ['asia'],
    cabin: 'First or business',
    price: 'KrisFlyer Saver prices',
    why: 'Singapore rarely releases its best seats to partners, so KrisFlyer is the main way to book them. Amex, Chase, Capital One and Citi points all move in 1:1.',
    watch: 'Cancelling a Saver award costs $75, and miles expire three years after you earn them.',
    sources: [S.krisflyer, S.chase, S.capOne, S.citi, S.amexTransfer],
  },
  // ── Hotels ──
  {
    id: 'hyatt-low',
    terms: ['category'],
    kind: 'hotel',
    title: 'Hyatt hotels from 3,000 points a night',
    program: 'hyatt',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: '3,000 to 25,000 points a night',
    why: 'Hyatt still publishes a chart. Since May 20, 2026 each category has five price levels by date, and categories 1 to 4 run from 3,000 points a night (category 1, lowest level) to 25,000 (category 4, top level), even where cash rates are high.',
    tip: 'Chase points move to Hyatt 1:1 from the Sapphire Reserve (4:3 from the Preferred), and Bilt points move in too.',
    sources: [S.hyattNews, S.hyattOmaat, S.chase, S.bilt],
  },
  {
    id: 'marriott-fifth-night',
    kind: 'hotel',
    title: 'Fifth award night free at Marriott',
    program: 'marriott',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'Five nights for the points of four',
    why: 'Every Marriott Bonvoy member gets the fifth night free on a five-night award stay.',
    sources: [S.marriott, S.marriottFifth],
  },
  {
    id: 'hilton-fifth-night',
    terms: ['standard'],
    kind: 'hotel',
    title: 'Fifth award night free at Hilton',
    program: 'hilton',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'Five nights for the points of four',
    why: 'Hilton members with Silver status or higher get the fifth night of a standard award stay free. The Hilton Honors card from Amex has no yearly fee and comes with Silver.',
    sources: [S.hilton, S.hiltonCard],
  },
  {
    id: 'ihg-fourth-night',
    kind: 'hotel',
    title: 'Fourth award night free at IHG',
    program: 'ihg',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'Four nights for the points of three',
    why: 'IHG credit cardholders get every fourth night free on standard room awards of four nights or more in a row.',
    watch: 'Not on points-and-cash stays.',
    sources: [S.ihgPremier],
  },
  {
    id: 'card-free-nights',
    kind: 'hotel',
    title: 'Yearly free nights from hotel cards',
    program: 'hyatt',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'One free night a year from each card',
    why: 'The World of Hyatt, Marriott Bonvoy Boundless and IHG One Rewards Premier cards each give a free night every year. The IHG night works at hotels up to 50,000 points, and you can top it up with your own points for pricier ones.',
    tip: 'See our [hotel card guides](/rewards/cards).',
    sources: [S.hyattCard, S.boundless, S.ihgPremier],
  },
];

export const sweetSpotsFor = (program: string) => SWEET_SPOTS.filter((s) => s.program === program);

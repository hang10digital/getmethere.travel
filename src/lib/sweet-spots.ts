/**
 * Sweet spots: awards where points go much further than usual, written by us. Prices come from the
 * programs' published charts, checked December 2026 against dated write-ups (Upgraded Points, Jun
 * 2026; Pointhound, Sep 2026; Credit Card Churning, Dec 2026; One Mile at a Time on Hyatt's May 2026
 * chart). Charts change, so each one says when we checked and links to the program guide. These are
 * ideas, not live seats: saver space comes and goes.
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
};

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
    price: '52,500 points one way from the western US',
    why: 'Virgin prices ANA flights on its own zone chart, far below what most programs charge for the same seat. It’s 60,000 from the central and eastern US, and first class is 72,500 or 85,000.',
    tip: 'Find the seat on United or Aeroplan first, then call Virgin to book.',
    watch: 'Phone bookings only, and fuel surcharges apply.',
  },
  {
    id: 'ana-round-trip',
    terms: ['off-peak'],
    kind: 'flight',
    title: 'ANA business class round trip with ANA miles',
    program: 'ana',
    regions: ['asia'],
    cabin: 'Business',
    price: '75,000 miles round trip, off-peak',
    why: 'ANA’s own chart is seasonal and round trip only: 75,000 off-peak, 85,000 regular and 90,000 in high season, for the whole trip.',
    tip: 'Only Amex transfers in, and it can take a couple of days, so hold the seat if you can.',
    watch: 'Fuel surcharges on ANA flights.',
  },
  {
    id: 'jal-via-american',
    terms: ['fuel'],
    kind: 'flight',
    title: 'JAL business class to Japan with AAdvantage',
    program: 'american',
    regions: ['asia'],
    cabin: 'Business',
    price: '60,000 miles one way',
    why: 'American prices JAL on a fixed partner chart and adds no fuel surcharges, and JAL releases more business seats than most airlines.',
    tip: 'Citi points move to AAdvantage 1:1. Be flexible on dates.',
  },
  {
    id: 'cathay-via-atmos',
    terms: ['band'],
    kind: 'flight',
    title: 'Cathay Pacific business class to Hong Kong with Atmos',
    program: 'alaska',
    regions: ['asia'],
    cabin: 'Business',
    price: 'From 75,000 points one way from San Francisco',
    why: 'Atmos prices partner awards by distance band, and San Francisco to Hong Kong sits just under a band edge. Los Angeles is in the next band up, at 85,000.',
    tip: 'Bilt points move to Atmos 1:1.',
  },
  // ── Middle East ──
  {
    id: 'qsuites',
    terms: ['avios'],
    kind: 'flight',
    title: 'Qatar Qsuites to Doha',
    program: 'qatar',
    regions: ['middle-east', 'asia', 'africa'],
    cabin: 'Business',
    price: '70,000 Avios one way',
    why: 'Qsuites is one of the best business class seats there is, and every big US bank except Chase reaches Qatar’s Avios, plus Chase via British Airways.',
    tip: 'Continue past Doha to Asia, Africa or the Maldives on the same award.',
    watch: 'Carrier charges add a few hundred dollars.',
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
    why: 'Aeroplan prices partners by distance and adds no fuel surcharges, so Lufthansa, Swiss, Austrian and TAP cost points plus taxes.',
    tip: 'Add a stopover on a one-way award for a small extra charge.',
  },
  {
    id: 'iberia-madrid',
    terms: ['avios', 'off-peak'],
    kind: 'flight',
    title: 'Off-peak business class to Madrid with Iberia',
    program: 'iberia',
    regions: ['europe'],
    cabin: 'Business',
    price: 'From about 40,500 Avios one way',
    why: 'Iberia’s own off-peak business price from the East Coast is among the lowest across the Atlantic, with much lower fees than British Airways.',
    tip: 'Chase, Amex and Bilt move to Iberia 1:1, and Avios move over from BA.',
    watch: 'Peak dates cost much more.',
  },
  {
    id: 'flying-blue-promo',
    kind: 'flight',
    title: 'Flying Blue Promo Rewards',
    program: 'flying-blue',
    regions: ['europe'],
    cabin: 'Any',
    price: 'Up to 25% off, new routes each month',
    why: 'Air France and KLM put a set of routes on sale in miles every month, often between the US and Europe, with travel months ahead.',
    tip: 'Every big US bank transfers to Flying Blue.',
    watch: 'Business class awards add a few hundred dollars in surcharges.',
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
    why: 'Virgin’s saver prices between London and New York are tiny: 6,000 economy, 10,500 premium and 29,000 Upper Class one way.',
    watch: 'Taxes are high, especially leaving London, so compare the total with cash.',
  },
  {
    id: 'lifemiles-star',
    terms: ['zone', 'fuel'],
    kind: 'flight',
    title: 'Star Alliance business with LifeMiles',
    program: 'lifemiles',
    regions: ['europe', 'asia', 'africa'],
    cabin: 'Business',
    price: 'Zone prices, no fuel surcharges',
    why: 'LifeMiles adds no fuel surcharges to any partner and often runs transfer bonuses, so it’s a cheap way onto Lufthansa, Swiss, ANA or Turkish.',
    tip: 'If a seat is missing, look for it on United or Aeroplan and try again.',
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
    why: 'MileagePlus adds no fuel surcharges on partners, and Chase and Bilt points move in 1:1.',
  },
  // ── Within the US and Hawaii ──
  {
    id: 'turkish-domestic',
    kind: 'flight',
    title: 'Any nonstop United flight in the US with Turkish miles',
    program: 'turkish',
    regions: ['us'],
    cabin: 'Economy or business',
    price: '15,000 miles economy, 22,500 business, one way',
    why: 'Turkish charges a flat price for a nonstop partner flight within one country, so coast to coast costs the same as a short hop.',
    tip: 'Capital One, Citi and Bilt transfer in 1:1.',
    watch: 'Needs United saver space, and booking can take a call.',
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
    watch: 'Nonstop United flights with saver space only.',
  },
  {
    id: 'atmos-short',
    kind: 'flight',
    title: 'Short partner flights with Atmos points',
    program: 'alaska',
    regions: ['us', 'latin-america'],
    cabin: 'Economy',
    price: 'From 4,500 points',
    why: 'Atmos prices partner flights under 700 miles in the Americas from 4,500 points, cheap for a short hop that costs a lot in cash.',
    watch: 'A $20 partner fee each way, plus taxes.',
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
    why: 'Avios go by distance flown, so short nonstops on American, Alaska, BA or Iberia can cost far fewer points than the airline’s own miles.',
    watch: 'Each connection adds a full new price, so stick to nonstops.',
  },
  {
    id: 'southwest-companion',
    kind: 'flight',
    title: 'Southwest Companion Pass',
    program: 'southwest',
    regions: ['us', 'latin-america'],
    cabin: 'Any',
    price: 'A second person flies for taxes only',
    why: 'Once you earn it, one person flies with you on every Southwest flight for just the taxes, on cash or points tickets.',
    watch: 'The rules change in 2027: see the Southwest guide.',
  },
  // ── Other regions ──
  {
    id: 'maldives-qatar-american',
    terms: ['fuel'],
    kind: 'flight',
    title: 'The Maldives on Qatar with AAdvantage',
    program: 'american',
    regions: ['asia'],
    cabin: 'Economy',
    price: 'About 40,000 miles each way',
    why: 'American prices Qatar to Malé on its partner chart, with no fuel surcharges.',
    tip: 'Citi points move to AAdvantage 1:1. Atmos and Avios can book it too.',
  },
  {
    id: 'singapore-suites',
    terms: ['saver'],
    kind: 'flight',
    title: 'Singapore Airlines Suites and business',
    program: 'singapore',
    regions: ['asia'],
    cabin: 'First or business',
    price: 'KrisFlyer Saver prices',
    why: 'Singapore keeps its best seats for its own members, so KrisFlyer is really the only way to book them. Amex, Chase, Capital One and Citi all transfer in 1:1.',
    watch: 'Transfers can take a day; miles expire after three years.',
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
    why: 'Hyatt still publishes a chart, and categories 1 to 4 cost 3,000 to 25,000 points a night. Since May 2026 each category has five price levels, but lower categories stay cheap even when cash rates are high.',
    tip: 'Chase and Bilt points move to Hyatt (Chase at 4:3 from the Preferred).',
  },
  {
    id: 'hyatt-maldives',
    terms: ['category'],
    kind: 'hotel',
    title: 'Park Hyatt Maldives Hadahaa on points',
    program: 'hyatt',
    regions: ['asia'],
    cabin: 'Hotel',
    price: '25,000 to 55,000 points a night',
    why: 'A villa resort that often costs over $1,000 a night in cash, at Hyatt’s category 7 points prices.',
    watch: 'Getting there means a domestic flight and a boat, paid in cash.',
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
    why: 'Hilton members with any status get the fifth night of a standard award stay free. A no-fee Hilton card gives Silver.',
  },
  {
    id: 'ihg-fourth-night',
    kind: 'hotel',
    title: 'Fourth award night free at IHG',
    program: 'ihg',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'Four nights for the points of three',
    why: 'IHG cardholders get the fourth night of an award stay free.',
    watch: 'On the no-fee IHG card this needs $5,000 a year in spending from 2027.',
  },
  {
    id: 'card-free-nights',
    kind: 'hotel',
    title: 'Yearly free nights from hotel cards',
    program: 'hyatt',
    regions: ['anywhere'],
    cabin: 'Hotel',
    price: 'A night worth more than the card’s fee',
    why: 'The World of Hyatt, Marriott Boundless and IHG Premier cards each give a free night every year that’s often worth more than the yearly fee.',
    tip: 'See our [hotel card guides](/rewards/cards).',
  },
];

export const sweetSpotsFor = (program: string) => SWEET_SPOTS.filter((s) => s.program === program);

/**
 * The beginner half of each rewards program guide: who it suits, what points get you, how to book,
 * partners, the quickest ways to earn, change and cancel rules, family sharing and a short FAQ.
 *
 * Checked December 2026 against program pages and these dated sources: The Points Guy's Southwest (Oct
 * 2026) and Atmos (Nov 2026) guides, Air Canada's Aeroplan chart update (June 2026), AwardWallet's
 * AAdvantage partner chart (July 2026), its family pooling list (Dec 2026) and fuel surcharge list (July
 * 2026), point.me's award change and cancel list (Oct 2026), and Hyatt's May 2026 chart. Award prices
 * are given only where a program publishes a chart; programs priced by demand get an explanation
 * instead, never a made-up number. No welcome offer amounts: those change every few weeks.
 */

export type Beginner = {
  /** One line: who gets the most from it. */
  bestFor: string;
  pros: string[];
  cons: string[];
  /** Fixed-chart example prices, one way unless it says otherwise. */
  examples?: { trip: string; price: string }[];
  examplesNote?: string;
  /** How prices work, for programs without a chart (or as well as one). */
  pricing: string;
  /** Alliance and partners in plain words; say so plainly when there are none. */
  partners: string;
  /** How to book an award, step by step. */
  book: string[];
  /** What you pay on top of points. */
  fees: string;
  earnFast: string[];
  changes: string;
  family: string;
  faq: { q: string; a: string }[];
};

const BOOK_AIRLINE = (program: string, site: string) => [
  `Join ${program} free and log in on ${site}.`,
  'Search with “Book with miles” or “Use points” switched on, and use the calendar view to see a month of prices.',
  'Pick the flight, check the points and the cash part together, then book. You can book for anyone, not only yourself.',
  'Add the confirmation to your trip so everyone has it.',
];

const BOOK_HOTEL = (program: string) => [
  `Join ${program} free and log in.`,
  'Search your dates and switch on “Use points”. You’ll see the points price for each hotel.',
  'Pick a standard room on points, or Points + Cash if you’re a little short. Check the cancellation date before you book.',
  'Add the stay to your trip.',
];

const BOOK_CARD = (bank: string) => [
  `Find the award first, in the airline or hotel program you’ll move points to.`,
  `In your ${bank} account, open the transfer page and link that airline or hotel account. Names must match.`,
  'Move exactly the points you need. Most transfers arrive within minutes, some take a day or two.',
  'Book the award straight away in the airline or hotel program.',
];

export const BEGINNER: Record<string, Beginner> = {
  // ── Airlines ──────────────────────────────────────────────────────────────────────────────────
  alaska: {
    bestFor: 'West Coast flyers, Hawaii trips, and anyone wanting business class on oneworld partners to Asia.',
    pros: ['Published partner prices, with good business class to Japan and Australia', 'Hawaiian and Alaska in one program', 'Free changes and cancellations on awards'],
    cons: ['A booking fee on every partner award', 'Fewer bank partners: only Bilt transfers in', 'Smaller network east of the Rockies'],
    examples: [
      { trip: 'Within North America on Alaska or Hawaiian', price: 'from 4,500 points' },
      { trip: 'West Coast to Hawaii, economy', price: '12,500 points' },
      { trip: 'Seattle to Japan on JAL, business', price: '60,000 points' },
      { trip: 'US to Hong Kong on Cathay Pacific, business', price: '75,000 points' },
      { trip: 'US to Ireland on Aer Lingus, business', price: '45,000 points' },
    ],
    examplesNote: 'Partner prices published by Atmos, as reported by The Points Guy, November 2026. Alaska’s own flights move with demand.',
    pricing: 'Alaska and Hawaiian flights are priced by demand, from 4,500 points. Partner awards follow published prices by region and cabin.',
    partners: 'oneworld (American, British Airways, Qatar, JAL, Cathay Pacific, Qantas and more) plus non-alliance partners like Aer Lingus, Fiji Airways and Condor.',
    book: BOOK_AIRLINE('Atmos Rewards', 'alaskaair.com or hawaiianairlines.com'),
    fees: 'Taxes from about $6 one way in the US. Partner awards add a booking fee per person each way (waived with the Summit card), and phone bookings cost extra.',
    earnFast: ['An Atmos Rewards card from Bank of America: welcome offer plus a yearly companion fare or Global Companion Award', 'Bilt points, which move over 1:1', 'Atmos Dining and Lyft for everyday extras'],
    changes: 'Awards can be changed or cancelled free before departure, and the points go back to your account. Partner booking fees aren’t refunded.',
    family: 'No family pool, but Summit cardholders can send points free to up to 10 other members.',
    faq: [
      { q: 'Do points expire?', a: 'Not while your account is open.' },
      { q: 'Can I use points on Hawaiian Airlines?', a: 'Yes. Since 2025 one balance works on both airlines.' },
      { q: 'Can I bring someone along cheaply?', a: 'Atmos Rewards cards come with a yearly companion fare or a Global Companion Award, depending on the card.' },
    ],
  },
  american: {
    bestFor: 'Flyers at American hubs and anyone after business class on JAL, Qatar or Cathay Pacific.',
    pros: ['A published partner chart with good business class prices', 'Status from card spending, not just flying', 'Free changes and cancellations on awards'],
    cons: ['Only Citi points transfer in', 'Fuel surcharges on British Airways flights', 'American’s own awards can be pricey at busy times'],
    examples: [
      { trip: 'Partner flight within the US and Canada, economy', price: '12,500 miles' },
      { trip: 'US to Europe on a partner, economy', price: 'from 22,500 off-peak' },
      { trip: 'US to Europe on a partner, business', price: '57,500 miles' },
      { trip: 'US to Japan (Asia region 1), business', price: '60,000 miles' },
      { trip: 'US to Doha on Qatar Airways, business', price: '70,000 miles' },
    ],
    examplesNote: 'Starting prices on oneworld partners from AwardWallet’s AAdvantage chart, July 2026. Flights on American itself move with demand.',
    pricing: 'American’s own flights move with demand, often with cheaper web specials. Partner flights use a published chart by region.',
    partners: 'oneworld: Alaska, British Airways, Iberia, Qatar Airways, JAL, Cathay Pacific, Qantas, Finnair and more.',
    book: BOOK_AIRLINE('AAdvantage', 'aa.com'),
    fees: 'Taxes from about $6 one way in the US. Awards on British Airways add large fuel surcharges, and Iberia smaller ones.',
    earnFast: ['A Citi AAdvantage card: miles and Loyalty Points for status on everyday spend', 'Citi ThankYou points from Strata Premier or Strata Elite, moved 1:1', 'AAdvantage eShopping and Dining, which count toward status too'],
    changes: 'Free changes and cancellations before departure; the miles go back to your account.',
    family: 'No family pool. You can send miles to another member, for a fee per 1,000 miles.',
    faq: [
      { q: 'Do miles expire?', a: 'After 24 months with no activity. Earning or using any miles resets the clock.' },
      { q: 'Can I upgrade with miles?', a: 'Yes, with miles plus a cash co-pay on most paid fares, and status brings free upgrades.' },
      { q: 'Should I buy miles?', a: 'Rarely. Only when a sale gets you a specific award for less than the cash fare.' },
    ],
  },
  united: {
    bestFor: 'Flyers at United hubs, and anyone with Chase points wanting Star Alliance awards without fuel surcharges.',
    pros: ['No fuel surcharges, even on partners', 'Miles never expire', 'Free family pooling', 'Free changes on awards from the US'],
    cons: ['No published chart: prices on United move with demand', 'United’s own awards can cost a lot at busy times', 'Partner seats can be hard to find'],
    pricing: 'United prices its own flights by demand, so the same route can swing a lot. Partner saver awards are steadier. Use the calendar view and book one way at a time.',
    partners: 'Star Alliance: Air Canada, Lufthansa, Swiss, Austrian, ANA, Singapore Airlines, Turkish Airlines and more, plus partners like Aer Lingus and JetBlue (the Blue Sky partnership).',
    book: BOOK_AIRLINE('MileagePlus', 'united.com'),
    fees: 'Taxes from about $6 one way in the US. No fuel surcharges on any airline.',
    earnFast: ['A Chase United card: miles on spend, a free checked bag and more award seats', 'Chase Ultimate Rewards or Bilt points, moved 1:1', 'MileagePlus Dining and Shopping for extras'],
    changes: 'Awards that start in the US can be changed or cancelled free, and the miles go back to your account.',
    family: 'MileagePlus pooling is free for up to 5 people, and pooled miles work on partner airlines too.',
    faq: [
      { q: 'Do miles expire?', a: 'No.' },
      { q: 'Why do I see more award seats than my friend?', a: 'Chase United cardmembers and status members see extra saver seats on United.' },
      { q: 'Can I upgrade with miles?', a: 'Yes, with miles plus a cash co-pay on many fares. Top status members get PlusPoints for upgrades too.' },
    ],
  },
  delta: {
    bestFor: 'Flyers at Delta hubs, and Amex cardholders.',
    pros: ['Miles never expire', 'Flash sales can make awards cheap', 'Awards earn status dollars (MQDs)'],
    cons: ['No chart, so a mile is rarely worth much', 'Fuel surcharges on some partners and routes from Europe', 'Only Amex transfers in'],
    pricing: 'Every award follows the cash fare, so expect roughly the same value on any flight. SkyMiles flash sales are the time to pounce.',
    partners: 'SkyTeam: Air France, KLM, Korean Air, Virgin Atlantic and more, plus partners like LATAM and WestJet.',
    book: BOOK_AIRLINE('SkyMiles', 'delta.com'),
    fees: 'Taxes from about $6 one way in the US. Some partners and flights from Europe add fuel surcharges.',
    earnFast: ['A Delta SkyMiles Amex card: miles, a free checked bag and, on Platinum and Reserve, a yearly MQD Headstart', 'Amex Membership Rewards points, moved 1:1', 'SkyMiles Dining and Shopping'],
    changes: 'Most awards can be changed or cancelled free. Basic Economy awards carry a cancellation fee.',
    family: 'No family pool. You can send miles to another member, for a fee.',
    faq: [
      { q: 'Do miles expire?', a: 'No.' },
      { q: 'Is there an award chart?', a: 'No. Prices follow the fare.' },
      { q: 'Can I pay with miles and cash?', a: 'Yes, Miles + Cash lets you cover part of a fare with miles.' },
    ],
  },
  'flying-blue': {
    bestFor: 'Anyone with bank points heading to Europe, especially in business class.',
    pros: ['Every big US bank transfers in', 'Monthly Promo Rewards with Miles off', 'Frequent transfer bonuses'],
    cons: ['Fuel surcharges on most flights (not on Delta)', 'Prices move with demand', 'Miles expire without a flight every 24 months'],
    pricing: 'Prices move with demand, starting from set minimums by region. Promo Rewards, published each month, take Miles off selected routes.',
    partners: 'SkyTeam: Delta, Virgin Atlantic, Korean Air, Kenya Airways and more.',
    book: BOOK_AIRLINE('Flying Blue', 'flyingblue.com or airfrance.us'),
    fees: 'Taxes plus fuel surcharges on most flights, often a few hundred dollars in business class. Delta flights don’t carry surcharges.',
    earnFast: ['Move points from Amex, Chase, Capital One, Citi or Bilt, ideally during a transfer bonus', 'Fly Air France, KLM or SkyTeam partners'],
    changes: 'Changes and cancellations cost a fee per ticket, and the Miles go back.',
    family: 'Flying Blue Family is free: a leader and up to 7 others pool Miles in one account.',
    faq: [
      { q: 'Do Miles expire?', a: 'They stay valid while you take an eligible flight at least once every 24 months.' },
      { q: 'What are Promo Rewards?', a: 'A monthly award sale with Miles off selected routes, published on the Flying Blue site.' },
    ],
  },
  aeroplan: {
    bestFor: 'Anyone with Amex, Chase, Capital One or Bilt points wanting Star Alliance flights without fuel surcharges.',
    pros: ['A published chart by distance', 'No fuel surcharges, even on partners', 'Stopovers on one-way awards', 'Four big US banks transfer in'],
    cons: ['Change and cancel fees on the cheapest awards', 'A partner booking fee', 'Points expire after 18 months with no activity'],
    examples: [
      { trip: 'North America to Europe, economy on a partner (6,001–8,000 miles)', price: '60,000 points' },
      { trip: 'North America to Europe, business (4,001–6,000 miles)', price: '75,000 points' },
      { trip: 'North America to Asia, business on a partner (7,501–11,000 miles)', price: '102,500 points' },
    ],
    examplesNote: 'From Air Canada’s chart update of June 2026. Air Canada’s own flights move with demand.',
    pricing: 'Partner flights use a chart by region and distance flown. Air Canada’s own flights move with demand, so compare both on the same day.',
    partners: 'Star Alliance: United, Lufthansa, Swiss, Austrian, ANA, Singapore Airlines, Turkish Airlines and more, plus partners like Emirates and Etihad.',
    book: BOOK_AIRLINE('Aeroplan', 'aircanada.com'),
    fees: 'Taxes plus a small partner booking fee. No fuel surcharges on any airline.',
    earnFast: ['Move points from Amex, Chase, Capital One or Bilt at 1:1', 'The Chase Aeroplan card, which also gives 25K status while you hold it'],
    changes: 'The cheapest awards cost a fee to change or cancel; higher fare types are cheaper or free to change.',
    family: 'Family Sharing pools points free for up to 8 people, though new pools may not be open to everyone.',
    faq: [
      { q: 'Do points expire?', a: 'After 18 months with no activity. Any earning or spending resets the clock.' },
      { q: 'What is a stopover?', a: 'A stay of more than a day in a city on the way, added to a one-way award for a small extra charge in points.' },
    ],
  },
  'british-airways': {
    bestFor: 'Short nonstop flights on American, Alaska and BA, and anyone wanting Qatar Qsuites or Aer Lingus business class.',
    pros: ['Avios move between BA, Iberia, Aer Lingus, Qatar and Finnair', 'Cheap short nonstop awards', 'Four big US banks transfer in'],
    cons: ['High fees on BA’s own long-haul flights', 'A fee to change or cancel', 'Prices rise with each connection'],
    pricing: 'Avios prices go by distance flown on each flight and by peak or off-peak dates, so short nonstops are cheap and connections add up.',
    partners: 'oneworld: American, Alaska, Iberia, Qatar Airways, JAL, Cathay Pacific, Qantas and more.',
    book: BOOK_AIRLINE('British Airways Club', 'ba.com'),
    fees: 'Large fuel surcharges on BA flights; none on American or Alaska. Aer Lingus and Iberia are usually much lower than BA.',
    earnFast: ['Move points from Amex, Chase, Capital One or Bilt, ideally during a transfer bonus', 'Move Avios over from Iberia, Aer Lingus, Qatar or Finnair'],
    changes: 'Changes and cancellations cost a fee per person; the Avios go back.',
    family: 'A Household Account pools Avios free for up to 7 people at the same address.',
    faq: [
      { q: 'Do Avios expire?', a: 'After 36 months with no activity. Any earning or spending resets the clock.' },
      { q: 'Can I book for friends?', a: 'Yes, for people on your Family and Friends list.' },
    ],
  },
  'virgin-atlantic': {
    bestFor: 'Upper Class to London, and Delta or Air France-KLM flights booked with bank points.',
    pros: ['Every big US bank transfers in', 'Frequent 30% transfer bonuses', 'Free Household accounts'],
    cons: ['High fees on flights from London', 'Fuel surcharges on Virgin and many partners', 'A fee to change or cancel'],
    pricing: 'Virgin’s own flights move with demand, and off-peak dates cost far less. Partner awards vary by airline.',
    partners: 'SkyTeam: Delta, Air France, KLM, Korean Air and more.',
    book: BOOK_AIRLINE('Flying Club', 'virginatlantic.com'),
    fees: 'Fuel surcharges on Virgin, Air France, KLM and many partners; none on domestic Delta flights. Fees are highest leaving London.',
    earnFast: ['Move points from Amex, Chase, Citi or Bilt at 1:1, or Capital One through Virgin Red', 'Wait for a transfer bonus if you can'],
    changes: 'Changes and cancellations cost a fee; the points go back.',
    family: 'Household accounts pool points free for up to 10 people at the same address.',
    faq: [{ q: 'Do points expire?', a: 'Not while your account is open.' }],
  },
  southwest: {
    bestFor: 'People who fly Southwest anyway, especially families and anyone who can earn the Companion Pass.',
    pros: ['Points never expire', 'Cancel an award up to 10 minutes before departure and get your points back', 'Fare drops mean cheaper awards', 'The Companion Pass'],
    cons: ['No airline partners for awards yet: points book Southwest flights only', 'No first or business class', 'Bags now cost extra on most fares without a Southwest card'],
    pricing: 'Award prices move with Southwest’s cash fares, so a fare sale is an award sale too. Points usually get you somewhere around 1.1 to 1.7 cents each.',
    partners: 'None for flights today: points only book Southwest. Southwest plans award bookings on Icelandair, China Airlines and Etihad from 2027. Chase and Bilt points transfer in 1:1.',
    book: [
      'Join Rapid Rewards free and log in on southwest.com or the app.',
      'Search your trip and switch the prices to Points. The low-fare calendar shows the cheapest days.',
      'Pick a fare type, then book. You can book for anyone with your points.',
      'If the price drops later, change to the same flight and get the difference back.',
    ],
    fees: 'Taxes from about $6 one way. Bags cost extra on Basic and Choice fares unless you have a Southwest card or status.',
    earnFast: [
      'A Chase Southwest card: a big welcome offer (which counts toward the Companion Pass in 2026, not from 2027) and a free first bag',
      'Chase Ultimate Rewards or Bilt points, moved 1:1',
      'Rapid Rewards Dining and Shopping',
    ],
    changes: 'Cancel up to 10 minutes before departure and the points go back. Choice fares change free; Basic awards must be cancelled and rebooked.',
    family: 'No family pool, but you can book flights for anyone with your points.',
    faq: [
      { q: 'Do points expire?', a: 'No, as long as your account is open.' },
      { q: 'How do I get the Companion Pass in 2026?', a: '100 qualifying one-way flights or 135,000 qualifying points in a calendar year. Your companion then flies with you for taxes only.' },
      { q: 'Is there assigned seating now?', a: 'Yes. Choice fares pick a seat when booking; Basic gets one at check-in.' },
    ],
  },
  jetblue: {
    bestFor: 'Northeast and Florida flyers, and families who want to pool points.',
    pros: ['Points never expire', 'Free family pooling', 'Mint business class on points', 'Free changes online'],
    cons: ['Prices follow the fare, so values are steady but rarely big', 'No alliance', 'A fee for changes by phone'],
    pricing: 'Awards follow the cash fare, so a point is worth about the same on any flight. Look for low Mint fares.',
    partners: 'No alliance. Its Blue Sky partnership with United lets you earn and use points across both airlines, and there are other partners like Qatar Airways and Icelandair.',
    book: BOOK_AIRLINE('TrueBlue', 'jetblue.com'),
    fees: 'Taxes from about $6 one way in the US.',
    earnFast: ['A JetBlue card from Barclays', 'Chase, Citi or Bilt points at 1:1; Amex and Capital One at lower rates'],
    changes: 'Awards can be changed or cancelled free online; by phone there’s a small fee.',
    family: 'Points Pooling is free for up to 7 people, with a leader aged 21 or over.',
    faq: [
      { q: 'Do points expire?', a: 'No.' },
      { q: 'Can I pay with points and cash?', a: 'Yes, Points + Cash lets you cover part of a fare with points.' },
    ],
  },

  // ── Hotels ────────────────────────────────────────────────────────────────────────────────────
  marriott: {
    bestFor: 'Travellers who want the most choice of hotels worldwide, from budget to luxury.',
    pros: ['The most hotels and brands', 'Book 5 award nights, pay for 4', 'Points can go to many airlines'],
    cons: ['Points are worth less each', 'Prices move with demand, so busy dates cost more', 'Points expire after 24 months with no activity'],
    pricing: 'No categories: award nights follow the hotel’s cash rate, so the same hotel costs more points on busy dates.',
    partners: 'Points move to about 40 airlines, mostly at 3 points to 1 mile, with a bonus for each 60,000. Amex, Chase and Bilt points transfer in.',
    book: BOOK_HOTEL('Marriott Bonvoy'),
    fees: 'Award nights skip the room rate, but resort and parking fees still apply.',
    earnFast: ['A Marriott card from Amex or Chase: points, a yearly free night and status nights', 'Amex, Chase or Bilt points, moved 1:1'],
    changes: 'Award stays follow the hotel’s cancellation policy; cancel in time and the points go back.',
    family: 'Send up to 100,000 points a year to another member free.',
    faq: [
      { q: 'What is a free night certificate worth?', a: 'It covers a night up to a set points level, and you can add some points to reach a pricier hotel.' },
      { q: 'Do points expire?', a: 'After 24 months with no activity.' },
      { q: 'What is Cash + Points?', a: 'Part points, part cash, for when you’re short of a full award.' },
    ],
  },
  hilton: {
    bestFor: 'Families and road trippers: lots of Hamptons and Hilton Garden Inns, and a free fifth night.',
    pros: ['Fifth award night free with status', 'Gold status comes with some Hilton cards', 'Free pooling with up to 10 others', 'No resort fees on award stays'],
    cons: ['Points are worth about half a cent', 'Prices move with demand'],
    pricing: 'Award nights follow demand, up to a standard cap at each hotel. Points are cheap to earn but worth little each.',
    partners: 'Amex points transfer in at 1:2 and Bilt at 1:1. Hilton points move to airlines only at poor rates.',
    book: BOOK_HOTEL('Hilton Honors'),
    fees: 'Standard award nights don’t pay resort fees.',
    earnFast: ['A Hilton card from Amex: lots of points per dollar, status and, on some cards, free nights', 'Amex points at 1:2, often with bonuses'],
    changes: 'Award stays follow the hotel’s cancellation policy; cancel in time and the points go back.',
    family: 'Pool points free with up to 10 other people.',
    faq: [
      { q: 'Who gets the fifth night free?', a: 'Members with Silver status and up, on standard award stays of five nights or more.' },
      { q: 'Do points expire?', a: 'After 24 months with no activity.' },
      { q: 'What is Points & Money?', a: 'Part points, part cash, on any room.' },
    ],
  },
  hyatt: {
    bestFor: 'Anyone with Chase or Bilt points: Hyatt usually gets the most from them.',
    pros: ['A published chart, so luxury hotels can be great value', 'Generous top status', 'No resort fees on award stays'],
    cons: ['Fewer hotels than Marriott or Hilton', 'No free fifth night', 'Peak dates now cost more'],
    examples: [
      { trip: 'Category 1', price: '3,000–9,000 a night' },
      { trip: 'Category 4', price: '12,000–25,000 a night' },
      { trip: 'Category 6', price: '20,000–40,000 a night' },
      { trip: 'Category 8', price: '35,000–75,000 a night' },
    ],
    examplesNote: 'Standard rooms, lowest to top price level, from Hyatt’s chart of May 2026.',
    pricing: 'Each hotel sits in a category from 1 to 8, and each category has five price levels by date. You can see the price before you move points.',
    partners: 'Chase (1:1 from Sapphire Reserve, 4:3 from Preferred) and Bilt (1:1) points transfer in.',
    book: BOOK_HOTEL('World of Hyatt'),
    fees: 'Award stays don’t pay resort fees.',
    earnFast: ['Chase Ultimate Rewards from Sapphire Reserve, moved 1:1', 'Bilt points, moved 1:1', 'The World of Hyatt card: a yearly free night and status nights'],
    changes: 'Award stays follow the hotel’s cancellation policy; cancel in time and the points go back.',
    family: 'Send points to another member free, once a month.',
    faq: [
      { q: 'Do points expire?', a: 'After 24 months with no activity.' },
      { q: 'What is Points + Cash?', a: 'Half the points plus part of the cash rate, at many hotels.' },
    ],
  },
  ihg: {
    bestFor: 'Holiday Inn travellers, and IHG cardholders who can use the fourth night free.',
    pros: ['Fourth award night free with an IHG card', 'Lots of hotels, from Holiday Inn Express to InterContinental', 'Frequent points sales'],
    cons: ['Points are worth about half a cent', 'Points expire after 12 months with no activity, unless you have status'],
    pricing: 'Award nights follow the cash rate. Watch for IHG points sales when you want to top up.',
    partners: 'Chase and Bilt points transfer in 1:1.',
    book: BOOK_HOTEL('IHG One Rewards'),
    fees: 'Resort and parking fees can still apply.',
    earnFast: ['An IHG card from Chase: points, the fourth night free and a yearly free night on some cards', 'Chase or Bilt points, moved 1:1'],
    changes: 'Award stays follow the hotel’s cancellation policy; cancel in time and the points go back.',
    family: 'Sending points to another member costs a fee, except for Diamond members.',
    faq: [{ q: 'Do points expire?', a: 'After 12 months with no activity, unless you have status.' }],
  },
  accor: {
    bestFor: 'Travellers in Europe, Asia and Australia, where Accor has the most hotels.',
    pros: ['A fixed value: 2,000 points take €40 off', 'No blackout dates', 'Use on any stay, even part of the bill'],
    cons: ['Fewer hotels in the US', 'No big wins, since the value never changes'],
    pricing: 'Points come off the bill like cash: 2,000 points take €40 off, at any Accor hotel, any date.',
    partners: 'Capital One (2:1), Bilt (3:2) and Citi points transfer in.',
    book: BOOK_HOTEL('ALL Accor'),
    fees: 'You pay any part of the bill the points don’t cover.',
    earnFast: ['Capital One, Bilt or Citi points', 'Stays at Accor hotels, with a bonus for status'],
    changes: 'Follows the rate you booked; cancel in time and the points go back.',
    family: 'No family pool.',
    faq: [{ q: 'How much is a point worth?', a: 'A fixed 2 euro cents.' }],
  },

  // ── Card points ───────────────────────────────────────────────────────────────────────────────
  'amex-mr': {
    bestFor: 'Big spenders on dining, groceries and flights who want Delta, ANA or European airlines.',
    pros: ['Many airline partners', 'The only bank points that move to Delta', 'Frequent transfer bonuses'],
    cons: ['High annual fees on the best cards', 'Small fee on transfers to US airlines', 'Poor value for cash back'],
    pricing: 'Points are worth what the partner you move them to gives you, usually 1.5 cents or more used well. Cash back or gift cards get much less.',
    partners: 'About 20 airline and hotel partners, including Delta, Flying Blue, British Airways, Virgin Atlantic, Aeroplan, ANA, Singapore and Hilton.',
    book: BOOK_CARD('American Express'),
    fees: 'Transfers to US airlines carry a small excise fee, capped per transfer.',
    earnFast: ['A welcome offer on the Gold, Platinum or Green card (check the current offer)', 'Gold Card on dining and US groceries', 'Platinum on flights booked direct'],
    changes: 'Transfers can’t be undone.',
    family: 'You can transfer points to an authorised user’s airline or hotel account after they’ve been on your card a while.',
    faq: [
      { q: 'Do points expire?', a: 'Not while you have a Membership Rewards card open.' },
      { q: 'Should I use points for Amazon or statement credits?', a: 'Usually not: you get much less than with airline partners.' },
    ],
  },
  'chase-ur': {
    bestFor: 'Most beginners: simple cards, useful partners like United, Southwest and Hyatt.',
    pros: ['Hyatt and United at 1:1', 'Easy to combine points from Freedom cards', 'Transfers usually arrive instantly'],
    cons: ['Transfers need a Sapphire or Ink Business Preferred card', 'Fewer partners than Amex or Capital One'],
    pricing: 'Worth what the partner gives you, usually 1.5 cents or more used well. Through Chase Travel, points have a lower, fixed value.',
    partners: 'United, Southwest, Hyatt, Flying Blue, British Airways, Aeroplan, Virgin Atlantic, Marriott, IHG and more.',
    book: BOOK_CARD('Chase'),
    fees: 'No fee to transfer.',
    earnFast: ['A welcome offer on Sapphire Preferred or Reserve (check the current offer)', 'Freedom Flex or Freedom Unlimited for everyday spend, combined into a Sapphire'],
    changes: 'Transfers can’t be undone.',
    family: 'You can combine points with one member of your household.',
    faq: [
      { q: 'Do points expire?', a: 'Not while your Chase card is open.' },
      { q: 'Can Freedom points be transferred?', a: 'Only after you move them to a Sapphire or Ink Business Preferred card.' },
    ],
  },
  'capital-one-miles': {
    bestFor: 'People who want simple earning, 2 miles a dollar on everything, with many airline partners.',
    pros: ['2 miles a dollar on everything', 'Lots of international airline partners', 'Can wipe travel purchases off your statement'],
    cons: ['No US airline partners except JetBlue at a low rate', 'Some partners at less than 1:1'],
    pricing: 'Worth what the partner gives you, or a flat 1 cent a mile against travel purchases.',
    partners: 'Flying Blue, British Airways, Aeroplan, Turkish, Singapore, Qatar, Cathay Pacific, Accor and more.',
    book: BOOK_CARD('Capital One'),
    fees: 'No fee to transfer.',
    earnFast: ['A welcome offer on Venture or Venture X (check the current offer)', 'Hotels and cars booked through Capital One Travel on Venture X'],
    changes: 'Transfers can’t be undone.',
    family: 'You can share miles with anyone who has a Capital One miles card.',
    faq: [{ q: 'Do miles expire?', a: 'Not while your account is open.' }],
  },
  'citi-ty': {
    bestFor: 'American Airlines flyers, and anyone wanting Turkish or Qatar awards.',
    pros: ['The only bank points that move to American', 'Good international partners'],
    cons: ['Point sharing ended in 2026', 'No-fee cards transfer at lower rates'],
    pricing: 'Worth what the partner gives you. Full 1:1 transfers need the Strata Premier or Strata Elite.',
    partners: 'American, Flying Blue, Virgin Atlantic, Turkish, Singapore, Qatar, Cathay Pacific, JAL and more.',
    book: BOOK_CARD('Citi'),
    fees: 'No fee to transfer.',
    earnFast: ['A welcome offer on Strata Premier or Strata Elite (check the current offer)', 'Dining and travel booked through Citi Travel'],
    changes: 'Transfers can’t be undone.',
    family: 'Sharing points with other Citi cardholders ended in May 2026.',
    faq: [{ q: 'Can no-fee Citi cards transfer?', a: 'Yes, but at lower rates and not to American.' }],
  },
  'bilt-points': {
    bestFor: 'Renters and homeowners: points on housing payments with no yearly cap.',
    pros: ['Points on rent or mortgage', 'Hyatt, United and Atmos at 1:1', 'Rent Day bonuses each month'],
    cons: ['Earning on housing depends on your other card spend', 'Fewer ways to earn big welcome offers'],
    pricing: 'Worth what the partner gives you, usually 1.5 cents or more used well.',
    partners: 'Atmos, United, Hyatt, Hilton, Marriott, IHG, Flying Blue, British Airways, Aeroplan, Southwest, Turkish and more.',
    book: BOOK_CARD('Bilt'),
    fees: 'No fee to transfer.',
    earnFast: ['Pay rent or a mortgage through Bilt', 'Spend on a Bilt card to unlock more points on housing', 'Rent Day on the 1st of the month'],
    changes: 'Transfers can’t be undone.',
    family: 'No family pool.',
    faq: [{ q: 'Do I need the card to earn on rent?', a: 'Yes, a Bilt card is how housing payments earn points.' }],
  },
};

export const beginnerFor = (id: string): Beginner | undefined => BEGINNER[id];

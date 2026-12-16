/**
 * Travel news (Discover → Resources → News, /news/<id>): short, dated posts on changes travellers should
 * know about: rules, fees, airlines, airports and points and miles. Each says what changed, who it affects
 * and what to do, and links its sources. New posts are added in the weekly slot (project memory
 * travel-howtos.md), newest first. Our own words; no rumours, only announced or reported facts. Once a month a
 * "What changed for travellers in <month>" roundup sums up that month's posts and other reported changes.
 */

export type NewsTag = 'rules' | 'airlines' | 'airports' | 'rewards';

export const NEWS_TAGS: Record<NewsTag, string> = {
  rules: 'Rules and entry',
  airlines: 'Airlines',
  airports: 'Airports',
  rewards: 'Points and miles',
};

export type NewsPost = {
  id: string;
  /** When it happened or was announced (YYYY-MM-DD). */
  date: string;
  /** Only the month is known: show "October 2026". */
  monthOnly?: boolean;
  title: string;
  /** One or two sentences: what changed. */
  summary: string;
  /** Short paragraphs; **bold** and [label](/path) links. */
  body: string[];
  /** When it applies, for the glance box: "Now", "From spring 2027". */
  when: string;
  /** Who it affects, short, for the glance box. */
  who: string;
  /** Why it matters: what the thing is, how it got here. */
  background: string[];
  /** Who it affects and how, in a paragraph or two. */
  affects: string[];
  /** What to do, step by step. */
  steps: string[];
  /** What to do about it, if anything (one line, for the tip box). */
  action?: string;
  tags: NewsTag[];
  sources: { label: string; url: string }[];
  /** Its own Commons photo (never shared with another post or article: scripts/check-covers.mjs). */
  cover: { file: string; path: string; credit: string };
  /** Our how-to or page that goes deeper. */
  more?: { label: string; href: string };
};

const POSTS: NewsPost[] = [
  {
    id: 'what-changed-december-2026',
    cover: { file: 'Gare_du_Nord_Fallblattanzeiger_Departure-board.JPG', path: '5/5a', credit: 'L. Willms, CC BY-SA' },
    date: '2026-12-16',
    title: 'What changed for travellers in December 2026',
    summary: 'Our monthly roundup: A220 flights held in freezing fog, new ways to use Hyatt, Bilt and Etihad points, airline partnerships in Asia, and a Southwest card change coming in January.',
    body: [
      '**Flights.** From December 14, an FAA safety order stops Airbus A220s taking off in freezing fog with low visibility. Delta, JetBlue and Breeze fly the A220 in the US, so winter-morning flights from fog-prone airports such as Salt Lake City can be held. [Read more](/news/faa-a220-freezing-fog).',
      '**Points and miles.** Etihad Guest miles now move to World of Hyatt at 2.5 to 1, and each program earns in the other ([read more](/news/hyatt-etihad-two-way-transfers)). Bilt added Lufthansa Miles & More as a transfer partner ([read more](/news/bilt-adds-miles-and-more)).',
      '**New partnerships.** Qatar Airways Privilege Club members can now earn Avios on IndiGo flights in and from India, and IndiGo BluChip members earn on Qatar Airways. Turkish Airlines and Malaysia Airlines now earn in each other’s programs on some routes.',
      '**Coming in January.** The Southwest Rapid Rewards debit card loses its yearly 7,500-point Companion Pass bonus. From January 1, 2027 it earns 1 qualifying point per $2 spent instead, so about $15,000 of spending gives the same push.',
      '**Still in force.** Flights to the US still ask at check-in about travel to the DR Congo in the last 21 days ([read more](/news/us-entry-ebola-attestation)). Europe’s ETIAS still has no start date ([read more](/news/etias-date-pulled)).',
    ],
    action: 'Flying an A220 on a winter morning? Pick a later flight if you can. Holding Southwest’s debit card for the Companion Pass? Plan your spending before January 1.',
    when: 'December 2026',
    who: 'Anyone flying or using points this winter',
    background: [
      'Each month we gather the changes that affect trips you’re planning: new rules, airline and airport changes, and points and miles news. Each item links to a full post or to the source, and everything is announced or reported, never rumour.',
    ],
    affects: [
      'The A220 order matters most for winter flights out of mountain and northern airports. The points changes only matter if you hold those programs, but they add new ways to use points you may have left over. The Southwest change affects people working toward a Companion Pass with the debit card rather than a credit card.',
    ],
    steps: [
      'Check the plane type on any winter flight you’ve booked; it says A220 on the booking if it’s affected.',
      'Look at small, unused Etihad balances: Hyatt may now be a better home for them.',
      'Before moving Bilt points to Miles & More, price the same seat through other Star Alliance programs.',
      'Add [Travel news](/news) to your bookmarks: we post the next roundup in January.',
    ],
    tags: ['airlines', 'rewards', 'rules'],
    sources: [
      { label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' },
      { label: 'TheTravel, December 3, 2026', url: 'https://www.thetravel.com/faa-new-rule-threatens-flight-cancellations-for-2-million-delta-air-lines-passengers-starting-december-14/' },
    ],
    more: { label: 'All travel news', href: '/news' },
  },
  {
    id: 'hyatt-etihad-two-way-transfers',
    cover: { file: 'Etihad_Airways_Airbus_A380-861_at_Finkenwerder.jpg', path: 'd/dc', credit: 'Lars Hentschel, CC BY-SA' },
    date: '2026-12-12',
    title: 'World of Hyatt and Etihad Guest now transfer both ways',
    summary: 'Etihad Guest miles can now move to World of Hyatt points at 2.5 to 1, and members of each program earn in the other.',
    body: [
      'Hyatt points could already move to Etihad Guest at 2.5 to 1. Now it works the other way too, with a 5,000-mile minimum.',
      'Etihad Guest Silver members and above earn a mile per dollar spent at Hyatt, and Hyatt Discoverist members and above earn a point per dollar spent with Etihad. A 90-day status challenge between the two starts in 2027.',
    ],
    action: 'Only worth it for small Etihad balances you can’t use: Hyatt points are usually worth more than Etihad miles, but 2.5 to 1 is a steep rate.',
    when: "Now",
    who: "Etihad Guest and World of Hyatt members",
    background: ["Most hotel and airline programs only let points flow one way, so a two-way link is unusual. Hyatt already sent points to a handful of airlines, usually at a poor rate, mostly so members could top up an airline account for one award.", "Etihad Guest is the program of Etihad Airways, based in Abu Dhabi. Its miles are mostly earned by flying Etihad and its partners, or by moving points from bank programs such as Citi ThankYou and Capital One."],
    affects: ["Anyone with Etihad Guest miles that are close to expiring, or too few to book a flight, now has somewhere to put them. Hyatt members who fly Etihad now earn Hyatt points on those trips too, once they reach Discoverist status."],
    steps: ["Check your Etihad Guest balance and expiry date first.", "Work out what the miles would get you: 2.5 Etihad miles make 1 Hyatt point, so 25,000 miles become 10,000 Hyatt points, about a Category 1–2 free night.", "Move only what you can’t use for a flight. Transfers can’t be reversed.", "Link the two accounts if you want to earn in both from 2027."],
    tags: ['rewards'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'World of Hyatt guide', href: '/rewards/hyatt' },
  },
  {
    id: 'bilt-adds-miles-and-more',
    cover: { file: 'Lufthansa_A350-900_D-AIXB.jpg', path: '5/57', credit: 'BriYYZ, CC BY-SA' },
    date: '2026-12-12',
    title: 'Bilt adds Lufthansa Miles & More as a transfer partner',
    summary: 'Bilt Rewards points can now move to Lufthansa’s Miles & More, giving Bilt members another Star Alliance option.',
    body: ['Miles & More books Lufthansa, Swiss, Austrian and other Star Alliance airlines, and is known for releasing first class seats on Lufthansa close to departure.'],
    action: 'Most Bilt members will still get more from Star Alliance partners with lower fees, but it’s a new route to Lufthansa first class.',
    when: "Now",
    who: "Bilt Rewards members",
    background: ["Bilt Rewards is the points program behind the Bilt cards, best known for earning points on rent. Its points move to more than a dozen airline and hotel programs, usually one to one.", "Miles & More is the loyalty program of the Lufthansa Group: Lufthansa, Swiss, Austrian, Brussels Airlines and others. It’s one of the few programs that can book Lufthansa first class, and those seats tend to open to partners only in the last couple of weeks before departure."],
    affects: ["Bilt members now have a direct route into Miles & More. Before, the main bank way in was Capital One. Most people will still book Star Alliance flights more cheaply through partners such as United MileagePlus, Air Canada Aeroplan or Avianca LifeMiles, which Bilt and other banks also transfer to."],
    steps: ["Find the award seat on the Miles & More site before you move any points.", "Compare the price, including taxes and fees, with booking the same seat through another Star Alliance program.", "Only then transfer from Bilt. Transfers can’t be undone."],
    tags: ['rewards'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'Transfer chart', href: '/rewards/transfers' },
  },
  {
    id: 'faa-a220-freezing-fog',
    cover: { file: 'Delta_Air_Lines_Airbus_A220-100_N108DQ_approaching_LaGuardia_Airport.jpg', path: 'c/c1', credit: 'Adam Moreira, CC BY-SA' },
    date: '2026-12-14',
    title: 'Airbus A220 flights may be held in freezing fog this winter',
    summary: 'An FAA safety order stops A220s taking off in freezing fog with low visibility, from December 14, 2026. Delta, JetBlue and Breeze fly the A220 in the US.',
    body: [
      'The order follows concerns that the A220’s engines can stall when taking off in icing. Other planes can still leave, so A220 flights may be delayed or cancelled while the rest of the airport runs normally.',
      'Freezing fog usually forms in the morning and lifts later in the day. Delta, which flies the most A220s, says it expects a limited impact. Salt Lake City has the most daily A220 departures.',
    ],
    action: 'Flying from a fog-prone airport this winter? A later flight, or one on a different plane type, is less likely to be held.',
    when: "From December 14, 2026",
    who: "Travellers on Airbus A220 flights in winter",
    background: ["The Airbus A220 is a small single-aisle jet, with about 100 to 150 seats, used on shorter routes. It used to be called the Bombardier C Series.", "An airworthiness directive is a safety order from the FAA that airlines must follow. This one limits A220 take-offs in freezing fog with low visibility until a lasting fix is in place."],
    affects: ["In the US, Delta, JetBlue and Breeze fly the A220. A held flight is most likely early in the morning at airports that get freezing fog, such as Salt Lake City and others in the mountain West and Northeast in winter.", "If your flight is cancelled, US rules entitle you to a refund if you choose not to travel, and most airlines rebook you on the next flight at no extra cost."],
    steps: ["Check your aircraft type on your booking or the airline app. It will say A220, A220-100 or A220-300.", "On winter mornings from fog-prone airports, consider a later flight or one on another plane.", "Turn on flight alerts in the airline app so you hear about a hold or cancellation first."],
    tags: ['airlines', 'airports'],
    sources: [{ label: 'TheTravel, December 3, 2026', url: 'https://www.thetravel.com/faa-new-rule-threatens-flight-cancellations-for-2-million-delta-air-lines-passengers-starting-december-14/' }],
    more: { label: 'Delayed or cancelled flight: your rights', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'us-entry-ebola-attestation',
    cover: { file: 'Piney_Pinecreek_Border_Airport.jpg', path: '4/46', credit: 'Wtshymanski, CC BY-SA' },
    date: '2026-11-03',
    title: 'Flights to the US now ask about travel to the DR Congo',
    summary: 'Since November 3, 2026, everyone flying to the US confirms at check-in that they haven’t been in the Democratic Republic of the Congo in the last 21 days.',
    body: [
      'The CDC added the step because of an Ebola outbreak in parts of Africa, mainly the DRC. It applies to every US-bound flight, wherever it starts. Travellers who can’t confirm may be refused boarding unless they have a US government exemption.',
      'The CDC has confirmed no cases in the US and calls the risk to the public low. The Transportation Department says airlines must still offer rebooking, refunds or vouchers to travellers affected by the restrictions.',
    ],
    action: 'Answer the question when you check in online or at the desk. It takes seconds.',
    when: "Since November 3, 2026",
    who: "Everyone flying to the US",
    background: ["An attestation is a short statement you confirm is true, like the health questions some countries asked during Covid. This one asks a single question about where you’ve been in the last 21 days, which is the longest time Ebola can take to show symptoms."],
    affects: ["Every traveller on a US-bound flight sees the question, including US citizens, whether flying from Europe, Asia or anywhere else. For almost everyone the answer is no and nothing else happens.", "Travellers who have been in the DRC recently may be refused boarding unless they hold an exemption from the US government."],
    steps: ["Answer the question during online check-in or at the airport desk.", "If you have been in the DRC in the last 21 days, contact your airline and the US embassy before you travel.", "Keep an eye on the CDC travel notices page for changes."],
    tags: ['rules'],
    sources: [
      { label: 'TheTravel, November 2, 2026', url: 'https://www.thetravel.com/united-airlines-notifies-passengers-of-new-check-in-requirement-for-all-us-bound-flights/' },
      { label: 'US DOT air consumer news', url: 'https://www.transportation.gov/airconsumer/latest-news' },
    ],
  },
  {
    id: 'southwest-etihad-partnership',
    cover: { file: 'Southwest_Airlines_737_N942WN.jpg', path: 'e/e4', credit: 'PlanespotterA320, CC BY-SA' },
    date: '2026-10-01',
    monthOnly: true,
    title: 'Southwest and Etihad to link up from spring 2027',
    summary: 'Rapid Rewards and Etihad Guest members will be able to earn and spend on both airlines from spring 2027.',
    body: ['It’s another long-haul partner for Southwest, which has been adding international airlines since it moved to assigned seats and bag fees.'],
    when: "From spring 2027",
    who: "Rapid Rewards and Etihad Guest members",
    background: ["Southwest flew only its own planes for most of its history, with no partners and no alliances. In the last couple of years it has started assigned seating, bag fees and partnerships with international airlines, so its members can now travel beyond its own network.", "Etihad flies from Abu Dhabi to Europe, Asia, Africa and Australia, and to several US cities."],
    affects: ["Rapid Rewards members will be able to earn points on Etihad and spend them on Etihad flights, and Etihad Guest members will be able to do the same with Southwest. Details such as award prices weren’t announced when we wrote this."],
    steps: ["Nothing to do yet. We’ll update this post when booking opens.", "Keep your Rapid Rewards number handy for any Etihad trip from spring 2027."],
    tags: ['rewards', 'airlines'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'Rapid Rewards guide', href: '/rewards/southwest' },
  },
  {
    id: 'etias-date-pulled',
    cover: { file: '20181020_warsaw_chopin_airport_passport_control_october_2018.jpg', path: 'f/f3', credit: 'Rakoon, CC0' },
    date: '2026-07-01',
    monthOnly: true,
    title: 'Europe’s ETIAS has no start date again',
    summary: 'The EU took its “last quarter of 2026” start date for ETIAS off its website. It says it will give several months’ notice before launch.',
    body: [
      'ETIAS is the online permit visa-free visitors, including Americans and Brits, will need for most of Europe. Until it starts there is nothing to apply for.',
      'Sites asking for ETIAS payments now are not official.',
    ],
    action: 'Nothing to do for now. A valid passport is still all most visitors need for the Schengen area.',
    when: "No date yet",
    who: "Visa-free visitors to Europe, including Americans and Brits",
    background: ["ETIAS (the European Travel Information and Authorisation System) is an online travel permit, like the US ESTA or the UK ETA. When it starts it will cost a small fee, last a few years or until your passport expires, and be needed for short visits to 30 European countries.", "Its start has slipped many times since it was first planned for 2021. It can only begin after the Entry/Exit System, which is now fully running."],
    affects: ["Nobody needs ETIAS today. Some websites charge for “ETIAS applications” anyway: they aren’t official, and you don’t need to pay them."],
    steps: ["Travel on your passport as usual. Check it has at least three months left after you leave, and was issued in the last 10 years.", "When ETIAS opens, apply only on the official EU site."],
    tags: ['rules'],
    sources: [{ label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' }],
    more: { label: 'ESTA, ETA and ETIAS explained', href: '/how-to/entry-permits' },
  },
  {
    id: 'eu261-reform-adopted',
    cover: { file: 'Hemicycle_of_Louise_Weiss_building_of_the_European_Parliament,_Strasbourg.jpg', path: '4/47', credit: 'jeffowenphotos, CC BY' },
    date: '2026-07-01',
    monthOnly: true,
    title: 'EU passenger rights reform adopted, from 2027',
    summary: 'After 13 years of talks the EU adopted changes to its flight delay rules. Compensation stays at €250–€600 for arrivals three or more hours late.',
    body: [
      'The new rules are expected to apply from the second half of 2027. A small personal item (up to 40 × 30 × 15 cm) will be free on every fare, and airlines must show prices with cabin bags included by default.',
      'Plans for automatic payouts were dropped; airlines must instead explain how to claim.',
    ],
    when: "Expected second half of 2027",
    who: "Travellers flying in, from or to Europe on EU airlines",
    background: ["EU261 is the European law that pays travellers when flights are cancelled or arrive three or more hours late for reasons the airline controls. It covers flights leaving the EU on any airline, and flights into the EU on EU airlines.", "The reform was first proposed in 2013. Earlier drafts would have raised the delay needed for compensation to five hours or more; the version adopted keeps three hours."],
    affects: ["Until the new rules apply, nothing changes: you can still claim €250, €400 or €600 depending on distance. Once they do, the free personal item will be set at 40 × 30 × 15 cm on every fare, and prices will have to show cabin bags by default."],
    steps: ["Keep claiming under today’s rules for any delay of three hours or more.", "Save your boarding pass and any messages from the airline about the reason for the delay.", "Claim directly with the airline first; you don’t need a claims company."],
    tags: ['rules', 'airlines'],
    sources: [{ label: 'Flight-delayed.com, updated November 2026', url: 'https://www.flight-delayed.com/en/news/2026/06/12/eu-air-passenger-rights-reform-agreement' }],
    more: { label: 'Your rights when flights go wrong', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'spirit-stops-flying',
    cover: { file: 'Spirit_Airbus_A320_N631NK_BWI_MD1.jpg', path: 'a/a8', credit: 'Acroterion, CC BY-SA' },
    date: '2026-05-02',
    title: 'Spirit Airlines stops flying',
    summary: 'Spirit ended all flights on May 2, 2026, during its second bankruptcy, and a court approved its wind-down days later.',
    body: ['Travellers holding Spirit tickets were directed to refunds through their card issuer or the bankruptcy process. Frontier, Allegiant, Breeze and Sun Country remain the main US low-cost airlines.'],
    when: "Since May 2, 2026",
    who: "Anyone who held a Spirit booking or Free Spirit points",
    background: ["Spirit was the biggest US ultra-low-cost airline, known for very low fares with fees for almost everything else, from carry-on bags to seat choice. It filed for bankruptcy twice in two years before it stopped flying."],
    affects: ["Spirit bookings and Free Spirit points no longer work. On many routes, especially in Florida, the Caribbean and Latin America, fewer seats and fewer low fares are on sale than before."],
    steps: ["If you paid for a cancelled Spirit flight by card, ask your card issuer about a refund (a chargeback).", "For cheap fares now, compare Frontier, Allegiant, Breeze and Sun Country, and the basic economy fares on the big airlines."],
    tags: ['airlines'],
    sources: [{ label: 'ElevenFlo, updated December 2026', url: 'https://elevenflo.com/blog/spirit-airlines' }],
    more: { label: 'Bag fees by airline', href: '/how-to/checked-bag-fees' },
  },
  {
    id: 'bag-fees-up-2026',
    cover: { file: 'Hanging_digital_luggage_scale_(2026)_01.jpg', path: '3/3c', credit: 'Gpkp, CC BY-SA' },
    date: '2026-04-09',
    title: 'Big US airlines raise checked bag fees',
    summary: 'Delta, United, American and Southwest raised their first checked bag to about $45 in April 2026, citing fuel costs. Alaska followed.',
    body: ['Second bags went to about $55. United and American charge $5 more when you pay at the airport. JetBlue prices bags by date, with higher fees on peak days.'],
    action: 'Add bags online before the airport, or check whether an airline card gives you a free bag.',
    when: "Since April 2026",
    who: "Travellers checking bags on US airlines",
    background: ["US airlines last raised bag fees across the board in early 2024. This round followed higher fuel prices in early 2026, with one airline moving first and the rest following within days."],
    affects: ["A round trip with one checked bag each way now costs about $90 in fees on the big airlines, and about $110 with two bags each way. Members with elite status, and many airline credit card holders, still check bags free."],
    steps: ["Pay for bags online when you check in. United and American charge $5 more at the airport.", "Check whether your airline credit card gives a free first bag, often for everyone on the same booking.", "Travel carry-on only where you can, but note basic economy on United allows a personal item only."],
    tags: ['airlines'],
    sources: [
      { label: 'TravelTourister, April 11, 2026', url: 'https://www.traveltourister.com/news/airline-baggage-fees-2026-full-list-how-to-avoid-paying/' },
      { label: 'Ratepunk, updated December 2026', url: 'https://www.ratepunk.com/blog/checked-bag-fees' },
    ],
    more: { label: 'Bag fees by airline', href: '/how-to/checked-bag-fees' },
  },
  {
    id: 'ees-fully-running',
    cover: { file: 'Zurich_International_Airport_e-Passport_control_gates.jpg', path: 'b/b9', credit: 'PESP / Bonus bon, CC BY-SA' },
    date: '2026-04-10',
    title: 'Europe’s Entry/Exit System is fully running',
    summary: 'Passport stamps are being replaced by fingerprints and a photo at Schengen borders, now in place everywhere.',
    body: ['The first time you enter the Schengen area, border officers record your fingerprints and face. Later trips are quicker. Queues were long at some airports over the summer while it bedded in.'],
    action: 'Allow extra time at passport control on your first trip to Europe since the change.',
    when: "Since April 10, 2026",
    who: "Non-EU travellers visiting the Schengen area",
    background: ["The Entry/Exit System (EES) records when non-EU visitors enter and leave the Schengen area, instead of stamps in passports. It checks the 90-days-in-any-180 rule automatically.", "It started in stages in October 2025 and was running at every Schengen border by April 10, 2026."],
    affects: ["Americans, Brits, Canadians, Australians and other non-EU visitors give fingerprints and a photo the first time they cross. The record lasts three years, so later trips use quicker checks and self-service kiosks at many airports."],
    steps: ["Leave extra time at passport control on your first trip since the change, especially at busy airports in summer.", "Keep track of your days in Schengen: overstays now show up automatically."],
    tags: ['rules', 'airports'],
    sources: [{ label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' }],
    more: { label: 'ESTA, ETA and ETIAS explained', href: '/how-to/entry-permits' },
  },
  {
    id: 'american-free-wifi',
    cover: { file: 'American_Airlines,_Boeing_737-823(WL),_N969AN_-_LAX_(22300501588).jpg', path: '6/66', credit: 'Eric Salard, CC BY-SA' },
    date: '2026-01-06',
    title: 'American Airlines Wi-Fi is now free for AAdvantage members',
    summary: 'Free Wi-Fi, sponsored by AT&T, for AAdvantage members on most of American’s planes.',
    body: ['With Delta, United, Southwest and Alaska also free for members, and JetBlue free for everyone, paying for Wi-Fi on a big US airline is becoming rare.'],
    action: 'Join the free AAdvantage program before you fly and log in on board.',
    when: "Since January 2026",
    who: "AAdvantage members on American flights",
    background: ["American used to charge for Wi-Fi on most flights. The new free service is sponsored by AT&T and covers most of its planes with Wi-Fi."],
    affects: ["Anyone with a free AAdvantage account gets Wi-Fi at no cost once they log in on board. Travellers without an account still pay."],
    steps: ["Join AAdvantage before you fly. It’s free and takes a few minutes.", "Add your AAdvantage number to your booking so you earn miles too.", "On board, connect to the Wi-Fi network and log in with your AAdvantage details."],
    tags: ['airlines'],
    sources: [{ label: 'AT&T press release, January 6, 2026', url: 'https://about.att.com/aboutus/pressrelease/2026/american-airlines-launches-free-wifi.html' }],
    more: { label: 'Free Wi-Fi by airline', href: '/how-to/wifi-by-airline' },
  },
];

/** Every post, newest first. */
export const NEWS: NewsPost[] = [...POSTS].sort((a, b) => b.date.localeCompare(a.date));

export const newsById = (id: string | undefined | null) => NEWS.find((n) => n.id === id) ?? null;
export const newsPath = (n: { id: string }) => `/news/${n.id}`;

/** "December 12, 2026", or "October 2026" when only the month is known. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function newsDate(n: Pick<NewsPost, 'date' | 'monthOnly'>): string {
  const [y, m, d] = n.date.split('-').map(Number);
  return n.monthOnly ? `${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** A cover for a post, by its first tag (Commons files also used by the how-tos). */
export const newsCover = (n: NewsPost) => n.cover;

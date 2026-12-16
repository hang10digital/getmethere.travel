/**
 * Travel news (Discover → Resources → News, /news/<id>): short, dated posts on changes travellers should
 * know about: rules, fees, airlines, airports and points and miles. Each says what changed, who it affects
 * and what to do, and links its sources. New posts are added in the weekly slot (project memory
 * travel-howtos.md), newest first. Our own words; no rumours, only announced or reported facts.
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
  /** What to do about it, if anything. */
  action?: string;
  tags: NewsTag[];
  sources: { label: string; url: string }[];
  /** Our how-to or page that goes deeper. */
  more?: { label: string; href: string };
};

const POSTS: NewsPost[] = [
  {
    id: 'hyatt-etihad-two-way-transfers',
    date: '2026-12-12',
    title: 'World of Hyatt and Etihad Guest now transfer both ways',
    summary: 'Etihad Guest miles can now move to World of Hyatt points at 2.5 to 1, and members of each program earn in the other.',
    body: [
      'Hyatt points could already move to Etihad Guest at 2.5 to 1. Now it works the other way too, with a 5,000-mile minimum.',
      'Etihad Guest Silver members and above earn a mile per dollar spent at Hyatt, and Hyatt Discoverist members and above earn a point per dollar spent with Etihad. A 90-day status challenge between the two starts in 2027.',
    ],
    action: 'Only worth it for small Etihad balances you can’t use: Hyatt points are usually worth more than Etihad miles, but 2.5 to 1 is a steep rate.',
    tags: ['rewards'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'World of Hyatt guide', href: '/rewards/hyatt' },
  },
  {
    id: 'bilt-adds-miles-and-more',
    date: '2026-12-12',
    title: 'Bilt adds Lufthansa Miles & More as a transfer partner',
    summary: 'Bilt Rewards points can now move to Lufthansa’s Miles & More, giving Bilt members another Star Alliance option.',
    body: ['Miles & More books Lufthansa, Swiss, Austrian and other Star Alliance airlines, and is known for releasing first class seats on Lufthansa close to departure.'],
    action: 'Most Bilt members will still get more from Star Alliance partners with lower fees, but it’s a new route to Lufthansa first class.',
    tags: ['rewards'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'Transfer chart', href: '/rewards/transfers' },
  },
  {
    id: 'faa-a220-freezing-fog',
    date: '2026-12-14',
    title: 'Airbus A220 flights may be held in freezing fog this winter',
    summary: 'An FAA safety order stops A220s taking off in freezing fog with low visibility, from December 14, 2026. Delta, JetBlue and Breeze fly the A220 in the US.',
    body: [
      'The order follows concerns that the A220’s engines can stall when taking off in icing. Other planes can still leave, so A220 flights may be delayed or cancelled while the rest of the airport runs normally.',
      'Freezing fog usually forms in the morning and lifts later in the day. Delta, which flies the most A220s, says it expects a limited impact. Salt Lake City has the most daily A220 departures.',
    ],
    action: 'Flying from a fog-prone airport this winter? A later flight, or one on a different plane type, is less likely to be held.',
    tags: ['airlines', 'airports'],
    sources: [{ label: 'TheTravel, December 3, 2026', url: 'https://www.thetravel.com/faa-new-rule-threatens-flight-cancellations-for-2-million-delta-air-lines-passengers-starting-december-14/' }],
    more: { label: 'Delayed or cancelled flight: your rights', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'us-entry-ebola-attestation',
    date: '2026-11-03',
    title: 'Flights to the US now ask about travel to the DR Congo',
    summary: 'Since November 3, 2026, everyone flying to the US confirms at check-in that they haven’t been in the Democratic Republic of the Congo in the last 21 days.',
    body: [
      'The CDC added the step because of an Ebola outbreak in parts of Africa, mainly the DRC. It applies to every US-bound flight, wherever it starts. Travellers who can’t confirm may be refused boarding unless they have a US government exemption.',
      'The CDC has confirmed no cases in the US and calls the risk to the public low. The Transportation Department says airlines must still offer rebooking, refunds or vouchers to travellers affected by the restrictions.',
    ],
    action: 'Answer the question when you check in online or at the desk. It takes seconds.',
    tags: ['rules'],
    sources: [
      { label: 'TheTravel, November 2, 2026', url: 'https://www.thetravel.com/united-airlines-notifies-passengers-of-new-check-in-requirement-for-all-us-bound-flights/' },
      { label: 'US DOT air consumer news', url: 'https://www.transportation.gov/airconsumer/latest-news' },
    ],
  },
  {
    id: 'southwest-etihad-partnership',
    date: '2026-10-01',
    monthOnly: true,
    title: 'Southwest and Etihad to link up from spring 2027',
    summary: 'Rapid Rewards and Etihad Guest members will be able to earn and spend on both airlines from spring 2027.',
    body: ['It’s another long-haul partner for Southwest, which has been adding international airlines since it moved to assigned seats and bag fees.'],
    tags: ['rewards', 'airlines'],
    sources: [{ label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' }],
    more: { label: 'Rapid Rewards guide', href: '/rewards/southwest' },
  },
  {
    id: 'etias-date-pulled',
    date: '2026-07-01',
    monthOnly: true,
    title: 'Europe’s ETIAS has no start date again',
    summary: 'The EU took its “last quarter of 2026” start date for ETIAS off its website. It says it will give several months’ notice before launch.',
    body: [
      'ETIAS is the online permit visa-free visitors, including Americans and Brits, will need for most of Europe. Until it starts there is nothing to apply for.',
      'Sites asking for ETIAS payments now are not official.',
    ],
    action: 'Nothing to do for now. A valid passport is still all most visitors need for the Schengen area.',
    tags: ['rules'],
    sources: [{ label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' }],
    more: { label: 'ESTA, ETA and ETIAS explained', href: '/how-to/entry-permits' },
  },
  {
    id: 'eu261-reform-adopted',
    date: '2026-07-01',
    monthOnly: true,
    title: 'EU passenger rights reform adopted, from 2027',
    summary: 'After 13 years of talks the EU adopted changes to its flight delay rules. Compensation stays at €250–€600 for arrivals three or more hours late.',
    body: [
      'The new rules are expected to apply from the second half of 2027. A small personal item (up to 40 × 30 × 15 cm) will be free on every fare, and airlines must show prices with cabin bags included by default.',
      'Plans for automatic payouts were dropped; airlines must instead explain how to claim.',
    ],
    tags: ['rules', 'airlines'],
    sources: [{ label: 'Flight-delayed.com, updated November 2026', url: 'https://www.flight-delayed.com/en/news/2026/06/12/eu-air-passenger-rights-reform-agreement' }],
    more: { label: 'Your rights when flights go wrong', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'spirit-stops-flying',
    date: '2026-05-02',
    title: 'Spirit Airlines stops flying',
    summary: 'Spirit ended all flights on May 2, 2026, during its second bankruptcy, and a court approved its wind-down days later.',
    body: ['Travellers holding Spirit tickets were directed to refunds through their card issuer or the bankruptcy process. Frontier, Allegiant, Breeze and Sun Country remain the main US low-cost airlines.'],
    tags: ['airlines'],
    sources: [{ label: 'ElevenFlo, updated December 2026', url: 'https://elevenflo.com/blog/spirit-airlines' }],
    more: { label: 'Bag fees by airline', href: '/how-to/checked-bag-fees' },
  },
  {
    id: 'bag-fees-up-2026',
    date: '2026-04-09',
    title: 'Big US airlines raise checked bag fees',
    summary: 'Delta, United, American and Southwest raised their first checked bag to about $45 in April 2026, citing fuel costs. Alaska followed.',
    body: ['Second bags went to about $55. United and American charge $5 more when you pay at the airport. JetBlue prices bags by date, with higher fees on peak days.'],
    action: 'Add bags online before the airport, or check whether an airline card gives you a free bag.',
    tags: ['airlines'],
    sources: [
      { label: 'TravelTourister, April 11, 2026', url: 'https://www.traveltourister.com/news/airline-baggage-fees-2026-full-list-how-to-avoid-paying/' },
      { label: 'Ratepunk, updated December 2026', url: 'https://www.ratepunk.com/blog/checked-bag-fees' },
    ],
    more: { label: 'Bag fees by airline', href: '/how-to/checked-bag-fees' },
  },
  {
    id: 'ees-fully-running',
    date: '2026-04-10',
    title: 'Europe’s Entry/Exit System is fully running',
    summary: 'Passport stamps are being replaced by fingerprints and a photo at Schengen borders, now in place everywhere.',
    body: ['The first time you enter the Schengen area, border officers record your fingerprints and face. Later trips are quicker. Queues were long at some airports over the summer while it bedded in.'],
    action: 'Allow extra time at passport control on your first trip to Europe since the change.',
    tags: ['rules', 'airports'],
    sources: [{ label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' }],
    more: { label: 'ESTA, ETA and ETIAS explained', href: '/how-to/entry-permits' },
  },
  {
    id: 'american-free-wifi',
    date: '2026-01-06',
    title: 'American Airlines Wi-Fi is now free for AAdvantage members',
    summary: 'Free Wi-Fi, sponsored by AT&T, for AAdvantage members on most of American’s planes.',
    body: ['With Delta, United, Southwest and Alaska also free for members, and JetBlue free for everyone, paying for Wi-Fi on a big US airline is becoming rare.'],
    action: 'Join the free AAdvantage program before you fly and log in on board.',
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
export function newsCover(n: NewsPost): { file: string; path: string; credit: string } {
  const t = n.tags[0];
  if (t === 'rewards') return { file: 'Credit-cards.jpg', path: '4/4f', credit: 'Lotus Head, CC BY-SA' };
  if (t === 'rules') return { file: 'Azerbaijan_2023_passport_stamps_entry_and_exit.jpg', path: '6/64', credit: 'Ash Thawley, CC BY-SA' };
  if (t === 'airports') return { file: 'TSA_Security_Checkpoint_at_Airport.jpg', path: 'e/e7', credit: 'Tony Webster, CC BY' };
  return { file: 'Departures_board_at_Miami_Airport_in_Florida,_US.jpg', path: 'd/d4', credit: 'Bobby Hidy, CC BY-SA' };
}

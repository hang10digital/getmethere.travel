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
  /** When the facts were last checked against the sources (YYYY-MM-DD); the post date when left out. Admin → Data health. */
  checked?: string;
  /** Its own Commons photo (never shared with another post or article: scripts/check-covers.mjs). */
  cover: { file: string; path: string; credit: string };
  /** Our how-to or page that goes deeper. */
  more?: { label: string; href: string };
};

const POSTS: NewsPost[] = [
  {
    id: 'europe-christmas-airport-strikes-2026',
    cover: { file: 'Avions_Aéroport_Roissy_Charles_de_Gaulle_terminal_2_Paris_01.jpg', path: 'b/ba', credit: 'Adoscam, CC BY-SA' },
    date: '2026-12-16',
    title: 'Christmas strikes at European airports: Paris this week, Portugal after Christmas',
    summary: 'Paris airport staff strike from December 17 to 20, Ryanair’s ground handlers in Portugal on December 27 and 28, and easyJet cabin crew in Portugal from December 30 to January 3.',
    body: [
      '**Paris CDG and Orly, December 17 to 20.** Staff of the airport operator, Groupe ADP, strike from 5 a.m. Thursday to midnight Sunday. It covers airport workers such as runway maintenance, reception, fire safety and logistics staff, not pilots, cabin crew or air traffic controllers. No flight cuts had been announced, and past ADP strikes mostly meant longer queues.',
      '**Air France.** Pilot and most cabin crew unions withdrew their December 17 to 26 strike notices on December 12. One smaller crew union had not said whether it would follow.',
      '**Portugal.** Ryanair’s ground handling staff (Groundlink) plan a 48-hour strike on December 27 and 28. easyJet cabin crew strike from December 30 to January 3, hitting Lisbon, Porto and possibly Faro; up to 293 flights could be affected.',
      '**Elsewhere.** Barcelona security screeners may strike again from December 21 to January 7 without a deal. Belgium’s air traffic controllers have filed a notice running to January 9 but set no day. Italy bans air transport strikes from December 18 to January 7. Tower controllers at several Canary Islands airports have been on an open-ended strike since April, with regular delays at Lanzarote and Fuerteventura.',
    ],
    action: 'Flying through Paris this week or Portugal over New Year? Arrive early, check your airline’s app the day before, and know which kind of strike it is: it decides whether you’re owed compensation.',
    when: 'December 17, 2026 to January 9, 2027',
    who: 'Travellers through Paris, Portugal, Barcelona and Belgium over the holidays',
    background: [
      'Late December is a favourite time for strikes in European aviation: unions have the most leverage when planes are full. Most are called with a few days’ notice and many are called off at the last minute, so the list changes almost daily.',
      'Under EU261, a strike by the airline’s own staff usually counts as the airline’s responsibility, so compensation of €250 to €600 is owed for a cancellation or a three-hour delay. Strikes by air traffic controllers or airport staff are “extraordinary circumstances”, so compensation isn’t owed, but a refund or rerouting, plus meals and a hotel where needed, still are.',
    ],
    affects: [
      'In Paris the likely effect is slower check-in and security rather than cancelled flights. In Portugal the easyJet and Ryanair strikes are by staff working for or with the airline, so cancelled flights there are more likely to be cancelled outright, and easyJet cabin crew strikes usually qualify for compensation.',
    ],
    steps: [
      'Check your airline’s app the day before and the morning of your flight.',
      'In Paris, add an hour to your usual arrival time and check parisaeroport.fr for queue updates.',
      'If you’re cancelled, choose between a refund and the next flight, and ask for meal vouchers or a hotel if you have to wait.',
      'Keep receipts and claim compensation on the airline’s own form if the strike was by its own staff.',
    ],
    tags: ['airports', 'airlines', 'rules'],
    sources: [
      { label: 'Air Journal, November 29, 2026', url: 'https://www.air-journal.fr/en/2026-11-29-aeroports-de-paris-cgt-and-fo-have-given-notice-of-a-strike-from-17-to-20-december-before-christmas-5280340.html' },
      
      { label: 'Sortir à Paris, updated December 14, 2026', url: 'https://www.sortiraparis.com/en/news/in-paris/articles/359674-strike-at-roissy-and-orly-from-december-17-to-20-2026-the-details' },
      { label: 'Flight-Delayed.com strike list, as of December 15, 2026', url: 'https://www.flight-delayed.com/en/news/2026/12/05/strikes-christmas-2026-europe-flights' },
    ],
    more: { label: 'Delayed or cancelled flight: your rights', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'asiana-merges-into-korean-air',
    cover: { file: 'HL8078_-_Airbus_A350-941_-_Asiana_Airlines_(33680592118).jpg', path: '8/8c', credit: 'Colin Brown Photography, CC BY' },
    date: '2026-12-17',
    title: 'Asiana leaves Star Alliance and becomes part of Korean Air',
    summary: 'Asiana Airlines left Star Alliance at the end of December 16 and merged into Korean Air on December 17, 2026. Asiana Club miles move to Korean Air SKYPASS, and Korean Air is in SkyTeam.',
    body: [
      'Korean Air now fully owns Asiana. Reports differ on how long the Asiana name stays on the planes, but booked flights still operate.',
      'Star Alliance benefits on Asiana ended at 23:59 Korea time on December 16: no more alliance status perks or lounge access, and Star Alliance programs such as Aeroplan can no longer book Asiana or earn on its flights. Partner earning on Asiana had already stopped for flights from October 16.',
      'Asiana Club accounts can be merged into SKYPASS. Miles earned by flying Asiana convert 1 to 1; miles earned with partners (cards, shopping) convert at 1 to 0.82. Korean Air says Asiana balances can stay separate for up to 10 years and can be converted to SKYPASS at any time. Top Asiana Club members (Diamond Plus and Platinum) move to a new Korean Air tier called Morning Calm Select.',
    ],
    action: 'Have Asiana Club miles? Merge them into SKYPASS from the account merger page. Star Alliance flyer heading to Korea? Book Korean Air through SkyTeam partners such as Delta instead.',
    when: 'From December 17, 2026',
    who: 'Asiana Club members, Star Alliance flyers to Korea',
    background: [
      'Korean Air agreed to buy Asiana in 2020. After years of approvals in Korea, the US, the EU and elsewhere, the two airlines join into one, with Korean Air’s SKYPASS as the loyalty program.',
      'Korean Air is a SkyTeam airline, alongside Delta, Air France-KLM and others, while Asiana was in Star Alliance with United, Lufthansa and ANA. So Seoul flights move from one alliance to the other.',
    ],
    affects: [
      'Star Alliance members lose an easy way to Seoul on points: United, Aeroplan and LifeMiles can no longer book Asiana seats. Delta SkyMiles, Flying Blue and other SkyTeam programs gain a second set of flights into Incheon over time.',
      'If you hold Asiana tickets, the flight still operates; check your booking in the Korean Air app in case your terminal or flight number changes.',
    ],
    steps: [
      'Log in to Asiana Club and use the account merger page to move your miles to SKYPASS.',
      'Check which of your miles were from flying (1 to 1) and which from partners (1 to 0.82).',
      'If you had Star Alliance status, look at a status match with a SkyTeam airline if you’ll fly to Korea often.',
      'Booked on Asiana? Check the booking the week before you fly.',
    ],
    tags: ['airlines', 'rewards'],
    sources: [
      { label: 'Prince of Travel, December 2026', url: 'https://princeoftravel.com/news/korean-air-asiana-merger-december-2026/' },
      { label: 'Upgraded Points airline roundup, November 2026', url: 'https://upgradedpoints.com/news/airline-news-roundup-november-week-4-2026/' },
      { label: 'TTG Asia, June 23, 2026', url: 'https://www.ttgasia.com/2026/06/23/asiana-to-exit-star-alliance-on-december-16/' },
      { label: 'Korean Air: mileage integration from December 17, 2026', url: 'https://www.koreanair.com/contents/footer/customer-support/notice/2026/2609-Integration-of-mileage' },
      { label: 'Korean Air SKYPASS: mileage integration guide', url: 'https://oneskypass.koreanair.com/contents/merger?hl=en' },
    ],
    checked: '2026-12-18',
    more: { label: 'Korean Air guide', href: '/airlines/KE' },
  },
  {
    id: 'jfk-terminal-6-opens',
    cover: { file: 'Exterior_of_Terminal_7,_JFK.jpg', path: '8/80', credit: 'Quintin Soloviev, CC BY' },
    date: '2026-12-03',
    title: 'JFK’s new Terminal 6 opens and Terminal 7 closes',
    summary: 'New York JFK’s Terminal 6 took its first flights on December 3, 2026, the same day Terminal 7 shut. Aer Lingus, ANA, Condor, Ethiopian and Icelandair moved first; Cathay Pacific followed on December 15 with its first New York lounge.',
    body: [
      'The first phase has five gates, 40 self-service bag drops and about 16 places to eat and shop. The walk from security to the gates is under five minutes, and the terminal links to JetBlue’s Terminal 5 both before and after security. On the AirTrain, use the “Terminals 5, 6” stop.',
      'Lounges: Aer Lingus opened on day one (about 4,500 sq ft, 96 seats) for its business class passengers and AerClub Silver, Platinum and Concierge members. Cathay Pacific opened its lounge on December 15, the day it moved over from Terminal 8, with a noodle bar, shower suites and boarding straight from the lounge. A Lufthansa Group lounge follows in spring 2027 and an Air India lounge in 2028.',
      'More moves: Avianca and TAP in early 2027, then Lufthansa, Swiss, Austrian, Brussels Airlines and ITA in spring 2027, and Air India in 2028. Five more gates open in 2028.',
    ],
    action: 'Flying from JFK on one of these airlines? Check your terminal the day before: many airlines changed terminals this month.',
    when: 'Since December 3, 2026',
    who: 'Travellers flying from New York JFK',
    background: [
      'JFK is in the middle of a rebuild worth billions of dollars. Two new terminals replace four old ones: Terminal 6 on the site of the old Terminals 6 and 7, and the New Terminal One, due in 2027, replacing Terminals 1, 2 and 3.',
      'Terminal 7 was one of the oldest terminals at the airport; its airlines have now moved to Terminal 6 or elsewhere.',
    ],
    affects: [
      'Anyone flying Aer Lingus, ANA, Cathay Pacific, Condor, Ethiopian or Icelandair now uses Terminal 6. Older confirmation emails may still say Terminal 7 or 8. Oneworld Sapphire and Emerald members flying Cathay get the new Cathay lounge; Star Alliance Gold members get the Lufthansa lounge once it opens.',
    ],
    steps: [
      'Check your airline app the day before for your terminal.',
      'On the AirTrain, get off at “Terminals 5, 6”.',
      'Flying Cathay in business or with oneworld status? Leave time for the new lounge: you can board from it.',
    ],
    tags: ['airports'],
    sources: [
      { label: 'AwardWallet news roundup, December 5, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-5-2026/' },
      { label: 'Business Traveller, December 2026', url: 'https://www.businesstraveller.com/news/cathay-pacific-jfk-lounge-terminal-6/' },
      { label: 'Lounge Frog, December 3, 2026', url: 'https://www.loungefrog.com/news/jfk-terminal-6-opens-december-3-2026-lounges-aer-lingus-cathay-lufthansa-air-india-horizons' },
      { label: 'JFK Airport (Port Authority): Terminal 6 opening advisory', url: 'https://www.jfkairport.com/alerts-advisories/terminal-6-opening' },
    ],
    checked: '2026-12-18',
    more: { label: 'JFK airport guide', href: '/airports/JFK' },
  },
  {
    id: 'priority-pass-2027-changes',
    cover: { file: 'SAA_O.R._Tambo_Airport_Lounge_04.jpg', path: 'c/cf', credit: 'TapticInfo, CC BY-SA' },
    date: '2026-12-02',
    title: 'Priority Pass raises its prices and caps Prestige visits from January 6',
    summary: 'From January 6, 2027, paid Priority Pass visits and guests cost $38 instead of $35, and the top Prestige membership goes from unlimited visits to 20 a year.',
    body: [
      '**Standard** stays at $99 a year, but each visit rises from $35 to $38. **Standard Plus** rises from $329 to $349 a year and adds one guest visit to its 10 member visits. **Prestige** rises from $469 to $499 and changes from unlimited visits to 20 member visits plus one guest visit a year.',
      'Visits before January 6 stay at $35. Prestige memberships bought or renewed before January 6 keep unlimited visits until their next renewal.',
      'These are the prices for memberships bought from Priority Pass itself. There was no word yet on whether guest fees for memberships that come with a credit card change too.',
    ],
    action: 'Thinking of buying Prestige? Buy or renew before January 6 to keep unlimited visits for another year. Got Priority Pass through a card? Check your card’s guest rules in January.',
    when: 'From January 6, 2027',
    who: 'Priority Pass members, and their guests',
    background: [
      'Priority Pass is the biggest lounge network, with more than a thousand lounges, many of them independent or run by airlines that sell space to the network. Most people get it free with a travel credit card, which sets its own guest rules.',
      'Lounges have been getting more crowded as more cards include access, and networks have been adding limits and fees to manage it.',
    ],
    affects: [
      'Paying members feel it most: a family of four paying for three guests now pays $114 a visit instead of $105. Prestige members who use lounges more than 20 times a year lose the most. Card holders may see nothing change, depending on their card.',
    ],
    steps: [
      'Count how many lounge visits you used last year.',
      'If it’s more than 20 and you pay for Prestige yourself, renew before January 6.',
      'Check whether a travel card you already have includes Priority Pass: it may be cheaper than paying for the membership.',
    ],
    tags: ['rewards', 'airports'],
    sources: [
      { label: 'InsideFlyer, December 2, 2026', url: 'https://www.insideflyer.com/posts/priority-pass-raises-paid-lounge-visit-fee-in-2027/' },
      { label: 'Upgraded Points, December 2026', url: 'https://upgradedpoints.com/news/priority-pass-raising-prices-cutting-perks-2027/' },
    ],
    more: { label: 'Lounge day passes compared', href: '/how-to/lounge-day-passes' },
  },
  {
    id: 'china-visa-free-to-2028',
    cover: { file: 'Beijing_Daxing_Airport_20260825.jpg', path: 'b/bd', credit: '颐园居, CC BY-SA' },
    date: '2026-12-01',
    title: 'China extends 30-day visa-free visits to the end of 2028, but not for Americans',
    summary: 'China’s visa-free stays of up to 30 days for 49 countries, including the UK, Canada, Australia, Japan and most of the EU, now run until December 31, 2028. US citizens still need a visa or the 240-hour transit rule.',
    body: [
      'The policy was due to end on December 31, 2026. It covers visits of up to 30 days for tourism, business, seeing family and friends, exchanges and transit. Work, study and journalism still need a visa.',
      'The list includes the UK, France, Canada, Australia, New Zealand, Japan, South Korea, most of the EU (not Czechia or Lithuania), Gulf states and several Latin American countries. The United States is not on it.',
      'Visa-free entries have driven China’s tourism recovery: foreign entries rose 15.6% in the third quarter of 2026, and about three quarters were visa-free.',
    ],
    action: 'On a covered passport, you can plan a China trip of up to 30 days through 2028 without a visa. Americans can still visit for up to 240 hours (10 days) on the way to a third country, through many airports.',
    when: 'Until December 31, 2028',
    who: 'Visitors to China from 49 countries',
    background: [
      'China began waiving visas for short visits in late 2023, first for a handful of European countries, and kept adding countries and extending the deadline. The 240-hour visa-free transit rule, open to more nationalities including the US, lets you stop in China for up to 10 days if you arrive from one country and fly on to another.',
    ],
    affects: [
      'Travellers from the 49 countries can book China trips into 2028 without applying for a visa. US travellers still need a full visa for a simple round trip, or must route through China to another country to use visa-free transit.',
    ],
    steps: [
      'Check that your passport is on the list and valid for at least six months.',
      'Keep your stay to 30 days or fewer per entry.',
      'On a US passport: plan an onward flight to a third country (Hong Kong, Japan, Korea…) to use the 240-hour transit rule, or apply for a visa.',
    ],
    tags: ['rules'],
    sources: [
      { label: 'Skift, December 3, 2026', url: 'https://skift.com/2026/12/03/china-extends-visa-free-entry-to-2028-as-long-haul-visitors-become-the-prize/' },
      { label: 'People’s Daily, December 1, 2026', url: 'https://en.people.cn/n3/2026/1201/c90000-20525009.html' },
      { label: 'China’s Foreign Ministry: notice extending the visa-free policy (to December 31, 2028)', url: 'https://www.mfa.gov.cn/wjbzwfwpt/kzx/tzgg/202612/t20261201_12070696.html' },
      { label: 'gov.cn: China extends visa-free policy for 49 countries', url: 'https://english.www.gov.cn/news/202612/01/content_WS6b0e995bc6d00ca5f9a0eaf2.html' },
      { label: 'Chinese Embassy in the US: visa-free entry FAQ (country list, 30 days)', url: 'https://us.china-embassy.gov.cn/eng/lsfw/zj/notice/202412/t20241224_11516392.htm' },
    ],
    checked: '2026-12-18',
    more: { label: 'China travel info', href: '/countries/china' },
  },
  {
    id: 'hilton-latam-transfers',
    cover: { file: 'LATAM_Airlines_Group_(LAN_Chile)_Boeing_787-9_Dreamliner_CC-BGK.jpg', path: '5/59', credit: 'Adam Moreira, CC BY-SA' },
    date: '2026-12-01',
    title: 'Hilton Honors points now move to LATAM Pass, at a poor rate',
    summary: 'Since December 1, 2026, Hilton Honors points convert to LATAM Pass miles at 10 to 1. Transfers the other way are due in 2027.',
    body: [
      'Transfers go in blocks of 10,000 Hilton points, which become 1,000 LATAM Pass miles. That’s a poor deal: 10,000 Hilton points can pay for a night at a low-category hotel, while 1,000 LATAM miles won’t cover even a short flight in Brazil.',
      'LATAM says miles will move to Hilton too from some time in 2027; the rate isn’t known yet.',
    ],
    action: 'Not worth using for now, unless you need a few miles to top up a LATAM award.',
    when: 'Now; two-way in 2027',
    who: 'Hilton Honors and LATAM Pass members',
    background: [
      'LATAM is South America’s biggest airline group, flying from hubs in São Paulo, Santiago and Lima. Its LATAM Pass program books LATAM flights and partners such as Delta and Qantas.',
      'Hilton already lets points move to a long list of airlines, almost all at 10 to 1 or worse. Hotel-to-airline transfers are rarely good value; bank points are usually the better way to get airline miles.',
    ],
    affects: [
      'Hilton members with a LATAM booking just out of reach now have another way to top up. Everyone else will do better using Hilton points for hotel nights.',
    ],
    steps: [
      'Find the LATAM award first and work out how many miles you’re short.',
      'Transfer only the 10,000-point blocks you need: transfers can’t be undone.',
      'Watch for the 2027 rate from LATAM to Hilton before moving miles that way.',
    ],
    tags: ['rewards'],
    sources: [
      { label: 'One Mile at a Time, December 2026', url: 'https://onemileatatime.com/news/hilton-honors-latam-pass-partnership/' },
      { label: 'AwardWallet news roundup, December 5, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-5-2026/' },
      { label: 'Hilton: Hilton and LATAM Pass announce partnership (December 1, 2026)', url: 'https://stories.hilton.com/releases/hilton-and-latam-pass-announce-partnership' },
    ],
    checked: '2026-12-18',
    more: { label: 'Hilton Honors guide', href: '/rewards/hilton' },
  },
  {
    id: 'norse-atlantic-stops-flying',
    cover: { file: 'Norse_Atlantic_Airways_Boeing_787_LN-FND_Oslo_Gardermoen_2024_(01).jpg', path: '5/5d', credit: 'Bahnfrend, CC BY-SA' },
    date: '2026-11-26',
    title: 'Norse Atlantic stops flying and files for bankruptcy',
    summary: 'Low-cost long-haul airline Norse Atlantic cancelled all its flights on November 26, 2026 and filed for bankruptcy the next day. Spain’s Plus Ultra had stopped flying on November 23.',
    body: [
      'Norse’s leasing companies cancelled the leases on its 12 Boeing 787s. From the US it was down to one route, Orlando to London Gatwick, after dropping New York to London and Rome. It also flew from Oslo, Stockholm, Rome and Athens, and to the Caribbean, Cape Town and Thailand from Gatwick.',
      'Plus Ultra, a small Spanish airline flying mainly between Spain and South America, stopped flying on November 23. It didn’t fly to the US. Reports blame high fuel costs and a government loan it couldn’t repay.',
      'Both collapses were driven largely by this year’s high fuel prices. Fares across the Atlantic shouldn’t move much: the big airlines already sell basic economy fares to Europe.',
    ],
    action: 'Booked on Norse? Ask for your money back through your card issuer or travel insurance now, and book a new flight with another airline.',
    when: 'Since November 26, 2026',
    who: 'Anyone holding Norse Atlantic or Plus Ultra tickets',
    background: [
      'Norse launched in 2022, selling cheap fares between Europe and the US on Boeing 787s, with paid extras. It cut routes several times and leased planes and crews to other airlines, such as Pakistan International, to stay afloat.',
      'When an airline goes bust, there is no airline left to rebook you or pay EU261 compensation. Your protection is usually your credit card, your travel insurance or, for package holidays, a scheme such as the UK’s ATOL.',
    ],
    affects: [
      'Passengers with future Norse bookings won’t fly. Those stranded abroad have to buy a new ticket home; other airlines often sell reduced “rescue fares” in these cases. Package travellers (such as P&O Cruises’ Barbados charters) are rebooked under ATOL.',
    ],
    steps: [
      'Paid by credit card? Ask your card issuer for a chargeback (in the UK, a Section 75 claim), with your booking and the cancellation notice.',
      'Check your travel insurance for “scheduled airline failure” cover.',
      'Booked through a travel agent or as a package? Contact them first: they may have to rebook you.',
      'Stuck abroad? Ask other airlines on the route about rescue fares before buying a full-price ticket.',
    ],
    tags: ['airlines'],
    sources: [
      { label: 'Business Traveller, November 27, 2026', url: 'https://www.businesstraveller.com/business-travel/2026/11/27/norse-atlantic-files-for-bankruptcy-cancels-all-flights-what-you-need-to-know/' },
      { label: 'Upgraded Points airline roundup, November 2026', url: 'https://upgradedpoints.com/news/airline-news-roundup-november-week-4-2026/' },
    ],
    more: { label: 'Travel insurance explained', href: '/how-to/travel-insurance' },
  },
  {
    id: 'cathay-partner-awards-2027',
    cover: { file: 'Cathay_Pacific_A350-1000_(B-LXA)_@_HKG,_March_2019.jpg', path: '7/77', credit: 'N509FZ, CC BY-SA' },
    date: '2026-11-25',
    title: 'Asia Miles partner awards cost up to 20% more from January 5',
    summary: 'From January 5, 2027, Cathay’s Asia Miles charges 8–20% more for some awards on partner airlines, and Companion awards end. Awards on Cathay’s own flights don’t change.',
    body: [
      'Nine of the 24 distance and cabin bands go up. Examples, one way: short-haul economy 10,000 to 12,000 miles, long-haul business 93,000 to 100,000, ultra-long-haul business 120,000 to 130,000, and long-haul first 135,000 to 162,000.',
      'Medium-haul economy and business and all premium economy partner awards stay the same, as do oneworld multi-carrier awards. Cathay’s own awards were already raised in May 2026.',
      'Tickets issued by 11:59 p.m. Hong Kong time on January 4, 2027 keep today’s prices. Since Cathay books up to 360 days ahead, that covers travel up to late December 2027. Changing only the date later keeps the old price (change fees may still apply); any other change reprices at the new rates.',
    ],
    action: 'Planning a partner award with Asia Miles in 2027 (Qantas, Finnair, JAL, American…)? Book it before January 5.',
    when: 'From January 5, 2027',
    who: 'Asia Miles members booking partner airlines',
    background: [
      'Asia Miles is Cathay Pacific’s loyalty program, and one of the few airline programs that every big US bank transfers points to. It prices awards by distance, with separate charts for Cathay flights and partner flights.',
      'Cathay’s notice gives no reason for the change.',
    ],
    affects: [
      'The biggest jumps are on short economy hops and long first class trips on partners. If you use Asia Miles mostly for Cathay’s own flights, nothing changes this time.',
    ],
    steps: [
      'Search partner award space now on Cathay’s site for trips in 2027.',
      'If you’ll book in the next few weeks, transfer points and ticket before January 4 (Hong Kong time).',
      'Compare with other oneworld programs, such as Alaska Atmos or American AAdvantage, for the same seat.',
    ],
    tags: ['rewards'],
    sources: [
      { label: 'The MileLion, November 25, 2026', url: 'https://milelion.com/2026/11/25/cathay-devalues-asia-miles-partner-awards-from-5-january-2027/' },
      { label: 'View from the Wing, November 2026', url: 'https://viewfromthewing.com/cathay-pacific-asia-miles-announces-partner-award-devaluation-starting-january-5/' },
      { label: 'Cathay Pacific: upcoming changes to airline partner awards', url: 'https://www.cathaypacific.com/cx/en_KH/latest-news/other-news/upcoming-changes-to-airline-partner-awards-redemptions.html' },
    ],
    checked: '2026-12-18',
    more: { label: 'Asia Miles guide', href: '/rewards/cathay' },
  },
  {
    id: 'delta-weight-system-outage',
    cover: { file: 'Delta_plane_and_Atlanta_skyline.jpg', path: '2/2e', credit: 'redlegsfan21, CC BY-SA' },
    date: '2026-11-22',
    title: 'Delta system outage delays 1,600 flights before Thanksgiving',
    summary: 'On Sunday, November 22, 2026, an equipment outage in Delta’s weight-and-balance system delayed more than 1,600 flights nationwide, with nearly half of its Atlanta departures held.',
    body: [
      'The system works out each plane’s weight and how the load is spread before take-off. When it failed, staff switched to slower manual calculations, and flights backed up from the Atlanta hub across the country.',
      'Delta said systems were back to normal by Sunday afternoon, apologised, and rebooked travellers, with meals and hotels where needed. It said it wasn’t a cyberattack, and the FAA said its own systems weren’t involved.',
      'It came nine days after the [FAA’s nationwide ground stop](/news/faa-nationwide-ground-stop), at the start of the Thanksgiving rush, when the TSA expected about 17.6 million travellers.',
    ],
    action: 'When an airline’s own systems fail, the delay is its fault: ask for the meal vouchers and hotel its customer promise covers.',
    when: 'November 22, 2026',
    who: 'Delta passengers, especially through Atlanta',
    background: [
      'Airlines rely on a handful of computer systems that every flight needs before it can leave: crew scheduling, check-in and load planning among them. When one goes down at a hub, delays ripple across the network for the rest of the day.',
    ],
    affects: [
      'Because the cause was Delta’s own system, Delta’s commitments on the Transportation Department’s dashboard apply: meals for long delays, hotels for overnight ones, and free rebooking. Travellers whose flights were cancelled could take a refund instead.',
    ],
    steps: [
      'Use the Delta app to rebook: it’s faster than the desk.',
      'Ask for meal vouchers after a three-hour delay, and a hotel if you’re stuck overnight.',
      'If you don’t want to travel after a cancellation, ask for a refund to your card, not a voucher.',
    ],
    tags: ['airlines', 'airports'],
    sources: [{ label: 'TravelPulse, November 23, 2026', url: 'https://www.travelpulse.com/news/airlines-airports/system-outage-disrupts-more-than-1600-delta-air-lines-flights-ahead-of-thanksgiving' }],
    more: { label: 'Delayed or cancelled flight: your rights', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'emirates-family-pause',
    cover: { file: 'Emirates_Boeing_777-300ER;_A6-ECR@ZRH;02.01.2013_686bo_(8358829521).jpg', path: '2/2c', credit: 'Aero Icarus, CC BY-SA' },
    date: '2026-11-15',
    monthOnly: true,
    title: 'Emirates pauses Skywards My Family pooling from January',
    summary: 'From January 2027, Emirates Skywards’ My Family program is paused: no pooling, spending or changes, and pooled miles go back to the family head’s account.',
    body: [
      'While it’s paused, nobody can create or close a family account, add or remove members, pool miles or spend family miles.',
      'Miles left in a family account move to the family head’s own Skywards account within 7 to 14 days.',
    ],
    action: 'Planning to use pooled family miles? Book before the pause starts in January, or make sure the family head can book for everyone afterwards.',
    when: 'From January 2027',
    who: 'Emirates Skywards members in a My Family group',
    background: [
      'My Family let family members pool their Skywards miles into one account so they could reach an award sooner. Emirates hasn’t said when, or whether, it will come back.',
    ],
    affects: [
      'Families who pool miles lose the shared balance. Miles aren’t lost, but they end up with the family head, who can still book awards for others from their own account.',
    ],
    steps: [
      'Log in to Skywards and check your family balance.',
      'If you were about to book with pooled miles, do it before January.',
      'After the pause, the family head books from their own account and adds others as passengers.',
    ],
    tags: ['rewards'],
    sources: [{ label: 'AwardWallet news roundup, November 15, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-november-15-2026/' }],
    more: { label: 'Emirates Skywards guide', href: '/rewards/emirates' },
  },
  {
    id: 'faa-nationwide-ground-stop',
    cover: { file: 'IND_FAA_air_traffic_control_tower.jpg', path: 'c/c1', credit: 'AVA Navigate, CC BY-SA' },
    date: '2026-11-13',
    title: 'FAA stops every flight in the US for nearly five hours',
    summary: 'On Friday, November 13, 2026, the FAA held every departing flight in the country for nearly five hours after its air traffic control communications failed. Nearly 8,000 flights were cancelled that day, and thousands more over the weekend.',
    body: [
      'The ground stop began around 3:30 p.m. Eastern, and the FAA says traffic resumed at 8:15 p.m. About 3,500 planes already in the air landed safely, and the day ended with nearly 8,000 cancellations and more than 10,000 delays, cargo included. More than 6,000 flights were cancelled on Saturday and about 2,100 on Sunday as planes and crews caught up.',
      'The FAA cited “communication issues impacting multiple Air Route Traffic Control Centers”: 17 of the 22 centres that handle planes between airports were affected. Data flooded its communications network and overloaded older equipment, during work to replace old copper lines. The FAA named two possible sources, a radar site in Amarillo, Texas and a radio site in El Dorado, Arkansas where a new router was being installed, and said it had no sign of a cyberattack. By its count, airlines cancelled about 12,462 flights in all, though not all because of the stop.',
      'The effects reached abroad: flights to the US from Europe were held overnight, and Mexico held US-bound departures. Afterwards the Transportation Department asked Congress for another $50 billion to modernise air traffic control.',
    ],
    action: 'When the FAA stops flights, it isn’t the airline’s fault, so meals and hotels aren’t promised. But if your flight is cancelled and you don’t fly, you’re owed a full cash refund.',
    when: 'November 13–15, 2026',
    who: 'Everyone flying in, to or from the US',
    background: [
      'A ground stop is an FAA order holding flights at their departure airports, usually for one airport because of weather. A nationwide one is very rare; the last big one was in January 2023, when the system that sends pilots their safety notices failed.',
      'The US air traffic control system relies on old equipment, and the FAA is short of controllers. A multi-year replacement is under way, which is how a new router ended up on the network.',
    ],
    affects: [
      'Anyone flying on the Friday afternoon or evening was held or cancelled, and the knock-on cancellations lasted through Sunday. Because the cause was outside the airlines’ control, their promises of meals and hotels didn’t have to apply, though many waived change fees.',
      'US rules still require a cash refund if your flight is cancelled or badly delayed and you choose not to travel.',
    ],
    steps: [
      'In a ground stop, rebook in the airline app straight away: seats on the next days go fast.',
      'If you’d rather not travel, ask for a refund to your card, not a voucher.',
      'Check your credit card’s trip delay cover: many pay for meals and a hotel after a 6 or 12-hour delay, whatever the cause.',
      'Turn on alerts in your airline’s app so you hear first.',
    ],
    tags: ['airports', 'airlines'],
    sources: [
      { label: 'Axios, November 13, 2026', url: 'https://www.axios.com/2026/11/13/faa-nationwide-ground-stop' },
      { label: 'CNN live updates, November 13, 2026', url: 'https://www.cnn.com/2026/11/13/us/faa-nationwide-ground-stop' },
      { label: 'Wikipedia: 2026 FAA nationwide ground stop', url: 'https://en.wikipedia.org/wiki/2026_US_ground_stop' },
      { label: 'FAA: nationwide ground stop questions and answers', url: 'https://www.faa.gov/newsroom/faa-statement-nationwide-ground-stop' },
    ],
    checked: '2026-12-18',
    more: { label: 'Delayed or cancelled flight: your rights', href: '/how-to/flight-delays-and-cancellations' },
  },
  {
    id: 'frontier-first-class',
    cover: { file: 'N631FR_Frontier_A321neo_taxiing_at_TPA.jpg', path: 'd/d8', credit: 'Andrew Heneen, CC BY' },
    date: '2026-11-10',
    title: 'Frontier starts selling first class seats, flying from March 5',
    summary: 'Frontier now sells two rows of first class seats, plus extra-legroom Premium seats in rows 3 to 8, for flights from March 5, 2027.',
    body: [
      'First class is two rows of seats in a 2-2 layout with up to 37 inches of legroom. The seats don’t recline. The First bundle includes the seat, a carry-on, two checked bags and priority boarding.',
      'Premium seats in rows 3 to 8 have up to 34 inches of legroom; that bundle includes a carry-on and Board First priority boarding. USB-C power is being fitted to the first eight rows through 2027.',
      'Launch fares were $129 one way for First and $90 for Premium, for nonstop domestic flights from March 5 to April 5, 2027, booked by November 16.',
    ],
    action: 'Compare the First bundle with a regular fare plus bags: with two checked bags included, it can cost less than it looks.',
    when: 'Flights from March 5, 2027',
    who: 'Frontier passengers',
    background: [
      'Frontier is one of the biggest US low-cost airlines, known for low fares and fees for everything else. Like Spirit before it stopped flying, it is adding bigger seats and bundles to win travellers who will pay a bit more.',
    ],
    affects: [
      'Frontier flyers get a real first class option for the first time, though it’s closer to a bigger seat with bags than to first class on the big airlines.',
    ],
    steps: [
      'When you search on flyfrontier.com, compare the bundles side by side.',
      'Count your bags: the First bundle includes two checked bags.',
      'Need to recline or want a meal? Look at other airlines’ first class instead.',
    ],
    tags: ['airlines'],
    sources: [
      { label: 'TravelPulse, November 10, 2026', url: 'https://www.travelpulse.com/news/airlines-airports/frontier-airlines-first-class-seats-now-open-for-booking' },
      { label: 'AwardWallet news roundup, November 15, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-november-15-2026/' },
      { label: 'Frontier: first class reservations open (November 10, 2026)', url: 'https://news.flyfrontier.com/frontier-opens-first-class-reservations-expands-cabin-transformation-with-more-extra-legroom-premium-seats-and-in-seat-power/' },
    ],
    checked: '2026-12-18',
    more: { label: 'Frontier airline guide', href: '/airlines/F9' },
  },
  {
    id: 'ana-partner-award-standby',
    cover: { file: 'ANA_787-800_at_Narita_International_Airport.jpeg', path: '3/3d', credit: 'ZhengZhou, CC BY-SA' },
    date: '2026-10-27',
    title: 'ANA ends standby on award tickets booked through partners',
    summary: 'ANA no longer lets travellers on Star Alliance partner award tickets, such as ones booked with United miles, fly standby on an earlier or later ANA flight.',
    body: [
      'Standby is still allowed on award tickets booked directly with ANA Mileage Club. It’s partner-issued award tickets, booked through United MileagePlus, Aeroplan, LifeMiles and the like, that lose it.',
    ],
    action: 'On an ANA flight booked with partner miles, plan to take the flight you booked; to change it, call the program that issued the ticket.',
    when: 'Since late October 2026',
    who: 'Travellers on ANA award tickets booked with partner miles',
    background: [
      'ANA is Japan’s largest airline and a Star Alliance member, and a favourite use of United, Aeroplan and Virgin Atlantic miles for business class to Tokyo. Flying standby on the same day used to be an easy way to change plans in Japan.',
    ],
    affects: [
      'If your plans change on the day, you now need to change the ticket through the program that issued it, which may cost a fee or mean no seat is available.',
    ],
    steps: [
      'Pick your ANA flight carefully when booking with partner miles.',
      'If you need to change, contact the issuing program (United, Aeroplan…), not ANA.',
      'Booking with ANA’s own miles keeps standby, if that matters to you.',
    ],
    tags: ['rewards', 'airlines'],
    sources: [{ label: 'AwardWallet news roundup, October 31, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-october-31-2026/' }],
    more: { label: 'ANA Mileage Club guide', href: '/rewards/ana' },
  },
  {
    id: 'united-houston-terminal-b',
    cover: { file: 'IAH_George_Bush_Intercontinental_Airport.jpg', path: '5/56', credit: 'Thomas Wang, CC BY-SA' },
    date: '2026-10-22',
    title: 'United opens a new Houston concourse with its biggest lounge',
    summary: 'United opened the Terminal B North concourse at Houston IAH on October 22, 2026: 22 gates and a 54,000 sq ft United Club, the largest airline lounge in the Americas.',
    body: [
      'The three-level, 765,000 sq ft concourse has 22 gates built for bigger planes, with a jet bridge at every gate.',
      'The new United Club seats up to 800 people across 54,000 sq ft, with a 1,350 sq ft outdoor terrace and two full-service bars. The rest of Terminal B, including the lobby and all its restaurants, finishes by the new year, with more work on the south side to follow.',
    ],
    action: 'Connecting through Houston on United? Leave time for the new club: it’s in the North concourse of Terminal B.',
    when: 'Since October 22, 2026',
    who: 'United passengers through Houston IAH',
    background: [
      'Houston IAH is one of United’s biggest hubs, especially for Latin America. The new concourse is part of a $2.6 billion rebuild of Terminal B that took about two years.',
    ],
    affects: [
      'Travellers on United flights from Terminal B get new gates and more room. United Club members, and travellers with lounge access through a United card, get a much bigger lounge.',
    ],
    steps: [
      'Check your gate in the United app: Terminal B flights may now leave from the North concourse.',
      'United Club members: find the new club in the B North concourse.',
    ],
    tags: ['airports', 'airlines'],
    sources: [
      { label: 'Axios Houston, October 22, 2026', url: 'https://www.axios.com/local/houston/2026/10/22/united-airlines-terminal-b-iah-bush-airport' },
      { label: 'TravelPulse October roundup, 2026', url: 'https://www.travelpulse.com/news/airlines-airports/futuristic-aircraft-fuel-costs-hurting-airline-profits-and-top-air-travel-stories-of-october-2026' },
      { label: 'United: new concourse at Houston IAH opens (October 21, 2026)', url: 'https://united.mediaroom.com/2026-10-21-United-Opens-New-Concourse-at-George-Bush-Intercontinental-Airport-with-More-Gates,-Local-Restaurants-and-the-Largest-Airline-Club-in-the-Americas' },
    ],
    checked: '2026-12-18',
    more: { label: 'Houston IAH airport guide', href: '/airports/IAH' },
  },
  {
    id: 'thailand-visa-free-30-days',
    cover: { file: 'Suvarnabhumi_Airport,_Hall,_Bangkok,_Thailand.jpg', path: '1/1c', credit: 'Vyacheslav Argenberg, CC BY' },
    date: '2026-09-15',
    title: 'Thailand cuts visa-free stays from 60 to 30 days',
    summary: 'Since September 15, 2026, travellers from about 60 countries, including the US, UK and Canada, get 30 days visa-free in Thailand instead of 60. About 20 nationalities lost visa-free entry altogether.',
    body: [
      'The rule was published in Thailand’s Royal Gazette on August 31, 2026 and applied from September 15. Anyone who landed on or before September 14 kept their 60-day stamp.',
      'You can extend once, by 30 days, at a Thai immigration office for 1,900 baht, for 60 days in all. Longer trips need a tourist visa from the official e-visa site before you go.',
      'About 20 nationalities, including Mexico, Colombia and Sri Lanka, now need an e-visa to visit at all.',
    ],
    action: 'Staying more than 30 days? Plan a visit to an immigration office for the extension, or get a tourist visa before you fly. Fill in the Thailand Digital Arrival Card within 3 days of arriving.',
    when: 'Since September 15, 2026',
    who: 'US, UK, Canadian and other visitors to Thailand',
    background: [
      'Thailand raised visa-free stays to 60 days in 2024 to bring tourists back after the pandemic. In May 2026 the cabinet approved scaling that back.',
    ],
    affects: [
      'Most short holidays aren’t affected. Long-stay travellers, digital nomads and people doing several weeks of island hopping now need an extension or a visa.',
    ],
    steps: [
      'Count your days: the day you arrive counts as day one.',
      'Over 30 days? Apply for a tourist visa online before you go, or extend once in Thailand.',
      'Fill in the free Thailand Digital Arrival Card (TDAC) within 3 days before you land.',
    ],
    tags: ['rules'],
    sources: [
      { label: 'Travel Off Path, September 2026', url: 'https://www.traveloffpath.com/thailand-officially-cuts-visa-free-stay-for-american-tourists-starting-sept-15/' },
      { label: 'Wikipedia: Visa policy of Thailand', url: 'https://en.wikipedia.org/wiki/Visa_policy_of_Thailand' },
      { label: 'Tourism Authority of Thailand: new 30-day and 15-day visa exemption rules from 15 September', url: 'https://www.tatnews.org/2026/09/thailand-introduces-new-30-day-and-15-day-visa-exemption-rules-from-15-september/' },
      { label: 'Thai Ministry of Foreign Affairs: list of 30-day visa-exempt countries', url: 'https://image.mfa.go.th/mfa/0/7pRkP4tkCe/Visa_update_2569/%E0%B8%9C.30.pdf' },
    ],
    checked: '2026-12-18',
    more: { label: 'Thailand travel info', href: '/countries/thailand' },
  },
  {
    id: 'what-changed-november-2026',
    cover: { file: 'Flight_information_display_systems_in_Ben_Gurion_International_Airport_terminal_3.jpg', path: '4/45', credit: 'Djampa, CC BY-SA' },
    date: '2026-12-01',
    title: 'What changed for travellers in November 2026',
    summary: 'Our monthly roundup: a nationwide FAA ground stop, a Delta outage before Thanksgiving, two airlines going bust, an Asia Miles price rise, and Frontier first class going on sale.',
    body: [
      '**Disruption.** On November 13 the FAA held every departing flight in the US for nearly five hours; nearly 8,000 flights were cancelled that day ([read more](/news/faa-nationwide-ground-stop)). On November 22 a Delta system outage delayed more than 1,600 flights ([read more](/news/delta-weight-system-outage)).',
      '**Airlines.** Norse Atlantic stopped flying on November 26 and Spain’s Plus Ultra on November 23 ([read more](/news/norse-atlantic-stops-flying)). Frontier started selling first class seats for flights from March 5 ([read more](/news/frontier-first-class)). United’s free Starlink Wi-Fi reached more than half its daily flights.',
      '**Points and miles.** Asia Miles partner awards go up 8–20% from January 5 ([read more](/news/cathay-partner-awards-2027)). Emirates pauses Skywards My Family pooling in January ([read more](/news/emirates-family-pause)). Korean Air and Asiana set December 17 for their merger ([read more](/news/asiana-merges-into-korean-air)).',
      '**Coming next.** Priority Pass prices rise on January 6, and Christmas strikes are called at Paris and Portuguese airports ([read more](/news/europe-christmas-airport-strikes-2026)).',
    ],
    action: 'Booking an Asia Miles partner award for 2027? Do it before January 5. Flying on a Norse ticket? Claim through your card now.',
    when: 'November 2026',
    who: 'Anyone flying or using points this winter',
    background: [
      'Each month we gather the changes that affect trips you’re planning: new rules, airline and airport changes, and points and miles news. Each item links to a full post or to the source, and everything is announced or reported, never rumour.',
    ],
    affects: [
      'November was a month of disruption: the FAA ground stop and the Delta outage hit US travel days before Thanksgiving, and two airline collapses left travellers holding tickets for flights that won’t go.',
    ],
    steps: [
      'Read our [delay and cancellation rights](/how-to/flight-delays-and-cancellations) before the holiday rush.',
      'Check any Asia Miles, Emirates or Priority Pass plans against the January changes.',
      'Add [Travel news](/news) to your bookmarks: the December roundup follows.',
    ],
    tags: ['airlines', 'airports', 'rewards'],
    sources: [
      { label: 'TravelPulse November roundup, November 28, 2026', url: 'https://www.travelpulse.com/news/airlines-airports/nationwide-ground-stop-recovery-thanksgiving-travel-rush-and-more-air-travel-headlines-from-november-2026' },
      { label: 'InsideFlyer: United Starlink on half of daily flights', url: 'https://www.insideflyer.com/posts/united-starlink-reaches-more-than-half-of-daily-flights/' },
    ],
    more: { label: 'All travel news', href: '/news' },
  },
  {
    id: 'what-changed-october-2026',
    cover: { file: 'Schiphol_Airport_Queues_to_the_Security_Control_June_2022.jpg', path: '3/34', credit: 'Ymblanter, CC BY-SA' },
    date: '2026-11-02',
    title: 'What changed for travellers in October 2026',
    summary: 'Our monthly roundup: a big new United concourse and lounge in Houston, ANA ending standby on partner awards, Starlink coming to all of American’s mainline planes, and fuel costs squeezing airline schedules.',
    body: [
      '**Airports and lounges.** United opened its Terminal B North concourse at Houston IAH with a 54,000 sq ft United Club ([read more](/news/united-houston-terminal-b)). Burbank opened its new passenger terminal. Amex announced new or bigger Centurion Lounges at Newark, Philadelphia, Houston and London Heathrow for 2027 and 2028.',
      '**Points and miles.** ANA stopped allowing standby on award tickets booked with partner miles ([read more](/news/ana-partner-award-standby)).',
      '**On board.** American said Starlink Wi-Fi is coming to its whole mainline fleet. British Airways showed a new business class for its A380s, and Delta refreshed Delta One.',
      '**Fares and schedules.** United, Delta and Alaska cut their 2026 profit forecasts on record fuel costs, and American said it will grow more slowly in 2027.',
    ],
    action: 'Flying through Houston on United? Try the new club. Holding ANA partner awards? Plan on taking the flight you booked.',
    when: 'October 2026',
    who: 'Anyone flying or using points',
    background: [
      'Each month we gather the changes that affect trips you’re planning: new rules, airline and airport changes, and points and miles news. Each item links to a full post or to the source, and everything is announced or reported, never rumour.',
    ],
    affects: [
      'October was mostly good news on the ground, with new terminals and lounges, while high fuel prices started to show up in airline plans and, later, in two airline collapses in November.',
    ],
    steps: [
      'Check your airport’s terminal map before you fly: several US airports opened new space this autumn.',
      'Book points trips early in 2027: programs keep raising partner prices.',
    ],
    tags: ['airlines', 'airports', 'rewards'],
    sources: [
      { label: 'TravelPulse October roundup, October 29, 2026', url: 'https://www.travelpulse.com/news/airlines-airports/futuristic-aircraft-fuel-costs-hurting-airline-profits-and-top-air-travel-stories-of-october-2026' },
      { label: 'AwardWallet news roundup, October 31, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-october-31-2026/' },
    ],
    more: { label: 'All travel news', href: '/news' },
  },
  {
    id: 'what-changed-december-2026',
    cover: { file: 'Gare_du_Nord_Fallblattanzeiger_Departure-board.JPG', path: '5/5a', credit: 'L. Willms, CC BY-SA' },
    date: '2026-12-16',
    title: 'What changed for travellers in December 2026',
    summary: 'Our monthly roundup: JFK’s new Terminal 6, Asiana joining Korean Air, China’s visa-free extension, Christmas strikes in Europe, A220 flights held in freezing fog, and points changes from Hyatt, Bilt, Hilton and Priority Pass.',
    body: [
      '**Flights.** From December 14, an FAA safety order stops Airbus A220s taking off in freezing fog with visibility under 500 feet. Delta, JetBlue and Breeze fly the A220 in the US, so winter-morning flights from fog-prone airports such as Salt Lake City can be held. [Read more](/news/faa-a220-freezing-fog).',
      '**Points and miles.** Etihad Guest miles now move to World of Hyatt at 2.5 to 1, and each program earns in the other ([read more](/news/hyatt-etihad-two-way-transfers)). Bilt added Lufthansa Miles & More as a transfer partner ([read more](/news/bilt-adds-miles-and-more)).',
      '**New partnerships.** Qatar Airways Privilege Club members can now earn Avios on IndiGo flights in and from India, and IndiGo BluChip members earn on Qatar Airways. Turkish Airlines and Malaysia Airlines now earn in each other’s programs on some routes.',
      '**Airports and lounges.** JFK’s new Terminal 6 opened on December 3 as Terminal 7 closed, and Cathay Pacific moved in with its first New York lounge on December 15 ([read more](/news/jfk-terminal-6-opens)).',
      '**Airlines and entry.** Asiana left Star Alliance and merged into Korean Air on December 17 ([read more](/news/asiana-merges-into-korean-air)). China extended 30-day visa-free visits for 49 countries to the end of 2028, but not for Americans ([read more](/news/china-visa-free-to-2028)). Paris and Portuguese airports face Christmas strikes ([read more](/news/europe-christmas-airport-strikes-2026)).',
      '**More points news.** Hilton points now move to LATAM Pass at 10 to 1 ([read more](/news/hilton-latam-transfers)), and Priority Pass raises prices and caps Prestige visits from January 6 ([read more](/news/priority-pass-2027-changes)).',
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
    date: '2026-12-10',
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
    steps: ["Check your Etihad Guest balance and expiry date first.", "Work out what the miles would get you: 2.5 Etihad miles make 1 Hyatt point, so 25,000 miles become 10,000 Hyatt points, about a Category 1–2 free night.", "Move only what you can’t use for a flight. Transfers can’t be reversed.", "Link the two accounts to earn in both; the 90-day status challenge opens in 2027."],
    tags: ['rewards'],
    sources: [
      { label: 'Etihad: Etihad Guest and World of Hyatt launch loyalty collaboration (December 10, 2026)', url: 'https://www.etihad.com/en/news/etihad-guest-and-world-of-hyatt-launch-loyalty-collaboration-unlocking-more-ways-for-members-to-be-rewarded-across-flights-and-stays' },
      { label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' },
    ],
    checked: '2026-12-18',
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
    affects: ["Bilt members now have a direct route into Miles & More. None of the other big US bank programs (Amex, Chase, Capital One, Citi) list it as a partner. Most people will still book Star Alliance flights more cheaply through partners such as United MileagePlus, Air Canada Aeroplan or Avianca LifeMiles, which Bilt and other banks also transfer to."],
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
    summary: 'An FAA safety order stops A220s taking off in freezing fog with visibility under 500 feet (150 m), from December 14, 2026. Delta, JetBlue and Breeze fly the A220 in the US.',
    body: [
      'The order, an airworthiness directive covering 228 US-registered A220s, follows engine stalls on the ground in freezing fog as the engines spooled up for take-off; the FAA warns this could mean a loss of thrust on both engines. Other planes can still leave, so A220 flights may be delayed or cancelled while the rest of the airport runs normally.',
      'Freezing fog usually forms in the morning and lifts later in the day. Delta, which flies the most A220s, says it expects a limited impact. Salt Lake City has the most daily A220 departures.',
    ],
    action: 'Flying from a fog-prone airport this winter? A later flight, or one on a different plane type, is less likely to be held.',
    when: "From December 14, 2026",
    who: "Travellers on Airbus A220 flights in winter",
    background: ["The Airbus A220 is a small single-aisle jet, with about 100 to 150 seats, used on shorter routes. It used to be called the Bombardier C Series.", "An airworthiness directive is a safety order from the FAA that airlines must follow. This one limits A220 take-offs in freezing fog with low visibility until a lasting fix is in place."],
    affects: ["In the US, Delta, JetBlue and Breeze fly the A220. A held flight is most likely early in the morning at airports that get freezing fog, such as Salt Lake City and others in the mountain West and Northeast in winter.", "If your flight is cancelled, US rules entitle you to a refund if you choose not to travel, and most airlines rebook you on the next flight at no extra cost."],
    steps: ["Check your aircraft type on your booking or the airline app. It will say A220, A220-100 or A220-300.", "On winter mornings from fog-prone airports, consider a later flight or one on another plane.", "Turn on flight alerts in the airline app so you hear about a hold or cancellation first."],
    checked: '2026-12-18',
    tags: ['airlines', 'airports'],
    sources: [
      { label: 'InsideFlyer, December 1, 2026', url: 'https://www.insideflyer.com/posts/faa-restricts-a220-takeoffs-in-freezing-fog/' },
      { label: 'TheTravel, December 3, 2026', url: 'https://www.thetravel.com/faa-new-rule-threatens-flight-cancellations-for-2-million-delta-air-lines-passengers-starting-december-14/' },
      { label: 'Federal Register: airworthiness directive for Airbus Canada BD-500 (A220) airplanes (November 27, 2026)', url: 'https://www.govinfo.gov/content/pkg/FR-2026-11-27/html/2026-24137.htm' },
    ],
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
    date: '2026-10-16',
    title: 'Southwest and Etihad to link up from spring 2027',
    summary: 'Rapid Rewards and Etihad Guest members will be able to earn and spend on both airlines from spring 2027.',
    body: [
      'Etihad Guest members will earn miles on eligible Southwest flights and spend them across Southwest’s network in the US, Mexico, Central America and the Caribbean. Rapid Rewards members will earn points on eligible Etihad flights and spend them across Etihad’s network.',
      'It’s another long-haul partner for Southwest, which has been adding international airlines since it moved to assigned seats and bag fees. The two airlines announced it on October 16, 2026; Etihad says details come after the launch next spring.',
    ],
    when: "From spring 2027",
    who: "Rapid Rewards and Etihad Guest members",
    background: ["Southwest flew only its own planes for most of its history, with no partners and no alliances. In the last couple of years it has started assigned seating, bag fees and partnerships with international airlines, so its members can now travel beyond its own network.", "Etihad flies from Abu Dhabi to Europe, Asia, Africa and Australia, and to several US cities."],
    affects: ["Rapid Rewards members will be able to earn points on Etihad and spend them on Etihad flights, and Etihad Guest members will be able to do the same with Southwest. Details such as award prices weren’t announced when we wrote this."],
    steps: ["Nothing to do yet. We’ll update this post when booking opens.", "Keep your Rapid Rewards number handy for any Etihad trip from spring 2027."],
    tags: ['rewards', 'airlines'],
    sources: [
      { label: 'Etihad: Etihad Airways and Southwest Airlines announce loyalty partnership (October 16, 2026)', url: 'https://www.etihad.com/en/news/etihad-airways-and-southwest-airlines-announce-loyalty-partnership' },
      { label: 'AwardWallet news roundup, December 12, 2026', url: 'https://awardwallet.com/news/travel-news-roundup-december-12-2026' },
    ],
    checked: '2026-12-18',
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
    checked: '2026-12-17',
    tags: ['rules'],
    sources: [
      { label: 'Euronews, August 12, 2026', url: 'https://www.euronews.com/2026/08/12/europe-has-officially-delayed-the-roll-out-of-the-etias-travel-permit-indefinitely' },
      { label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' },
    ],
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
      'The new law, Regulation (EU) 2026/2202, was signed on September 16, 2026 and entered into force on October 22, 2026; airlines then have 12 months to adapt, so it applies from late October 2027. A small personal item (up to 40 × 30 × 15 cm) will be free on every fare, and airlines must show prices with cabin bags included by default.',
      'Plans for automatic payouts were dropped; airlines must instead explain how to claim.',
    ],
    when: "From late October 2027",
    who: "Travellers flying in, from or to Europe on EU airlines",
    background: ["EU261 is the European law that pays travellers when flights are cancelled or arrive three or more hours late for reasons the airline controls. It covers flights leaving the EU on any airline, and flights into the EU on EU airlines.", "The reform was first proposed in 2013. Earlier drafts would have raised the delay needed for compensation to five hours or more; the version adopted keeps three hours."],
    affects: ["Until the new rules apply, nothing changes: you can still claim €250, €400 or €600 depending on distance. Once they do, the free personal item will be set at 40 × 30 × 15 cm on every fare, and prices will have to show cabin bags by default."],
    steps: ["Keep claiming under today’s rules for any delay of three hours or more.", "Save your boarding pass and any messages from the airline about the reason for the delay.", "Claim directly with the airline first; you don’t need a claims company."],
    checked: '2026-12-18',
    tags: ['rules', 'airlines'],
    sources: [
      { label: 'Euronews, July 22, 2026', url: 'https://www.euronews.com/my-europe/2026/07/22/air-passengers-rights-airlines-have-12-months-to-adopt-new-rules' },
      { label: 'Flight-delayed.com, updated November 2026', url: 'https://www.flight-delayed.com/en/news/2026/06/12/eu-air-passenger-rights-reform-agreement' },
      { label: 'EUR-Lex: Regulation (EU) 2026/2202 (dates of signature and entry into force)', url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32026R2202' },
    ],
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
    steps: ["If you paid for a cancelled Spirit flight by card, ask your card issuer for a chargeback: the US Fair Credit Billing Act protects card payments.", "Otherwise you can file a proof of claim with the bankruptcy court, though it can take a long time and may pay only part of the fare.", "Check whether your travel insurance covers an airline that stops flying (often called insolvency or service cessation).", "For cheap fares now, compare Frontier, Allegiant, Breeze and Sun Country, and the basic economy fares on the big airlines."],
    checked: '2026-12-18',
    tags: ['airlines'],
    sources: [
      { label: 'KPBS / NPR, May 2, 2026', url: 'https://www.kpbs.org/news/economy/2026/05/01/spirit-airlines-ceases-operations-after-escalating-financial-struggles' },
      { label: 'ElevenFlo, updated December 2026', url: 'https://elevenflo.com/blog/spirit-airlines' },
      { label: 'US DOT: consumer advisory on Spirit Airlines operations (May 2026)', url: 'https://www.transportation.gov/sites/dot.gov/files/2026-05/Consumer%20Advisory%20-%20Spirit%20Airlines.pdf' },
    ],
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
    checked: '2026-12-18',
    tags: ['airlines'],
    sources: [
      { label: 'Afar, April 2026', url: 'https://www.afar.com/magazine/united-and-jetblue-airlines-to-raise-baggage-fees' },
      { label: 'Good Morning America, April 9, 2026', url: 'https://www.goodmorningamerica.com/travel/story/american-airlines-alaska-airlines-join-carriers-raising-bag-131890702' },
      
      { label: 'TravelTourister, April 11, 2026', url: 'https://www.traveltourister.com/news/airline-baggage-fees-2026-full-list-how-to-avoid-paying/' },
      { label: 'Ratepunk, updated December 2026', url: 'https://www.ratepunk.com/blog/checked-bag-fees' },
      { label: 'American Airlines: checked bag policy', url: 'https://www.aa.com/i18n/travel-info/baggage/checked-baggage-policy.jsp' },
      { label: 'Delta: baggage and travel fees', url: 'https://www.delta.com/us/en/baggage/overview' },
      { label: 'Southwest: optional travel charges', url: 'https://www.southwest.com/html/customer-service/travel-fees.html' },
      { label: 'Alaska Airlines: update on bag fees', url: 'https://news.alaskaair.com/on-the-record/update-on-bag-fees/' },
      { label: 'JetBlue: optional services and fees', url: 'https://www.jetblue.com/legal/fees' },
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
    checked: '2026-12-17',
    tags: ['rules', 'airports'],
    sources: [
      { label: 'European Commission, April 10, 2026', url: 'https://home-affairs.ec.europa.eu/news/entryexit-system-ees-fully-operational-2026-04-10_en' },
      { label: 'SchengenVisaInfo, October 2026', url: 'https://schengenvisainfo.com/news/etias-has-no-launch-date-after-years-of-delays/' },
    ],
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
    checked: '2026-12-17',
    tags: ['airlines'],
    sources: [
      { label: 'American Airlines newsroom, January 6, 2026', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-launches-FREE-high-speed-Wi-Fi-sponsored-by-ATT-available-on-more-aircraft-than-any-other-carrier-in-the-world/default.aspx' },
      { label: 'AT&T press release, January 6, 2026', url: 'https://about.att.com/aboutus/pressrelease/2026/american-airlines-launches-free-wifi.html' },
    ],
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

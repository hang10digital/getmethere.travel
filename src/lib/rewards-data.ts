/**
 * Rewards program guides: the big airline, hotel and credit card points programs, kept light: how you
 * earn, the status tiers and what they bring, where points move to, and the good uses.
 *
 * Written by hand in December 2026 from each program's own pages and news releases, cross-checked with
 * points sites dated October to December 2026. Programs change often, so every page shows when it was
 * checked and links to the program's own site. Ids match wallet.ts (PROGRAMS and BANK_CURRENCIES), so a
 * page can show what the reader holds.
 */

export type RewardsKind = 'airline' | 'hotel' | 'card';

export type RewardsTier = {
  name: string;
  /** What it takes, in a few words ("40,000 Loyalty Points"). */
  needs: string;
  /** Its headline perks, one short line. */
  perks: string;
};

/** A transfer partner: a rewards id from this file when we have a page for it, else a plain name. */
export type Transfer = { to: string; ratio: string };

export type RewardsProgram = {
  id: string;
  kind: RewardsKind;
  name: string;
  /** Who runs it. */
  by: string;
  /** What its currency is called, plural, lower case unless it's a name ("Miles", "Avios"). */
  unit: string;
  /** IATA codes of the airlines it belongs to, so airline pages can link here. */
  airlines?: string[];
  /** Wallet card ids that earn it, for the card art on its page. */
  cards?: string[];
  summary: string;
  earn: string[];
  tiers?: RewardsTier[];
  tiersNote?: string;
  /** Card programs only: where the points go. */
  transfers?: Transfer[];
  transfersNote?: string;
  /** Good ways to use it. */
  uses: string[];
  goodToKnow: string[];
  site: string;
  /** "December 2026". */
  checked: string;
};

const CHECKED = 'December 2026';

export const REWARDS: RewardsProgram[] = [
  // ── Airlines ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'alaska',
    kind: 'airline',
    name: 'Atmos Rewards',
    by: 'Alaska Airlines and Hawaiian Airlines',
    unit: 'points',
    airlines: ['AS', 'HA'],
    cards: ['alaska-atmos-summit'],
    summary:
      'The shared program of Alaska Airlines and Hawaiian Airlines, which replaced Mileage Plan and HawaiianMiles in 2025. Points earn and spend across both airlines and their oneworld partners.',
    earn: [
      'Flights on Alaska and Hawaiian earn points by distance flown, at least 1 point a mile on most fares. The cheapest Saver fares earn the least.',
      'Partner flights earn 25% to 150% of the distance, depending on the cabin.',
      'From 2027 flights, you choose to earn by distance, by what you pay or by number of flights.',
      'The Atmos Rewards cards from Bank of America earn points and status points on everyday spend. Bilt points transfer in 1:1.',
    ],
    tiers: [
      { name: 'Silver', needs: '20,000 status points', perks: '1 free checked bag, free upgrades to First and Premium Class, preferred seats. oneworld Ruby.' },
      { name: 'Gold', needs: '40,000 status points', perks: '2 free bags, business class lounges on international oneworld trips. oneworld Sapphire.' },
      { name: 'Platinum', needs: '80,000 status points', perks: '3 free bags, first and business class lounges on international trips. oneworld Emerald.' },
      { name: 'Titanium', needs: '135,000 status points', perks: '3 free bags and the first pick of upgrades. oneworld Emerald.' },
    ],
    tiersNote: 'Status points count from January to December. Lyft, shopping, dining and the Atmos cards add status points too.',
    uses: [
      'Award flights on Alaska, Hawaiian and their partners, including oneworld airlines like Qatar Airways, JAL, Cathay Pacific and British Airways.',
      'Business class on partners to Asia and the Middle East is the classic good use.',
      'Companion awards from the Atmos Rewards cards bring a second traveller for little more than taxes.',
    ],
    goodToKnow: ['Hawaiian joined oneworld in April 2026, so status counts on both airlines and across the alliance.'],
    site: 'https://www.alaskaair.com/atmosrewards',
    checked: CHECKED,
  },
  {
    id: 'american',
    kind: 'airline',
    name: 'AAdvantage',
    by: 'American Airlines',
    unit: 'miles',
    airlines: ['AA'],
    cards: ['citi-aadvantage-executive'],
    summary:
      'American Airlines’ program. Status is earned with Loyalty Points, which come from flying and also from AAdvantage cards and partners, so you can reach status without flying much.',
    earn: [
      'Flights earn miles by what you pay before taxes, more with status.',
      'Every mile you earn from flights, AAdvantage cards and partners (hotels, shopping, dining) also counts as a Loyalty Point toward status.',
      'Citi ThankYou points transfer in 1:1 from the Strata Premier and Strata Elite cards.',
    ],
    tiers: [
      { name: 'Gold', needs: '40,000 Loyalty Points', perks: '1 free checked bag, preferred seats, upgrades when seats are free. oneworld Ruby.' },
      { name: 'Platinum', needs: '75,000 Loyalty Points', perks: '2 free bags, business class lounges on international oneworld trips. oneworld Sapphire.' },
      { name: 'Platinum Pro', needs: '125,000 Loyalty Points', perks: '3 free bags, first class lounges on international trips. oneworld Emerald.' },
      { name: 'Executive Platinum', needs: '200,000 Loyalty Points', perks: '3 free bags and the first pick of upgrades. oneworld Emerald.' },
    ],
    tiersNote: 'Loyalty Points count from March 1 to the end of February. Loyalty Point Rewards add extra perks at 15,000, 60,000, 175,000 and 250,000 and up.',
    uses: [
      'Award flights on American are priced by demand, with web specials for fewer miles.',
      'Partner awards on oneworld airlines like JAL, Qatar Airways and Cathay Pacific use a fixed chart, so business class to Asia or the Middle East is the good-value use.',
    ],
    goodToKnow: ['Miles expire after 24 months with no activity, but earning or using any miles resets the clock.', 'From August 2026, status members can get free upgrades to Premium Economy on some Hawaii and coast-to-coast flights.'],
    site: 'https://www.aa.com/aadvantage',
    checked: CHECKED,
  },
  {
    id: 'united',
    kind: 'airline',
    name: 'MileagePlus',
    by: 'United Airlines',
    unit: 'miles',
    airlines: ['UA'],
    cards: ['united-club-infinite', 'united-explorer'],
    summary: 'United’s program. Miles never expire, awards cover the whole Star Alliance, and members with a United card see more award seats.',
    earn: [
      'Flights earn miles by what you pay before taxes: 5 a dollar as a member, up to 11 with Premier 1K.',
      'Chase’s United cards earn miles, and Chase Ultimate Rewards and Bilt points transfer in 1:1.',
      'Premier status comes from Premier Qualifying Points (PQP, from what you pay) and Premier Qualifying Flights (PQF).',
    ],
    tiers: [
      { name: 'Premier Silver', needs: '5,000 PQP and 15 flights, or 6,000 PQP', perks: '1 free checked bag, Economy Plus at check-in, upgrades on US flights. Star Alliance Silver.' },
      { name: 'Premier Gold', needs: '10,000 PQP and 30 flights, or 12,000 PQP', perks: '2 free bags, lounges on international Star Alliance trips. Star Alliance Gold.' },
      { name: 'Premier Platinum', needs: '15,000 PQP and 45 flights, or 18,000 PQP', perks: '3 free bags and earlier upgrades. Star Alliance Gold.' },
      { name: 'Premier 1K', needs: '22,000 PQP and 60 flights, or 28,000 PQP', perks: 'PlusPoints for upgrades to Polaris and first, and the first pick of upgrades. Star Alliance Gold.' },
    ],
    tiersNote: 'These are the 2026 rules. From January 2027 status is by PQP only (6,000, 12,000, 18,000 and 32,000), with at least four United flights.',
    uses: [
      'Award flights on United and Star Alliance partners like ANA, Lufthansa, Swiss and Singapore Airlines, with no fuel surcharges.',
      'Partner saver awards are priced by a set chart, while United’s own flights move with demand.',
    ],
    goodToKnow: ['Miles don’t expire.', 'Chase United cardmembers get more saver award seats on United.'],
    site: 'https://www.united.com/mileageplus',
    checked: CHECKED,
  },
  {
    id: 'delta',
    kind: 'airline',
    name: 'SkyMiles',
    by: 'Delta Air Lines',
    unit: 'miles',
    airlines: ['DL'],
    cards: ['delta-reserve', 'delta-platinum'],
    summary: 'Delta’s program. Miles never expire and awards are priced by the fare, so there’s no chart. Medallion status is earned on dollars spent (MQDs).',
    earn: [
      'Flights earn miles by what you pay before taxes: 5 a dollar as a member, up to 11 with Diamond Medallion.',
      'Delta’s American Express cards earn miles and MQDs. Platinum and Reserve cards add a $2,500 MQD Headstart each year.',
      'Amex Membership Rewards points transfer in 1:1. Award flights also earn $1 MQD per 100 miles used.',
    ],
    tiers: [
      { name: 'Silver Medallion', needs: '$5,000 MQDs', perks: 'Unlimited free upgrades, priority boarding, free checked bags. SkyTeam Elite.' },
      { name: 'Gold Medallion', needs: '$10,000 MQDs', perks: 'Sky Priority, lounges on international SkyTeam trips. SkyTeam Elite Plus.' },
      { name: 'Platinum Medallion', needs: '$15,000 MQDs', perks: 'A Choice Benefit each year, like upgrade certificates. SkyTeam Elite Plus.' },
      { name: 'Diamond Medallion', needs: '$28,000 MQDs', perks: 'The first pick of upgrades, and Choice Benefits including Sky Club membership. SkyTeam Elite Plus.' },
    ],
    tiersNote: 'MQDs count from January to December. The thresholds are the same for 2027. Main Basic fares earn no MQDs.',
    uses: [
      'Award prices move with cash fares, so watch for SkyMiles flash sales.',
      'Partners like Air France, KLM, Virgin Atlantic and Korean Air can be booked with miles too.',
    ],
    goodToKnow: ['Miles don’t expire.', 'Amex is the only card points program that transfers to Delta.'],
    site: 'https://www.delta.com/skymiles',
    checked: CHECKED,
  },
  {
    id: 'flying-blue',
    kind: 'airline',
    name: 'Flying Blue',
    by: 'Air France and KLM',
    unit: 'Miles',
    airlines: ['AF', 'KL'],
    summary: 'Air France and KLM’s shared program, and one of the easiest to fill: Amex, Chase, Capital One, Citi and Bilt points all transfer in.',
    earn: [
      'Flights on Air France, KLM and SkyTeam partners earn Miles per euro spent: 4 as an Explorer, up to 9 with Ultimate.',
      'Status comes from XP, earned per flight by distance and cabin: from 2 XP on a domestic economy flight to 60 on the longest flights in La Première.',
    ],
    tiers: [
      { name: 'Silver', needs: '100 XP', perks: 'Priority check-in and boarding, an extra bag on SkyTeam flights. SkyTeam Elite.' },
      { name: 'Gold', needs: '180 more XP', perks: 'SkyTeam lounges with a guest, SkyPriority. SkyTeam Elite Plus.' },
      { name: 'Platinum', needs: '300 more XP', perks: 'Lounges with a guest and children, two extra bags, a 50,000-Mile overdraft on awards. SkyTeam Elite Plus.' },
      { name: 'Ultimate', needs: '900 UXP as Platinum', perks: 'Air France and KLM lounges with up to 8 guests, four upgrade vouchers a year. SkyTeam Elite Plus.' },
    ],
    tiersNote: 'UXP come only from Air France and KLM flights and sustainable fuel purchases.',
    uses: [
      'Promo Rewards: monthly award sales with Miles off selected routes, often between the US and Europe.',
      'Award prices move with demand, so flexible dates help. Off-peak business class to Europe is the classic good use.',
    ],
    goodToKnow: ['Miles stay valid as long as you take an eligible flight at least once every 24 months.', 'Transfer bonuses from the banks to Flying Blue come round often.'],
    site: 'https://www.flyingblue.com',
    checked: CHECKED,
  },

  {
    id: 'aeroplan',
    kind: 'airline',
    name: 'Aeroplan',
    by: 'Air Canada',
    unit: 'points',
    airlines: ['AC'],
    summary:
      'Air Canada’s program, and one of the most useful for people outside Canada. Partner awards across Star Alliance use a fixed chart by distance, most carry no fuel surcharges, and a one-way award can include a stopover.',
    earn: [
      'Flights on Air Canada and Star Alliance partners earn points by fare and distance.',
      'Amex Membership Rewards, Chase Ultimate Rewards, Capital One and Bilt points all transfer in 1:1, which makes Aeroplan easy to fill from the US.',
      'Status comes from Status Qualifying Credits (SQC), earned on Air Canada and partner flights, and from Aeroplan card spend.',
    ],
    tiers: [
      { name: '25K', needs: '25,000 SQC', perks: 'Priority check-in and boarding, a free extra bag, preferred seats, upgrade credits. Star Alliance Silver.' },
      { name: '35K', needs: '35,000 SQC', perks: 'Priority security, more bags and upgrade credits. Star Alliance Gold.' },
      { name: '50K', needs: '50,000 SQC', perks: 'Maple Leaf Lounges on every Air Canada flight, with a guest. Star Alliance Gold.' },
      { name: '75K', needs: '75,000 SQC', perks: 'More upgrade credits and preferred seats on every fare. Star Alliance Gold.' },
      { name: 'Super Elite', needs: '125,000 SQC', perks: 'The most upgrade credits, free changes, a concierge line. Star Alliance Gold.' },
    ],
    tiersNote: 'SQC count from January to December. The Chase Aeroplan card gives 25K status while you hold it.',
    uses: [
      'Business class to Europe on Star Alliance partners like Lufthansa, Swiss, Austrian and TAP, priced by distance rather than demand.',
      'Add a stopover on a one-way award for a small extra charge in points: two cities for about the price of one.',
      'Air Canada’s own flights are priced by demand, so compare them with the partner flights on the same day.',
    ],
    goodToKnow: [
      'Family Sharing pools points with your family for free.',
      'Points can expire after 18 months with no activity; any earning or spending resets the clock.',
      'Partner awards carry a small booking fee.',
    ],
    site: 'https://www.aircanada.com/aeroplan',
    checked: CHECKED,
  },
  {
    id: 'british-airways',
    kind: 'airline',
    name: 'British Airways Club',
    by: 'British Airways',
    unit: 'Avios',
    airlines: ['BA'],
    summary:
      'British Airways’ program, renamed from the Executive Club in 2025. Its currency, Avios, is shared with Iberia, Aer Lingus, Qatar Airways and Finnair, and moves between them, so one balance opens many doors.',
    earn: [
      'Since April 2025, BA flights earn Avios and Tier Points by what you pay before taxes: 1 Tier Point per £1 on BA flights and holidays.',
      'Amex Membership Rewards, Chase Ultimate Rewards, Capital One and Bilt points transfer in 1:1.',
      'Avios earned with Iberia, Aer Lingus, Qatar or Finnair can be moved into your BA account, and back.',
    ],
    tiers: [
      { name: 'Bronze', needs: '3,500 Tier Points or 25 flights', perks: 'Priority check-in, earlier free seat choice. oneworld Ruby.' },
      { name: 'Silver', needs: '7,500 Tier Points or 50 flights', perks: 'Business class lounges on any cabin, priority boarding. oneworld Sapphire.' },
      { name: 'Gold', needs: '20,000 Tier Points', perks: 'First class lounges, the best seats and availability. oneworld Emerald.' },
    ],
    tiersNote: 'From April 2027, Silver rises to 8,000 Tier Points and Gold to 21,000. Bonus Avios come at 5,500, 11,000 and 16,000 Tier Points.',
    uses: [
      'Short nonstop flights on BA and oneworld partners like American and Alaska, where awards are priced by distance.',
      'Business class across the Atlantic on Aer Lingus or Iberia, booked with Avios moved over, usually with far lower fees than on BA.',
      'Qatar Airways Qsuites, booked through Qatar Privilege Club with Avios moved from BA.',
    ],
    goodToKnow: [
      'Avios expire after 36 months with no activity; any earning or spending resets the clock.',
      'Long-haul awards on BA itself carry high fees and surcharges, so check the partners first.',
    ],
    site: 'https://www.britishairways.com/club',
    checked: CHECKED,
  },
  {
    id: 'virgin-atlantic',
    kind: 'airline',
    name: 'Flying Club',
    by: 'Virgin Atlantic',
    unit: 'points',
    airlines: ['VS'],
    summary:
      'Virgin Atlantic’s program, a SkyTeam member since 2023. Virgin Points book Virgin, Delta, Air France, KLM and other partners, and every big US bank transfers in.',
    earn: [
      'Virgin Atlantic flights earn points by fare and cabin, with 30% more as Silver and 60% more as Gold.',
      'Amex Membership Rewards, Chase Ultimate Rewards, Citi ThankYou and Bilt points transfer in 1:1, and Capital One through Virgin Red. Transfer bonuses of 30% come round often.',
      'Tier Points come per flight by cabin: from 25 in economy to 200 in Upper Class.',
    ],
    tiers: [
      { name: 'Silver', needs: '400 Tier Points', perks: 'A free extra bag, earlier free seat choice, priority boarding, 30% bonus points. SkyTeam Elite.' },
      { name: 'Gold', needs: '1,000 Tier Points', perks: 'Clubhouse and SkyTeam lounges with a guest, two extra bags, 60% bonus points. SkyTeam Elite Plus.' },
    ],
    tiersNote: 'Status lasts 12 months. Miss requalifying and you drop one tier.',
    uses: [
      'Upper Class to London on Virgin’s own flights, which cost far fewer points off-peak.',
      'Delta and Air France-KLM flights, booked with Virgin Points moved from your bank.',
    ],
    goodToKnow: ['Household accounts let your family pool points for free.', 'Taxes and fees on flights leaving London are high; flights from the US are usually cheaper in fees.'],
    site: 'https://www.virginatlantic.com/flying-club',
    checked: CHECKED,
  },
  {
    id: 'southwest',
    kind: 'airline',
    name: 'Rapid Rewards',
    by: 'Southwest Airlines',
    unit: 'points',
    airlines: ['WN'],
    cards: ['southwest-priority'],
    summary:
      'Southwest’s program. Award prices follow the cash fare, so a fare sale is an award sale too, and points never expire. The Companion Pass, which lets someone fly with you for just the taxes, is the big prize.',
    earn: [
      'Flights earn points by what you pay: more on Choice Extra fares, more with status.',
      'Chase’s Southwest cards earn points, and Chase Ultimate Rewards and Bilt points transfer in 1:1.',
      'Status comes from qualifying flights or tier qualifying points (TQPs) in a calendar year.',
    ],
    tiers: [
      { name: 'A-List', needs: '20 flights or 35,000 TQPs', perks: 'Priority check-in and boarding, and bonus points on flights.' },
      { name: 'A-List Preferred', needs: '40 flights or 70,000 TQPs', perks: 'More bonus points and the best boarding priority.' },
    ],
    tiersNote:
      'These are the 2026 rules. For 2027, A-List becomes Silver, Gold and Platinum: 95,000 TQPs or 75 flights brings three Companion Pass trips, and Platinum (140,000 TQPs or 100 flights) an unlimited Companion Pass.',
    uses: [
      'The Companion Pass: one person flies with you for taxes only, on cash or award flights.',
      'Award prices drop when cash fares drop, so keep an eye on sales, and rebook if the price falls.',
    ],
    goodToKnow: [
      'Points don’t expire.',
      'From 2027, card welcome bonuses, referrals and hotel or car partner points no longer count toward the Companion Pass.',
    ],
    site: 'https://www.southwest.com/rapid-rewards/',
    checked: CHECKED,
  },
  {
    id: 'jetblue',
    kind: 'airline',
    name: 'TrueBlue',
    by: 'JetBlue',
    unit: 'points',
    airlines: ['B6'],
    summary:
      'JetBlue’s program. Award prices follow the cash fare, points never expire, and families can pool points. Mosaic status comes from tiles, earned by what you spend.',
    earn: [
      'Flights earn points by what you pay, with extra points for each Mosaic level.',
      'Tiles for status: 1 per $100 on JetBlue flights and vacations, 1 per $1,000 on a JetBlue card. Points don’t earn tiles.',
      'Chase, Citi and Bilt points transfer in 1:1; Amex at 5:4 and Capital One at 5:3.',
    ],
    tiers: [
      { name: 'Mosaic 1', needs: '50 tiles', perks: 'A free checked bag, priority security and boarding, free same-day changes.' },
      { name: 'Mosaic 2', needs: '100 tiles', perks: 'Free Even More Space seats when you book.' },
      { name: 'Mosaic 3', needs: '150 tiles', perks: 'Four Mint upgrade certificates and more bonus points.' },
      { name: 'Mosaic 4', needs: '250 tiles', perks: 'More Mint upgrades and the most bonus points.' },
    ],
    tiersNote: 'Status lasts the rest of the year you earn it and all of the next. Extra perks to pick at 10, 20, 30 and 40 tiles.',
    uses: ['Mint, JetBlue’s business class, across the US and to Europe, when the cash fare is low.', 'Pool points with family to book a trip together.'],
    goodToKnow: ['Points don’t expire.'],
    site: 'https://www.jetblue.com/trueblue',
    checked: CHECKED,
  },

  // ── Hotels ──────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'marriott',
    kind: 'hotel',
    name: 'Marriott Bonvoy',
    by: 'Marriott International',
    unit: 'points',
    cards: ['marriott-brilliant', 'marriott-boundless'],
    summary: 'The biggest hotel program, across 30-odd brands from Courtyard and Moxy to Westin, W, Ritz-Carlton and St. Regis.',
    earn: [
      '10 points a dollar at most hotels (5 at Residence Inn, TownePlace Suites and Element), plus a status bonus.',
      'Marriott cards from Amex and Chase earn points and count toward status. Amex, Chase and Bilt points transfer in 1:1.',
    ],
    tiers: [
      { name: 'Silver Elite', needs: '10 nights', perks: '10% bonus points, late checkout when available.' },
      { name: 'Gold Elite', needs: '25 nights', perks: '25% bonus points, 2 p.m. late checkout, room upgrades.' },
      { name: 'Platinum Elite', needs: '50 nights', perks: '50% bonus points, lounge access, breakfast as a welcome gift, 4 p.m. checkout.' },
      { name: 'Titanium Elite', needs: '75 nights', perks: '75% bonus points, 4 p.m. checkout, and a second yearly Choice Benefit.' },
      { name: 'Ambassador Elite', needs: '100 nights and $23,000', perks: 'A personal ambassador and Your24: check in and out at any hour.' },
    ],
    tiersNote: 'Nights count from January to December. Some cards give status too: the Bonvoy Brilliant card gives Platinum. If you fall short, you drop only one tier, through 2027.',
    uses: ['Award nights are priced by demand, so cheap nights in expensive cities can be a good use.', 'Book five award nights and pay points for four.'],
    goodToKnow: ['Points expire after 24 months with no activity.'],
    site: 'https://www.marriott.com/loyalty.mi',
    checked: CHECKED,
  },
  {
    id: 'hilton',
    kind: 'hotel',
    name: 'Hilton Honors',
    by: 'Hilton',
    unit: 'points',
    cards: ['hilton-aspire', 'hilton-surpass', 'hilton-honors'],
    summary: 'Hilton’s program, across about two dozen brands from Hampton and Hilton Garden Inn to Conrad and Waldorf Astoria. Points are worth less each, but you earn a lot of them.',
    earn: [
      '10 points a dollar at most hotels, plus a status bonus of 20% to 120%.',
      'Hilton cards from Amex earn points and status. Amex points transfer in 1:2, Bilt points 1:1.',
    ],
    tiers: [
      { name: 'Silver', needs: '10 nights, 4 stays or $2,500', perks: '20% bonus points, fifth award night free.' },
      { name: 'Gold', needs: '25 nights, 15 stays or $6,000', perks: '80% bonus points, daily food and drink credit or breakfast, room upgrades.' },
      { name: 'Diamond', needs: '50 nights, 25 stays or $11,500', perks: '100% bonus points, executive lounge, 48-hour room guarantee.' },
      { name: 'Diamond Reserve', needs: '80 nights and $18,000', perks: '120% bonus points, a confirmable upgrade, 4 p.m. checkout, a dedicated service line.' },
    ],
    tiersNote: 'New from January 2026: fewer nights for Gold and Diamond, spend counts toward status, and the new Diamond Reserve tier.',
    uses: ['Standard award nights get the fifth night free for members with status.', 'Free night certificates from the Hilton Amex cards work at almost any hotel.'],
    goodToKnow: ['Points expire after 24 months with no activity.'],
    site: 'https://www.hilton.com/en/hilton-honors/',
    checked: CHECKED,
  },
  {
    id: 'hyatt',
    kind: 'hotel',
    name: 'World of Hyatt',
    by: 'Hyatt',
    unit: 'points',
    cards: ['world-of-hyatt'],
    summary: 'Hyatt’s program: fewer hotels than Marriott or Hilton, but a published award chart and the most generous top status.',
    earn: [
      '5 points a dollar at most hotels, plus 10% to 30% with status.',
      'Chase’s Hyatt cards earn points and nights toward status. Chase Ultimate Rewards (1:1 from Sapphire Reserve, 4:3 from Sapphire Preferred) and Bilt points (1:1) transfer in.',
    ],
    tiers: [
      { name: 'Discoverist', needs: '10 nights or 25,000 base points', perks: '10% bonus points, 2 p.m. late checkout.' },
      { name: 'Explorist', needs: '30 nights or 50,000 base points', perks: '20% bonus points, room upgrades, early access to award nights.' },
      { name: 'Globalist', needs: '60 nights or 100,000 base points', perks: '30% bonus points, club lounge or full breakfast, 4 p.m. checkout, no resort fees.' },
    ],
    tiersNote: 'Milestone Rewards start at 20 nights. Chase Sapphire Reserve cardmembers can get Explorist from mid-2026.',
    uses: [
      'A set award chart in eight categories, from 3,000 points a night at Category 1 on quiet dates to 75,000 at Category 8 at the busiest.',
      'Since May 2026 each category has five price levels, Lowest to Top, so the same hotel costs less on quiet dates.',
    ],
    goodToKnow: ['Points expire after 24 months with no activity.'],
    site: 'https://world.hyatt.com',
    checked: CHECKED,
  },
  {
    id: 'ihg',
    kind: 'hotel',
    name: 'IHG One Rewards',
    by: 'IHG Hotels & Resorts',
    unit: 'points',
    cards: ['ihg-premier'],
    summary: 'IHG’s program, from Holiday Inn Express to InterContinental, Kimpton, Regent and Six Senses.',
    earn: [
      '10 points a dollar at most hotels (5 at Staybridge Suites and Candlewood Suites), plus 20% to 100% with status.',
      'Chase’s IHG cards earn points, and Chase and Bilt points transfer in 1:1.',
    ],
    tiers: [
      { name: 'Silver Elite', needs: '10 nights', perks: '20% bonus points, and your points don’t expire.' },
      { name: 'Gold Elite', needs: '20 nights or 40,000 points', perks: '40% bonus points, rollover nights.' },
      { name: 'Platinum Elite', needs: '40 nights or 60,000 points', perks: '60% bonus points, room upgrades, a room guaranteed if you book 72 hours ahead.' },
      { name: 'Diamond Elite', needs: '70 nights or 120,000 points', perks: '100% bonus points, a welcome amenity, a dedicated service line.' },
    ],
    tiersNote: 'Milestone Rewards from 20 nights let you pick perks like breakfast, lounge access or bonus points.',
    uses: ['Award nights are priced by demand. With an IHG credit card, the fourth award night is free.'],
    goodToKnow: ['Points expire after 12 months with no activity, unless you have status.'],
    site: 'https://www.ihg.com/onerewards',
    checked: CHECKED,
  },
  {
    id: 'accor',
    kind: 'hotel',
    name: 'ALL Accor',
    by: 'Accor',
    unit: 'points',
    summary: 'Accor’s program, strongest in Europe, from ibis and Novotel to Sofitel, Fairmont and Raffles. Points have a fixed value: 2,000 take €40 off a stay.',
    earn: [
      'Points per €10 spent depend on the brand, plus a status bonus of 24% to 100%.',
      'Status Points (25 per €10 spent) count toward status separately. Bilt (3:2), Capital One (2:1) and Citi points transfer in.',
    ],
    tiers: [
      { name: 'Silver', needs: '10 nights or 2,000 Status Points', perks: '24% bonus points, welcome drink, late checkout.' },
      { name: 'Gold', needs: '30 nights or 7,000 Status Points', perks: '48% bonus points, room upgrade, guaranteed room, early check-in or late checkout.' },
      { name: 'Platinum', needs: '60 nights or 14,000 Status Points', perks: '76% bonus points, lounge access, Suite Night Upgrades.' },
      { name: 'Diamond', needs: '26,000 Status Points', perks: '100% bonus points, weekend breakfast, dining and spa rewards, Gold status to gift.' },
    ],
    tiersNote: 'Limitless, above Diamond, is by invitation.',
    uses: ['Use points against any Accor bill at a fixed €40 per 2,000 points, with no blackout dates, so they’re simple to value.'],
    goodToKnow: ['Status Points (25 per €10) are separate from the points you spend.'],
    site: 'https://all.accor.com',
    checked: CHECKED,
  },

  // ── Card points ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'amex-mr',
    kind: 'card',
    name: 'Membership Rewards',
    by: 'American Express',
    unit: 'points',
    cards: ['amex-platinum', 'amex-gold', 'amex-blue-business-plus'],
    summary: 'American Express’s points, from the Platinum, Gold and Green cards. Lots of airline partners, and the only bank points that move to Delta.',
    earn: ['Gold Card: 4 points a dollar at restaurants and US supermarkets (up to yearly caps).', 'Platinum Card: 5 points a dollar on flights booked with airlines or through Amex Travel.'],
    transfers: [
      { to: 'delta', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'ANA Mileage Club', ratio: '1:1' },
      { to: 'Singapore KrisFlyer', ratio: '1:1' },
      { to: 'Qatar Airways Privilege Club', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'Iberia Club', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'avianca LifeMiles', ratio: '1:1' },
      { to: 'Cathay Pacific Asia Miles', ratio: '5:4' },
      { to: 'Emirates Skywards', ratio: '5:4' },
      { to: 'jetblue', ratio: '5:4' },
      { to: 'Aeroméxico Rewards', ratio: '5:8' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'hilton', ratio: '1:2' },
      { to: 'Choice Privileges', ratio: '1:1' },
    ],
    transfersNote: 'Etihad Guest left in June 2026. Transfers to US airlines carry a small excise fee (0.06 cents a point, up to $99).',
    uses: ['ANA business class to Japan, booked with ANA miles moved over 1:1.', 'Regular transfer bonuses to British Airways, Virgin Atlantic and Flying Blue.'],
    goodToKnow: ['Points don’t expire while you have a Membership Rewards card open.'],
    site: 'https://global.americanexpress.com/rewards',
    checked: CHECKED,
  },
  {
    id: 'chase-ur',
    kind: 'card',
    name: 'Ultimate Rewards',
    by: 'Chase',
    unit: 'points',
    cards: ['chase-sapphire-reserve', 'chase-sapphire-preferred', 'chase-freedom-unlimited'],
    summary: 'Chase’s points. They move to partners only from the Sapphire cards and Ink Business Preferred; points from Freedom cards can be pooled into those first.',
    earn: ['Sapphire Reserve: 8 points a dollar through Chase Travel, 4 on flights and hotels booked direct.', 'Sapphire Preferred: 3 points a dollar on dining, 2 on travel.'],
    transfers: [
      { to: 'united', ratio: '1:1' },
      { to: 'hyatt', ratio: '1:1 (4:3 from Preferred)' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'southwest', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'Singapore KrisFlyer', ratio: '1:1' },
      { to: 'Iberia Club', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'Cathay Pacific Asia Miles', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'ihg', ratio: '1:1' },
      { to: 'Wyndham Rewards', ratio: '1:1' },
    ],
    transfersNote: 'Emirates left in October 2025. Since October 2026, Hyatt transfers from Sapphire Preferred and Ink Business Preferred are 4:3; Sapphire Reserve stays 1:1.',
    uses: ['World of Hyatt from Sapphire Reserve at 1:1 is the classic best use.', 'United and Southwest for flights within the US.'],
    goodToKnow: ['Points don’t expire while your Chase card is open.'],
    site: 'https://www.chase.com/personal/credit-cards/ultimate-rewards',
    checked: CHECKED,
  },
  {
    id: 'capital-one-miles',
    kind: 'card',
    name: 'Capital One Miles',
    by: 'Capital One',
    unit: 'miles',
    cards: ['capital-one-venture-x', 'capital-one-venture'],
    summary: 'Capital One’s miles, from the Venture and Venture X cards: at least 2 miles a dollar on everything, with many airline partners outside the US.',
    earn: ['Venture and Venture X: 2 miles a dollar on everything.', 'Venture X: 10 miles a dollar on hotels and rental cars, 5 on flights, booked through Capital One Travel.'],
    transfers: [
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'Turkish Airlines Miles&Smiles', ratio: '1:1' },
      { to: 'Singapore KrisFlyer', ratio: '1:1' },
      { to: 'Qatar Airways Privilege Club', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'Cathay Pacific Asia Miles', ratio: '1:1' },
      { to: 'avianca LifeMiles', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'Finnair Plus', ratio: '1:1' },
      { to: 'TAP Miles&Go', ratio: '1:1' },
      { to: 'Aeroméxico Rewards', ratio: '1:1' },
      { to: 'Virgin Red', ratio: '1:1' },
      { to: 'Emirates Skywards', ratio: '2:1.5' },
      { to: 'JAL Mileage Bank', ratio: '2:1.5' },
      { to: 'EVA Air Infinity MileageLands', ratio: '2:1.5' },
      { to: 'Copa ConnectMiles', ratio: '2:1.5' },
      { to: 'jetblue', ratio: '5:3' },
      { to: 'accor', ratio: '2:1' },
      { to: 'Wyndham Rewards', ratio: '1:1' },
      { to: 'Choice Privileges', ratio: '1:1' },
      { to: 'I Prefer Hotel Rewards', ratio: '1:2' },
    ],
    uses: ['Turkish Miles&Smiles for Star Alliance flights, including United within the US.', 'Or wipe travel purchases off your statement at 1 cent a mile.'],
    goodToKnow: ['Miles don’t expire while your account is open.'],
    site: 'https://www.capitalone.com/learn-grow/money-management/transfer-miles/',
    checked: CHECKED,
  },
  {
    id: 'citi-ty',
    kind: 'card',
    name: 'ThankYou Points',
    by: 'Citi',
    unit: 'points',
    cards: ['citi-strata-elite', 'citi-strata-premier', 'citi-double-cash'],
    summary: 'Citi’s points, from the Strata Premier and Strata Elite cards (full 1:1 transfers) and no-fee cards (lower rates). The only bank points that move to American AAdvantage.',
    earn: ['Strata Elite and Strata Premier earn extra on travel booked through Citi Travel, dining and more.', 'No-fee ThankYou cards earn points too, but transfer at 10:7 and not to American.'],
    transfers: [
      { to: 'american', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'Turkish Airlines Miles&Smiles', ratio: '1:1' },
      { to: 'Singapore KrisFlyer', ratio: '1:1' },
      { to: 'Qatar Airways Privilege Club', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'Cathay Pacific Asia Miles', ratio: '1:1' },
      { to: 'JAL Mileage Bank', ratio: '1:1' },
      { to: 'avianca LifeMiles', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'EVA Air Infinity MileageLands', ratio: '1:1' },
      { to: 'Thai Royal Orchid Plus', ratio: '1:1' },
      { to: 'Copa ConnectMiles', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'Emirates Skywards', ratio: '5:4' },
      { to: 'accor', ratio: 'varies' },
      { to: 'Wyndham Rewards', ratio: 'varies' },
      { to: 'Choice Privileges', ratio: 'varies' },
    ],
    transfersNote: 'Rates shown are from Strata Premier and Strata Elite. Hotel rates are lower; check Citi before moving points.',
    uses: ['American AAdvantage, for oneworld partner awards on a fixed chart.', 'Turkish Miles&Smiles and Flying Blue for Star Alliance and SkyTeam flights.'],
    goodToKnow: ['Point sharing between Citi cardmembers ended in May 2026.'],
    site: 'https://www.thankyou.com',
    checked: CHECKED,
  },
  {
    id: 'bilt-points',
    kind: 'card',
    name: 'Bilt Rewards',
    by: 'Bilt',
    unit: 'points',
    cards: ['bilt'],
    summary: 'Points from paying rent or a mortgage, and everyday spend, with the Bilt cards. They move 1:1 to more US-favourite airlines and hotels than any other program, including Atmos, United, Hyatt and Hilton.',
    earn: [
      'Three Bilt cards since 2026: Blue (no fee), Obsidian ($95) and Palladium ($495). Housing payments earn with no yearly cap.',
      'How much rent or mortgage earns depends on how much else you spend on the card, up to 1.25 points a dollar, or you can earn Bilt Cash instead.',
      'Rent Day, on the 1st of each month, brings transfer bonuses.',
    ],
    tiers: [
      { name: 'Blue', needs: 'Join for free', perks: 'Transfers to partners, rent reporting to credit bureaus.' },
      { name: 'Silver', needs: '50,000 points or $10,000', perks: 'Bigger Rent Day transfer bonuses.' },
      { name: 'Gold', needs: '125,000 points or $25,000', perks: 'Priority for Rent Day experiences, BLADE lounge access.' },
      { name: 'Platinum', needs: '200,000 points or $50,000', perks: 'Flying Blue Gold for a year when you transfer 10,000 points.' },
    ],
    tiersNote: 'Spend counts outside rent and mortgage.',
    transfers: [
      { to: 'alaska', ratio: '1:1' },
      { to: 'united', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'hyatt', ratio: '1:1' },
      { to: 'hilton', ratio: '1:1' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'ihg', ratio: '1:1' },
      { to: 'accor', ratio: '3:2' },
      { to: 'southwest', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'Turkish Airlines Miles&Smiles', ratio: '1:1' },
      { to: 'Miles & More', ratio: '1:1' },
      { to: 'Emirates Skywards', ratio: '1:1' },
      { to: 'Qatar Airways Privilege Club', ratio: '1:1' },
      { to: 'JAL Mileage Bank', ratio: '1:1' },
      { to: 'Cathay Pacific Asia Miles', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'Iberia Club', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'avianca LifeMiles', ratio: '1:1' },
      { to: 'TAP Miles&Go', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'Wyndham Rewards', ratio: '1:1' },
      { to: 'I Prefer Hotel Rewards', ratio: '1:2' },
    ],
    uses: ['World of Hyatt and Atmos Rewards at 1:1, which few other banks offer.', 'Rent Day transfer bonuses, often to an airline partner.'],
    goodToKnow: ['Bilt Cash, earned alongside points, expires 12 months after you earn it.'],
    site: 'https://www.bilt.com',
    checked: CHECKED,
  },
];

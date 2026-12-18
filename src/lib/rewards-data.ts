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
      'Flights on Alaska and Hawaiian earn points by distance flown for current members. Saver and basic fares earn no points or status points.',
      'From flights on January 1, 2027, you choose to earn by distance, by price paid or by flights taken, and can switch once a year. New members who join from 2027 start on price paid.',
      'Partner flights booked on the partner’s own site earn 25% to 50% of the distance in economy, 100% in premium economy, 125% in business and 150% in first.',
      'The Atmos Rewards cards from Bank of America earn points, and 1 status point per $2 or $3 spent depending on the card. Bilt points transfer in 1:1.',
    ],
    tiers: [
      { name: 'Silver', needs: '20,000 status points', perks: '1 free checked bag for you and companions, upgrades at check-in. oneworld Ruby.' },
      { name: 'Gold', needs: '40,000 status points', perks: '2 free bags, business class lounges on international oneworld trips. oneworld Sapphire.' },
      { name: 'Platinum', needs: '80,000 status points', perks: '3 free bags, first and business class lounges on international trips. oneworld Emerald.' },
      { name: 'Titanium', needs: '135,000 status points', perks: '3 free bags, upgrades to first and business on flights worldwide, Seattle check-in area. oneworld Emerald.' },
    ],
    tiersNote: 'Status lasts the rest of the year you earn it, all of the next year and the January after. Award flights (by distance), Lyft (1,000 status points per 3,000 points) and the Atmos cards add status points too. Since November 2, 2026, Platinum and Titanium members can bring a child and a companion into Premium Class free when space allows.',
    uses: [
      'Award flights on Alaska, Hawaiian and their partners, including oneworld airlines like Qatar Airways, JAL, Cathay Pacific and British Airways.',
      'Business class on partners to Asia and the Middle East is the classic good use.',
      'The Atmos Rewards Summit card’s yearly 25,000-point Global Companion Award works on Alaska and its international partners, in any cabin.',
    ],
    goodToKnow: ['Hawaiian joined oneworld in April 2026, so Atmos members earn and spend on both airlines and across the alliance.'],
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
    cards: ['citi-aadvantage-executive', 'citi-aadvantage-platinum'],
    summary:
      'American Airlines’ program. Status is earned with Loyalty Points, which come from flying and also from AAdvantage cards and partners, so you can reach status without flying much.',
    earn: [
      'Flights earn miles by what you pay before taxes: 7 a dollar with Gold up to 11 with Executive Platinum. From May 4, 2027 (tickets bought from February 16), members earn 3 a dollar and the new Silverbird tier 6.',
      'Every mile you earn from flights, AAdvantage cards and partners (hotels, shopping, dining) also counts as a Loyalty Point toward status.',
      'Citi ThankYou points transfer in 1:1 from the Strata Premier and Strata Elite cards.',
    ],
    tiers: [
      { name: 'Gold', needs: '40,000 Loyalty Points', perks: '1 free checked bag, free upgrades in North America from 24 hours out. oneworld Ruby.' },
      { name: 'Platinum', needs: '75,000 Loyalty Points', perks: '2 free bags, upgrades from 48 hours out, business class lounges on international oneworld trips. oneworld Sapphire.' },
      { name: 'Platinum Pro', needs: '125,000 Loyalty Points', perks: '3 free bags, upgrades from 72 hours out, first class lounges on international trips. oneworld Emerald.' },
      { name: 'Executive Platinum', needs: '200,000 Loyalty Points', perks: '3 free bags, upgrades from 100 hours out, boarding group 1. oneworld Emerald.' },
    ],
    tiersNote: 'Loyalty Points count from March 1 to the end of February, and status lasts the rest of that year and the full year after (through March 31). From March 1, 2027 Platinum needs 80,000, Platinum Pro 140,000 and Executive Platinum 225,000; Gold stays 40,000. A new Silverbird tier (10,000 Loyalty Points, and automatic for main AAdvantage cardholders) starts May 4, 2027, with group 5 boarding and 25% off Preferred Seats. Loyalty Point Rewards add perks at 15,000 (20,000 from 2027), 60,000, 100,000, 175,000 and 250,000 and up.',
    uses: [
      'Award flights on American are priced by demand, with web specials for fewer miles.',
      'Partner awards on oneworld airlines like JAL, Qatar Airways and Cathay Pacific use a fixed chart, so business class to Asia or the Middle East is the good-value use.',
    ],
    goodToKnow: ['Miles expire after 24 months with no activity; earning or using any miles resets the clock, earning with an AAdvantage card counts, and members under 21 are exempt.', 'Award flights can be changed for free and cancelled for the miles back before departure.'],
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
    cards: ['united-club-infinite', 'united-quest', 'united-explorer'],
    summary: 'United’s program. Miles never expire, awards cover the whole Star Alliance, and since 2026 United cardholders earn more miles, see more saver seats and get at least 10% off United awards.',
    earn: [
      'Flights earn miles by what you pay before taxes: 5 a dollar with Premier Silver, 6 Gold, 7 Platinum and 9 with 1K, plus 3 more with a United card. Since April 2, 2026, members without a card earn fewer, and need a card to earn on Basic Economy.',
      'Chase’s United cards earn miles, and Chase Ultimate Rewards and Bilt points transfer in 1:1.',
      'Premier status comes from Premier Qualifying Points (PQP, from what you pay) and Premier Qualifying Flights (PQF).',
    ],
    tiers: [
      { name: 'Premier Silver', needs: '5,000 PQP and 15 flights, or 6,000 PQP', perks: '1 free checked bag, Economy Plus at check-in, upgrades on the day of departure.' },
      { name: 'Premier Gold', needs: '10,000 PQP and 30 flights, or 12,000 PQP', perks: '2 free bags, Economy Plus at booking, upgrades from 48 hours out. Star Alliance Gold, with its lounges.' },
      { name: 'Premier Platinum', needs: '15,000 PQP and 45 flights, or 18,000 PQP', perks: '3 free bags, upgrades from 72 hours out, 40 PlusPoints for upgrades.' },
      { name: 'Premier 1K', needs: '22,000 PQP and 60 flights, or 28,000 PQP', perks: '3 free bags, upgrades from 96 hours out, 280 more PlusPoints plus 20 per 3,000 PQP above 1K.' },
    ],
    tiersNote: 'These are the 2026 rules. For 2027 status is by PQP only (6,000, 12,000, 18,000 and 32,000), with at least four flights on United or United Express. United cards earn up to 1 PQP per $15 spent.',
    uses: [
      'Award flights on United and Star Alliance partners like ANA, Lufthansa, Swiss and Singapore Airlines, with no fuel surcharges.',
      'Partner saver awards are steadier in price, while United’s own flights move with demand.',
    ],
    goodToKnow: ['Miles don’t expire, and award tickets have no change fees.', 'About a third of flights with saver awards have seats only cardholders and Premier members can book. Polaris saver seats start at 80,000 miles before the card discount.'],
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
    cards: ['delta-reserve', 'delta-platinum', 'delta-gold'],
    summary: 'Delta’s program. Miles never expire and awards are priced by the fare, so there’s no chart. Medallion status is earned on dollars spent (MQDs).',
    earn: [
      'Flights earn miles by what you pay before taxes: 7 a dollar with Silver Medallion, 8 Gold, 9 Platinum and 11 Diamond. Main Basic fares earn no miles.',
      'Delta’s American Express cards earn miles and MQDs: Platinum cards 1 MQD per $20 spent and Reserve cards 1 per $10, plus a $2,500 MQD Headstart each year.',
      'Amex Membership Rewards points transfer in 1:1. Award tickets (not Main Basic) earn 1 MQD per 100 miles used, and Delta Vacations 1 MQD per dollar.',
    ],
    tiers: [
      { name: 'Silver Medallion', needs: '$5,000 MQDs', perks: 'Free checked bags, upgrades from 24 hours out, priority check-in and boarding. SkyTeam Elite.' },
      { name: 'Gold Medallion', needs: '$10,000 MQDs', perks: 'Upgrades from 72 hours out, priority security lanes, lounges on international SkyTeam trips. SkyTeam Elite Plus.' },
      { name: 'Platinum Medallion', needs: '$15,000 MQDs', perks: 'First class upgrades from 120 hours out and 1 Choice Benefit a year. SkyTeam Elite Plus.' },
      { name: 'Diamond Medallion', needs: '$28,000 MQDs', perks: '3 Choice Benefits a year, such as a Sky Club membership. SkyTeam Elite Plus.' },
    ],
    tiersNote: 'MQDs count from January 1 to December 31 and reset each year; status earned in 2026 lasts until January 31, 2028. Delta kept the same thresholds for 2027. Main Basic fares earn no MQDs. Flying 1 million miles with Delta brings status every year.',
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
      'Flights on Air France and KLM earn Miles per euro spent: 4 as an Explorer, 6 Silver, 7 Gold, 8 Platinum and 9 Ultimate (up to 8 on SkyTeam and other partners).',
      'Status comes from XP, earned per flight by distance and cabin: from 2 XP on a domestic economy flight to 60 in first class on flights over 5,000 miles.',
    ],
    tiers: [
      { name: 'Silver', needs: '100 XP', perks: 'An extra checked bag, Miles that never expire. SkyTeam Elite.' },
      { name: 'Gold', needs: '180 XP as Silver', perks: 'SkyTeam lounges with a guest. SkyTeam Elite Plus.' },
      { name: 'Platinum', needs: '300 XP as Gold', perks: 'Lounges with a guest and your children, two extra bags, a 50,000-Mile overdraft on awards. SkyTeam Elite Plus.' },
      { name: 'Ultimate', needs: '900 UXP as Platinum', perks: 'Air France and KLM lounges with up to 8 guests, four one-cabin upgrade vouchers a year, a 100,000-Mile overdraft.' },
    ],
    tiersNote: 'Each status lasts 12 months; earn the same XP again in that time to keep it, and anything above carries over. Fall short and you drop one level. UXP come only from flights sold and run by Air France and KLM, and sustainable fuel contributions.',
    uses: [
      'Promo Rewards: monthly award sales with Miles off selected routes, often between the US and Europe.',
      'Award prices move with demand, so flexible dates help. Off-peak business class to Europe is the classic good use.',
    ],
    goodToKnow: ['Explorer members’ Miles expire after 2 years without qualifying activity; from Silver up they don’t expire.', 'Amex, Chase, Capital One, Citi and Bilt all transfer in 1:1.'],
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
      'Status comes from Status Qualifying Credits (SQC): 4 per dollar on Air Canada Flex fares and up, 2 on Standard, plus capped amounts from partners and Aeroplan card spend.',
    ],
    tiers: [
      { name: '25K', needs: '25,000 SQC', perks: 'Priority check-in and boarding on Air Canada, an extra bag, 5 eUpgrade credits. Star Alliance Silver.' },
      { name: '35K', needs: '35,000 SQC', perks: 'Priority security, 3 checked bags, 10 eUpgrade credits. Star Alliance Silver.' },
      { name: '50K', needs: '50,000 SQC', perks: 'Maple Leaf Lounges, priority on Star Alliance partners too, 15 eUpgrade credits. Star Alliance Gold.' },
      { name: '75K', needs: '75,000 SQC', perks: '20 eUpgrade credits and preferred seats at booking. Star Alliance Gold.' },
      { name: 'Super Elite', needs: '125,000 SQC', perks: '30 eUpgrade credits, free changes and cancellations on Aeroplan awards, a concierge service. Star Alliance Gold.' },
    ],
    tiersNote: 'SQC count from January 1 to December 31. The US Chase Aeroplan card gives automatic 25K status with no spending needed.',
    uses: [
      'Business class to Europe on Star Alliance partners like Lufthansa, Swiss, Austrian and TAP, priced by distance rather than demand.',
      'Add a stopover of up to 45 days (outside Canada and the US) on a one-way award for some extra points: two cities on one ticket.',
      'Air Canada’s own flights are priced by demand, so compare them with the partner flights on the same day.',
    ],
    goodToKnow: [
      'Family Sharing pools points with your family for free.',
      'Points can expire after 18 months with no activity, though expiry is paused for now; any earning or spending resets the clock.',
      'Partner awards carry a CA$39 booking fee per ticket.',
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
      'British Airways’ program, formerly the Executive Club. Its currency, Avios, is shared with Iberia, Aer Lingus, Qatar Airways and Finnair, and moves between them, so one balance opens many doors.',
    earn: [
      'Since April 2025, BA flights earn Avios and Tier Points by what you pay: the fare plus carrier charges, with extra for higher cabins and fares.',
      'Amex Membership Rewards, Chase Ultimate Rewards, Capital One and Bilt points transfer in 1:1.',
      'Avios earned with Iberia, Aer Lingus, Qatar or Finnair can be moved into your BA account, and back.',
    ],
    tiers: [
      { name: 'Bronze', needs: '3,500 Tier Points or 25 flights', perks: 'Priority check-in and boarding, free seat choice 7 days before departure. oneworld Ruby.' },
      { name: 'Silver', needs: '7,500 Tier Points or 50 flights', perks: 'Lounges on BA and partner flights, free seat choice at booking, extra bag allowance. oneworld Sapphire.' },
      { name: 'Gold', needs: '20,000 Tier Points', perks: 'Lounges, first class check-in, extra economy award seats and no fees on priority reward bookings. oneworld Emerald.' },
    ],
    tiersNote: 'Tier Points count from April 1 to March 31 on flights with a BA code. From April 1, 2027, Silver rises to 8,000 Tier Points and Gold to 21,000, and bonus Avios come at 5,750, 12,000 and 17,000 Tier Points (2,500, 4,000 and 5,000 Avios).',
    uses: [
      'Short nonstop flights on BA and oneworld partners like American and Alaska, where awards are priced by distance.',
      'Business class across the Atlantic on Aer Lingus or Iberia, booked with Avios moved over, usually with far lower fees than on BA.',
      'Qatar Airways Qsuites, booked through Qatar Privilege Club with Avios moved from BA.',
    ],
    goodToKnow: [
      'Avios expire after 36 months with no activity; any earning or spending resets the clock.',
      'Long-haul awards on BA itself carry high fees and surcharges, so check the partners first.',
    ],
    site: 'https://britishairways.com/content/the-british-airways-club/about-tier-points',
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
      'Amex Membership Rewards, Chase Ultimate Rewards, Citi ThankYou and Bilt points transfer in 1:1, and Capital One through Virgin Red.',
      'Tier Points come per flight by fare: from 25 on the cheapest economy fares to 200 on full Upper Class fares.',
    ],
    tiers: [
      { name: 'Silver', needs: '400 Tier Points', perks: 'An extra checked bag, free economy seats 7 days out, priority check-in and boarding, 30% bonus points. SkyTeam Elite.' },
      { name: 'Gold', needs: '1,000 Tier Points', perks: 'Clubhouse and SkyTeam lounges with a guest, an extra checked and cabin bag, free award changes, 60% bonus points. SkyTeam Elite Plus.' },
    ],
    tiersNote: 'Status lasts about 12 months from the month you reach it. Miss requalifying and you drop one tier. Gold members get two reward vouchers at 2,000 Tier Points in a year.',
    uses: [
      'Upper Class on Virgin’s own flights, priced by demand, so flexible dates help.',
      'Delta and Air France-KLM flights, booked with Virgin Points moved from your bank.',
    ],
    goodToKnow: ['Household accounts let up to 10 people at the same address pool points for free.', 'Virgin’s own flights carry fuel surcharges on awards, so check the cash part before you transfer.'],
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
    cards: ['southwest-priority', 'southwest-premier', 'southwest-plus'],
    summary:
      'Southwest’s program. Points never expire while your account is open, and from 2027 status comes in three tiers, Silver, Gold and Platinum. The Companion Pass, which lets someone fly with you for just the taxes, is the big prize, and from 2027 it comes with Platinum or a Milestone Reward.',
    earn: [
      'From 2027, flights earn points by what you pay and the fare: 2 a dollar on Basic, 6 on Choice, 8 on Choice Preferred and 10 on Choice Extra.',
      'Chase’s Southwest cards earn points and 1 tier qualifying point (TQP) per dollar spent. Chase Ultimate Rewards and Bilt points transfer in 1:1.',
      'Status comes from qualifying one-way flights or TQPs in a calendar year.',
    ],
    tiers: [
      { name: 'Silver', needs: '25 flights or 35,000 TQPs', perks: 'Group 1 boarding, 1 free checked bag, Standard or Preferred seats at booking.' },
      { name: 'Gold', needs: '50 flights or 65,000 TQPs', perks: 'Boarding before group 15, 2 free bags, Extra Legroom seats, up to two premium drinks on some flights.' },
      { name: 'Platinum', needs: '100 flights or 140,000 TQPs', perks: 'An unlimited Companion Pass, 3 free bags, Extra Legroom seats.' },
    ],
    tiersNote:
      'The 2027 tiers, replacing A-List and A-List Preferred from January 1, 2027. Milestone Rewards each year: 2,000 points or two Preferred Seat certificates at 15 flights or 20,000 TQPs, and three Companion Pass trips at 75 flights or 95,000 TQPs.',
    uses: [
      'The Companion Pass: one person flies with you for taxes only, on cash or award flights.',
      'Points prices are set by Southwest and vary by flight and destination, so check a few dates.',
    ],
    goodToKnow: [
      'Points don’t expire while your account is open.',
      'From 2027, Companion Pass qualifying points end: card welcome bonuses, referrals, anniversary points, spend bonuses and hotel or car partner points no longer count toward it.',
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
      'JetBlue’s program. Points never expire, families can pool points, and Mosaic status comes from tiles, earned by what you spend with JetBlue.',
    earn: [
      'Flights earn 3 points a dollar, plus 3 when you book on JetBlue’s site or app; Mosaic adds 3 to 5 more (11 in all at Mosaic 4). Blue Basic earns 1 a dollar.',
      'Tiles for status: 1 per $100 with JetBlue (flights, vacations, fees and add-ons), 1 per $1,000 on a JetBlue card, and 25 a year with the Premier card. Children 12 and under can add Family Tiles to a parent.',
      'Chase, Citi and Bilt points transfer in 1:1; Amex at 5:4 and Capital One at 5:3.',
    ],
    tiers: [
      { name: 'Mosaic 1', needs: '50 tiles', perks: 'First checked bag free for you and up to 7 others, priority security and boarding, free same-day changes.' },
      { name: 'Mosaic 2', needs: '100 tiles', perks: 'EvenMore Space seats at booking and a second free bag.' },
      { name: 'Mosaic 3', needs: '150 tiles', perks: 'Four Mint upgrade certificates, a priority phone line, 10 points a dollar.' },
      { name: 'Mosaic 4', needs: '250 tiles', perks: 'Four more Mint upgrade certificates, lounge access, 11 points a dollar, Mosaic 1 to gift.' },
    ],
    tiersNote: 'Status lasts the rest of the year you earn it, all of the next year and the January after. Members without status pick a perk at 10, 20, 30 and 40 tiles. From February 1, 2027 the Mint certificates become Premium Upgrade Certificates (Mint or BlueFirst), and Mosaic members get free space-available upgrades to BlueFirst.',
    uses: ['Mint, JetBlue’s business class, across the US and to Europe, when the cash fare is low.', 'Pool points with family to book a trip together.'],
    goodToKnow: ['Points never expire.'],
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
    cards: ['marriott-brilliant', 'marriott-bevy', 'marriott-boundless'],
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
    cards: ['hilton-aspire', 'hilton-surpass', 'hilton-business', 'hilton-honors'],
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
      'Chase’s Hyatt cards earn points and nights toward status. Chase Ultimate Rewards (1:1 from Sapphire Reserve, 4:3 from Sapphire Preferred and Ink Business Preferred) and Bilt points (1:1, then 4:3 from January 1, 2027) transfer in.',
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
      'Status Points (25 per €10 spent) count toward status separately. Bilt (3:2), Capital One (2:1) and Citi (2:1) points transfer in.',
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

  // ── Partner airline programs (no US hub, but every bank points program reaches some of them) ──
  {
    id: 'emirates',
    kind: 'airline',
    name: 'Skywards',
    by: 'Emirates',
    unit: 'miles',
    airlines: ['EK'],
    summary:
      'Emirates’ program. It’s the main way to fly Emirates first and business class on miles, and every big US bank except Chase transfers in. Awards on Emirates’ own flights add hefty carrier charges, so check the cash part before you move points.',
    earn: [
      'Flights on Emirates and its partner airlines earn miles.',
      'Bilt points transfer in 1:1; Amex and Citi at 5:4 (1,000 points become 800 miles) and Capital One at 4:3.',
    ],
    uses: [
      'Emirates business class to Dubai: Los Angeles to Dubai is 109,000 miles one way on a Business Saver award (prices since May 20, 2026).',
      'Emirates first class, which Business Flex Plus awards can be upgraded to after booking.',
      'Upgrading a paid Emirates ticket with miles: Los Angeles to Dubai from an Economy Flex Plus fare to business costs 94,000 miles.',
    ],
    goodToKnow: [
      'Miles expire three years after you earn them.',
      'Business and first class awards went up about 15% on May 20, 2026; economy awards stayed the same.',
      'Awards on Emirates’ own flights carry carrier charges on top of the miles, so check the cash part before you move points.',
      'Emirates isn’t in an alliance, so partners are one by one.',
    ],
    site: 'https://www.emirates.com/skywards',
    checked: CHECKED,
  },
  {
    id: 'qatar',
    kind: 'airline',
    name: 'Privilege Club',
    by: 'Qatar Airways',
    unit: 'Avios',
    airlines: ['QR'],
    summary:
      'Qatar Airways’ program. It uses Avios, the same currency as British Airways, Iberia and Aer Lingus, and you can move Avios between them 1:1. It’s the best way to book Qatar’s Qsuites business class.',
    earn: [
      'Flights on Qatar and oneworld partners earn Avios.',
      'Amex, Capital One, Citi and Bilt points transfer in 1:1, and Avios move over from British Airways, Iberia, Aer Lingus and Finnair at the same value.',
    ],
    uses: [
      'Qsuites business class from the US to Doha: 70,000 Avios one way off-peak, 94,500 at peak.',
      'oneworld partner flights, including American, Cathay Pacific and Qantas.',
    ],
    goodToKnow: ['Avios move between Qatar, British Airways, Iberia, Aer Lingus, Finnair and Vueling at the same value, so pick whichever books the seat cheapest.', 'Taxes and carrier charges come on top of the Avios, so check the cash part before you transfer.'],
    site: 'https://www.qatarairways.com/privilegeclub',
    checked: CHECKED,
  },
  {
    id: 'singapore',
    kind: 'airline',
    name: 'KrisFlyer',
    by: 'Singapore Airlines',
    unit: 'miles',
    airlines: ['SQ'],
    summary:
      'Singapore Airlines’ program. Singapore rarely releases its best seats to partners, so KrisFlyer is the main way to book its Suites and business class on miles. Amex, Chase, Capital One and Citi all transfer in 1:1.',
    earn: [
      'Flights on Singapore and Star Alliance partners earn miles; Scoot-only trips earn about 1 mile per Singapore dollar of fare.',
      'Amex, Chase, Capital One and Citi points transfer in 1:1.',
    ],
    uses: [
      'Singapore Suites and business class, including the long nonstops from the US.',
      'Star Alliance partner awards, on a published chart.',
      'KrisFlyer Spontaneous Escapes: discounted awards on set routes.',
    ],
    goodToKnow: ['Miles expire three years after you earn them, whatever you do.', 'Saver awards cost $75 to cancel and $25 to change the date; Advantage awards $50 to cancel, with free date changes.'],
    site: 'https://www.singaporeair.com/krisflyer',
    checked: CHECKED,
  },
  {
    id: 'cathay',
    kind: 'airline',
    name: 'Asia Miles',
    by: 'Cathay Pacific',
    unit: 'miles',
    airlines: ['CX'],
    summary:
      'Cathay Pacific’s program, priced by distance. It books Cathay and oneworld partners, and four of the five big US bank programs transfer in (not Chase).',
    earn: [
      'Flights on Cathay and oneworld partners earn miles; status comes from Status Points.',
      'Capital One, Citi and Bilt points transfer in 1:1; Amex at 5:4.',
    ],
    uses: [
      'Cathay business and first class to Hong Kong and on across Asia.',
      'oneworld partner flights like JAL, Qatar and American, priced by distance.',
    ],
    goodToKnow: ['Miles stay alive with any earning or spending every 18 months.', 'Prices change by distance band, so a short connection can tip a trip into a dearer band.', 'From 5 January 2027, some partner awards cost 8–20% more (Cathay’s own flights don’t change), and Companion awards end. Tickets issued by 4 January keep today’s price. [Read more](/news/cathay-partner-awards-2027).'],
    site: 'https://www.cathaypacific.com/asiamiles',
    checked: CHECKED,
  },
  {
    id: 'lifemiles',
    kind: 'airline',
    name: 'LifeMiles',
    by: 'Avianca',
    unit: 'miles',
    airlines: ['AV'],
    summary:
      'Avianca’s program, and a favourite way into Star Alliance: it doesn’t pass fuel surcharges on to members, and Amex, Capital One, Citi and Bilt points all transfer in 1:1.',
    earn: [
      'Flights on Avianca and Star Alliance partners earn miles.',
      'Amex, Capital One, Citi and Bilt points transfer in 1:1.',
    ],
    uses: [
      'Star Alliance business class (Lufthansa, Swiss, ANA, Turkish and more) without fuel surcharges.',
      'Cheap economy hops in Latin America.',
    ],
    goodToKnow: ['Miles expire after 12 months with no earning; any earning resets the clock.', 'If a partner seat doesn’t show on LifeMiles’ site, check it in another Star Alliance program before you transfer.'],
    site: 'https://www.lifemiles.com',
    checked: CHECKED,
  },
  {
    id: 'turkish',
    kind: 'airline',
    name: 'Miles&Smiles',
    by: 'Turkish Airlines',
    unit: 'miles',
    airlines: ['TK'],
    summary:
      'Turkish Airlines’ program. Its partner chart is known for flat prices: a United flight anywhere within the US (not Hawaii) costs the same whatever the distance, even with a connection. Capital One, Citi and Bilt points transfer in 1:1.',
    earn: [
      'Flights on Turkish and Star Alliance partners earn miles.',
      'Capital One, Citi and Bilt points transfer in 1:1.',
    ],
    uses: [
      'United flights within the US: 15,000 miles in economy or 22,500 in business, one way.',
      'US mainland to Hawaii on United: 25,000 economy or 40,000 business, each way since December 2025 (it was 10,000 and 15,000).',
      'Turkish business class through Istanbul to Europe, Africa and Asia.',
    ],
    goodToKnow: ['Partner seats that Turkish’s site doesn’t show can be booked by phone: find the saver seat on the partner’s site (such as united.com), call Turkish to confirm, then transfer.', 'Turkish cut the value of these partner awards in February 2024 and December 2025, so check the price before you move points.'],
    site: 'https://www.turkishairlines.com/en-us/miles-and-smiles/',
    checked: CHECKED,
  },
  {
    id: 'ana',
    kind: 'airline',
    name: 'Mileage Club',
    by: 'ANA',
    unit: 'miles',
    airlines: ['NH'],
    summary:
      'All Nippon Airways’ program. Awards on ANA are priced by zone and season, and since June 2025 can be one way as well as round trip. Amex is the only big US bank program that transfers in.',
    earn: [
      'Flights on ANA and Star Alliance partners earn miles.',
      'Amex Membership Rewards transfer in 1:1; Marriott points at 3:1.',
    ],
    uses: [
      'ANA business class between Japan and North America: 100,000 miles round trip in low season, 105,000 regular and 165,000 high (half that one way).',
      'Round trips from outside Japan allow one stopover, and open jaws within the same country (the US and Canada count as one).',
    ],
    goodToKnow: ['One-way awards on ANA allow no stopover and one connection in Japan.', 'ANA’s own flights add fuel surcharges to awards.', 'Miles expire three years after you earn them.', 'Cancelling an award costs 3,000 yen or 3,000 miles.'],
    site: 'https://www.ana.co.jp/en/us/amc/',
    checked: CHECKED,
  },
  {
    id: 'iberia',
    kind: 'airline',
    name: 'Iberia Club',
    by: 'Iberia',
    unit: 'Avios',
    airlines: ['IB'],
    summary:
      'Iberia’s program, using Avios like British Airways and Qatar. Its own off-peak business class prices to Madrid are among the lowest across the Atlantic, with lower taxes than British Airways.',
    earn: [
      'Flights on Iberia and oneworld partners earn Avios.',
      'Chase and Bilt points transfer in 1:1 and Amex at 5:4, and Avios move over from British Airways and Qatar.',
    ],
    uses: [
      'Business class from the US East Coast to Madrid off-peak, from about 40,500 Avios each way (Boston, for example; Chicago is 50,500).',
      'Short flights within Spain and Europe on Iberia and Vueling.',
    ],
    goodToKnow: ['Avios move between Iberia, British Airways, Aer Lingus, Qatar, Finnair and Vueling at the same value.', 'Off-peak dates price lower, so be flexible: peak business class to Madrid from the East Coast is about 59,000.'],
    site: 'https://www.iberia.com/us/iberiaplus/',
    checked: CHECKED,
  },
  // ── Partner hotel programs ──
  {
    id: 'wyndham',
    kind: 'hotel',
    name: 'Wyndham Rewards',
    by: 'Wyndham Hotels & Resorts',
    unit: 'points',
    summary:
      'Wyndham’s program covers budget and mid-range brands like Wyndham, Ramada, La Quinta, Days Inn and Super 8. Status comes quickly: Gold after 5 nights.',
    earn: [
      '10 points a dollar, or 1,000 points a stay if that’s more (5 a dollar at WaterWalk), plus 10% to 20% with status.',
      'Chase, Capital One and Bilt points transfer in 1:1; Citi too, 1:1 from Strata Premier and Strata Elite.',
    ],
    tiers: [
      { name: 'Gold', needs: '5 nights', perks: '10% bonus points, late checkout when available.' },
      { name: 'Platinum', needs: '15 nights', perks: '15% bonus points, early check-in when available, a Caesars Rewards status match.' },
      { name: 'Diamond', needs: '40 nights', perks: '20% bonus points, suite upgrades when available, a welcome amenity, Gold status to gift.' },
    ],
    tiersNote: 'Nights count from January to December and must be paid stays. Wyndham’s Earner and Earner Business cards also give status (Gold and Diamond).',
    uses: ['Free nights from 5,000 points a bedroom a night, which goes furthest where cash rates are high.', 'Points + Cash nights from 500 points plus cash.', 'Road trips with lots of Wyndham brands along the way.'],
    goodToKnow: ['Most of its hotels are franchised and simple; check reviews before you book.'],
    site: 'https://www.wyndhamhotels.com/wyndham-rewards',
    checked: CHECKED,
  },
  {
    id: 'choice',
    kind: 'hotel',
    name: 'Choice Privileges',
    by: 'Choice Hotels',
    unit: 'points',
    summary:
      'Choice Hotels’ program: Comfort Inn, Quality, Cambria, Radisson in the US and more. It’s a useful home for Amex and Capital One points in places where Choice has good hotels, including parts of Japan and Scandinavia.',
    earn: [
      'Up to 10 points a dollar on room charges, plus 10% to 50% with status, and 1,000 bonus points after your 2nd and 3rd stays each year.',
      'Amex and Capital One points transfer in 1:1; Citi at 1:1.5 from Strata Premier and Strata Elite.',
    ],
    tiers: [
      { name: 'Gold', needs: '5 nights', perks: '10% bonus points, early check-in and 2 p.m. checkout when available, room upgrades at some hotels, points don’t expire while you’re Elite.' },
      { name: 'Platinum', needs: '15 nights', perks: '25% bonus points, plus Gold’s perks.' },
      { name: 'Diamond', needs: '35 nights', perks: '50% bonus points, plus breakfast at some Radisson-brand hotels in the Americas.' },
      { name: 'Titanium', needs: '55 nights', perks: '50% bonus points and a yearly coupon for 50% off a reward stay of up to 7 nights.' },
    ],
    tiersNote: 'New for 2026: every tier needs 5 fewer nights, Titanium was added on top, and Choice Privileges Mastercard spending counts toward status.',
    uses: ['Free nights at mid-range hotels where cash rates are high.', 'Radisson hotels in the US, which joined Choice.'],
    goodToKnow: ['Award prices vary by hotel and date; compare with the cash price before you transfer.'],
    site: 'https://www.choicehotels.com/choice-privileges',
    checked: CHECKED,
  },
  // ── Card points ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'amex-mr',
    kind: 'card',
    name: 'Membership Rewards',
    by: 'American Express',
    unit: 'points',
    cards: ['amex-platinum', 'amex-gold', 'amex-business-platinum', 'amex-business-gold', 'amex-blue-business-plus'],
    summary: 'American Express’s points, from the Platinum, Gold and Green cards. Lots of airline partners, and the only bank points that move to Delta.',
    earn: ['Gold Card: 4 points a dollar at restaurants and US supermarkets (up to yearly caps).', 'Platinum Card: 5 points a dollar on flights booked with airlines or through Amex Travel.'],
    transfers: [
      { to: 'delta', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'ana', ratio: '1:1' },
      { to: 'singapore', ratio: '1:1' },
      { to: 'qatar', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'lifemiles', ratio: '1:1' },
      { to: 'iberia', ratio: '5:4' },
      { to: 'cathay', ratio: '5:4' },
      { to: 'emirates', ratio: '5:4' },
      { to: 'jetblue', ratio: '5:4' },
      { to: 'Aeroméxico Rewards', ratio: '5:8' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'hilton', ratio: '1:2' },
      { to: 'choice', ratio: '1:1' },
    ],
    transfersNote: 'Amex lists 19 partners: the 16 airlines above and three hotel programs. Etihad Guest left on June 30, 2026. Transfers to US airlines (Delta and JetBlue) carry a fee to cover US excise tax: $0.0006 a point, up to $99, which you can also pay in points.',
    uses: ['ANA Mileage Club at 1:1, for flights on ANA and its Star Alliance partners.', 'Delta SkyMiles at 1:1: none of the other big bank programs (Chase, Capital One, Citi, Bilt) move points to Delta.'],
    goodToKnow: ['Amex says points never expire as long as your account stays open and in good standing.', 'Partners and ratios change; Amex’s own transfer page shows the live list.'],
    site: 'https://global.americanexpress.com/rewards',
    checked: CHECKED,
  },
  {
    id: 'chase-ur',
    kind: 'card',
    name: 'Ultimate Rewards',
    by: 'Chase',
    unit: 'points',
    cards: ['chase-sapphire-reserve', 'chase-sapphire-preferred', 'ink-business-preferred', 'chase-freedom-unlimited', 'chase-freedom-flex', 'ink-business-unlimited', 'ink-business-cash'],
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
      { to: 'singapore', ratio: '1:1' },
      { to: 'iberia', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'ihg', ratio: '1:1' },
      { to: 'wyndham', ratio: '1:1' },
    ],
    transfersNote: 'Chase lists 10 airlines and 4 hotel programs. Emirates left in October 2025. Since October 1, 2026, Hyatt transfers from Sapphire Preferred and Ink Business Preferred are 4:3; Sapphire Reserve stays 1:1. Transfers go in steps of 1,000 points, are final, and usually land by the next business day (up to 7).',
    uses: ['World of Hyatt from Sapphire Reserve at 1:1 is the classic best use.', 'United and Southwest for flights within the US.'],
    goodToKnow: ['Points don’t expire while your Chase card is open; move them before you close the card.'],
    site: 'https://www.chase.com/personal/credit-cards/ultimate-rewards',
    checked: CHECKED,
  },
  {
    id: 'capital-one-miles',
    kind: 'card',
    name: 'Capital One Miles',
    by: 'Capital One',
    unit: 'miles',
    cards: ['capital-one-venture-x', 'capital-one-venture', 'venture-x-business', 'capital-one-ventureone'],
    summary: 'Capital One’s miles, from the Venture and Venture X cards: at least 2 miles a dollar on everything, with many airline partners outside the US.',
    earn: ['Venture and Venture X: 2 miles a dollar on everything.', 'Venture X: 10 miles a dollar on hotels and rental cars, 5 on flights and vacation rentals, booked through Capital One Travel.', 'Venture: 5 miles a dollar on hotels, vacation rentals, rental cars and activities through Capital One Travel.'],
    transfers: [
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'turkish', ratio: '1:1' },
      { to: 'singapore', ratio: '1:1' },
      { to: 'qatar', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'cathay', ratio: '1:1' },
      { to: 'lifemiles', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'Finnair Plus', ratio: '1:1' },
      { to: 'TAP Miles&Go', ratio: '1:1' },
      { to: 'Aeroméxico Rewards', ratio: '1:1' },
      { to: 'Virgin Red', ratio: '1:1' },
      { to: 'emirates', ratio: '2:1.5' },
      { to: 'JAL Mileage Bank', ratio: '2:1.5' },
      { to: 'EVA Air Infinity MileageLands', ratio: '2:1.5' },
      { to: 'Copa ConnectMiles', ratio: '2:1.5' },
      { to: 'jetblue', ratio: '5:3' },
      { to: 'accor', ratio: '2:1' },
      { to: 'wyndham', ratio: '1:1' },
      { to: 'choice', ratio: '1:1' },
      { to: 'I Prefer Hotel Rewards', ratio: '1:2' },
    ],
    transfersNote: 'Capital One lists 19 airline and 4 hotel partners. Most airlines are 1:1; Emirates, JAL, EVA and Copa are 2:1.5 and JetBlue 5:3.',
    uses: ['Turkish Miles&Smiles, Flying Blue and Aeroplan at 1:1 for Star Alliance and SkyTeam flights.', 'Or use miles to cover recent travel purchases on your statement.'],
    goodToKnow: ['Capital One says miles won’t expire for the life of the account.'],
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
    earn: ['Strata Premier: 10 points a dollar on hotels, cars and attractions through Citi Travel; 3 on flights, other hotels, restaurants, supermarkets, gas and EV charging; 1 on the rest.', 'Strata Elite: 12 points a dollar on hotels, cars and attractions and 6 on flights through Citi Travel, 1.5 on everything else.', 'No-fee ThankYou cards earn points too, but transfer at about 30% lower ratios.'],
    transfers: [
      { to: 'american', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'turkish', ratio: '1:1' },
      { to: 'singapore', ratio: '1:1' },
      { to: 'qatar', ratio: '1:1' },
      { to: 'Qantas Frequent Flyer', ratio: '1:1' },
      { to: 'cathay', ratio: '1:1' },
      { to: 'JAL Mileage Bank', ratio: '1:1' },
      { to: 'lifemiles', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'EVA Air Infinity MileageLands', ratio: '1:1' },
      { to: 'Thai Royal Orchid Plus', ratio: '1:1' },
      { to: 'Copa ConnectMiles', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'emirates', ratio: '5:4' },
      { to: 'accor', ratio: '2:1' },
      { to: 'wyndham', ratio: '1:1' },
      { to: 'choice', ratio: '1:1.5' },
      { to: 'I Prefer Hotel Rewards', ratio: '1:2' },
      { to: 'Leaders Club (Leading Hotels of the World)', ratio: '5:1' },
    ],
    transfersNote: 'Rates shown are from Strata Premier and Strata Elite (NerdWallet, October 2026). No-fee cards get about 30% less, such as 1:0.7 to most airlines.',
    uses: ['American AAdvantage, for oneworld partner awards on a fixed chart.', 'Turkish Miles&Smiles and Flying Blue for Star Alliance and SkyTeam flights.'],
    goodToKnow: ['Sharing points with other Citi cardmembers ended in May 2026.'],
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
    summary: 'Points from paying rent or a mortgage, and everyday spend, with the Bilt cards. They move 1:1 to most partners, including Atmos (Alaska and Hawaiian), United, Hilton and Marriott, which few other bank programs combine.',
    earn: [
      'Three Bilt cards since 2026: Blue (no fee), Obsidian ($95) and Palladium ($495).',
      'How much rent or mortgage earns depends on how much else you spend on the card, up to 1.25 points a dollar.',
      'Bilt Cash comes alongside: $50 for every 25,000 points you earn toward status. Each $30 of Bilt Cash spent on rent or mortgage earns 1,000 more points, up to 1 point a dollar of your payment.',
      'Some Rent Days, on the 1st of the month, add a short transfer bonus with one partner; Bilt says 9 of the 13 before December 2026 did.',
    ],
    tiers: [
      { name: 'Blue', needs: 'Join for free', perks: 'Transfers to partners, from 2,000 points at a time.' },
      { name: 'Silver', needs: '50,000 points or $10,000', perks: 'Transfers from 1,000 points at a time.' },
      { name: 'Gold', needs: '125,000 points or $25,000', perks: 'Transfers from 1,000 points at a time.' },
      { name: 'Platinum', needs: '200,000 points or $50,000', perks: '12 months of Flying Blue Gold when you transfer 10,000 points.' },
    ],
    tiersNote: 'Status counts points earned in a calendar year (referral and promo bonuses don’t count) or non-rent spending on the card, Bilt Dining, Lyft and the Bilt travel portal. Status earned in a year lasts through the end of the next year. Bilt Cash perks grow with each tier.',
    transfers: [
      { to: 'alaska', ratio: '1:1' },
      { to: 'united', ratio: '1:1' },
      { to: 'flying-blue', ratio: '1:1' },
      { to: 'hyatt', ratio: '1:1 (4:3 from Jan 1, 2027)' },
      { to: 'hilton', ratio: '1:1' },
      { to: 'marriott', ratio: '1:1' },
      { to: 'ihg', ratio: '1:1' },
      { to: 'accor', ratio: '3:2' },
      { to: 'southwest', ratio: '1:1' },
      { to: 'british-airways', ratio: '1:1' },
      { to: 'virgin-atlantic', ratio: '1:1' },
      { to: 'aeroplan', ratio: '1:1' },
      { to: 'turkish', ratio: '1:1' },
      { to: 'Miles & More', ratio: '1:1' },
      { to: 'emirates', ratio: '1:1' },
      { to: 'qatar', ratio: '1:1' },
      { to: 'JAL Mileage Bank', ratio: '1:1' },
      { to: 'cathay', ratio: '1:1' },
      { to: 'Etihad Guest', ratio: '1:1' },
      { to: 'iberia', ratio: '1:1' },
      { to: 'Aer Lingus AerClub', ratio: '1:1' },
      { to: 'lifemiles', ratio: '1:1' },
      { to: 'TAP Miles&Go', ratio: '1:1' },
      { to: 'jetblue', ratio: '1:1' },
      { to: 'Virgin Red', ratio: '1:1' },
      { to: 'wyndham', ratio: '1:1' },
      { to: 'I Prefer Hotel Rewards', ratio: '1:2' },
      { to: 'Amtrak Guest Rewards', ratio: '2:1' },
    ],
    transfersNote: '28 partners: 20 airlines (Lufthansa Miles & More joined on December 10, 2026), 7 hotel programs and Amtrak (added September 2026). World of Hyatt moves from 1:1 to 4:3 on January 1, 2027.',
    uses: ['Atmos Rewards and United at 1:1; no other big bank program moves points to Atmos.', 'World of Hyatt at 1:1 until December 31, 2026, then 4:3.'],
    goodToKnow: ['Bilt Cash expires 12 months after you earn it, at the end of that month, and the soonest-expiring is used first.'],
    site: 'https://www.bilt.com',
    checked: CHECKED,
  },
];

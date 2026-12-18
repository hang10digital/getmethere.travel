/**
 * What each rewards program guide (rewards-data.ts) was read against. Each guide listed here was re-read
 * on REWARDS_READ: the program's or the bank's own pages first, then dated points-site write-ups where the
 * official page doesn't print a number (ratios, tier perks). Facts we couldn't find on any of these pages
 * were taken off the guide. A guide not listed here is still the December 2026 write-up, shown as sourced.
 *
 * Pure data: the API (data ledger) imports it.
 */

export type ReadSource = { label: string; url: string };

/** The day the guides below were read. */
export const REWARDS_READ = '2026-12-18';

const CHASE_TRANSFER: ReadSource = {
  label: 'Chase: how to transfer Ultimate Rewards points (partners, eligible cards)',
  url: 'https://www.chase.com/personal/credit-cards/education/basics/how-to-transfer-chase-ultimate-rewards-points',
};
const CHASE_EXPIRE: ReadSource = {
  label: 'Chase: do credit card points expire?',
  url: 'https://www.chase.com/personal/credit-cards/education/rewards-benefits/do-credit-card-points-expire',
};

const AWARD_FEES: ReadSource = { label: 'One Mile at a Time: award change and cancellation fees (Sep 2026)', url: 'https://onemileatatime.com/award-ticket-change-cancelation-fees' };
const EXPIRY: ReadSource = { label: 'AwardWallet: points and miles expiration policies (May 2026)', url: 'https://awardwallet.com/blog/guide-points-miles-expiration-policies' };
const POOLING: ReadSource = { label: 'AwardWallet: family points pooling (Dec 2026)', url: 'https://awardwallet.com/blog/family-pooling-points/' };
const SURCHARGES: ReadSource = { label: 'AwardWallet: airlines without fuel surcharges on awards (Jul 2026)', url: 'https://awardwallet.com/blog/airlines-no-surcharges-award-flights/' };
const US_TAXES: ReadSource = { label: 'The Points Guy: taxes and fees on award tickets ($5.60 TSA fee)', url: 'https://thepointsguy.com/loyalty-programs/taxes-and-fees-airline-award-tickets/' };
const BILT_PARTNERS: ReadSource = { label: 'Bilt: transfer partners and ratios (updated 11 Dec 2026)', url: 'https://www.bilt.com/learn/cards-that-transfer-to-united' };

const FREE_NIGHTS: ReadSource = { label: 'The Points Guy: free nights on hotel award stays (Dec 2026)', url: 'https://thepointsguy.com/loyalty-programs/free-nights-hotel-award-stays/' };
const RESORT_FEES: ReadSource = { label: 'AwardWallet: resort fees on award stays (Apr 2026)', url: 'https://awardwallet.com/blog/resort-fees-on-award-stays/' };
const AMEX_NW: ReadSource = { label: 'NerdWallet: Amex transfer partners, hotel ratios (24 Jul 2026)', url: 'https://www.nerdwallet.com/travel/learn/american-express-transfer-partners' };
const CITI_NW: ReadSource = { label: 'NerdWallet: Citi transfer partners and ratios (29 Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/citi-transfer-partners-guide' };
const CAPONE_PARTNERS: ReadSource = { label: 'Capital One: Venture miles transfer partners and ratios (2 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/' };
const WIKI_HOTELS: ReadSource = { label: 'Wikipedia: hotel company brand lists and counts', url: 'https://en.wikipedia.org/wiki/Marriott_International' };

/** Hotel programs: tiers and perks were read on each program’s own tier pages for our hotel elite perks guide the same day. */
const hotel = (own: ReadSource[], extra: ReadSource[]): ReadSource[] => [...own, ...extra, EXPIRY, POOLING];

const COMBINE_AVIOS: ReadSource = { label: 'British Airways: transfer your Avios between programs', url: 'https://www.britishairways.com/content/the-british-airways-club/avios/combine-avios' };

export const REWARDS_READS: Record<string, ReadSource[]> = {
  iberia: [
    COMBINE_AVIOS,
    { label: 'AwardWallet: Iberia award chart changes (Boston to Madrid business 40,500 off-peak)', url: 'https://awardwallet.com/news/club-iberia-plus/award-chart-devaluation/' },
    CHASE_TRANSFER,
    BILT_PARTNERS,
    { label: 'Amex: how to transfer points to airline partners (Iberia 1:0.8)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    AWARD_FEES,
  ],
  singapore: [
    { label: 'Singapore Airlines: earning and redeeming KrisFlyer miles (fees, nominees, Saver and Advantage)', url: 'https://www.singaporeair.com/en_UK/in/faq/krisflyer-miles-earn-and-redeem/earning-and-redeeming-krisflyer-miles/' },
    { label: 'Singapore Airlines: KrisFlyer Spontaneous Escapes', url: 'https://www.singaporeair.com/en_UK/br/ppsclub-krisflyer/krisflyer-spontaneous-escapes/' },
    CHASE_TRANSFER,
    CAPONE_PARTNERS,
    CITI_NW,
    { label: 'Amex: how to transfer points to airline partners (KrisFlyer 1:1)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    EXPIRY,
  ],
  cathay: [
    { label: 'Cathay Pacific: upcoming changes to airline partner awards (from 5 Jan 2027)', url: 'https://www.cathaypacific.com/cx/en_KH/latest-news/other-news/upcoming-changes-to-airline-partner-awards-redemptions.html' },
    { label: 'The MileLion: Cathay partner award changes (25 Nov 2026)', url: 'https://milelion.com/2026/11/25/cathay-devalues-asia-miles-partner-awards-from-5-january-2027/' },
    CAPONE_PARTNERS,
    CITI_NW,
    BILT_PARTNERS,
    { label: 'Amex: how to transfer points to airline partners (Asia Miles 1:0.8)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    EXPIRY,
  ],
  lifemiles: [
    CAPONE_PARTNERS,
    CITI_NW,
    BILT_PARTNERS,
    { label: 'Amex: how to transfer points to airline partners (LifeMiles 1:1)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    US_TAXES,
    EXPIRY,
    { label: 'One Mile at a Time: how to redeem LifeMiles (pricing, fees, 17 Jan 2026)', url: 'https://onemileatatime.com/guides/redeem-lifemiles/' },
  ],
  qatar: [
    COMBINE_AVIOS,
    { label: 'InsideFlyer: Qatar award chart, US to Doha business prices (2026)', url: 'https://www.insideflyer.com/posts/qatar-award-chart-offers-value-on-select-routes/' },
    CAPONE_PARTNERS,
    CITI_NW,
    BILT_PARTNERS,
    { label: 'Amex: how to transfer points to airline partners (Qatar 1:1)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    POOLING,
  ],
  turkish: [
    CAPONE_PARTNERS,
    CITI_NW,
    BILT_PARTNERS,
    { label: 'AwardWallet: Turkish Miles&Smiles award chart (chart effective 6 Aug 2026)', url: 'https://awardwallet.com/airlines/turkish-airlines-award-chart/' },
    { label: 'AwardWallet: Turkish raises Hawaii award prices (Dec 2025)', url: 'https://awardwallet.com/news/airlines/turkish-hawaii-award-chart-change/' },
  ],
  ana: [
    { label: 'ANA: international flight awards (chart, one way since June 2025, rules)', url: 'https://www.ana.co.jp/en/us/amc/international-flight-awards/' },
    { label: 'ANA: partner flight awards (zone chart, partners)', url: 'https://www.ana.co.jp/en/us/amc/partner-flight-awards/' },
    { label: 'Amex: how to transfer points to airline partners (ANA 1:1)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    { label: 'Marriott: transfer points to airline miles', url: 'https://www.marriott.com/loyalty/redeem/travel/points-to-miles.mi' },
    EXPIRY,
  ],
  'virgin-atlantic': [
    { label: 'Virgin Atlantic: Flying Club membership tiers (thresholds, benefits, Tier Points by fare)', url: 'https://www.virginatlantic.com/en-US/flying-club/membership-tiers' },
    CHASE_TRANSFER,
    CAPONE_PARTNERS,
    BILT_PARTNERS,
    CITI_NW,
    AMEX_NW,
    AWARD_FEES,
    EXPIRY,
    POOLING,
    SURCHARGES,
  ],
  'british-airways': [
    COMBINE_AVIOS,
    { label: 'British Airways: about Tier Points (thresholds, April 2027 changes, bonus Avios)', url: 'https://britishairways.com/content/the-british-airways-club/about-tier-points' },
    { label: 'British Airways: compare the tiers (benefits by tier)', url: 'https://www.britishairways.com/content/the-british-airways-club/about-the-club/tiers-and-benefits/compare-the-tiers' },
    CHASE_TRANSFER,
    CAPONE_PARTNERS,
    BILT_PARTNERS,
    AMEX_NW,
    AWARD_FEES,
    EXPIRY,
    POOLING,
    SURCHARGES,
    { label: 'AwardWallet: AAdvantage partner award chart (BA award fees, 5 Jul 2026)', url: 'https://awardwallet.com/airlines/american-aadvantage/aa-award-chart/?pubDate=2026-07-05' },
  ],
  aeroplan: [
    { label: 'Air Canada: qualifying for Aeroplan Elite Status (SQC)', url: 'https://www.aircanada.com/ca/en/aco/home/aeroplan/status/qualification.html' },
    { label: 'Air Canada: Aeroplan Elite Status core benefits', url: 'https://www.aircanada.com/mx/en/aco/home/aeroplan/status/tiers.html' },
    { label: 'Air Canada: Aeroplan flight reward chart (Nov 2026)', url: 'https://www.aircanada.com/content/dam/aircanada/loyalty-content/documents/flight-rewards-chart-en.pdf' },
    { label: 'Air Canada: Aeroplan flight reward policy (stopovers, CA$39 fee, change fees)', url: 'https://www.aircanada.com/us/en/aco/home/aeroplan/legal/aeroplan-flight-reward-policy.html' },
    { label: 'Chase: Air Canada Aeroplan card refresh (10 Sep 2026)', url: 'https://media.chase.com/news/the-chase-air-canada-aeroplan-credit-card-refresh' },
    CHASE_TRANSFER,
    CAPONE_PARTNERS,
    BILT_PARTNERS,
    AMEX_NW,
    AWARD_FEES,
    EXPIRY,
    POOLING,
    SURCHARGES,
  ],
  'flying-blue': [
    { label: 'Air France: Flying Blue status levels (XP needed, status timing)', url: 'https://wwws.airfrance.co.uk/information/flyingblue/statuts-flying-blue' },
    { label: 'AwardWallet: Flying Blue elite status, Miles per euro and XP (1 Oct 2026)', url: 'https://awardwallet.com/airlines/flying-blue/elite-status/' },
    CHASE_TRANSFER,
    CAPONE_PARTNERS,
    BILT_PARTNERS,
    CITI_NW,
    AMEX_NW,
    AWARD_FEES,
    EXPIRY,
    POOLING,
    SURCHARGES,
  ],
  jetblue: [
    { label: 'JetBlue: Mosaic, on the horizon for 2027 (tiles, perks)', url: 'https://www.jetblue.com/trueblue/mosaic/on-the-horizon-2027' },
    { label: 'NerdWallet: JetBlue Mosaic status guide (14 May 2026)', url: 'https://www.nerdwallet.com/travel/learn/the-guide-to-jetblue-elite-status' },
    CHASE_TRANSFER,
    BILT_PARTNERS,
    CITI_NW,
    CAPONE_PARTNERS,
    { label: 'Amex: how to transfer points to airline partners (JetBlue 250:200)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    AWARD_FEES,
    POOLING,
    US_TAXES,
  ],
  southwest: [
    { label: 'Southwest: Rapid Rewards 2027 FAQ (tiers, earning, Companion Pass, expiry)', url: 'https://www.southwest.com/rapid-rewards/2027/faq/' },
    { label: 'Southwest: how to earn A-List, A-List Preferred and Companion Pass in 2026', url: 'https://www.southwest.com/rapid-rewards/eoy-tier-communication/2026/' },
    { label: 'One Mile at a Time: Rapid Rewards overhaul, partner awards from 2027', url: 'https://onemileatatime.com/news/southwest-rapid-rewards-overhaul-new-elite-tiers-companion-pass-changes-partner-awards/' },
    CHASE_TRANSFER,
    BILT_PARTNERS,
    AWARD_FEES,
    US_TAXES,
  ],
  marriott: hotel(
    [
      { label: 'Marriott Bonvoy: member benefits and tiers', url: 'https://www.marriott.com/loyalty.mi' },
      { label: 'Marriott Bonvoy credit cards (status from cards)', url: 'https://www.marriott.com/credit-cards.mi' },
      { label: 'Marriott: transfer points to airline miles (38 airlines)', url: 'https://www.marriott.com/loyalty/redeem/travel/points-to-miles.mi' },
    ],
    [FREE_NIGHTS, { label: 'AwardWallet: Marriott fifth night free on long stays (May 2026)', url: 'https://awardwallet.com/blog/marriott-5th-night-free-long-stays' }, RESORT_FEES, AMEX_NW, CHASE_TRANSFER, BILT_PARTNERS, WIKI_HOTELS],
  ),
  hilton: hotel(
    [
      { label: 'Hilton Honors: tiers and benefits', url: 'https://www.hilton.com/en/hilton-honors/' },
      { label: 'Hilton Honors credit cards (status and free nights from cards)', url: 'https://www.hilton.com/en/hilton-honors/credit-cards/' },
    ],
    [FREE_NIGHTS, RESORT_FEES, { label: 'NerdWallet: Hilton award pricing (Jul 2026)', url: 'https://www.nerdwallet.com/travel/learn/your-guide-to-the-hilton-honors-award-chart' }, AMEX_NW, BILT_PARTNERS],
  ),
  hyatt: hotel(
    [
      { label: 'World of Hyatt: tiers and benefits', url: 'https://world.hyatt.com' },
      { label: 'Hyatt newsroom: award chart update to five levels (25 Feb 2026)', url: 'https://newsroom.hyatt.com/awardchartupdates' },
    ],
    [
      { label: 'One Mile at a Time: new Hyatt award prices by category (10 Jun 2026)', url: 'https://onemileatatime.com/news/world-of-hyatt-award-pricing-changes/' },
      { label: 'NerdWallet: Hyatt award chart changes (13 Oct 2026)', url: 'https://www.nerdwallet.com/travel/news/hyatt-award-chart-changes-2026' },
      RESORT_FEES,
      CHASE_TRANSFER,
      BILT_PARTNERS,
    ],
  ),
  ihg: hotel(
    [
      { label: 'IHG One Rewards: tiers and benefits', url: 'https://www.ihg.com/onerewards' },
      { label: 'Chase: IHG One Rewards Premier card', url: 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier' },
    ],
    [FREE_NIGHTS, RESORT_FEES, CHASE_TRANSFER, BILT_PARTNERS],
  ),
  accor: hotel([{ label: 'ALL Accor: tiers, Status Points and using points', url: 'https://all.accor.com' }], [RESORT_FEES, BILT_PARTNERS, CAPONE_PARTNERS, CITI_NW]),
  wyndham: hotel(
    [{ label: 'Wyndham Rewards: member levels and terms', url: 'https://www.wyndhamhotels.com/wyndham-rewards/terms/member-levels' }],
    [{ label: 'NerdWallet: Wyndham Rewards elite status (Jan 2026)', url: 'https://www.nerdwallet.com/travel/learn/the-complete-guide-to-wyndham-rewards-elite-status' }, CHASE_TRANSFER, CAPONE_PARTNERS, BILT_PARTNERS, CITI_NW],
  ),
  choice: hotel(
    [{ label: 'Choice Privileges: 2026 changes', url: 'https://www.choicehotels.com/choice-privileges/new-rewards' }],
    [{ label: 'The Points Guy: Choice elite status perks (Sep 2025)', url: 'https://thepointsguy.com/loyalty-programs/choice-elite-status/' }, RESORT_FEES, AMEX_NW, CAPONE_PARTNERS, CITI_NW],
  ),
  delta: [
    { label: 'Delta: how to qualify for Medallion status (thresholds, MQDs, Main Basic)', url: 'https://www.delta.com/en_US/skymiles/medallion-program/how-to-qualify' },
    { label: 'Delta news: 2026 Medallion status, what to know (2027 thresholds unchanged, MQD Headstart)', url: 'https://news.delta.com/2026-medallion-status-what-know-year-end' },
    { label: 'NerdWallet: Delta Medallion status guide (17 Nov 2026)', url: 'https://www.nerdwallet.com/travel/learn/the-complete-guide-to-delta-medallion-elite-status' },
    { label: 'Amex: how to transfer points to airline partners (Delta 1:1)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    AWARD_FEES,
    POOLING,
    SURCHARGES,
    US_TAXES,
  ],
  united: [
    { label: 'United newsroom: more miles and award discounts for MileagePlus cardholders (19 Feb 2026)', url: 'https://united.mediaroom.com/2026-02-19-United-Gives-MileagePlus-Credit-Cardholders-More-Miles,-Exclusive-Flight-Discounts?asPDF=1' },
    { label: 'NerdWallet: United Premier status guide (13 Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/guide-to-united-airlines-premier-elite-status' },
    { label: 'NerdWallet: United Premier qualifying changes for 2027 (13 Oct 2026)', url: 'https://www.nerdwallet.com/travel/news/united-premier-qualifying-changes-2027' },
    CHASE_TRANSFER,
    BILT_PARTNERS,
    SURCHARGES,
    POOLING,
    US_TAXES,
  ],
  american: [
    { label: 'American Airlines newsroom: Silverbird tier and 2027 changes (16 Dec 2026)', url: 'https://news.aa.com/news/news-details/2026/American-Airlines-launches-AAdvantage-Silverbird-tier-creating-an-easy-path-to-status-and-rewards-AADV-12/' },
    { label: 'American Airlines: AAdvantage member statuses (boarding groups, oneworld levels)', url: 'https://www.aa.com/i18n/aadvantage-program/discover/member-statuses.html' },
    { label: 'American Airlines: AAdvantage terms and conditions (expiry, Loyalty Points)', url: 'https://www.aa.com/web/i18n/aadvantage-program/aadvantage-terms-and-conditions.html' },
    { label: 'American Airlines: using miles for travel (no award change fees)', url: 'https://www.aa.com/web/i18n/aadvantage-program/answers-support/using-miles-for-travel.html' },
    { label: 'NerdWallet: American Airlines elite status guide (16 Dec 2026)', url: 'https://www.nerdwallet.com/travel/learn/guide-to-american-airlines-elite-status' },
    { label: 'AwardWallet: AAdvantage partner award chart (5 Jul 2026)', url: 'https://awardwallet.com/airlines/american-aadvantage/aa-award-chart/?pubDate=2026-07-05' },
    { label: 'NerdWallet: Citi transfer partners and ratios (29 Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/citi-transfer-partners-guide' },
    POOLING,
    US_TAXES,
  ],
  alaska: [
    { label: 'Alaska Airlines news: Atmos Rewards expands, choose how you earn (29 Sep 2026)', url: 'https://news.alaskaair.com/loyalty/atmos-rewards-expands/' },
    { label: 'oneworld: Hawaiian Airlines joins the alliance (April 2026)', url: 'https://www.oneworld.com/news/oneworld-welcomes-hawaiian-airlines' },
    { label: 'NerdWallet: Atmos Rewards elite status and benefits (18 Nov 2026)', url: 'https://www.nerdwallet.com/travel/learn/atmos-rewards-elite-status-benefits' },
    { label: 'The Points Guy: Atmos Rewards guide, partner prices and fees (18 Nov 2026)', url: 'https://thepointsguy.com/guide/alaska-airlines-atmos-rewards/' },
    { label: 'Bank of America: Atmos Rewards Summit card', url: 'https://www.bankofamerica.com/credit-cards/products/alaska-airlines-infinite-credit-card/' },
    BILT_PARTNERS,
    AWARD_FEES,
    EXPIRY,
    US_TAXES,
  ],
  'amex-mr': [
    { label: 'Amex: how to transfer points to airline partners (partner table, 15 Oct 2026)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/transfer-amex-points-to-airline-partners/' },
    { label: 'Amex: how to earn and redeem Membership Rewards (expiry, 19 partners, 23 Jul 2026)', url: 'https://www.americanexpress.com/en-us/credit-cards/credit-intel/membership-rewards-how-to-earn-and-redeem-points/' },
    { label: 'Amex: Gold Card page (earn rates)', url: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/' },
    { label: 'Amex: Platinum Card page (earn rates)', url: 'https://www.americanexpress.com/us/credit-cards/card/platinum/' },
    { label: 'NerdWallet: Amex transfer partners, hotel ratios (24 Jul 2026)', url: 'https://www.nerdwallet.com/travel/learn/american-express-transfer-partners' },
    { label: 'The Points Guy: Amex excise tax offset fee (26 Apr 2026)', url: 'https://thepointsguy.com/guide/amex-excise-tax-offset-fees/' },
    { label: 'AwardWallet: Etihad Guest transfers end 30 Jun 2026', url: 'https://awardwallet.com/news/amex-membership-rewards/etihad-transfer-partner-ending/' },
    { label: 'AwardWallet: benefits for authorized users (Apr 2026)', url: 'https://awardwallet.com/blog/benefits-for-authorized-users-on-rewards-credit-cards' },
  ],
  'chase-ur': [
    CHASE_TRANSFER,
    CHASE_EXPIRE,
    { label: 'Chase: Sapphire Reserve card page (earn rates)', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve' },
    { label: 'Chase: Sapphire Preferred card page (earn rates)', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred' },
    { label: 'The Points Guy: Chase transfer partners and the Hyatt 4:3 change (20 Nov 2026)', url: 'https://thepointsguy.com/loyalty-programs/chase-ultimate-rewards-transfer-partners/' },
  ],
  'capital-one-miles': [
    { label: 'Capital One: Venture miles transfer partners and ratios (2 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/' },
    { label: 'Capital One: Venture X card page (earn rates, miles don’t expire)', url: 'https://www.capitalone.com/credit-cards/venture-x/' },
    { label: 'Capital One: how to transfer and redeem miles (2 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/transfer-miles/' },
    { label: 'Capital One: ways to redeem Venture miles (90-day travel cover, expiry, 3 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/ways-to-redeem-venture-miles/' },
  ],
  'citi-ty': [
    { label: 'Citi: Strata Premier benefits (earn rates, named partners, 17 Jun 2026)', url: 'https://www.citi.com/credit-cards/credit-card-rewards/citi-strata-premier-benefits' },
    { label: 'Citi: Strata Elite card page', url: 'https://www.citi.com/credit-cards/citi-strata-elite-credit-card' },
    { label: 'NerdWallet: Citi transfer partners and ratios (29 Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/citi-transfer-partners-guide' },
    { label: 'The Points Guy: Citi ends ThankYou points sharing in May 2026', url: 'https://thepointsguy.com/news/citi-ending-thankyou-points-sharing-may-2026/' },
  ],
  emirates: [
    CAPONE_PARTNERS,
    BILT_PARTNERS,
    CITI_NW,
    AMEX_NW,
    { label: 'AwardWallet: how to use Emirates Skywards (transfer ratios, partners, pooling; updated 17 Dec 2026)', url: 'https://awardwallet.com/airlines/use-emirates-skywards' },
    { label: 'AwardWallet: Emirates premium awards up about 15% from 20 May 2026', url: 'https://awardwallet.com/news/airlines/emirates-skywards-2026-devaluation/' },
    EXPIRY,
  ],
  'bilt-points': [
    BILT_PARTNERS,
    { label: 'One Mile at a Time: Bilt adds Lufthansa Miles & More, its 28th partner (10 Dec 2026)', url: 'https://onemileatatime.com/news/bilt-lufthansa-miles-more-transfer-partner/' },
    { label: 'Bilt: how to earn Bilt Elite status (9 Oct 2026)', url: 'https://support.biltrewards.com/hc/en-us/articles/5536520671117-How-do-you-earn-Bilt-Elite-Status' },
    { label: 'Bilt: Bilt Cash (expiry, uses, 9 Nov 2026)', url: 'https://support.biltrewards.com/hc/en-us/articles/40132420650509-Bilt-Cash' },
    { label: 'Bilt: card page', url: 'https://www.bilt.com/card' },
  ],
};

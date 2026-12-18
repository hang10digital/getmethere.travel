import type { LearnGuide } from './rewards-learn';
import { LEARN_TOOLS as T } from './rewards-learn-tools';

/**
 * More points how-tos (December 2026), one per question people ask once they've started: issuer rules,
 * fees on awards, partner bookings, upgrades, lounges, certificates, keeping accounts safe. Same rules as
 * rewards-learn.ts: our own words, visual blocks, no cash prices that go stale. Every guide lists the pages
 * its facts were read on (`sources`, `checked`), which is what Admin → Data health counts. Re-read them in
 * the weekly slot; when a rule changes, fix the text and move `checked` on.
 *
 * Covers are Commons photos, each used once on the site (npm run check:covers).
 */

const CHECKED = '2026-12-17';
const UPDATED = 'December 2026';

const SRC = {
  issuerRules: { label: 'NerdWallet: card issuer rules on welcome bonuses (Sep 2026)', url: 'https://www.nerdwallet.com/travel/learn/card-issuer-rules' },
  fiveTwentyFour: { label: 'One Mile at a Time: Chase 5/24 rule (Oct 2026)', url: 'https://onemileatatime.com/reviews/credit-cards/chase/chase-5-24-rule/' },
  awardFees: { label: 'One Mile at a Time: award change and cancellation fees (Sep 2026)', url: 'https://onemileatatime.com/award-ticket-change-cancelation-fees' },
  surcharges: { label: 'AwardWallet: airlines without fuel surcharges on awards (Jul 2026)', url: 'https://awardwallet.com/blog/airlines-no-surcharges-award-flights/' },
  aeroplanPolicy: { label: 'Air Canada: Aeroplan flight reward policy (partner booking fee)', url: 'https://www.aircanada.com/us/en/aco/home/aeroplan/legal/aeroplan-flight-reward-policy.html' },
  anaAwards: { label: 'ANA: international flight awards (fuel surcharges on ANA flights)', url: 'https://www.ana.co.jp/en/us/amc/international-flight-awards/' },
  virginAna: { label: 'Virgin Atlantic: All Nippon Airways reward seats (spend table)', url: 'https://www.virginatlantic.com/en-US/flying-club/airline-partners/all-nippon-airways' },
  chaseVirgin: { label: 'One Mile at a Time: Chase to Virgin Atlantic 40% bonus (17 Nov 2026)', url: 'https://onemileatatime.com/deals/chase-virgin-atlantic-transfer-bonus/' },
  anaPartner: { label: 'ANA: partner flight awards (zone chart, partners)', url: 'https://www.ana.co.jp/en/us/amc/partner-flight-awards/' },
  usTaxes: { label: 'The Points Guy: taxes and fees on award tickets ($5.60 TSA fee)', url: 'https://thepointsguy.com/loyalty-programs/taxes-and-fees-airline-award-tickets/' },
  chaseTimes: { label: 'One Mile at a Time: Chase transfer times (Nov 2026)', url: 'https://onemileatatime.com/guides/chase-ultimate-rewards-points-transfer-times/' },
  amexTimes: { label: 'One Mile at a Time: Amex transfer times (Nov 2026)', url: 'https://onemileatatime.com/guides/amex-membership-rewards-points-transfer-times/' },
  freeNights: { label: 'The Points Party: free 4th or 5th night on points (Dec 2026)', url: 'https://thepointsparty.com/articles/hotel-free-fourth-fifth-night-on-points' },
  marriottTopUp: { label: 'The Points Guy: Marriott certificate top-ups up to 25,000 points (Mar 2026)', url: 'https://thepointsguy.com/news/marriott-free-night-award-certificates-top-up-25000-points' },
  ihgCert: { label: 'InsideFlyer: IHG business card free night cap rises (Sep 2026)', url: 'https://www.insideflyer.com/posts/ihg-premier-business-card-free-night-value-rises/' },
  hyattLevels: { label: 'AwardWallet: Hyatt’s new award charts (Feb 2026)', url: 'https://awardwallet.com/news/world-of-hyatt/new-award-charts/' },
  hyattChanges: { label: 'Upgraded Points: World of Hyatt program changes', url: 'https://upgradedpoints.com/news/world-of-hyatt-2026-program-changes/' },
  closing: { label: 'Thrifty Traveler: what happens to points when you close a card (Oct 2026)', url: 'https://thriftytraveler.com/guides/points/what-happens-to-points-when-you-close-a-credit-card/' },
  othersBooking: { label: 'point.me: booking flights for someone else with points (Oct 2026)', url: 'https://www.point.me/insights/booking-flights-for-someone-else-with-points' },
  amexLounges: { label: 'The Points Guy: Amex Platinum lounge access (Nov 2026)', url: 'https://thepointsguy.com/credit-cards/american-express-platinum-lounge-access' },
  aaUpgrades: { label: 'American Airlines: upgrades for status members', url: 'https://www.aa.com/i18n/aadvantage-program/answers-support/upgrades-for-status-members.html' },
  deltaUpgrades: { label: 'Delta: Medallion upgrades', url: 'https://www.delta.com/us/en/skymiles/medallion-program/medallion-upgrades' },
  lifetime: { label: 'The Points Guy: is lifetime elite status worth pursuing?', url: 'https://thepointsguy.com/loyalty-programs/worth-pursuing-lifetime-elite-status' },
  unitedCompanion: { label: 'View from the Wing: United Million Miler companion change from 2027', url: 'https://viewfromthewing.com/united-airlines-is-walking-back-a-cherished-million-miler-benefit-turns-out-lifetime-has-limits/' },
  hacked: { label: 'Afar: how to stop your miles being hacked', url: 'https://www.afar.com/magazine/how-to-prevent-your-frequent-flyer-miles-from-being-hacked' },
  retention: { label: 'The Points Guy: credit card retention offers', url: 'https://thepointsguy.com/credit-cards/ultimate-guide-credit-card-retention-offers/' },
  cardStatus: { label: 'One Mile at a Time: cards that give hotel elite status (Nov 2026)', url: 'https://onemileatatime.com/guides/credit-cards-hotel-elite-status/' },
  authUsers: { label: 'AwardWallet: benefits for authorized users (Apr 2026)', url: 'https://awardwallet.com/blog/benefits-for-authorized-users-on-rewards-credit-cards' },
  chaseTransfer: { label: 'Chase: how to transfer Ultimate Rewards points (read Dec 18, 2026)', url: 'https://www.chase.com/personal/credit-cards/education/basics/how-to-transfer-chase-ultimate-rewards-points' },
  aspire: { label: 'Amex: Hilton Honors Aspire card page (read Dec 18, 2026)', url: 'https://www.americanexpress.com/us/credit-cards/card/hilton-honors-aspire/' },
  surpass: { label: 'Amex: Hilton Honors Surpass card page (read Dec 18, 2026)', url: 'https://www.americanexpress.com/us/credit-cards/card/hilton-honors-surpass/' },
  amexPlat: { label: 'Amex: Platinum Card page (read Dec 18, 2026)', url: 'https://www.americanexpress.com/us/credit-cards/card/platinum/' },
  bevy: { label: 'Amex: Marriott Bonvoy Bevy card page (read Dec 18, 2026)', url: 'https://www.americanexpress.com/us/credit-cards/card/marriott-bonvoy-bevy/' },
  ihgCard: { label: 'Chase: IHG One Rewards Premier card page (read Dec 18, 2026)', url: 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier' },
  hyattCard: { label: 'Chase: World of Hyatt card page (read Dec 18, 2026)', url: 'https://creditcards.chase.com/travel-credit-cards/world-of-hyatt-credit-card' },
  boundless: { label: 'Chase: Marriott Bonvoy Boundless card page (read Dec 18, 2026)', url: 'https://creditcards.chase.com/travel-credit-cards/marriott-bonvoy/boundless' },
  aaAwards: { label: 'American Airlines: using miles for travel (no award change fees; free cancellation before departure)', url: 'https://www.aa.com/web/i18n/aadvantage-program/answers-support/using-miles-for-travel.html' },
  cspOffer: { label: 'Chase: Sapphire Preferred offer terms (bonus may not be available if you held the card before; cards opened and closed count)', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred' },
  amexMcc: { label: 'Amex: what determines a merchant’s reward category (merchant codes)', url: 'https://www.americanexpress.com/us/customer-service/faq.what-determines-reward-category-of-merchant.html' },
  chaseExpire: { label: 'Chase: do rewards points expire? (closing a card, moving points first)', url: 'https://www.chase.com/personal/credit-cards/education/rewards-benefits/do-credit-card-points-expire' },
  hyattNews: { label: 'Hyatt: World of Hyatt award chart update (February 25, 2026)', url: 'https://newsroom.hyatt.com/awardchartupdates' },
  ftcPhishing: { label: 'FTC: phishing scams and how to spot them', url: 'https://www.ftc.gov/news-events/topics/identity-theft/phishing-scams' },
};

export const MORE_LEARN: LearnGuide[] = [
  // ------------------------------------------------------------------ Getting started
  {
    id: 'points-glossary',
    section: 'start',
    title: 'Points words, explained',
    blurb: 'Saver awards, surcharges, positioning, redeposits: the words points people use, in plain English.',
    cover: { file: 'Open_book_at_the_hotel_reception.jpg', path: '4/42', credit: 'Shixart1985, CC BY' },
    glance: [
      { icon: 'list', label: 'Words', value: '24, A to Z by topic' },
      { icon: 'clock', label: 'Read', value: 'Dip in when stuck' },
      { icon: 'lightbulb', label: 'Most useful', value: 'Saver, surcharge, transfer' },
      { icon: 'link', label: 'Goes with', value: 'Points basics' },
    ],
    sections: [
      {
        heading: 'Kinds of points and programs',
        blocks: [
          {
            kind: 'table',
            head: ['Word', 'What it means'],
            rows: [
              ['**Flexible points**', 'Card points (Chase, Amex, Capital One, Citi, Bilt) that move to many airlines and hotels. Also called transferable points.'],
              ['**Co-brand card**', 'A card carrying an airline or hotel’s name. It earns that program’s points directly.'],
              ['**Transfer partner**', 'An airline or hotel program your card points can move to.'],
              ['**Alliance**', 'A group of airlines (Star Alliance, oneworld, SkyTeam) whose miles book each other’s flights.'],
              ['**Status, elite**', 'A tier you reach by flying, staying or spending. Brings perks like free bags, upgrades and lounges.'],
            ],
          },
        ],
      },
      {
        heading: 'Booking words',
        blocks: [
          {
            kind: 'table',
            head: ['Word', 'What it means'],
            rows: [
              ['**Award**', 'A flight or night paid for with points.'],
              ['**Award chart**', 'A published table of points prices, by region, distance or hotel category.'],
              ['**Saver award**', 'The cheapest award seats, released in small numbers. Partners can usually only book these.'],
              ['**Dynamic pricing**', 'Points prices that move with the cash fare, with no chart behind them.'],
              ['**Partner award**', 'A seat on one airline booked with another airline’s miles.'],
              ['**Phantom space**', 'Seats a partner’s site shows but can’t actually ticket. Call before you transfer.'],
              ['**Mixed cabin**', 'An award where some flights are in a lower cabin, often priced as the higher one.'],
              ['**Stopover**', 'A stay of more than 24 hours on the way (more than 4 hours on US domestic trips).'],
              ['**Open jaw**', 'Flying into one city and home from another.'],
              ['**Positioning flight**', 'A separate, cheap flight to the city where your award starts.'],
              ['**Hold**', 'Some programs keep an award for a few days while you move points in.'],
            ],
          },
        ],
      },
      {
        heading: 'Money and fee words',
        blocks: [
          {
            kind: 'table',
            head: ['Word', 'What it means'],
            rows: [
              ['**Taxes and fees**', 'Government charges you pay on almost every award.'],
              ['**Carrier-imposed surcharge**', 'Extra cash an airline adds to awards, often called fuel surcharges or YQ. Can be hundreds of dollars.'],
              ['**Redeposit fee**', 'What a program charges to cancel an award and put the miles back.'],
              ['**Close-in fee**', 'A charge for booking an award shortly before departure. Rare at US airlines now.'],
              ['**Cents per point (¢/pt)**', 'Cash price minus fees, divided by points. How you tell a good award from a poor one.'],
              ['**Sweet spot**', 'An award that costs far fewer points than its cash price suggests.'],
            ],
          },
          { kind: 'p', text: 'Want to work out ¢/pt on a real award? Our [Is it worth it? tool](/rewards/tools/award-value) does the maths.' },
        ],
      },
      {
        heading: 'Card words',
        blocks: [
          {
            kind: 'table',
            head: ['Word', 'What it means'],
            rows: [
              ['**Welcome offer, sign-up bonus**', 'A large points bonus for a new card, after a set spend.'],
              ['**Minimum spend**', 'What you must spend in the first months to earn the welcome offer.'],
              ['**Bonus category**', 'Spending, like dining or travel, that earns extra points per dollar.'],
              ['**Authorized user**', 'Someone with a card on your account. Their spending earns you points.'],
              ['**5/24**', 'Chase’s unwritten rule: you’ll likely be declined after opening five or more personal cards in 24 months.'],
            ],
          },
          { kind: 'tip', title: 'Still stuck?', text: 'Ask the ✨ Ask AI bubble on any page. It reads these guides and our program pages.' },
        ],
      },
    ],
    tools: [T.worth, T.programs, T.learn],
    updated: UPDATED,
    sources: [SRC.surcharges, SRC.fiveTwentyFour, SRC.awardFees, SRC.chaseTransfer, SRC.cspOffer],
    checked: CHECKED,
  },
  {
    id: 'first-travel-card',
    section: 'start',
    title: 'Picking your first travel card',
    blurb: 'Flexible points or an airline card, how to judge an annual fee, and why the order you apply in matters.',
    cover: { file: 'Credit_card_samp.jpg', path: '8/82', credit: 'Reza luke, CC BY-SA' },
    glance: [
      { icon: 'wallet', label: 'Most people', value: 'A flexible points card' },
      { icon: 'plane', label: 'Loyal to one airline?', value: 'Its co-brand card' },
      { icon: 'banknote', label: 'Annual fee', value: 'Only if perks you’ll use beat it' },
      { icon: 'calendar', label: 'Order', value: 'Chase cards first' },
    ],
    sections: [
      {
        heading: 'Flexible points or an airline card?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Flexible points card', items: ['Moves to many airlines and hotels', 'You choose a program when you book, not now', 'Bonus points on everyday spending', 'Best if you don’t always fly one airline'] },
            poor: { title: 'Airline or hotel card', items: ['Earns one program only', 'Perks on that airline: free bag, boarding, lounge passes', 'Good if you fly one airline from your home airport', 'Points can’t move if that program devalues'] },
          },
          { kind: 'tip', title: 'Our usual advice', text: 'Start with one flexible points card. Add an airline card later if you keep flying the same airline and its perks would save you money.' },
        ],
      },
      {
        heading: 'Is the annual fee worth it?',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'List the perks you’d really use', text: 'Credits, lounge access, free checked bags, a yearly free night. Only count what you already spend money on.' },
              { title: 'Put a fair value on each', text: 'A credit you’d never use is worth nothing. A free bag is worth what you’d pay for one, times your trips.' },
              { title: 'Add the extra points', text: 'Compare what you’d earn against a no-fee card, at our [point values](/rewards/tools/point-values).' },
              { title: 'Keep it if the total beats the fee', text: 'Check again each year before the fee posts.' },
            ],
          },
        ],
      },
      {
        heading: 'Why the order you apply in matters',
        blocks: [
          { kind: 'p', text: 'Banks set rules on who gets a welcome offer. The one that shapes most plans is Chase’s **5/24 rule**: Chase will usually decline you if you’ve opened five or more personal cards, from any bank, in the past 24 months. So many people get the Chase cards they want first.' },
          {
            kind: 'cards',
            items: [
              { icon: 'wallet', title: 'Chase', tag: '5/24', text: 'Usually declined after five new personal cards in 24 months. Most business cards don’t add to the count.' },
              { icon: 'wallet', title: 'Amex', tag: 'Once per card', text: 'Welcome offers are generally once per card, and some cards rule you out if you’ve had a related one. Amex shows if you qualify before a hard pull.' },
              { icon: 'wallet', title: 'Citi and Capital One', tag: '48 months', text: 'Many offers can be earned again after 48 months.' },
            ],
          },
          { kind: 'p', text: 'There’s more on each bank’s rules in [Card welcome offers and the rules behind them](/rewards/learn/welcome-offer-rules).' },
        ],
      },
      {
        heading: 'Before you apply',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Pay the card off in full every month: interest wipes out any points',
              'Make sure the welcome offer’s spend fits what you’d spend anyway',
              'Check it has no foreign transaction fee if you travel abroad',
              'Look at which [transfer partners](/rewards/transfers) fly from your home airport',
              'Compare cards side by side on our [Cards page](/rewards/cards)',
            ],
          },
          { kind: 'note', title: 'Not financial advice', text: 'This is general information about how rewards cards work. Pick a card that fits your own budget and credit.' },
        ],
      },
    ],
    tools: [T.cards, T.chart, T.wallet],
    updated: UPDATED,
    sources: [SRC.fiveTwentyFour, SRC.issuerRules, SRC.cspOffer],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Earning more
  {
    id: 'welcome-offer-rules',
    section: 'earn',
    title: 'Card welcome offers and the rules behind them',
    blurb: 'How sign-up bonuses work, each bank’s rules on who can earn them, and how to hit the spend safely.',
    cover: { file: 'Paying_with_a_Credit_Card_(28886645201).jpg', path: '1/16', credit: 'Hloom Templates, CC BY' },
    glance: [
      { icon: 'gift', label: 'Biggest earn', value: 'For most people, by far' },
      { icon: 'calendar', label: 'Spend window', value: 'Usually the first 3 months' },
      { icon: 'x', label: 'Watch for', value: 'Once-per-card rules' },
      { icon: 'check', label: 'Golden rule', value: 'Never spend extra to get it' },
    ],
    sections: [
      {
        heading: 'How a welcome offer works',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Apply while the offer is live', text: 'Offers change often. The one shown when you apply is the one you get.' },
              { title: 'Spend the set amount in time', text: 'Usually within the first three months. Purchases count; fees, cash advances and balance transfers don’t.' },
              { title: 'Points arrive after the statement', text: 'Usually after the statement where you crossed the line.' },
            ],
          },
          { kind: 'p', text: 'Current offers, with their end dates, are on our [Bonuses page](/rewards/bonuses) and each [card guide](/rewards/cards).' },
        ],
      },
      {
        heading: 'Each bank’s rules',
        blocks: [
          {
            kind: 'table',
            head: ['Bank', 'The main rule', 'Good to know'],
            rows: [
              ['**Chase**', 'Likely declined after 5 new personal cards in 24 months (5/24)', 'You can now hold Sapphire Preferred and Reserve together, but an offer may not be given if you’ve had that card or its bonus before.'],
              ['**Amex**', 'Generally once per card, per lifetime', 'Some cards also rule you out if you’ve had a related card. Amex tells you before a hard credit pull.'],
              ['**Citi**', 'Often again after 48 months', 'Read the offer terms for the exact card.'],
              ['**Capital One**', 'Some cards: not if you got the bonus in 48 months', 'Venture terms also count a Venture X bonus.'],
              ['**Barclays**', 'Once per card', 'You may not qualify if you have or had the card.'],
            ],
            note: 'Checked December 2026. Banks change these rules without notice, and Chase’s 5/24 is unwritten.',
          },
        ],
      },
      {
        heading: 'Hitting the spend, safely',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Good ways', items: ['Time the card before a big bill you’d pay anyway', 'Prepay insurance, taxes or tuition where cards are taken without a fee', 'Put the household’s normal spending on it for three months', 'Add a partner as an authorized user (their spend counts)'] },
            poor: { title: 'Avoid', items: ['Buying things you don’t need', 'Carrying a balance: interest beats the bonus', 'Gift cards or money orders bought to “spend”: banks can take the bonus back', 'Returning purchases after the bonus posts'] },
          },
          { kind: 'warn', title: 'Banks watch for gaming', text: 'Cards’ terms let banks withhold or claw back bonuses, and close accounts, for spending that looks made up.' },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'Does applying hurt my credit score?', a: 'A new card adds a hard inquiry and lowers your average account age, so scores often dip a little for a while. Paying on time matters far more over time.' },
              { q: 'Do authorized users count for Chase 5/24?', a: 'Yes, cards where you were added as an authorized user count, though some people have had them removed from the count by asking.' },
              { q: 'Should I wait for a bigger offer?', a: 'If you don’t need the card now, often yes. Offers rise and fall during the year. Our Bonuses page shows when a high one ends.' },
            ],
          },
        ],
      },
    ],
    tools: [T.bonuses, T.cards, T.wallet],
    updated: UPDATED,
    sources: [SRC.issuerRules, SRC.fiveTwentyFour, SRC.cspOffer],
    checked: CHECKED,
  },
  {
    id: 'which-card-where',
    section: 'earn',
    title: 'Which card to use where',
    blurb: 'A simple setup that earns more on groceries, dining and travel without a wallet full of cards.',
    cover: { file: 'Aldi_Süd_supermarket_checkout_lanes_in_Franklin,_North_Carolina,_US_14.jpg', path: '2/27', credit: 'Harrison Keely, CC BY' },
    glance: [
      { icon: 'wallet', label: 'Cards you need', value: 'Two or three' },
      { icon: 'utensils', label: 'Most bonus spend', value: 'Dining and groceries' },
      { icon: 'sliders', label: 'The trick', value: 'Points pooled in one program' },
      { icon: 'search', label: 'Unsure?', value: 'Our Best card tool' },
    ],
    sections: [
      {
        heading: 'How bonus categories work',
        blocks: [
          { kind: 'p', text: 'Most travel cards earn extra points in a few categories, like dining, groceries or travel, and a base rate on everything else. Which purchases count is set by the shop’s **merchant category code**, assigned for what the business mainly sells, not by what you bought.' },
          {
            kind: 'cards',
            items: [
              { icon: 'utensils', title: 'Restaurants', text: 'Usually includes takeaway and delivery apps. Bars inside hotels often code as the hotel.' },
              { icon: 'tag', title: 'Groceries', text: 'Supermarkets count; superstores and warehouse clubs often don’t.' },
              { icon: 'plane', title: 'Travel', text: 'Some cards count only flights and hotels booked directly, or only through their own travel site.' },
            ],
          },
        ],
      },
      {
        heading: 'A simple two- or three-card setup',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'One card for bonus categories', text: 'Pick the card that earns most where you spend most, often dining and groceries.' },
              { title: 'One card for everything else', text: 'A card that earns a flat 1.5 to 2 points a dollar on all spending covers the rest.' },
              { title: 'Keep them in the same program', text: 'Two cards from the same bank can pool points into the account that transfers to partners.' },
            ],
          },
          { kind: 'tip', title: 'Put a sticky note on each card', text: 'Write its best categories on the back, or set the default card per shop in your phone’s wallet.' },
        ],
      },
      {
        heading: 'Easy extras on top',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Link cards to the airline’s dining program: you earn twice on the same meal',
              'Start online shopping from an airline or card shopping portal',
              'Use card offers (“spend $X at Y, get points back”) in your card app',
              'Refer friends: most cards pay points for approved referrals',
              'Pay bills like phone and internet on a card that codes them as a bonus',
            ],
          },
          { kind: 'p', text: 'More ideas in [Earning points without flying](/rewards/learn/earn-without-flying).' },
        ],
      },
      {
        heading: 'When it isn’t worth it',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Worth it', items: ['Bills you’d pay anyway, paid in full', 'Shops that take cards with no surcharge', 'Points you have a plan for'] },
            poor: { title: 'Not worth it', items: ['Paying a card fee of 2–3% to earn 1–2 points', 'Carrying a balance', 'Shopping more to earn more'] },
          },
        ],
      },
    ],
    tools: [T.bestCard, T.cards, T.wallet],
    updated: UPDATED,
    sources: [SRC.issuerRules, SRC.amexMcc],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Moving card points
  {
    id: 'transfer-bonuses-explained',
    section: 'transfer',
    title: 'Transfer bonuses: when to jump',
    blurb: 'Banks often add extra miles when you move points to a partner. How to tell a good bonus from bait.',
    cover: { file: 'Sky_Aerial_View_From_Airplane_Window_(Rome_to_Addis_Ababa)_in_2025.01.jpg', path: '3/3e', credit: 'CAPTAIN RAJU, CC0' },
    glance: [
      { icon: 'gift', label: 'What it is', value: 'Extra miles on a transfer' },
      { icon: 'clock', label: 'How long', value: 'Usually a few weeks' },
      { icon: 'check', label: 'Use it', value: 'For an award you’ve found' },
      { icon: 'x', label: 'Skip it', value: 'To stockpile miles' },
    ],
    sections: [
      {
        heading: 'How a bonus works',
        blocks: [
          { kind: 'p', text: 'A transfer bonus adds a percentage on top when you move card points to a partner. With a 25% bonus, 40,000 card points become 50,000 airline miles. Banks run them for a few weeks at a time, often with the same partners a few times a year.' },
          { kind: 'tip', title: 'See what’s live', text: 'Our [Bonuses page](/rewards/bonuses) lists every live bonus and its end date, checked each week.' },
        ],
      },
      {
        heading: 'When to use one',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Jump when', items: ['You’ve found the award and seats are there today', 'The bonus brings a pricey award within your balance', 'You fly that program often and use its miles within months', 'The program usually runs few bonuses'] },
            poor: { title: 'Hold off when', items: ['You have no award in mind: miles lose value over time', 'The partner charges big surcharges on the award you want', 'A different partner books the same seat for fewer points', 'The miles could expire before you use them'] },
          },
        ],
      },
      {
        heading: 'Work it out',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Price the award in every program', text: 'Our [transfer chart](/rewards/transfers) shows which card points can book that airline, and through whom.' },
              { title: 'Divide by the bonus', text: 'Points needed ÷ (1 + bonus). A 60,000-mile award with a 30% bonus needs about 46,200 card points.' },
              { title: 'Compare fees too', text: 'A bonus can’t make up for hundreds in surcharges. See [Award taxes and fuel surcharges](/rewards/learn/award-surcharges).' },
            ],
          },
          { kind: 'p', text: 'The [Transfer calculator](/rewards/tools/transfers) adds live bonuses for you.' },
        ],
      },
      {
        heading: 'A real example',
        blocks: [
          { kind: 'p', text: 'From November 16 to December 30, 2026, Chase added 40% to transfers to Virgin Atlantic Flying Club, more than the 30% Chase has usually offered to Virgin. At 40%, 37,500 Chase points become 52,500 Virgin points, enough for ANA business class one way between the western US and Japan on Virgin’s chart.' },
        ],
      },
      {
        heading: 'Before you move points',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Transfers can’t be undone: Chase says transfers to travel partners are final',
              'Move only what you need: Chase transfers go in steps of 1,000 points',
              'Leave time: most Chase transfers arrive by the next business day, but can take up to 7',
              'Check the bonus end date: it’s the last day to start the transfer, not to book',
            ],
          },
        ],
      },
    ],
    tools: [T.bonuses, T.transfer, T.chart],
    updated: UPDATED,
    sources: [SRC.chaseTransfer, SRC.virginAna, SRC.chaseVirgin, SRC.chaseTimes, SRC.amexTimes],
    checked: '2026-12-18',
  },
  {
    id: 'move-points-safely',
    section: 'transfer',
    title: 'Moving points without mistakes',
    blurb: 'Transfers can’t be undone. Transfer times, name matching and who you can send points to.',
    cover: { file: 'Solex_99_30_padlock_with_keys_(DSCF2659).jpg', path: '6/60', credit: 'Trougnouf, CC BY' },
    glance: [
      { icon: 'x', label: 'Undo?', value: 'Never: transfers are one way' },
      { icon: 'clock', label: 'Most airlines', value: 'Instant' },
      { icon: 'user', label: 'Names', value: 'Must match' },
      { icon: 'check', label: 'Always', value: 'Find the seat first' },
    ],
    sections: [
      {
        heading: 'The order to do it in',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Find the award and check it books', text: 'Search the partner’s own site and get as far as the payment page. If it’s a partner flight, check it isn’t phantom space.' },
              { title: 'Hold it if you can', text: 'Some programs hold awards for a few days. Otherwise move fast.' },
              { title: 'Transfer only what you need', text: 'Round up to the bank’s minimum step, usually 1,000 points.' },
              { title: 'Book as soon as the miles land', text: 'Award seats can go while you wait.' },
            ],
          },
          { kind: 'warn', title: 'There’s no undo', text: 'Once points reach an airline or hotel, they can’t go back to the bank. If the seat vanishes, you’re left holding that program’s miles.' },
        ],
      },
      {
        heading: 'How long transfers take',
        blocks: [
          {
            kind: 'table',
            head: ['From', 'Instant (usually)', 'Slower'],
            rows: [
              ['**Chase**', 'Aeroplan, Flying Blue, British Airways, Iberia, United, Southwest, Virgin Atlantic, JetBlue, Aer Lingus, Hyatt, IHG', 'Marriott 1–2 days; Singapore 1–7 days'],
              ['**Amex**', 'Aeroplan, Flying Blue, British Airways, Delta, Avianca, Cathay, Emirates, JetBlue, Qantas, Qatar, Singapore, Virgin Atlantic, Hilton, Marriott, Choice', 'Iberia 4–24 hours; ANA 2–3 days; Aeromexico 4–5 days'],
            ],
            note: 'Typical times reported in November 2026; Chase’s own page says up to 7 business days. Emirates left Chase in October 2025. Times vary, so leave room before you need the miles.',
          },
          { kind: 'note', title: 'A small fee on some Amex transfers', text: 'Amex charges a federal excise tax offset on transfers to US airlines (Delta, JetBlue): 0.06¢ a point, capped at $99.' },
        ],
      },
      {
        heading: 'Names and who can receive points',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'user', title: 'Names must match', text: 'If your name differs between the bank and the airline (a middle name, a married name), the transfer can stall. Fix it before you need it.' },
              { icon: 'users', title: 'Chase', text: 'To your own accounts, or a spouse or someone else in your household. Chase says most transfers arrive by the next business day, but can take up to 7.' },
              { icon: 'users', title: 'Amex', text: 'To your own accounts, or an authorized user’s, once they’ve been on your card for 90 days.' },
            ],
          },
          { kind: 'tip', title: 'Link accounts early', text: 'Linking a new airline account the first time can take longer. Do it on a quiet day, before a trip is on the line.' },
        ],
      },
      {
        heading: 'Don’t sell or swap points',
        blocks: [
          { kind: 'p', text: 'Buying, selling or moving points to someone outside these rules breaks the banks’ and programs’ terms. Accounts can be closed and the points lost.' },
        ],
      },
    ],
    tools: [T.transfer, T.chart, T.bonuses],
    updated: UPDATED,
    sources: [SRC.chaseTimes, SRC.amexTimes, SRC.chaseTransfer],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Booking awards
  {
    id: 'award-surcharges',
    section: 'book',
    title: 'Award taxes and fuel surcharges',
    blurb: 'Why one award costs $6 in fees and the same seat costs $700 through another program, and which programs pass surcharges on.',
    cover: { file: 'Aircraft_refueling_truck_-_01.jpg', path: 'f/f8', credit: 'Oleg Yunakov, CC BY-SA' },
    glance: [
      { icon: 'banknote', label: 'Always pay', value: 'Government taxes' },
      { icon: 'x', label: 'Sometimes', value: 'Carrier surcharges' },
      { icon: 'check', label: 'No surcharges', value: 'Aeroplan, LifeMiles, JetBlue, United' },
      { icon: 'search', label: 'Check', value: 'Fees before you transfer' },
    ],
    sections: [
      {
        heading: 'Two kinds of fees',
        blocks: [
          { kind: 'p', text: 'Every award ticket has a cash part. Some of it is the same whoever you book with; some of it depends entirely on the program you pay with. Knowing which is which is how you avoid paying hundreds of dollars for a “free” flight.' },
          {
            kind: 'cards',
            items: [
              { icon: 'globe', title: 'Taxes and government fees', tag: 'Everyone pays', text: 'Airport and departure taxes set by governments. Small on US domestic awards (from $5.60), much higher leaving some countries, such as the UK.' },
              { icon: 'plane', title: 'Carrier-imposed surcharges', tag: 'Depends on the program', text: 'Extra cash some airlines add to awards, often called fuel surcharges. Whether you pay depends on both the airline you fly and the program you book with.' },
              { icon: 'banknote', title: 'Booking fees', tag: 'Some programs', text: 'A flat charge some programs add to partner awards, such as Aeroplan’s CA$39 or Atmos’s $20 each way.' },
            ],
          },
        ],
      },
      {
        heading: 'What the difference looks like',
        blocks: [
          { kind: 'p', text: 'The same kind of seat can cost very different amounts of cash depending on how you book it. These are examples AwardWallet priced in July 2026:' },
          {
            kind: 'table',
            head: ['Award', 'Cash to pay'],
            rows: [
              ['China Airlines, booked with JetBlue points', '$5.60'],
              ['China Airlines, booked with Flying Blue miles', 'Over $240'],
              ['British Airways business, booked with AAdvantage miles', '$758.20 ($700 of it carrier fees)'],
              ['British Airways business, New York to London, booked with Atmos points', 'Over $1,000'],
            ],
            note: 'Per person, one way, from AwardWallet’s July 2026 list. Fees change often; the booking page always has the final number.',
          },
        ],
      },
      {
        heading: 'Which programs pass them on',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Surcharges?'],
            rows: [
              ['[Air Canada Aeroplan](/rewards/aeroplan)', 'None, on 45+ partners; a CA$39 partner booking fee per person'],
              ['[Avianca LifeMiles](/rewards/lifemiles)', 'None; $25 a ticket on partner awards'],
              ['[United MileagePlus](/rewards/united)', 'None, on United or partners'],
              ['[JetBlue TrueBlue](/rewards/jetblue), [Southwest](/rewards/southwest)', 'Only normal taxes and fees'],
              ['[American AAdvantage](/rewards/american)', 'None on American and most partners; high on British Airways, moderate on Iberia'],
              ['[Alaska Atmos](/rewards/alaska)', 'A $20 partner fee each way; high taxes on British Airways'],
              ['[British Airways Club](/rewards/british-airways)', 'High on BA, moderate on Iberia; none on American, Alaska, or domestic Qantas and JAL flights'],
              ['[Delta SkyMiles](/rewards/delta)', 'On Delta, Air France, KLM, ITA and Virgin Atlantic flights from Europe and some others; none on Korean Air, Saudia, Kenya Airways and a few more'],
              ['[Flying Blue](/rewards/flying-blue)', 'On every partner except Delta and Aeromexico; raised sharply in March 2026'],
              ['[Virgin Atlantic Flying Club](/rewards/virgin-atlantic)', 'On Virgin, Air France, KLM, Singapore, long-haul ANA and more; none on domestic Delta or Hawaiian'],
              ['[ANA Mileage Club](/rewards/ana)', 'On ANA flights and some partners; none on United, Air New Zealand, Avianca, SAS or Singapore'],
              ['[Singapore KrisFlyer](/rewards/singapore)', 'None on Singapore’s own flights; passed on from some partners such as Lufthansa'],
            ],
            note: 'From AwardWallet’s list of July 2026, with Aeroplan’s and ANA’s own award pages.',
          },
        ],
      },
      {
        heading: 'How to pay less',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Price the same seat in each program that books it ([transfer chart](/rewards/transfers))',
              'Fly a partner that doesn’t add surcharges, or book through a program that doesn’t pass them on',
              'Start in a country with low taxes: leaving the UK costs more than arriving',
              'Count the fees in your value: our [Is it worth it? tool](/rewards/tools/award-value) takes them off',
            ],
          },
          { kind: 'tip', title: 'Fewer points isn’t always cheaper', text: 'A program charging 10,000 fewer miles but $500 more in surcharges is often the worse deal. Get as far as the payment page before you move any points: transfers can’t be undone.' },
        ],
      },
    ],
    tools: [T.worth, T.chart, T.programs],
    updated: UPDATED,
    sources: [SRC.aeroplanPolicy, SRC.anaAwards, SRC.surcharges, SRC.usTaxes],
    checked: '2026-12-18',
  },
  {
    id: 'partner-awards',
    section: 'book',
    title: 'Booking one airline with another’s miles',
    blurb: 'How partner awards work, where to search, and what to do after you’ve booked.',
    cover: { file: 'Alaska_Airlines_tails_LAX_(Quintin_Soloviev).jpg', path: 'd/d6', credit: 'Quintin Soloviev, CC BY-SA' },
    glance: [
      { icon: 'globe', label: 'Works through', value: 'Alliances and partners' },
      { icon: 'search', label: 'Search on', value: 'The program you’ll book with' },
      { icon: 'phone', label: 'Sometimes', value: 'A phone call' },
      { icon: 'check', label: 'After booking', value: 'Get the ticket number' },
    ],
    sections: [
      {
        heading: 'Why it works',
        blocks: [
          { kind: 'p', text: 'Airlines in the same alliance, and many outside them, let each other’s members book their award seats. So United miles can book Lufthansa, and Alaska miles can book Japan Airlines. Often the partner’s seats cost fewer miles than the airline’s own. See [Airline alliances, explained](/rewards/learn/alliances).' },
        ],
      },
      {
        heading: 'Booking it',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Search the program you’ll pay with', text: 'Not the airline you’ll fly. Partners only release some seats, usually the saver ones.' },
              { title: 'Compare a second program', text: 'The same seat is often bookable through two or three programs at very different prices and fees.' },
              { title: 'Call if a seat shows but won’t book', text: 'It may be phantom space. Agents can check it with the operating airline.' },
              { title: 'Book, then get the ticket number', text: 'It starts with the issuing airline’s three digits. You’ll need it to manage the trip.' },
            ],
          },
        ],
      },
      {
        heading: 'What partner awards cost',
        blocks: [
          { kind: 'p', text: 'Many programs price partner flights on their own published chart, separate from their own flights. ANA, for example, uses a zone chart for partner awards. On top of the miles, some programs add a flat partner booking fee, and some pass on the operating airline’s surcharges.' },
          {
            kind: 'table',
            head: ['Program', 'Partner booking fee'],
            rows: [
              ['[Air Canada Aeroplan](/rewards/aeroplan)', 'CA$39 per person'],
              ['[Avianca LifeMiles](/rewards/lifemiles)', '$25 a ticket'],
              ['[Alaska Atmos](/rewards/alaska)', '$20 each way'],
            ],
            note: 'From Aeroplan’s reward policy and AwardWallet’s July 2026 list. Taxes and any surcharges come on top; see [Award taxes and fuel surcharges](/rewards/learn/award-surcharges).',
          },
        ],
      },
      {
        heading: 'After you book',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Find the booking on the operating airline’s site with its own locator code (ask the program for it)',
              'Pick seats and add meals there, not on the program you paid with',
              'Add your frequent flyer number: you may earn miles or status perks on the flight',
              'Check in with the airline you fly',
              'For changes or cancellations, go back to the program you booked with',
            ],
          },
          { kind: 'tip', title: 'Schedule changes', text: 'If the partner changes your flight, the booking program has to fix it. Call them, not the airline you fly.' },
        ],
      },
    ],
    tools: [T.chart, T.spots, T.deals],
    updated: UPDATED,
    sources: [SRC.aeroplanPolicy, SRC.anaPartner, SRC.surcharges, SRC.othersBooking],
    checked: '2026-12-18',
  },
  {
    id: 'change-cancel-awards',
    section: 'book',
    title: 'Changing or cancelling an award',
    blurb: 'Most US programs now refund miles for free. Others charge, or won’t refund partner awards at all.',
    cover: { file: 'Paphos_International_Airport_Check-in_Hall.jpg', path: '8/87', credit: 'TomasNY, CC BY-SA' },
    glance: [
      { icon: 'check', label: 'Free', value: 'United, American, Alaska, Southwest' },
      { icon: 'banknote', label: 'Fee', value: 'Most foreign programs' },
      { icon: 'clock', label: 'Deadline', value: 'Often before departure' },
      { icon: 'calendar', label: 'US trips', value: '24 hours free after booking' },
    ],
    sections: [
      {
        heading: 'What programs charge',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'To change or cancel', 'Good to know'],
            rows: [
              ['**United, American**', 'Free', 'Up to departure.'],
              ['**Alaska Atmos**', 'Free', 'The $20 partner booking fee isn’t refunded.'],
              ['**Southwest**', 'Free', 'Up to 10 minutes before departure.'],
              ['**Delta**', 'Free from North America', 'Basic awards cost miles to redeposit.'],
              ['**JetBlue**', 'Free', 'Taxes come back as travel credit; Blue Basic awards pay a fee.'],
              ['**Aeroplan**', 'Up to CA$100 to change, CA$150 to cancel', 'Super Elite waives.'],
              ['**Flying Blue**', '€70', 'Light awards can’t change; Platinum waives most.'],
              ['**British Airways**', '$55 online', 'At least 24 hours before; Gold waives.'],
              ['**Virgin Atlantic**', '$100 (US)', 'At least 24 hours before; Gold waives.'],
              ['**Iberia**', '€25 on Iberia awards', 'Partner awards can’t be changed or cancelled.'],
            ],
            note: 'From One Mile at a Time’s table of September 2026. Fees are per person.',
          },
        ],
      },
      {
        heading: 'Before you book',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'If plans might change, prefer a program with free cancellation',
              'Note the deadline: some programs need 24 hours or more before departure',
              'For trips to or from the US, most bookings can be cancelled free within 24 hours',
              'Don’t no-show: missing the deadline can lose the miles and the taxes',
            ],
          },
        ],
      },
      {
        heading: 'If the airline changes your flight',
        blocks: [
          { kind: 'p', text: 'A big schedule change or cancellation by the airline usually lets you rebook or cancel for free, even in programs that normally charge. Ask the program you booked with.' },
          { kind: 'tip', title: 'Rebook, don’t cancel', text: 'If the seat you want reopens at a lower price, some free-change programs let you rebook and get the difference back.' },
        ],
      },
    ],
    tools: [T.programs, T.deals, T.worth],
    updated: UPDATED,
    sources: [SRC.awardFees, SRC.aaAwards],
    checked: CHECKED,
  },
  {
    id: 'book-for-others',
    section: 'book',
    title: 'Booking awards for family and friends',
    blurb: 'Most programs let you book anyone with your miles. The exceptions, and how card points can help.',
    cover: { file: 'Athens_International_Airport_check_in_desks.jpg', path: 'c/c3', credit: 'Leonid Mamchenkov, CC BY' },
    glance: [
      { icon: 'users', label: 'US airlines', value: 'Book anyone' },
      { icon: 'x', label: 'Restricted', value: 'ANA, JAL, Korean, Asiana, Cathay' },
      { icon: 'wallet', label: 'Card points', value: 'To yourself or set people' },
      { icon: 'bed', label: 'Hotels', value: 'Add their name as the guest' },
    ],
    sections: [
      {
        heading: 'Airlines that let you book anyone',
        blocks: [
          { kind: 'p', text: 'Most programs, including the big US airlines, have no rule about who flies on the miles you spend. Enter the traveller’s name as it appears on their passport, and their own frequent flyer number.' },
          { kind: 'note', title: 'Card used for the fees', text: 'Some airlines may ask to see the card that paid the taxes at check-in on some routes. If you’re not travelling, ask the program first.' },
        ],
      },
      {
        heading: 'Programs that limit it',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Who you can book'],
            rows: [
              ['**ANA Mileage Club**', 'Family members registered in your account'],
              ['**Japan Airlines**', 'Family up to second-degree kinship'],
              ['**Korean Air**', 'Immediate family'],
              ['**Asiana**', 'Immediate family'],
              ['**Cathay Pacific**', 'Up to five nominees in your Redemption Group (a fee to change them)'],
            ],
            note: 'From point.me, October 2026. Check the program’s rules before you transfer points.',
          },
        ],
      },
      {
        heading: 'Using card points for someone else',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'users', title: 'Chase', text: 'Transfer to your own account, or to a spouse or someone else in your household. Or transfer to yourself and book them with your miles.' },
              { icon: 'users', title: 'Amex', text: 'Transfer to an authorized user’s account after 90 days, or to your own and book for them.' },
              { icon: 'users', title: 'Pooling', text: 'Some airlines and hotels let families pool points. See [Points expiry and family pooling](/rewards/learn/expiry-pooling).' },
            ],
          },
        ],
      },
      {
        heading: 'Hotels',
        blocks: [
          { kind: 'p', text: 'Hotel programs generally let you book a stay with your points and name someone else as the guest. Status perks usually follow the guest’s own status, not yours, unless the program has a gifting perk.' },
        ],
      },
    ],
    tools: [T.chart, T.programs, T.wallet],
    updated: UPDATED,
    sources: [SRC.othersBooking, SRC.chaseTimes, SRC.amexTimes, SRC.chaseTransfer],
    checked: CHECKED,
  },
  {
    id: 'award-pricing-types',
    section: 'start',
    title: 'Award charts vs dynamic pricing',
    blurb: 'Why one airline’s award never changes price while another’s follows the cash fare, and how to use each.',
    cover: { file: 'ESL_Price_Tag.JPG', path: '7/72', credit: 'Banku, CC BY-SA' },
    glance: [
      { icon: 'table', label: 'Fixed chart', value: 'Many partner awards' },
      { icon: 'trending', label: 'Dynamic', value: 'Delta, own flights at US airlines' },
      { icon: 'check', label: 'Chart wins', value: 'When cash is dear' },
      { icon: 'tag', label: 'Dynamic wins', value: 'When cash is cheap' },
    ],
    sections: [
      {
        heading: 'Two ways to set a price',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'table', title: 'Award chart', tag: 'Fixed', text: 'A set price by region, distance or zone. A $6,000 business seat and a $3,000 one cost the same points. Partner awards at American and Aeroplan work this way.' },
              { icon: 'trending', title: 'Dynamic pricing', tag: 'Follows cash', text: 'The points price moves with the fare. Cheap flights are cheap in points; busy dates can cost several times more. Delta prices this way, as do United and American on their own flights.' },
            ],
          },
        ],
      },
      {
        heading: 'Getting the best from each',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Award charts', items: ['Holidays, last-minute and premium cabins, when cash is dear', 'Partner seats, released as saver space', 'Long trips priced by region, not distance'] },
            poor: { title: 'Dynamic pricing', items: ['Cheap economy fares and sales', 'Flexible dates: search a whole month', 'Short flights where the cash fare is low'] },
          },
          { kind: 'tip', title: 'Same airline, both ways', text: 'Your own airline’s flights may be dynamic, while a partner program books the same seat from a chart. Check both. The [transfer chart](/rewards/transfers) shows who books which airline.' },
        ],
      },
      {
        heading: 'Hotels too',
        blocks: [
          { kind: 'p', text: 'Marriott, Hilton and IHG price award nights by demand. Hyatt still uses a chart, with five price levels per category since May 2026. See [Hyatt’s award levels](/rewards/learn/hyatt-award-levels).' },
        ],
      },
    ],
    tools: [T.worth, T.search, T.chart],
    updated: UPDATED,
    sources: [SRC.hyattLevels, SRC.surcharges, SRC.hyattNews],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Status, upgrades and lounges
  {
    id: 'how-upgrades-work',
    section: 'status',
    title: 'How upgrades really work',
    blurb: 'Who gets upgraded first, when the list clears, and which tickets can’t be upgraded at all.',
    cover: { file: 'KLM_World_Business_Class_Seat.jpg', path: 'e/e3', credit: 'GreenPanther1234, CC BY' },
    glance: [
      { icon: 'up', label: 'Free upgrades', value: 'Elite members, mostly domestic' },
      { icon: 'x', label: 'Never', value: 'Basic economy' },
      { icon: 'list', label: 'Order', value: 'Status tier first' },
      { icon: 'clock', label: 'Clears', value: 'Up to 5 days before' },
    ],
    sections: [
      {
        heading: 'Three kinds of upgrade',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'up', title: 'Complimentary', tag: 'Status', text: 'Free upgrades for elite members, mainly on flights within North America, when seats are left.' },
              { icon: 'gift', title: 'Upgrade certificates', tag: 'Top tiers', text: 'Instruments for longer flights: American’s systemwide upgrades, United’s PlusPoints and Delta’s Choice Benefits upgrades.' },
              { icon: 'banknote', title: 'Paid or bid', tag: 'Anyone', text: 'Cash or miles offers at booking or check-in, and bid-for-upgrade auctions at many international airlines.' },
            ],
          },
        ],
      },
      {
        heading: 'Who goes first',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Status tier', text: 'Top tiers clear first, then the next tier down.' },
              { title: 'Then a tie-breaker', text: 'At Delta: the cabin and fare you bought, Million Miler status, the Reserve card, spend this year, then when you asked. At American: Loyalty Points, then fare and booking time.' },
              { title: 'Certificates beat free upgrades', text: 'At American, systemwide and mileage upgrades clear before complimentary ones.' },
            ],
          },
        ],
      },
      {
        heading: 'When the list clears',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Top tier', 'Lowest tier'],
            rows: [
              ['**Delta** (First, US 50)', '120 hours before (Diamond, Platinum)', '24 hours (Silver)'],
              ['**American**', '100 hours (Executive Platinum)', '24 hours (Gold)'],
            ],
            note: 'From the airlines’ own pages, December 2026.',
          },
        ],
      },
      {
        heading: 'Tickets that can and can’t be upgraded',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Usually eligible', items: ['Standard economy fares', 'Award tickets at Delta and American', 'Comfort and premium economy fares'] },
            poor: { title: 'Not eligible', items: ['Basic economy at Delta', 'Basic economy at American, bought from May 18, 2026', 'Many tickets booked through other airlines'] },
          },
          { kind: 'tip', title: 'Bring a companion', text: 'American can upgrade one companion on the same booking with you.' },
        ],
      },
    ],
    tools: [T.status, T.programs, T.search],
    updated: UPDATED,
    sources: [SRC.aaUpgrades, SRC.deltaUpgrades],
    checked: CHECKED,
  },
  {
    id: 'lounge-access-ways',
    section: 'status',
    title: 'Every way into an airport lounge',
    blurb: 'Your ticket, your status, your card, or a day pass: which gets you in where, and the limits that catch people out.',
    cover: { file: 'Naples_airport_lounge_in_the_early_early_morning_(8751212170).jpg', path: 'b/b4', credit: 'Angelo DeSantis, CC BY' },
    glance: [
      { icon: 'plane', label: 'Business class', value: 'Usually included' },
      { icon: 'up', label: 'Alliance status', value: 'On international trips' },
      { icon: 'wallet', label: 'Cards', value: 'Priority Pass and own lounges' },
      { icon: 'x', label: 'Catch', value: 'Visit caps and guest fees' },
    ],
    sections: [
      {
        heading: 'Four ways in',
        blocks: [
          {
            kind: 'table',
            head: ['Way in', 'What it opens', 'Good to know'],
            rows: [
              ['**Your ticket**', 'The airline’s and partners’ lounges', 'Business and first on international flights; domestic first often doesn’t.'],
              ['**Alliance status**', 'Partner lounges worldwide', 'Star Gold, oneworld Sapphire and Emerald, SkyTeam Elite Plus, usually on international trips.'],
              ['**A travel card**', 'Priority Pass, the bank’s own lounges', 'Amex Centurion, Chase Sapphire, Capital One lounges and more.'],
              ['**A membership or day pass**', 'That one network', 'Airline clubs sell yearly memberships and sometimes day passes.'],
            ],
          },
        ],
      },
      {
        heading: 'Limits that catch people out',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'clock', title: 'Visit caps', tag: 'Example', text: 'Amex Platinum gets 10 Delta Sky Club visits a year (February to January), on same-day Delta flights, not basic economy. More visits cost extra.' },
              { icon: 'users', title: 'Guest fees', tag: 'Example', text: 'Centurion Lounges charge for most guests unless you spend $75,000 a year on the card.' },
              { icon: 'calendar', title: 'Time rules', text: 'Many lounges only let you in a few hours before departure, and some close early.' },
            ],
          },
          { kind: 'note', title: 'Checked December 2026', text: 'Card lounge rules change often. Our [Lounges page](/flights/lounges) shows who gets in, lounge by lounge.' },
        ],
      },
      {
        heading: 'Before you go',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Enrol in Priority Pass from your card’s site: it isn’t automatic',
              'Check the lounge is airside in your terminal, not before security',
              'Bring your boarding pass for a same-day flight',
              'Look for restaurant credits in Priority Pass: not every card includes them',
            ],
          },
        ],
      },
    ],
    tools: [T.lounges, T.cards, T.wallet],
    updated: UPDATED,
    sources: [SRC.amexLounges, SRC.amexPlat],
    checked: CHECKED,
  },
  {
    id: 'lifetime-status',
    section: 'status',
    title: 'Lifetime status: is it worth it?',
    blurb: 'What a million miles or ten years of nights earns at United, American, Marriott, Hilton and Hyatt.',
    cover: { file: 'United_Airlines_tails_@_ORD,_October_12,_2011_(6301853044).jpg', path: '0/0f', credit: 'Aero Icarus, CC BY-SA' },
    glance: [
      { icon: 'plane', label: 'Airlines', value: 'Usually 1 million flown miles' },
      { icon: 'bed', label: 'Hotels', value: 'Years of top status + nights' },
      { icon: 'clock', label: 'Time', value: 'Often 15 years or more' },
      { icon: 'x', label: 'Catch', value: '“Lifetime” rules change' },
    ],
    sections: [
      {
        heading: 'What it takes',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Lifetime tier', 'What it takes'],
            rows: [
              ['**United**', 'Premier Gold', '1 million miles flown on United; higher tiers at 2, 3 and 4 million'],
              ['**American**', 'Gold, then Platinum', '1 million miles for Gold; about 2 million for Platinum'],
              ['**Marriott**', 'Lifetime Platinum', '600 nights and 10 years at Platinum or above'],
              ['**Hilton**', 'Lifetime Diamond', '10 years at Diamond and 1,000 nights'],
              ['**Hyatt**', 'Lifetime Globalist', '1 million base points, roughly $200,000 of stays'],
            ],
            note: 'Thresholds from The Points Guy’s lifetime status guide; programs can change them.',
          },
        ],
      },
      {
        heading: 'Is it worth chasing?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Makes sense if', items: ['You’re already close because you travel for work', 'You fly one airline from a hub and will for years', 'Lifetime perks would save you buying status each year'] },
            poor: { title: 'Doesn’t if', items: ['It means flying or staying more than you would anyway', 'A card already gives you mid-tier status', 'Your airline might change hubs or partners'] },
          },
          { kind: 'warn', title: '“Lifetime” has limits', text: 'Programs revise lifetime benefits. From 2027, a United 1 Million Miler’s companion gets Premier Gold rather than the member’s full status.' },
        ],
      },
      {
        heading: 'Count it right',
        blocks: [
          { kind: 'p', text: 'Airline lifetime tiers mostly count miles flown on the airline itself, not card spending or partner flights. Your airline’s account usually shows your lifetime total. Our [Status calculator](/rewards/tools/status) shows how far you are from the next yearly tier.' },
        ],
      },
    ],
    tools: [T.status, T.programs, T.wallet],
    updated: UPDATED,
    sources: [SRC.lifetime, SRC.unitedCompanion, SRC.aaUpgrades],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Hotel points
  {
    id: 'free-night-certificates',
    section: 'hotel',
    title: 'Getting the most from free night certificates',
    blurb: 'The yearly free nights from hotel cards: caps, top-ups, expiry, and where they go furthest.',
    cover: { file: 'Hotel_Room_Magnetic_Stripe_Key_Card_-_Sheraton_(43777103072).jpg', path: '4/47', credit: 'Tony Webster, CC BY' },
    glance: [
      { icon: 'calendar', label: 'Use within', value: 'About 12 months' },
      { icon: 'plus', label: 'Top up', value: 'Marriott and IHG, yes' },
      { icon: 'x', label: 'No top-up', value: 'Hyatt' },
      { icon: 'check', label: 'Best use', value: 'Pricey nights near the cap' },
    ],
    sections: [
      {
        heading: 'How each program’s works',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'What it covers', 'Top up with points?'],
            rows: [
              ['[Marriott](/rewards/marriott)', 'A night up to the certificate’s value (35,000, 50,000 or 85,000 points, by card)', 'Yes, up to 25,000 points (raised from 15,000 in March 2026)'],
              ['[IHG](/rewards/ihg)', 'A night up to 50,000 points on the Premier card since its 2026 refresh', 'Yes, any amount. The business card cap rises to 50,000 from January 2027'],
              ['[Hyatt](/rewards/hyatt)', 'Any standard room in categories 1–4 (or 1–7 for some certificates)', 'No'],
              ['[Hilton](/rewards/hilton)', 'A standard room at most hotels, with no points cap', 'Not needed'],
            ],
            note: 'Checked December 2026. Read your certificate’s own terms: older ones can differ.',
          },
        ],
      },
      {
        heading: 'Using one well',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Note the expiry the day it arrives', text: 'Most last about 12 months from issue. Put a reminder two months before.' },
              { title: 'Aim near the cap', text: 'A certificate is worth the points the night would cost. Using a 35,000 one on a 12,000-point night wastes most of it.' },
              { title: 'Top up if it lands a much better hotel', text: 'Adding a few thousand points to reach a hotel twice the price is often good value.' },
              { title: 'Pair it with a points stay', text: 'Marriott won’t mix a certificate and points nights in one reservation: book them separately.' },
            ],
          },
        ],
      },
      {
        heading: 'Good to know',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Cancelling returns the certificate, and its top-up points, under normal rules',
              'Certificates usually can’t be extended once they expire',
              'Resort fees: Hilton and Hyatt waive them on award nights; Marriott doesn’t',
              'Weekend and holiday nights are where capped certificates shine',
            ],
          },
        ],
      },
    ],
    tools: [T.hotelPoints, T.cards, T.wallet],
    updated: UPDATED,
    sources: [SRC.marriottTopUp, SRC.ihgCert, SRC.hyattChanges, SRC.ihgCard, SRC.hyattCard, SRC.boundless],
    checked: CHECKED,
  },
  {
    id: 'hyatt-award-levels',
    section: 'hotel',
    title: 'Hyatt’s award levels, explained',
    blurb: 'Since May 2026 each Hyatt category has five prices, from Lowest to Top. What changed and how to pay less.',
    cover: { file: 'Bed_in_hotel_room_4.jpg', path: '0/06', credit: 'Kurt Kaiser, CC0' },
    glance: [
      { icon: 'table', label: 'Still a chart', value: 'Not dynamic' },
      { icon: 'list', label: 'Levels', value: 'Lowest, Low, Moderate, Upper, Top' },
      { icon: 'calendar', label: 'Since', value: 'May 2026' },
      { icon: 'check', label: 'Certificates', value: 'Unchanged' },
    ],
    sections: [
      {
        heading: 'What changed',
        blocks: [
          { kind: 'p', text: 'World of Hyatt used to have three prices per category: off-peak, standard and peak. Since May 2026, each of its 8 categories has five levels instead: **Lowest, Low, Moderate, Upper and Top**. Prices inside one category can now differ by up to about three times. All-inclusive resorts have their own chart, categories A to F.' },
          {
            kind: 'cards',
            items: [
              { icon: 'down', title: 'Cheaper at the bottom', text: 'Category 1 starts at 3,000 points at the Lowest level, down from 3,500 off-peak.' },
              { icon: 'up', title: 'Dearer at the top', text: 'A category 8 night at the Top level costs 75,000 points, up from 45,000 at peak.' },
              { icon: 'table', title: 'Still a chart', text: 'Hyatt kept published prices rather than following cash rates. Higher levels are being phased in.' },
            ],
          },
        ],
      },
      {
        heading: 'How to pay less',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Search a week or two either side: midweek and off-season nights often sit at a lower level',
              'Check the hotel’s calendar view, which shows the level by night',
              'Split a stay if one night jumps to a higher level and paying cash for it is cheaper',
              'Book early: stays booked before a change kept their price',
            ],
          },
        ],
      },
      {
        heading: 'What didn’t change',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Category 1–4 and 1–7 free night certificates work at any hotel in their range, whatever the level',
              'Certificates still can’t be topped up with points',
              'Chase points still move to Hyatt 1:1, usually instantly',
            ],
          },
          { kind: 'p', text: 'More on hotel points in [Getting more from hotel points](/rewards/learn/hotel-points).' },
        ],
      },
    ],
    tools: [T.hotelPoints, T.worth, T.transfer],
    updated: UPDATED,
    sources: [SRC.hyattLevels, SRC.hyattChanges, SRC.chaseTimes, SRC.hyattNews],
    checked: CHECKED,
  },

  // ------------------------------------------------------------------ Keeping your points safe
  {
    id: 'closing-a-card',
    section: 'keep',
    title: 'Closing a card without losing points',
    blurb: 'Bank points can vanish when the card closes. Airline and hotel points don’t. What to do first.',
    cover: { file: 'Pair_of_scissors_with_black_handle,_2015-06-07.jpg', path: '7/76', credit: 'Crisco 1492, CC BY-SA' },
    glance: [
      { icon: 'x', label: 'At risk', value: 'Bank points left on the card' },
      { icon: 'check', label: 'Safe', value: 'Airline and hotel points' },
      { icon: 'refresh', label: 'Better', value: 'Downgrade instead' },
      { icon: 'calendar', label: 'Timing', value: 'Around the annual fee' },
    ],
    sections: [
      {
        heading: 'What happens to your points',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Points when it closes'],
            rows: [
              ['**Airline or hotel card**', 'Safe: they’re already in your airline or hotel account'],
              ['**Chase Sapphire, Freedom**', 'Points on that card can be lost: move them first'],
              ['**Amex Membership Rewards**', 'Lost, unless you keep another card that earns them'],
              ['**Capital One, Citi**', 'At risk: use or move them first, unless another card earns the same points'],
            ],
            note: 'Checked December 2026. Read your bank’s terms before closing.',
          },
        ],
      },
      {
        heading: 'Before you close it',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Move the points', text: 'To another card from the same bank, to a partner you’ll use, or book travel with them.' },
              { title: 'Ask about a downgrade', text: 'Switching to a no-fee card in the same family keeps your credit history, and often lets you keep points.' },
              { title: 'Mind the fee date', text: 'Many banks refund the annual fee if you close within about 30 days of it posting.' },
              { title: 'Use any credits first', text: 'Travel credits and free night certificates usually end with the card.' },
            ],
          },
        ],
      },
      {
        heading: 'Good to know',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Closing a card can raise your credit use and lower your score for a while',
              'A closed card still counts toward Chase 5/24 for 24 months after you opened it',
              'Opening and closing the same card quickly can make banks wary of future offers',
            ],
          },
        ],
      },
    ],
    tools: [T.wallet, T.chart, T.cards],
    updated: UPDATED,
    sources: [SRC.closing, SRC.fiveTwentyFour, SRC.chaseExpire],
    checked: CHECKED,
  },
  {
    id: 'account-safety',
    section: 'keep',
    title: 'Keeping your points accounts safe',
    blurb: 'Points are stolen like money. How it happens, the five things that stop it, and what to do if it does.',
    cover: { file: 'Google_Titan_Security_Key_-_Two_Factor_Authentication_(47400104011).jpg', path: '8/8f', credit: 'Tony Webster, CC BY' },
    glance: [
      { icon: 'lock', label: 'Most important', value: 'A different password each' },
      { icon: 'shield', label: 'Turn on', value: 'Two-step sign-in' },
      { icon: 'mail', label: 'Watch for', value: '“Points expiring” emails' },
      { icon: 'clock', label: 'Check', value: 'Balances monthly' },
    ],
    sections: [
      {
        heading: 'How points get stolen',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'lock', title: 'Reused passwords', text: 'Passwords leaked from one company’s breach are tried on airline and hotel sites.' },
              { icon: 'mail', title: 'Fake messages', text: 'Emails and texts that look like your airline, often about expiring points or a prize, asking you to sign in.' },
              { icon: 'banknote', title: 'Quick cash-outs', text: 'Thieves book flights or hotels for others, or swap points for gift cards, before you notice.' },
            ],
          },
        ],
      },
      {
        heading: 'Five things that stop it',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Use a different, long password for every program, kept in a password manager',
              'Turn on two-step sign-in wherever the program offers it',
              'Never sign in from a link in a message: open the app or type the site yourself',
              'Check balances and activity once a month, like a bank statement',
              'Don’t give your password to other sites; use our [statement emails](/rewards/learn/statement-emails) to track balances instead',
            ],
          },
        ],
      },
      {
        heading: 'If it happens',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Contact the program now', text: 'Say the activity wasn’t you and ask for the points back. Programs aren’t required to, but usually do.' },
              { title: 'Change the password', text: 'There and on any site that used the same one.' },
              { title: 'Report it', text: 'File a report with the FTC (ReportFraud.ftc.gov) and, if the program refuses to help, with local police.' },
            ],
          },
        ],
      },
    ],
    tools: [T.wallet, T.learn],
    updated: UPDATED,
    sources: [SRC.hacked, SRC.ftcPhishing],
    checked: CHECKED,
  },
  {
    id: 'points-mistakes',
    section: 'keep',
    title: 'Ten points mistakes to avoid',
    blurb: 'The mistakes that cost people the most points, and the simple habit that prevents each.',
    cover: { file: 'Quicksand_warning_sign_Texel_2004.jpg', path: 'a/a7', credit: 'Ralf Schulze, CC BY' },
    glance: [
      { icon: 'x', label: 'Worst', value: 'Transferring before finding a seat' },
      { icon: 'banknote', label: 'Costliest', value: 'Paying interest' },
      { icon: 'clock', label: 'Sneakiest', value: 'Points expiring' },
      { icon: 'check', label: 'Fix', value: 'A plan for every point' },
    ],
    sections: [
      {
        heading: 'Earning mistakes',
        blocks: [
          {
            kind: 'table',
            head: ['Mistake', 'Do this instead'],
            rows: [
              ['**1. Carrying a balance**', 'Pay in full monthly. Interest costs more than points are worth.'],
              ['**2. Spending more to earn more**', 'Earn on what you’d buy anyway.'],
              ['**3. Paying fees you don’t earn back**', 'Review each card’s fee before it posts.'],
              ['**4. Collecting in too many programs**', 'Focus on one or two card programs and the airline you fly most.'],
            ],
          },
        ],
      },
      {
        heading: 'Booking mistakes',
        blocks: [
          {
            kind: 'table',
            head: ['Mistake', 'Do this instead'],
            rows: [
              ['**5. Transferring before finding the seat**', 'Find and, if possible, hold the award first. [Why](/rewards/learn/move-points-safely).'],
              ['**6. Ignoring surcharges**', 'Compare the cash fees across programs. [How](/rewards/learn/award-surcharges).'],
              ['**7. Cheap uses: gift cards, shopping, statement credits**', 'Check value first with [Is it worth it?](/rewards/tools/award-value)'],
              ['**8. Booking non-refundable when plans might change**', 'Pick a program with free changes. [Which](/rewards/learn/change-cancel-awards).'],
            ],
          },
        ],
      },
      {
        heading: 'Keeping mistakes',
        blocks: [
          {
            kind: 'table',
            head: ['Mistake', 'Do this instead'],
            rows: [
              ['**9. Letting points expire**', 'Any small activity resets most clocks. [How](/rewards/learn/expiry-pooling).'],
              ['**10. Hoarding for years**', 'Programs raise prices. Earn and burn for trips you’ll actually take.'],
            ],
          },
          { kind: 'tip', title: 'One habit fixes most of these', text: 'Keep your balances in [your Wallet](/settings/wallet) and give every pile of points a job: a trip, a date, a program.' },
        ],
      },
    ],
    tools: [T.wallet, T.worth, T.learn],
    updated: UPDATED,
    sources: [SRC.surcharges, SRC.awardFees, SRC.closing, SRC.chaseTransfer, SRC.chaseExpire, SRC.aaAwards],
    checked: CHECKED,
  },
  // ------------------------------------------------------------------ Added to fill each section's row
  {
    id: 'authorized-users',
    section: 'earn',
    title: 'Adding authorized users to earn more',
    blurb: 'A card for your partner earns you points on their spending. The perks, the costs, and the catch.',
    cover: { file: 'Departure_Lounge_Pune_Airport_India.jpg', path: 'a/af', credit: 'Randy Breese, CC BY' },
    glance: [
      { icon: 'users', label: 'Points go to', value: 'The main cardholder' },
      { icon: 'banknote', label: 'Cost', value: 'Free on many cards, a fee on premium ones' },
      { icon: 'luggage', label: 'Perks', value: 'Sometimes lounges and status' },
      { icon: 'x', label: 'Catch', value: 'You owe what they spend' },
    ],
    sections: [
      {
        heading: 'How it works',
        blocks: [
          { kind: 'p', text: 'An authorized user gets their own card on your account. What they spend earns points into **your** rewards account, and counts toward a welcome offer’s spend. You’re legally responsible for everything they charge.' },
          {
            kind: 'compare',
            good: { title: 'Good reasons', items: ['A partner’s everyday spending earns in one pot', 'Hitting a welcome offer’s spend sooner', 'Lets you transfer points to their airline account (Chase and Amex rules)', 'Some premium cards give users their own lounge access'] },
            poor: { title: 'Think twice', items: ['Anyone you wouldn’t trust with your credit', 'Premium cards that charge a yearly fee per user, if they won’t use the perks', 'If you’re close to Chase’s 5/24 limit: their card can count on your report'] },
          },
        ],
      },
      {
        heading: 'Perks users can get',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'luggage', title: 'Lounges', text: 'Some premium cards give each user Priority Pass or the bank’s own lounges. Others charge extra for a user’s lounge access.' },
              { icon: 'up', title: 'Status', text: 'A few cards extend hotel status to users. Check the card’s benefits guide.' },
              { icon: 'shield', title: 'Travel cover', text: 'Trip delay and rental car cover often apply when the user pays with their card.' },
            ],
          },
          { kind: 'note', title: 'Fees change', text: 'User fees and perks differ by card and change often, so check the card’s own page before adding someone. Our [card guides](/rewards/cards) list what each card includes.' },
        ],
      },
      {
        heading: 'Good to know',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Amex lets you transfer points to a user’s airline account once they’ve been on the card 90 days',
              'Chase lets you transfer to one household member who is an authorized user',
              'Being a user can help someone build credit, and hurt it if the account goes unpaid',
              'You can remove a user at any time from the card’s app',
            ],
          },
        ],
      },
    ],
    tools: [T.cards, T.transfer, T.wallet],
    updated: UPDATED,
    sources: [SRC.authUsers, SRC.amexTimes, SRC.chaseTimes, SRC.chaseTransfer],
    checked: CHECKED,
  },
  {
    id: 'retention-offers',
    section: 'earn',
    title: 'Ask before you cancel: retention offers',
    blurb: 'Banks often pay you to keep a card when the annual fee comes due. When and how to ask.',
    cover: { file: 'Hand-smartphone-technology-calling.jpg', path: 'f/f7', credit: 'Unknown author, CC0' },
    glance: [
      { icon: 'calendar', label: 'When', value: 'Around the annual fee' },
      { icon: 'chat', label: 'How', value: 'Chat or call' },
      { icon: 'gift', label: 'You may get', value: 'Points, credit or a lower fee' },
      { icon: 'check', label: 'Most generous', value: 'Amex, by many reports' },
    ],
    sections: [
      {
        heading: 'What a retention offer is',
        blocks: [
          { kind: 'p', text: 'When you say you’re thinking of closing a card, the bank may offer something to keep you: bonus points (often for spending a set amount), a statement credit, or a lower annual fee. Offers aren’t guaranteed and differ person to person.' },
        ],
      },
      {
        heading: 'How to ask',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Wait for the annual fee to post', text: 'That’s when banks expect the question. Most refund the fee if you close within about 30 days.' },
              { title: 'Say you’re considering closing', text: 'Not that you want to close. Some phone menus close cards straight away, so ask to speak to someone.' },
              { title: 'Explain why, briefly', text: 'The fee is high for what you use. Mention other cards you hold that do the same job.' },
              { title: 'Compare the offer with the fee', text: 'Value points at our [point values](/rewards/tools/point-values). Take it only if keeping the card still pays.' },
            ],
          },
        ],
      },
      {
        heading: 'If there’s no offer',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Options', items: ['Downgrade to a no-fee card in the same family', 'Keep it a year if the perks still pay for themselves', 'Move points first, then close: see [closing a card](/rewards/learn/closing-a-card)'] },
            poor: { title: 'Avoid', items: ['Closing before moving your bank points', 'Asking several times a year', 'Closing a card in its first year: banks can see it as gaming offers'] },
          },
          { kind: 'note', title: 'Banks differ', text: 'Reports suggest Amex makes offers most often, and Chase more on airline and hotel cards than on Sapphire.' },
        ],
      },
    ],
    tools: [T.cards, T.wallet, T.worth],
    updated: UPDATED,
    sources: [SRC.retention, SRC.closing, SRC.chaseExpire],
    checked: CHECKED,
  },
  {
    id: 'hotel-status-from-cards',
    section: 'status',
    title: 'Hotel status from a credit card',
    blurb: 'Gold, Platinum, even Diamond, just for holding the right card. What each card gives you.',
    cover: { file: 'Kempinski_Hotel_Pool_(8079997285).jpg', path: 'c/c9', credit: 'Ken Doerr, CC BY' },
    glance: [
      { icon: 'up', label: 'Top status by card', value: 'Hilton Diamond (Aspire)' },
      { icon: 'wallet', label: 'Two at once', value: 'Amex Platinum: Hilton + Marriott Gold' },
      { icon: 'calendar', label: 'Lasts', value: 'As long as you hold the card' },
      { icon: 'x', label: 'Not by card', value: 'The very top tiers' },
    ],
    sections: [
      {
        heading: 'What each card gives',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Card', 'Status'],
            rows: [
              ['[Hilton](/rewards/hilton)', 'Hilton Aspire', 'Diamond'],
              ['Hilton', 'Hilton Surpass, Hilton Business', 'Gold (Diamond after $40,000 spend in a year)'],
              ['Hilton', 'Amex Platinum (enrol)', 'Gold'],
              ['[Marriott](/rewards/marriott)', 'Bonvoy Brilliant', 'Platinum'],
              ['Marriott', 'Bonvoy Bevy, Bonvoy Business, Amex Platinum (enrol)', 'Gold'],
              ['[IHG](/rewards/ihg)', 'Premier Select, IHG Business, Sapphire Reserve', 'Platinum'],
              ['IHG', 'IHG Premier', 'Gold'],
              ['[Hyatt](/rewards/hyatt)', 'World of Hyatt card', 'Discoverist; elite nights from spending'],
              ['[Wyndham](/rewards/wyndham)', 'Earner Plus, Earner Business', 'Platinum'],
              ['[Choice](/rewards/choice)', 'Choice Select', 'Platinum'],
            ],
            note: 'From One Mile at a Time, November 2026. Status usually lasts while you hold the card; enrol where it says so.',
          },
        ],
      },
      {
        heading: 'Is card status worth much?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Useful', items: ['Hilton Gold and Diamond: food and drink credit or breakfast at many hotels', 'Late checkout and room upgrades when available', 'Extra points on stays', 'Hilton’s 5th night free on awards, for Silver and up'] },
            poor: { title: 'Limited', items: ['Mid tiers often get only small perks at Marriott and IHG', 'Upgrades depend on the hotel’s day', 'No card gives the very top tiers (Hilton Diamond Reserve, Marriott Titanium or Ambassador)'] },
          },
        ],
      },
      {
        heading: 'Making it count',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Enrol from the card’s benefits page where needed: it isn’t always automatic',
              'Add your member number to every booking, and book direct or through the program',
              'Some cards add elite nights each year, which count toward the next tier',
              'Status can be the starting point for a [status match](/rewards/learn/status-match) at another chain',
            ],
          },
        ],
      },
    ],
    tools: [T.cards, T.status, T.hotelPoints],
    updated: UPDATED,
    sources: [SRC.cardStatus, SRC.freeNights, SRC.aspire, SRC.surpass, SRC.amexPlat, SRC.bevy, SRC.ihgCard],
    checked: CHECKED,
  },
  {
    id: 'when-programs-devalue',
    section: 'keep',
    title: 'When a program raises its prices',
    blurb: 'Points lose value when programs change charts. How to spot it coming and protect what you have.',
    cover: { file: 'Half-deflated_toy_balloon_2017_Aug_02_(1390).jpg', path: 'f/f5', credit: 'Alexey V. Kurochkin, CC BY-SA' },
    glance: [
      { icon: 'down', label: 'Happens', value: 'Most years, somewhere' },
      { icon: 'calendar', label: 'Warning', value: 'Sometimes none' },
      { icon: 'check', label: 'Best defence', value: 'Card points, not airline miles' },
      { icon: 'clock', label: 'Book before', value: 'The change date' },
    ],
    sections: [
      {
        heading: 'What a devaluation looks like',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'up', title: 'Higher prices', text: 'More points for the same award. Hyatt’s May 2026 chart took its top hotel night from 45,000 to 75,000 points.' },
              { icon: 'banknote', title: 'More fees', text: 'Higher surcharges on awards: several European programs raised them during 2025 and 2026.' },
              { icon: 'x', title: 'Fewer seats or perks', text: 'Less saver space, or rules that shut out cheaper fares, like American keeping basic economy from upgrades from May 2026.' },
            ],
          },
        ],
      },
      {
        heading: 'Protecting your points',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Keep most points as flexible card points until you need them',
              'Earn and burn: book trips you’ll take rather than saving for someday',
              'When a change is announced, book before the date: programs usually honour bookings made earlier',
              'Spread across two or three programs so one change doesn’t sink your plans',
              'Watch our [rewards news](/rewards) and program pages for announced changes',
            ],
          },
        ],
      },
      {
        heading: 'Is it time to switch programs?',
        blocks: [
          { kind: 'p', text: 'One change rarely means you should leave a program. Re-run the numbers for the trips you actually take with [Is it worth it?](/rewards/tools/award-value). If a partner now books the same seats for less, move future earning there.' },
        ],
      },
    ],
    tools: [T.worth, T.chart, T.programs],
    updated: UPDATED,
    sources: [SRC.hyattLevels, SRC.hyattChanges, SRC.surcharges, SRC.aaUpgrades],
    checked: CHECKED,
  },
];

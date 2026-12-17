import { CARD_GUIDES, cardGuideHref, cardName, type CardGuide } from './card-guides';
import { REWARDS } from './rewards-data';
import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';
import { cardById } from './wallet';

/**
 * Fourth batch of comparisons (December 2026), for the Compare topics beyond airlines: hotel elite perks and
 * award-night rules, what travel cards include, the kinds of travel insurance, phone plans abroad, PreCheck /
 * Global Entry / CLEAR / NEXUS, and lounge networks. Hotel tiers come from rewards-data.ts and card perks from
 * the card guides, so those tables stay in step with the program and card pages. The rest was checked against
 * the sources listed on each, December 2026; recheck in the weekly slot (fees and guest rules move often).
 */

const L = {
  programs: { href: '/rewards/hotels', icon: 'globe', title: 'Hotel program guides', note: 'Tiers, earning and best uses.' },
  hotelPoints: { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Where your points go furthest.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  hotelTips: { href: '/how-to/hotel-tips', icon: 'lightbulb', title: 'Hotel tips', note: 'Resort fees, late check-out, upgrades.' },
  compareCards: { href: '/rewards/cards', icon: 'wallet', title: 'Compare cards side by side', note: 'Pick 2 to 4 cards: fees, earning, lounges.' },
  bestCard: { href: '/rewards/tools/best-card', icon: 'wallet', title: 'Best card for a purchase', note: 'Which card earns most on it.' },
  cardCover: { href: '/how-to/card-trip-protection', icon: 'shield', title: 'Trip cover from your card', note: 'What your card already covers.' },
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'When to buy and what to check.' },
  insurers: { href: '/how-to/travel-insurance-providers', icon: 'shield', title: 'Insurance companies compared', note: 'Who sells what.' },
  esims: { href: '/how-to/esim-providers', icon: 'wifi', title: 'Travel eSIMs compared', note: 'Airalo, Holafly, Saily and more.' },
  phones: { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
  precheck: { href: '/how-to/precheck-global-entry-clear', icon: 'check', title: 'PreCheck, Global Entry and CLEAR', note: 'How to sign up, step by step.' },
  airports: { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Security, lounges and getting into town.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Find lounges at your airport.' },
  passes: { href: '/how-to/lounge-day-passes', icon: 'tag', title: 'Lounge day passes', note: 'Paying your way in.' },
  wallet: { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Which of your cards open lounges.' },
} satisfies Record<string, Tool>;

const HOTEL_IDS = ['marriott', 'hilton', 'hyatt', 'ihg', 'accor'];
const CHECKED = 'December 2026';

/** A card's name as a link to its guide. */
const cardLink = (g: CardGuide) => {
  const card = cardById(g.id);
  return `[${card ? cardName(card) : g.id}](${cardGuideHref(g.id)})`;
};
const perk = (g: CardGuide, title: RegExp) => g.perks.find((p) => title.test(p.title))?.text ?? '';

export const FOURTH_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Hotels
  {
    id: 'hotel-elite-perks',
    group: 'services',
    title: 'Hotel elite perks compared: breakfast, upgrades and late checkout',
    blurb: 'What each status level actually gets you at Marriott, Hilton, Hyatt, IHG and Accor, and how many nights it takes.',
    cover: { file: '20190129 Sheraton 8950 (40392056993).jpg', path: 'e/e5', credit: 'Ray Swi-hymn, CC BY-SA' },
    keywords: ['hotel elite perks', 'hotel status perks', 'hotel status benefits', 'free breakfast status', 'late checkout status', 'suite upgrade', 'room upgrade status', 'globalist', 'hilton gold', 'hilton diamond', 'marriott platinum', 'marriott gold', 'ihg diamond', 'accor platinum', 'is hotel status worth it', 'hotel elite status', 'status get me', 'elite perks'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'check', label: 'Breakfast soonest', value: 'Hilton Gold (25 nights)' },
      { icon: 'up', label: 'Best top tier', value: 'Hyatt Globalist' },
      { icon: 'clock', label: '4 p.m. checkout', value: 'Marriott Platinum, Hyatt Globalist' },
      { icon: 'wallet', label: 'Shortcut', value: 'Hotel credit cards' },
    ],
    sections: [
      {
        heading: 'Every tier side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Tier', 'Needs', 'What you get'],
            rows: HOTEL_IDS.flatMap((id) => {
              const r = REWARDS.find((x) => x.id === id);
              if (!r?.tiers?.length) return [];
              return r.tiers.map((t, i) => [i === 0 ? `[${r.name}](/rewards/${r.id})` : '', `**${t.name}**`, t.needs, t.perks]);
            }),
            note: 'Nights a calendar year. Perks are the program’s promises; “when available” perks like upgrades depend on the hotel that night. Checked December 2026 against each program’s own pages.',
          },
        ],
      },
      {
        heading: 'What matters most',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'check', title: 'Breakfast', tag: 'Worth the most', text: 'Hilton Gold gives a daily food and drink credit (breakfast outside the US) from 25 nights. Marriott needs Platinum (50 nights) and Hyatt Globalist (60).' },
              { icon: 'clock', title: 'Late checkout', tag: 'Easy to get', text: 'Hyatt Discoverist and Marriott Gold promise 2 p.m.; Marriott Platinum and Hyatt Globalist promise 4 p.m. Elsewhere it’s “when available”.' },
              { icon: 'up', title: 'Suite upgrades', tag: 'Top tiers', text: 'Hyatt Globalist and Marriott Platinum and up can get suites. Hilton Diamond Reserve adds an upgrade you can confirm ahead.' },
            ],
          },
          {
            kind: 'compare',
            good: { title: 'Chase status if', items: ['You stay 25+ nights a year anyway', 'Breakfast for two would cost you $40+ a day', 'One chain has hotels where you go'] },
            poor: { title: 'Don’t bother if', items: ['You stay a handful of nights a year', 'You’d pay more just to stay with one brand', 'A credit card already gives you the tier'] },
          },
          { kind: 'tip', title: 'Status from a card', text: 'Several hotel cards hand out mid or top tiers outright (Hilton Gold or Diamond, Marriott Gold or Platinum, IHG Platinum). See [what travel cards include](/how-to/travel-card-perks).' },
        ],
      },
    ],
    tools: [L.programs, L.status, L.hotelPoints],
    sources: [
      { label: 'The Points Guy: best hotel loyalty programs', url: 'https://thepointsguy.com/guide/best-hotel-loyalty-programs/' },
      { label: 'World of Hyatt', url: 'https://world.hyatt.com' },
    ],
  },
  {
    id: 'hotel-award-nights',
    group: 'services',
    title: 'Free hotel nights compared: fifth night free and resort fees on points',
    blurb: 'Which programs give a night free on longer points stays, and which still charge resort fees when you pay with points.',
    cover: { file: 'Beaches Resort Pool - Turks & Caicos (6709609799).jpg', path: 'a/a5', credit: 'Britt Reints, CC BY' },
    keywords: ['points stay', 'resort fees', 'award stay', 'fifth night free', '5th night free', 'fourth night free', '4th night free', 'stay 5 pay 4', 'resort fee on award', 'resort fees on points', 'resort fee points stay', 'award stay resort fee', 'free night award', 'free night certificate', 'hotel award night', 'longer award stay'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'bed', label: 'Free fifth night', value: 'Marriott, Hilton (status)' },
      { icon: 'bed', label: 'Free fourth night', value: 'IHG cardholders' },
      { icon: 'check', label: 'No resort fee on points', value: 'Hyatt, Hilton' },
      { icon: 'x', label: 'Still charged', value: 'Marriott, IHG, Accor' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Longer points stays', 'Resort fees on points stays'],
            rows: [
              ['[Marriott Bonvoy](/rewards/marriott)', 'Stay 5 nights on points, pay for 4. Every member. Free night certificates don’t count toward the 5.', 'Charged'],
              ['[Hilton Honors](/rewards/hilton)', 'Every fifth night free on standard room rewards, for Silver status and up (10 nights a year, or a Hilton card).', '**Waived**'],
              ['[World of Hyatt](/rewards/hyatt)', 'No free night deal', '**Waived**, on points and free night awards'],
              ['[IHG One Rewards](/rewards/ihg)', 'Every fourth night free on standard room rewards, if you hold an IHG credit card.', 'Charged'],
              ['[ALL Accor](/rewards/accor)', 'No free night deal: points come off the bill like cash.', 'Charged unless part of a prepaid rate'],
              ['Wyndham Rewards', 'No free night deal', 'Meant to be waived, but some hotels still charge (and Caesars hotels always do)'],
              ['Choice Privileges', 'No free night deal', 'Not included; the hotel can charge'],
            ],
            note: 'Points-only standard rooms in each case: points-plus-cash and premium rooms don’t count. Checked December 2026.',
          },
        ],
      },
      {
        heading: 'Making the most of it',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Book the full stay as one award', text: 'Split bookings lose the free night. Book all 4 or 5 nights together, on points only.' },
              { title: 'Check the resort fee before you book', text: 'On Marriott and IHG a $40–50 nightly resort fee can wipe out a cheap points rate. Look at the total, not the points.' },
              { title: 'Use the certificate on the priciest night', text: 'Card free night certificates are capped at a points level. Use one on an expensive weekend night and points for the rest.' },
            ],
          },
          { kind: 'tip', title: 'Resort fee hot spots', text: 'Las Vegas, Hawaii, Florida and the Caribbean. Hyatt and Hilton points stays there skip the fee, which can be worth as much as the room. See [hotel tips](/how-to/hotel-tips).' },
        ],
      },
    ],
    tools: [L.hotelPoints, L.programs, L.hotelTips],
    sources: [
      { label: 'The Points Guy: hotels with free nights on award stays (Dec 2026)', url: 'https://thepointsguy.com/loyalty-programs/free-nights-hotel-award-stays/' },
      { label: 'AwardWallet: resort fees on award stays (Apr 2026)', url: 'https://awardwallet.com/blog/resort-fees-on-award-stays/' },
    ],
  },

  // ---------------------------------------------------------------- Cards and cover
  {
    id: 'travel-card-perks',
    group: 'services',
    title: 'What travel cards include: lounges, free bags and hotel status',
    blurb: 'The travel perks on every card we cover, side by side: which open lounges, which check a bag free, and which give hotel status.',
    cover: { file: 'Bunch of credit cards (49860171753).jpg', path: '4/44', credit: 'Yuri Samoilov, CC BY' },
    keywords: ['free checked bag', 'credit cards', 'card perks', 'travel card perks', 'credit card perks', 'credit card lounge access', 'card with lounge access', 'card with free checked bag', 'free checked bag card', 'card hotel status', 'which card for lounges', 'best travel card', 'travel credit card benefits', 'compare travel cards'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'luggage', label: 'Lounges', value: `${CARD_GUIDES.filter((g) => perk(g, /^Lounges/)).length} of our cards` },
      { icon: 'check', label: 'Free checked bag', value: 'Airline cards' },
      { icon: 'bed', label: 'Hotel status', value: 'Hotel cards, Amex Platinum' },
      { icon: 'wallet', label: 'Side by side', value: 'Our card compare tool' },
    ],
    sections: [
      {
        heading: 'Cards that open lounges',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Lounges'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Lounges/)).map((g) => [cardLink(g), g.fee, perk(g, /^Lounges/)]),
            note: 'From our card guides, checked December 2026. Guest rules differ by network.',
          },
          { kind: 'tip', title: 'Bringing guests?', text: 'Each lounge network has its own guest rules and fees. See [lounge access compared](/how-to/lounge-access-compared).' },
        ],
      },
      {
        heading: 'Cards that check a bag free',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Bags'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Checked bag/)).map((g) => [cardLink(g), g.fee, perk(g, /^Checked bag/)]),
            note: 'Usually only on the card’s own airline, and only when the ticket is paid with the card or booked under your frequent flyer number.',
          },
        ],
      },
      {
        heading: 'Cards that give hotel status',
        blocks: [
          {
            kind: 'table',
            head: ['Card', 'Yearly fee', 'Status'],
            rows: CARD_GUIDES.filter((g) => perk(g, /^Hotel status$/) || (g.kind === 'hotel' && perk(g, /^Status$/))).map((g) => [cardLink(g), g.fee, perk(g, /^Hotel status$/) || perk(g, /^Status$/)]),
            note: 'From our card guides, checked December 2026.',
          },
          { kind: 'tip', title: 'What the tiers get you', text: 'Breakfast, upgrades and late checkout by tier: see [hotel elite perks compared](/how-to/hotel-elite-perks).' },
          { kind: 'tip', title: 'Compare any two cards', text: 'Pick 2 to 4 cards in our [card compare tool](/rewards/cards) to see fees, earning, credits and lounges line by line.' },
          { kind: 'note', title: 'Trip cover too', text: 'Many of these cards also cover delays, lost bags and rental cars when you pay with them. See [trip cover from your card](/how-to/card-trip-protection).' },
        ],
      },
    ],
    tools: [L.compareCards, L.bestCard, L.cardCover],
  },
  {
    id: 'travel-insurance-types',
    group: 'services',
    title: 'Kinds of travel insurance compared',
    blurb: 'Trip cancellation, medical, evacuation, cancel for any reason, annual plans and card cover: what each pays for and who needs it.',
    cover: { file: 'Flughafenfest Innsbruck 2018 (45862061822).jpg', path: '4/49', credit: 'Neuwieser, CC BY-SA' },
    keywords: ['types of travel insurance', 'kinds of travel insurance', 'cancel for any reason', 'cfar', 'travel medical insurance', 'medical evacuation insurance', 'evacuation cover', 'annual travel insurance', 'multi trip insurance', 'trip cancellation insurance', 'trip interruption', 'does medicare cover abroad', 'health insurance abroad', 'what travel insurance do i need'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'shield', label: 'Most bought', value: 'Trip cancellation' },
      { icon: 'plane', label: 'Most important abroad', value: 'Medical + evacuation' },
      { icon: 'refresh', label: 'Cancel for any reason', value: 'Back 50–75%' },
      { icon: 'wallet', label: 'Check first', value: 'Your card’s cover' },
    ],
    sections: [
      {
        heading: 'What each kind pays for',
        blocks: [
          {
            kind: 'table',
            head: ['Kind', 'Pays for', 'Who needs it'],
            rows: [
              ['**Trip cancellation and interruption**', 'Prepaid costs you can’t get back if a listed reason (illness, a death in the family, a hurricane) stops or cuts short the trip.', 'Anyone with big non-refundable bookings'],
              ['**Cancel for any reason (CFAR)**', 'An add-on: 50–75% of the trip cost back whatever the reason. Usually must be bought soon after your first payment, cover the whole trip cost, and be used at least 48 hours before you leave.', 'Trips you might call off for reasons a normal policy won’t accept'],
              ['**Travel medical**', 'Doctors and hospitals abroad. Usually pays after any health plan you have.', 'Anyone leaving the US: most US health plans and Medicare pay little or nothing abroad'],
              ['**Medical evacuation**', 'Getting you to a proper hospital, or home, by air ambulance. This is the bill that can run to six figures.', 'Remote trips, cruises, older travellers'],
              ['**Baggage**', 'Lost, stolen or damaged bags, after the airline pays its part.', 'Nice to have; cards often include it'],
              ['**Annual (multi-trip)**', 'The same kinds of cover for every trip in a year, each up to a set length.', 'Three or more trips a year'],
              ['**Credit card cover**', 'Delay, lost bags, rental cars and sometimes cancellation, when you pay with the card. Rarely medical.', 'Everyone: check it before you buy more'],
            ],
            note: 'From the National Association of Insurance Commissioners’ guide; checked December 2026. Policies differ: read what yours excludes.',
          },
        ],
      },
      {
        heading: 'Picking what you need',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Start with your card', text: 'See what the card you paid with covers. It often handles delays, bags and the rental car.' },
              { title: 'Add medical for trips abroad', text: 'Medical and evacuation cover is cheap compared with the bills it pays, and it’s the gap cards and US health plans leave.' },
              { title: 'Add cancellation for big prepaid trips', text: 'Insure the non-refundable part. Buy soon after booking: some benefits (pre-existing condition waivers, CFAR) need it.' },
              { title: 'Travelling often? Price an annual plan', text: 'One policy for the year can cost less than three single-trip ones.' },
            ],
          },
          { kind: 'warn', title: 'Pre-existing conditions', text: 'Most policies exclude them unless you buy within a short window after your first payment. Ask about the waiver.' },
        ],
      },
    ],
    tools: [L.insurance, L.insurers, L.cardCover],
    sources: [
      { label: 'NAIC: travel insurance', url: 'https://content.naic.org/insurance-topics/travel-insurance' },
      { label: 'InsureMyTrip: cancel for any reason', url: 'https://www.insuremytrip.com/learn/coverages/cancel-for-any-reason.html' },
    ],
  },

  // ---------------------------------------------------------------- Airports and lounges
  {
    id: 'trusted-traveller-programs',
    group: 'services',
    title: 'PreCheck, Global Entry, CLEAR and NEXUS: costs and what each skips',
    blurb: 'Every US fast-lane program side by side: what it costs, how long it lasts, what it gets you past, and which cards pay for it.',
    cover: { file: 'APC and Global Entry Kiosks (15587088629).jpg', path: 'a/a3', credit: 'U.S. Customs and Border Protection, public domain' },
    keywords: ['precheck vs global entry', 'global entry vs precheck', 'clear vs precheck', 'nexus vs global entry', 'sentri', 'global entry cost', 'precheck cost', 'clear cost', 'nexus cost', 'trusted traveller programs', 'trusted traveler programs', 'mobile passport control', 'which is better precheck or global entry', 'is clear worth it'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'check', label: 'Best value', value: 'Global Entry ($120, 5 yrs)' },
      { icon: 'globe', label: 'Fly to Canada a lot', value: 'NEXUS ($120)' },
      { icon: 'wallet', label: 'CLEAR+', value: '$219 a year' },
      { icon: 'tag', label: 'Free option', value: 'Mobile Passport Control' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'Cost', 'Lasts', 'Gets you past', 'Includes PreCheck'],
            rows: [
              ['**TSA PreCheck**', 'About $80–85 to join, $59–78 to renew', '5 years', 'Slow security: shoes, laptop and liquids stay in', '–'],
              ['**Global Entry**', '$120', '5 years', 'The customs line coming home, plus PreCheck', 'Yes'],
              ['**NEXUS**', '$120', '5 years', 'US and Canada border lines, Canadian security lanes, plus Global Entry', 'Yes'],
              ['**SENTRI**', '$120', '5 years', 'The US–Mexico land border, plus Global Entry kiosks', 'Yes'],
              ['**CLEAR+**', '$219 a year (up to 3 adults added for $125 each)', 'Yearly', 'The ID check line, straight to screening', 'No: pair it with PreCheck'],
              ['**Mobile Passport Control**', 'Free', 'Each trip', 'A shorter customs line at many US airports, using the app', 'No'],
            ],
            note: 'Global Entry, NEXUS and SENTRI fees from CBP (since October 2024); children under 18 pay no fee when a parent is a member or applies at the same time. PreCheck fees vary by enrollment company (IDEMIA, Telos, CLEAR). CLEAR+ price from July 2026. Checked December 2026.',
          },
        ],
      },
      {
        heading: 'Which to get',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'globe', title: 'Leave the US even once a year', tag: 'Global Entry', text: 'It costs about $35–40 more than PreCheck and includes it. The customs line home can save an hour.' },
              { icon: 'plane', title: 'Only fly in the US', tag: 'PreCheck', text: 'Cheaper, and the interview is quicker to book.' },
              { icon: 'wallet', title: 'Have a premium card', tag: 'Free', text: 'Many travel cards repay the Global Entry or PreCheck fee every 4–5 years, and Amex Platinum repays CLEAR+.' },
            ],
          },
          { kind: 'tip', title: 'CLEAR and PreCheck together', text: 'CLEAR alone takes you to the front of the normal screening line. With PreCheck too, you skip the ID line and go to the PreCheck lane: the fastest way through at busy airports.' },
        ],
      },
    ],
    tools: [L.precheck, L.airports, L.compareCards],
    sources: [
      { label: 'CBP: Trusted Traveler Programs fee changes', url: 'https://cbp.gov/newsroom/national-media-release/cbp-announces-trusted-traveler-programs-fee-changes' },
      { label: 'TSA: PreCheck renewals', url: 'https://tsa.gov/precheck/renew' },
      { label: 'The Points Guy: CLEAR fee rise (Jul 2026)', url: 'https://thepointsguy.com/news/clear-membership-fee-hike-2026/' },
    ],
  },
  {
    id: 'lounge-access-compared',
    group: 'services',
    title: 'Lounge access compared: Priority Pass, Centurion, airline clubs and bank lounges',
    blurb: 'The lounge networks side by side: how you get in, how many there are, and what guests cost.',
    cover: { file: 'American Express Centurion Lounge - JFK Terminal 4 (54984753321).jpg', path: '5/55', credit: 'Ajay Suresh, CC BY' },
    keywords: ['priority pass vs centurion', 'centurion lounge', 'centurion vs priority pass', 'chase sapphire lounge', 'capital one lounge', 'sky club access', 'lounge guest policy', 'lounge guests', 'which lounge network', 'best lounge card', 'lounge networks', 'how to get lounge access', 'admirals club vs sky club'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'globe', label: 'Most lounges', value: 'Priority Pass (1,600+)' },
      { icon: 'luggage', label: 'Nicest US lounges', value: 'Centurion, Sapphire, Capital One' },
      { icon: 'users', label: 'Free guests', value: 'Sapphire Reserve: 2' },
      { icon: 'tag', label: 'Guests elsewhere', value: '$27–50 each' },
    ],
    sections: [
      {
        heading: 'The networks',
        blocks: [
          {
            kind: 'table',
            head: ['Network', 'How you get in', 'Guests'],
            rows: [
              ['**Priority Pass**', 'Many travel cards, or a paid membership. 1,600+ lounges worldwide, plus some restaurants.', 'Depends on how you got it; some lounges take no guests, and crowded ones turn people away'],
              ['**Amex Centurion**', 'Amex Platinum (and Business Platinum, Delta Reserve when flying Delta), at big US hubs and a few abroad.', '$50 an adult, $30 a child 2–17; 2 free after $75,000 a year on the card'],
              ['**Chase Sapphire Lounges**', 'Sapphire Reserve. A handful of big airports. Priority Pass members get one visit a year.', '2 free, then $27 each'],
              ['**Capital One Lounges**', 'Venture X. A handful of big airports, plus smaller Landings.', '$45 an adult, $25 a child; 2 free after $75,000 a year'],
              ['**Airline clubs** (Admirals, United, Sky Club, Alaska)', 'A membership, the airline’s premium card, top status on long trips, or a business class ticket.', 'Set by each airline; Sky Club visits from Amex Platinum are limited to 10 a year'],
            ],
            note: 'From the card issuers’ guest rules as reported by The Points Guy (April 2026). Children under 2 are free everywhere. Checked December 2026.',
          },
        ],
      },
      {
        heading: 'Which suits you',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'globe', title: 'You fly all over', tag: 'Priority Pass', text: 'Nothing else comes close abroad. Most premium cards include it.' },
              { icon: 'luggage', title: 'You use one big US hub', tag: 'Bank lounge', text: 'If your airport has a Centurion, Sapphire or Capital One lounge, that card’s lounge will beat the Priority Pass options there.' },
              { icon: 'plane', title: 'You fly one airline', tag: 'Airline club', text: 'A co-brand card with club membership covers you at every hub, but usually only when flying that airline.' },
            ],
          },
          { kind: 'tip', title: 'Check before you go', text: 'Add your cards to the [Wallet](/settings/wallet) and every lounge page shows whether you get in.' },
        ],
      },
    ],
    tools: [L.lounges, L.passes, L.wallet],
    sources: [{ label: 'The Points Guy: credit card guest policies for lounges (Apr 2026)', url: 'https://thepointsguy.com/guide/credit-card-guest-policies-for-airport-lounges' }],
  },

  // ---------------------------------------------------------------- On the go
  {
    id: 'phone-plans-abroad',
    group: 'services',
    title: 'Using your phone abroad: carrier plans vs eSIMs',
    blurb: 'Verizon, AT&T, T-Mobile and Google Fi roaming side by side, against a travel eSIM or a local SIM.',
    cover: { file: '202504 Sim cards sold in Sham Shui Po, Hong Kong 01.jpg', path: '7/73', credit: 'Jonashtand, CC BY-SA' },
    keywords: ['phone abroad', 'phone plan abroad', 'international phone plan', 'international roaming', 'roaming charges', 'verizon travelpass', 'travelpass', 'att international day pass', 'international day pass', 't-mobile international', 'tmobile abroad', 'google fi abroad', 'roaming vs esim', 'cell phone abroad', 'data abroad'],
    checked: CHECKED,
    updated: CHECKED,
    glance: [
      { icon: 'wifi', label: 'Included free', value: 'T-Mobile, Google Fi' },
      { icon: 'tag', label: 'Verizon / AT&T', value: '$12 a day' },
      { icon: 'check', label: 'Cheapest data', value: 'Travel eSIM' },
      { icon: 'lightbulb', label: 'Tip', value: 'Keep your number on' },
    ],
    sections: [
      {
        heading: 'Your carrier abroad',
        blocks: [
          {
            kind: 'table',
            head: ['Carrier', 'What it costs abroad', 'Good to know'],
            rows: [
              ['**Verizon** TravelPass', '$12 a day (most countries), $6 in Mexico and Canada', 'Only charged on days you use the phone. Fast data stops after 5 GB, then slows'],
              ['**AT&T** International Day Pass', '$12 a day, $6 for each extra line', 'At most 10 days charged per bill, then free for the rest of that bill. Mexico and Canada free on most plans'],
              ['**T-Mobile**', 'Included on most plans', 'Experience More gets 5 GB fast data in 215+ countries, Beyond 15 GB; Essentials is slow (256 kbps). Passes from $5 a day'],
              ['**Google Fi**', 'Included', 'Unlimited Premium includes 50 GB in 200+ places; Flexible charges $10 a GB'],
            ],
            note: 'Plus taxes. Checked December 2026 against Verizon’s and AT&T’s own pages and Tom’s Guide (October 2026).',
          },
        ],
      },
      {
        heading: 'Carrier plan, eSIM or local SIM',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'wifi', title: 'Carrier plan', tag: 'Easiest', text: 'Nothing to set up, and your number works as normal. Fine for a few days; a week on a day pass gets expensive.' },
              { icon: 'check', title: 'Travel eSIM', tag: 'Cheapest data', text: 'Buy data before you go for a few dollars a GB. Keep your own line on for texts and codes. See [eSIMs compared](/how-to/esim-providers).' },
              { icon: 'pin', title: 'Local SIM', tag: 'Long stays', text: 'Best value for a month or more in one country. Needs a passport in many places, and a phone with a free SIM slot.' },
            ],
          },
          { kind: 'warn', title: 'Turn off data roaming on your main line', text: 'If you use an eSIM for data, switch off roaming on your home line, or one stray app update can start a $12 day.' },
        ],
      },
    ],
    tools: [L.esims, L.phones, L.wallet],
    sources: [
      { label: 'Verizon: TravelPass', url: 'https://www.verizon.com/travelpass' },
      { label: 'AT&T: International Day Pass terms', url: 'https://att.com/international/day-pass/terms-conditions' },
      { label: 'Tom’s Guide: best international phone plans (Oct 2026)', url: 'https://www.tomsguide.com/us/wireless-carriers-international-travel-plans,review-4327.html' },
    ],
  },
];

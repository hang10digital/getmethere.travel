import { CFAR, COMPREHENSIVE, MEDICAL_PER_DAY } from './insurance-costs';
import { PREGNANCY_CDC, PREGNANCY_RULES } from './pregnancy-rules';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 10, part 1 (December 18, 2026): tipping, whether travel insurance is worth it, when to book
 * flights, flying while pregnant and travelling with kids. Every fact was read on the page in `sources` on
 * PLAN_READ (US Labor Department, gov.uk, Japan's tourism board, Wikipedia's tipping customs list, the CDC, the
 * FAA, the State Department, DOT, airline pages, Google, Expedia, KAYAK, Squaremouth, the NAIC and The Points
 * Guy for cruise gratuities). Joined into CHECKED_HOWTOS.
 */

export const PLAN_READ = '2026-12-18';

// ---------------------------------------------------------------- Tipping

/** Cruise lines' automatic daily gratuities per person, from The Points Guy (October 13, 2026). */
const CRUISE_TIPS: { line: string; cabin: number; suite?: number; bar: string }[] = [
  { line: 'Virgin Voyages', cabin: 22, bar: '—' },
  { line: 'Norwegian', cabin: 20, suite: 25, bar: '20%' },
  { line: 'Viking', cabin: 20, bar: '15%' },
  { line: 'Celebrity', cabin: 19.5, suite: 24.5, bar: '20%' },
  { line: 'Royal Caribbean', cabin: 18.5, suite: 21, bar: '18%' },
  { line: 'Holland America', cabin: 18, suite: 20, bar: '20%' },
  { line: 'Cunard', cabin: 18, suite: 19, bar: '18%' },
  { line: 'Carnival', cabin: 17, suite: 19, bar: '20%' },
];

const money = (v: number) => `$${v % 1 ? v.toFixed(2) : v}`;

const tipping: TravelHowto = {
  id: 'tipping',
  group: 'trip',
  title: 'Tipping around the world: how much to tip, country by country',
  blurb: 'Where tipping is expected (the US, Canada, Mexico), where service is already in the price (France, Denmark), where a tip can cause confusion (Japan, South Korea), service charges to look for on the bill, and what cruise lines add each day.',
  cover: { file: 'Montmartre_cafes,_Paris_27_April_2018.jpg', path: 'f/f7', credit: 'Pedro Szekely, CC BY-SA' },
  keywords: ['tipping', 'gratuity', 'service charge', 'how much to tip', 'do you tip', 'should i tip', 'tip in', 'tipping culture', 'tipping in europe', 'tipping in japan', 'tipping in mexico', 'tipping in the uk', 'tipping in france', 'tipping in italy', 'coperto', 'cruise gratuities', 'cruise tips', 'tip calculator', 'propina'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PLAN_READ,
  glance: [
    { icon: 'utensils', label: 'US restaurants', value: '15–20% before tax' },
    { icon: 'globe', label: 'Most of Europe', value: 'Round up, a little more for great service' },
    { icon: 'x', label: 'Japan, South Korea', value: 'Not customary' },
    { icon: 'check', label: 'Always', value: 'Look for a service charge' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'In the **US and Canada**, tipping at sit-down restaurants is expected: **15–20%** of the bill before tax in the US, **15–18%** in Canada. US law lets employers pay tipped staff as little as **$2.13 an hour** as long as tips bring them to the $7.25 federal minimum, which is why tips there are part of the wage.' },
        { kind: 'p', text: 'In most of **Europe**, service is already paid for: people round up or leave small change, and a bigger tip is a thank-you for great service. In **Japan** and **South Korea** tipping isn’t customary at all, and in **Australia** and **New Zealand** it isn’t expected. Everywhere, check the bill for a service charge before adding anything.' },
        { kind: 'tip', title: 'Work out the tip and split the bill', text: '[Tipping calculator](/resources/tools/tipping): pick the country, type the bill and how many of you there are.' },
      ],
    },
    {
      heading: 'Restaurants, country by country',
      blocks: [
        {
          kind: 'table',
          head: ['Where', 'Sit-down restaurants', 'Good to know'],
          rows: [
            ['**United States**', '15–20% before tax', '10–15% at buffets; larger parties often get a service charge (about 18%)'],
            ['**Canada**', '15–18%', 'Much like the US, less widespread beyond restaurants'],
            ['**Mexico**', '10–15% at mid and upscale places', 'Adding a tip without your OK is illegal; small cafés don’t expect one'],
            ['**UK**', 'Optional', 'A service charge, often 12.5%, is common in London; it counts only if shown before you order'],
            ['**Ireland**', 'Optional', 'Some people tip; card tips must reach staff in full'],
            ['**France**', 'Not expected', 'Service is in the menu price by law; round up, up to 5% for great service'],
            ['**Italy**', 'Uncommon', 'Menus list a coperto (cover) or servizio (service) charge'],
            ['**Spain**', 'Not required', 'Small change at bars; more at upscale places'],
            ['**Germany, Austria**', 'Round up, 5–10%', 'Say the total you want to pay ("stimmt so")'],
            ['**Czech Republic**', 'Round up, about 10%', 'Tell the server the rounded total'],
            ['**Denmark, Iceland**', 'Not expected', 'Denmark includes service by law'],
            ['**Norway, Sweden**', 'Not expected', 'Small change or rounding up for great service'],
            ['**Türkiye**', '5–10%, optional', 'Usually by leaving the change'],
            ['**UAE**', 'Optional but common', 'Higher-end places often add a service charge'],
            ['**India**', 'Not the norm', 'Round up or 5–10% where you want to'],
            ['**Malaysia**', 'Not expected', 'Restaurants may add a 10% service charge'],
            ['**China**', 'No', 'Hotels used to tourists, guides and drivers accept tips'],
            ['**Japan**', 'No', 'Not done in restaurants, bars, taxis or hotels'],
            ['**South Korea**', 'No', 'High-end places include a 10–15% service charge'],
            ['**Australia, New Zealand**', 'Not expected', 'Round up or keep the change if you like'],
          ],
          note: 'From Wikipedia’s list of tipping customs by country (read December 18, 2026), with Japan from its national tourism board and the UK from gov.uk.',
        },
      ],
    },
    {
      heading: 'Read the bill first',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Look for **service charge**, **service compris**, **servizio**, **coperto** or **propina** on the bill or menu.',
            '**UK:** since **1 October 2024**, employers in England, Scotland and Wales must pass all tips, gratuities and service charges to workers without deductions.',
            '**UK:** a service charge is compulsory only if it was shown, or you were told, before the meal.',
            '**Mexico:** a tip added to the bill without your consent breaks consumer law. Ask for it to be taken off.',
            '**US:** large-party bills often already include a service charge of about 18%. Don’t tip twice.',
          ],
        },
        { kind: 'note', title: 'Card screens asking for a tip', text: 'Since late 2022, more US counter-service places show a tip screen before any service, a trend called “tipflation”. Tipping is still voluntary.' },
      ],
    },
    {
      heading: 'Beyond restaurants',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'car', title: 'Taxis', text: 'Usual in the US. In Austria and Australia people round up the fare. In Mexico and Brazil drivers don’t expect a tip; in Japan it isn’t done.' },
            { icon: 'users', title: 'Guides', text: 'In Japan, a private guide used to overseas visitors may accept a tip: put it in an envelope and give it discreetly. In China, guides and drivers accept tips.' },
            { icon: 'bed', title: 'Hotels', text: 'Tips are common for US hotel services. In Australia there’s no tradition of tipping someone like a hotel porter.' },
          ],
        },
        { kind: 'warn', title: 'Casinos in Australia', text: 'Many Australian casinos don’t allow tipping gaming staff. In Tasmania, the law bars them from accepting it.' },
      ],
    },
    {
      heading: 'Cruise gratuities',
      blocks: [
        { kind: 'p', text: 'Most big-ship cruise lines add a daily gratuity for each person to your onboard bill, and a service charge on drinks. Luxury lines such as Regent Seven Seas, Seabourn, Silversea, Oceania and Azamara include gratuities in the fare.' },
        {
          kind: 'bars',
          unit: '$',
          items: CRUISE_TIPS.map((c) => ({ label: c.line, value: c.cabin, ...(c.suite ? { second: c.suite } : {}) })),
          legend: ['Standard cabin', 'Suite'],
          note: 'Automatic gratuity per person per day, from The Points Guy (October 13, 2026). Princess charges $18–20 depending on the cabin.',
        },
        {
          kind: 'table',
          head: ['Cruise line', 'Per person a day', 'On bar bills'],
          rows: CRUISE_TIPS.map((c) => [`**${c.line}**`, c.suite ? `${money(c.cabin)} (suites ${money(c.suite)})` : money(c.cabin), c.bar]),
          note: 'The Points Guy, October 13, 2026. A week for two in a standard Royal Caribbean cabin adds 7 × 2 × $18.50 = $259.',
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How much should I tip in the US?', a: '15–20% of the bill before tax at sit-down restaurants, 10–15% at buffets where staff only bring drinks. Check large-party bills for a service charge first.' },
            { q: 'Do you tip in Japan?', a: 'No. Japan’s tourism board says tipping isn’t common in bars, cafés, restaurants, taxis or hotels. A private guide used to foreign visitors may accept one, given discreetly in an envelope.' },
            { q: 'Do you tip in Europe?', a: 'Usually only a little. Service is included in France and Denmark by law; elsewhere people round up or leave small change, with 5–10% in Germany, Austria and the Czech Republic for good service.' },
            { q: 'Is the UK service charge mandatory?', a: 'Only if it was shown or you were told before the meal. Since October 2024, all of it must go to staff.' },
            { q: 'Do I have to pay cruise gratuities?', a: 'Most big-ship lines add them automatically, $17–22 per person a day on the lines above. Luxury lines include them in the fare.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/tipping', icon: 'banknote', title: 'Tipping calculator', note: 'Tip and split the bill, by country.' },
    { href: '/how-to/money-abroad', icon: 'wallet', title: 'Money abroad', note: 'Cards, cash and exchange rates.' },
    { href: '/resources/countries', icon: 'globe', title: 'Country guides', note: 'Tipping, plugs and entry rules.' },
  ],
  sources: [
    { label: 'Wikipedia: list of tipping customs by country', url: 'https://en.wikipedia.org/wiki/List_of_tipping_customs_by_country' },
    { label: 'US Labor Department: minimum wages for tipped employees (Nov 5, 2026)', url: 'https://www.dol.gov/agencies/whd/state/minimum-wage/tipped' },
    { label: 'gov.uk: tipping laws come into force (Oct 1, 2024)', url: 'https://www.gov.uk/government/news/millions-to-take-home-more-cash-as-tipping-laws-come-into-force' },
    { label: 'Japan National Tourism Organization: tipping in Japan', url: 'https://www.japan.travel/en/plan/tipping-in-japan/' },
    { label: 'The Points Guy: cruise ship tipping (Oct 13, 2026)', url: 'https://thepointsguy.com/guide/cruise-ship-tipping' },
  ],
};

// ---------------------------------------------------------------- Is travel insurance worth it?

const pctRange = (a: number, b: number) => `${Math.round(a * 100)}–${Math.round(b * 100)}%`;

const insurance: TravelHowto = {
  id: 'travel-insurance',
  group: 'before',
  title: 'Is travel insurance worth it? When to buy it, when to skip it, and how to claim',
  blurb: 'Who needs travel insurance and who doesn’t, what you may already have, when to buy (and why a named storm is too late), the free look period, and how to make a claim that gets paid.',
  cover: { file: 'Travel_insurance_vending_machines_at_Haneda_Airport_Terminal_3.jpg', path: 'a/af', credit: 'Momiji.Takinogawa, CC BY-SA' },
  keywords: ['travel insurance', 'is travel insurance worth it', 'do i need travel insurance', 'insurance', 'insured', 'trip cancellation', 'cancel for any reason', 'cfar', 'medical evacuation', 'medevac', 'trip interruption', 'pre-existing', 'policy', 'health cover abroad', 'medical cover', 'travel medical', 'travel insurance claim', 'claim denied', 'free look period', 'when to buy travel insurance', 'schengen insurance', 'hurricane travel insurance'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PLAN_READ,
  glance: [
    { icon: 'check', label: 'Worth it for', value: 'Big prepaid trips, trips abroad' },
    { icon: 'clock', label: 'Buy', value: 'Within 14–21 days of paying' },
    { icon: 'refresh', label: 'Changed your mind?', value: '10–15 day free look' },
    { icon: 'x', label: 'Claims denied', value: 'About 20–30%' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Travel insurance is worth it when you’d lose a lot of money if you cancelled, or when you’re leaving the US: Medicare and most US health plans pay little or nothing abroad, and they won’t pay to fly you to a hospital. It’s often not worth it for a short, refundable trip at home that your health plan covers.' },
        { kind: 'p', text: `A comprehensive plan usually costs **${pctRange(COMPREHENSIVE.low, COMPREHENSIVE.high)}** of your prepaid, non-refundable costs; medical-only plans about **$${MEDICAL_PER_DAY} a day**. Buy soon after your first payment, read the list of covered reasons, and keep every receipt.` },
        { kind: 'widget', id: 'insurance-cost' },
      ],
    },
    {
      heading: 'Worth it, or not?',
      blocks: [
        {
          kind: 'compare',
          good: {
            title: 'Usually worth it',
            items: [
              'Large prepaid, non-refundable costs: tours, cruises, prepaid hotels',
              'Any trip outside the US: Medicare doesn’t cover you, and most US plans won’t pay for medical transport abroad',
              'Remote places and cruises, where an evacuation could cost more than $100,000 (CDC)',
              'A visa that requires it: Schengen visas need medical cover of at least €30,000',
              'Pregnancy: the CDC says many policies don’t cover pregnancy or newborn care abroad, so look for one that does',
            ],
          },
          poor: {
            title: 'Often not needed',
            items: [
              'Refundable fares and hotels you can cancel for free',
              'A short trip at home that your health plan covers',
              'Bag and delay cover you already get from the card you paid with',
              'Bags already covered by your home or renter’s policy',
            ],
          },
        },
        { kind: 'tip', title: 'Check your card first', text: 'Premium travel cards include delay, bag and sometimes cancellation cover when you pay with them. See [trip cover from your credit card](/how-to/card-trip-protection).' },
      ],
    },
    {
      heading: 'When to buy',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Within 14–21 days of your first trip payment', text: 'That’s the window most plans give for cancel for any reason and the pre-existing condition waiver. You also have to insure the full non-refundable cost.' },
            { title: 'Before anything is in the news', text: 'Once a storm is named, a strike announced or unrest under way, it’s a “foreseen event”. Squaremouth says policies usually must be bought at least 24 hours before a storm is named; a policy bought July 15 won’t cover a storm named July 5.' },
            { title: 'Use the free look period', text: 'Most comprehensive plans give 10–15 days (3–21 across all plans) to cancel for a full refund, as long as you haven’t left on the trip.' },
          ],
        },
        { kind: 'note', title: 'Cancel for any reason', text: `CFAR pays back ${pctRange(CFAR.backLow, CFAR.backHigh)} whatever your reason, if you cancel at least 48 hours before you leave. It adds about ${Math.round(CFAR.addLow * 100)}–${Math.round(CFAR.addHigh * 100)}% to the price. Bought in time, it can cover a storm that was named later.` },
      ],
    },
    {
      heading: 'Flight cancelled? The airline pays first',
      blocks: [
        { kind: 'p', text: 'If a US airline cancels your flight or changes it significantly (3+ hours on a domestic trip, 6+ hours abroad, a different airport or more connections) and you don’t accept the alternative, it owes you a cash refund: within **7 business days** for card payments. Insurance helps with what the airline won’t pay, such as a prepaid tour you miss. See [flight delays and cancellations](/how-to/flight-delays-and-cancellations).' },
      ],
    },
    {
      heading: 'How to make a claim that gets paid',
      blocks: [
        {
          kind: 'table',
          head: ['Claim', 'What to send'],
          rows: [
            ['**Every claim**', 'A letter explaining what happened, your itinerary, proof of insurance, proof of payment, and each supplier’s refund or refusal'],
            ['**Cancellation**', 'Written cancellation confirmation from each supplier, plus a doctor’s, accident, employer or other report for the reason'],
            ['**Medical**', 'Treating doctor’s statement, records, itemized bills, and your health plan’s denial or explanation of benefits'],
            ['**Delay or interruption**', 'The airline’s report, your new itinerary and receipts for meals, hotels and essentials'],
            ['**Bags**', 'The airline’s irregularity report, proof of ownership, repair estimates and receipts'],
          ],
          note: 'Squaremouth’s claim documentation checklist (April 2026). Your policy lists its own requirements and deadlines.',
        },
        { kind: 'warn', title: 'Why claims are turned down', text: 'Squaremouth says about 20–30% of claims are denied, most often for missing paperwork. Other reasons: a cause the policy excludes (pre-existing conditions, risky sports, foreseen storms), a missed deadline, or care that wasn’t an emergency.' },
        {
          kind: 'checklist',
          items: [
            'Ask the insurer what’s missing: a “soft” denial just needs more documents.',
            'Appeal in writing before the deadline, often 30, 60 or 90 days. A doctor’s statement helps for medical claims.',
            'Still stuck? File a complaint with your state’s insurance department.',
          ],
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is travel insurance worth it?', a: 'For big prepaid trips and any trip outside the US, usually yes: cancellation cover protects the money you’d lose, and medical and evacuation cover fill the gap US health plans leave abroad. For refundable trips at home, usually not.' },
            { q: 'When should I buy travel insurance?', a: 'Soon after your first trip payment: within 14–21 days if you want cancel for any reason or a pre-existing condition waiver, and always before a storm is named or an event is in the news.' },
            { q: 'Can I cancel a travel insurance policy?', a: 'Yes, during the free look period, usually 10–15 days, for a full refund as long as you haven’t left on the trip.' },
            { q: 'Does travel insurance cover a hurricane?', a: 'Only if you bought the policy before the storm was named (usually at least 24 hours before). After that it’s a foreseen event, unless you have cancel for any reason bought in time.' },
            { q: 'Do I need insurance for a Schengen visa?', a: 'Yes, if you need a visa: medical cover of at least €30,000, valid for the whole stay and every Schengen country. US passport holders don’t need a visa for short stays.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/travel-insurance-types', icon: 'shield', title: 'Types of travel insurance compared', note: 'What each kind covers and costs.' },
    { href: '/how-to/travel-insurance-providers', icon: 'search', title: 'Travel insurance companies', note: 'Who sells which kind of plan.' },
    { href: '/resources/tools/travel-insurance-cost', icon: 'wallet', title: 'Insurance cost estimator', note: 'What a policy costs for your trip.' },
  ],
  sources: [
    { label: 'NAIC: travel insurance', url: 'https://content.naic.org/insurance-topics/travel-insurance' },
    { label: 'Squaremouth: buying after a storm is named (Dec 2026)', url: 'https://www.squaremouth.com/current-event-information-centers/faqs/can-still-buy-travel-insurance-policy-storm-named' },
    { label: 'Squaremouth: free look period', url: 'https://www.squaremouth.com/resources/glossary/free-look-period' },
    { label: 'Squaremouth: claim documentation checklist (Apr 2026)', url: 'https://www.squaremouth.com/resources/claims/travel-insurance-claim-documentation-checklist' },
    { label: 'Squaremouth: claim denied (Mar 2026)', url: 'https://www.squaremouth.com/resources/claims/travel-insurance-claim-denied' },
    { label: 'Sweden abroad: medical travel insurance for Schengen visas', url: 'https://swedenabroad.se/en/about-sweden-non-swedish-citizens/united-arab-emirates/going-to-sweden/visiting-sweden/medical-travel-insurance' },
    { label: 'US DOT: refunds (Nov 2025)', url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds' },
    { label: 'CDC Yellow Book: pregnant travelers', url: 'https://www.cdc.gov/yellow-book/hcp/family-travel/pregnant-travelers.html' },
    { label: 'CDC: travel insurance', url: 'https://wwwnc.cdc.gov/travel/page/insurance' },
  ],
};

// ---------------------------------------------------------------- When to book flights

const whenToBook: TravelHowto = {
  id: 'when-to-book-flights',
  group: 'before',
  title: 'When to book flights: how far ahead, which days to fly, and what the data says',
  blurb: 'How many days ahead fares are lowest for US domestic trips, Europe, Mexico and the Caribbean, and the holidays, according to Google, Expedia and KAYAK; the cheapest days to fly; whether the day you book matters; and the 24-hour rule.',
  cover: { file: 'Prague_Airport_Flight_Information_Display_(2018-06-03_14.48.52_Piqsels.com).jpg', path: '1/18', credit: 'Piqsels, CC0' },
  keywords: ['when to book', 'when should i book', 'best time to book', 'cheapest day to book', 'book on tuesday', 'how far in advance', 'how far in advance to book flights', 'cheap flights', 'flight prices', 'fares go up', 'incognito', 'cheapest time to fly', 'cheapest day to fly', 'when are flights cheapest', '24 hour rule', 'when to book thanksgiving flights', 'when to book christmas flights', 'when to book flights to europe', 'cheapest month to fly'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PLAN_READ,
  glance: [
    { icon: 'calendar', label: 'US domestic', value: 'About 3–7 weeks ahead' },
    { icon: 'globe', label: 'Europe', value: 'About 2–6 months ahead' },
    { icon: 'plane', label: 'Cheapest days to fly', value: 'Mon–Wed' },
    { icon: 'x', label: 'Day you book', value: 'Barely matters' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'For **US domestic** flights, fares are usually lowest about **3 to 7 weeks** before departure: Google Flights’ data puts the low point at **39 days** out. For **Europe**, look further ahead: Google found the best US–Europe deals around **129 days** out, with lower prices anywhere from 50 to 179 days. For the **holidays**, book Thanksgiving about 5 weeks ahead and Christmas about 7.' },
        { kind: 'p', text: 'The day you fly matters far more than the day you book: **Monday to Wednesday** departures were about **13% cheaper** than weekends in Google’s data, while booking on a Tuesday saved just **1.3%** over a Sunday.' },
      ],
    },
    {
      heading: 'How far ahead: the data',
      blocks: [
        {
          kind: 'bars',
          items: [
            { label: 'US domestic', value: 39 },
            { label: 'International (any)', value: 49 },
            { label: 'Thanksgiving', value: 35 },
            { label: 'Christmas', value: 51 },
            { label: 'Mexico and Caribbean', value: 59 },
            { label: 'US to Europe', value: 129 },
          ],
          suffix: ' days',
          note: 'Days before departure when Google Flights’ average fares were lowest. Domestic, international and holidays: January 2021 to August 2025 (published September 2025). Mexico, Caribbean and Europe: August 2017 to August 2022.',
        },
        {
          kind: 'table',
          head: ['Study', 'US domestic', 'International', 'Data'],
          rows: [
            ['**Google Flights (2025)**', '39 days out (23–51)', '49+ days out', 'Round trips, Jan 2021–Aug 2025'],
            ['**Google Flights (2022)**', '44 days out (21–60)', 'Europe 129 (50–179); Mexico/Caribbean 59 (37–87)', 'Aug 2017–Aug 2022'],
            ['**Expedia Air Hacks (2026)**', '15–30 days out, about $130 less than 6+ months ahead', 'Not given', 'Expedia bookings, Dec 2024–Nov 2025'],
            ['**KAYAK (Dec 2026)**', 'About 30 days out (21–30)', '1–2 weeks out', 'KAYAK searches, Jan 2025–Dec 2026'],
          ],
          note: 'The studies use different data, so the windows differ. They agree on the main point: for domestic trips, a month or so ahead beats booking six months out or in the last few days.',
        },
        { kind: 'note', title: 'Why the international advice differs', text: 'KAYAK’s 1–2 weeks comes from searches, Google’s from average fares. For a long trip at a busy time, we’d follow Google’s longer window and set a price alert.' },
      ],
    },
    {
      heading: 'Which days and months to fly',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'calendar', title: 'Fly Monday to Wednesday', tag: 'About 13% less', text: 'Google: Mon–Wed departures about 13% cheaper than weekends. Expedia: Tuesday the cheapest and quietest day, Sunday the dearest.' },
            { icon: 'shuffle', title: 'Take a connection', tag: 'About 22% less', text: 'Google found itineraries with a layover about 22% cheaper on average than nonstops.' },
            { icon: 'moon', title: 'Fly in January', tag: 'About 19% less', text: 'Expedia: January fares about 19% lower than December’s.' },
          ],
        },
        { kind: 'tip', title: 'Booking day barely matters', text: 'Shopping on a Tuesday instead of a weekend saved 1.3–1.9% in Google’s two studies. Pick your travel dates carefully instead.' },
      ],
    },
    {
      heading: 'The 24-hour rule',
      blocks: [
        { kind: 'p', text: 'If you book a US flight **at least 7 days before departure** directly with the airline, it must either let you **cancel within 24 hours for a full refund** or let you **hold the fare for 24 hours** without paying. Airlines choose which. The rule doesn’t cover tickets bought through travel agents or online travel agencies.' },
        {
          kind: 'checklist',
          items: [
            'Book when you see a good fare, then keep watching for 24 hours.',
            'If the price drops, cancel and rebook within the window (direct bookings only).',
            'After that, most fares can be changed for the difference; see [change fees](/how-to/seat-and-change-fees).',
          ],
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How far in advance should I book a domestic flight?', a: 'About 3 to 7 weeks. Google Flights’ average fares were lowest 39 days out (23–51), Expedia found 15–30 days best, and KAYAK about 30 days.' },
            { q: 'How far ahead should I book flights to Europe?', a: 'Google Flights found the best US–Europe deals about 129 days (4 months) out, with lower prices from 50 to 179 days.' },
            { q: 'Is Tuesday the cheapest day to book?', a: 'Barely: Google found Tuesday only 1.3% cheaper than Sunday. Flying on a Tuesday matters more: Monday–Wednesday departures were about 13% cheaper than weekends.' },
            { q: 'When should I book Thanksgiving and Christmas flights?', a: 'Google’s 2025 data: Thanksgiving about 35 days out (24–59), Christmas about 51 days out (32–73).' },
            { q: 'Can I cancel a flight within 24 hours?', a: 'For US flights booked directly at least 7 days before departure, yes: the airline must refund you in full or have offered a free 24-hour hold.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/flights/deals', icon: 'plane', title: 'Flight deals', note: 'Fares from your home airport.' },
    { href: '/alerts', icon: 'bell', title: 'Fare alerts', note: 'Get told when the price drops.' },
    { href: '/how-to/basic-economy-compared', icon: 'wallet', title: 'Basic economy compared', note: 'What the cheapest fare leaves out.' },
  ],
  sources: [
    { label: 'Google: 2025 holiday travel trends (Sep 9, 2025)', url: 'https://blog.google/products-and-platforms/products/search/holiday-travel-trends-2025/' },
    { label: 'Google: how to find the best deal on your next flight (Aug 31, 2022)', url: 'https://blog.google/products-and-platforms/products/travel/how-to-find-the-best-deal-on-your-next-flight/' },
    { label: 'Expedia: 2026 Air Hacks report (Apr 16, 2026)', url: 'https://www.expedia.com/newsroom/the-smartest-ways-to-save-on-u-s-flights-in-2026-according-to-expedias-air-hacks-report/' },
    { label: 'KAYAK: when are flights cheapest (Dec 17, 2026)', url: 'https://kayak.com/news/when-are-flights-cheapest/' },
    { label: 'US DOT: refunds and the 24-hour rule (Nov 2025)', url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds' },
  ],
};

// ---------------------------------------------------------------- Flying while pregnant

const pregnant: TravelHowto = {
  id: 'pregnant-travel',
  group: 'people',
  title: 'Flying while pregnant: airline week limits, doctor’s letters and staying safe',
  blurb: 'Until which week Delta, American, Southwest, Air Canada, British Airways, Emirates and Qatar Airways let you fly, when you need a letter, what the CDC says about clots, vaccines, malaria and Zika, cruise limits, and insurance that covers pregnancy.',
  cover: { file: 'Antalya_from_an_airplane_window_2022.jpg', path: 'b/bd', credit: 'Liilia Moroz, CC BY-SA' },
  keywords: ['pregnant', 'pregnancy', 'flying pregnant', 'fly while pregnant', 'flying while pregnant', 'weeks pregnant', 'babymoon', 'fit to fly letter', 'fit to fly', 'expecting', 'how many weeks pregnant can you fly', 'pregnant flying limit', 'pregnancy airline policy', 'cruise while pregnant', 'twins flying'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PLAN_READ,
  glance: [
    { icon: 'plane', label: 'Most airlines', value: `Up to ${PREGNANCY_CDC.usualCutoffWeeks} weeks` },
    { icon: 'users', label: 'Twins or more', value: 'Often 32 weeks' },
    { icon: 'check', label: 'Letter needed', value: 'From about 28 weeks' },
    { icon: 'calendar', label: 'Cruises', value: `Usually up to ${PREGNANCY_CDC.cruiseCutoffWeeks} weeks` },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: `Flying is generally fine in an uncomplicated pregnancy. The CDC says most airlines allow travel until **${PREGNANCY_CDC.usualCutoffWeeks} weeks**, and the UK Civil Aviation Authority says most stop at 36 weeks with one baby and **32 weeks** with twins or more, and ask for a certificate from **28 weeks**. US airlines are looser: Delta has no limit and asks for no paperwork.` },
        { kind: 'p', text: 'What counts is how far along you’ll be on your **last flight**, usually the trip home. Talk to your doctor or midwife before you book.' },
      ],
    },
    {
      heading: 'Check your airline',
      blocks: [
        { kind: 'widget', id: 'pregnancy-fly' },
        {
          kind: 'table',
          head: ['Airline', 'Letter from', 'Last week, one baby', 'Twins or more'],
          rows: PREGNANCY_RULES.map((r) => [
            `[${r.name}](${r.url})`,
            r.code === 'AA' ? 'Due within 4 weeks' : r.code === 'AC' ? '36 weeks (clearance)' : r.certFrom != null ? `Week ${r.certFrom}` : 'Not needed',
            r.lastSingle != null ? `Week ${r.lastSingle}` : r.adviseAgainstFrom != null ? `None (advises against from ${r.adviseAgainstFrom})` : 'No limit',
            r.lastMultiple != null ? `Week ${r.lastMultiple}` : '—',
          ]),
          note: 'Read on each airline’s own page, December 18, 2026. United’s page only loads with JavaScript, so we couldn’t read it; ask United directly.',
        },
        { kind: 'airlines', codes: ['DL', 'AA', 'WN', 'AC', 'BA', 'EK', 'QR'] },
      ],
    },
    {
      heading: 'The letter',
      blocks: [
        {
          kind: 'checklist',
          items: [
            '**What it says** (Emirates’ list): single or multiple pregnancy, no complications, your due date, the last date you’re fit to fly, and that you’re in good health.',
            '**When it’s dated:** close to travel. Qatar wants it within 10 days of the first flight; it then covers the return.',
            '**Who signs:** your doctor or midwife. British Airways wants it stamped, or its own pregnancy form.',
            '**Complications:** Emirates and Qatar need a MEDIF medical form too, at least 48 hours before the flight for Emirates.',
          ],
        },
      ],
    },
    {
      heading: 'Staying healthy on the flight',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Blood clots', tag: '5× the risk', text: `The CDC says the risk is at least ${PREGNANCY_CDC.clotRiskTimes} times higher in pregnancy, though still low. Drink water, walk around and wear graduated compression stockings.` },
            { icon: 'plane', title: 'Cabin air', tag: '6,000–8,000 ft', text: 'Cabin pressure equals 6,000–8,000 feet. That’s unlikely to harm a normal pregnancy; severe anemia is a reason to ask your doctor.' },
            { icon: 'shield', title: 'Seat belt', tag: 'Low and snug', text: 'Wear the lap belt low across your upper thighs, under your bump.' },
          ],
        },
        { kind: 'note', title: 'Airport scanners', text: 'The CDC calls the radiation risk from airport scanners extremely low.' },
      ],
    },
    {
      heading: 'Where to go, and where to wait',
      blocks: [
        {
          kind: 'table',
          head: ['Topic', 'What the CDC says'],
          rows: [
            ['**Zika**', 'Reconsider travel to outbreak areas'],
            ['**Malaria**', 'Avoid or delay travel to malaria areas if you can; some drugs (doxycycline after the fourth month, primaquine, tafenoquine) can’t be used'],
            ['**Live vaccines**', 'Avoid MMR, varicella, live flu and live typhoid; yellow fever is a case-by-case exception'],
            ['**Recommended vaccines**', 'Flu and COVID-19 in any trimester; Tdap at 27–36 weeks; RSV at 32–36 weeks'],
            ['**High altitude**', 'Avoid unless you’re used to it; go up slowly'],
            ['**Cruises**', `Most lines don’t sail with passengers beyond ${PREGNANCY_CDC.cruiseCutoffWeeks} weeks and may want a doctor’s note`],
          ],
          note: 'CDC Yellow Book, Pregnant travelers (reviewed April 2025).',
        },
        { kind: 'warn', title: 'When not to travel', text: 'The CDC lists reasons not to travel at all, including pre-eclampsia, preterm labor, vaginal bleeding, placental abruption and a suspected ectopic pregnancy, and reasons to think twice, including twins or more and placenta previa. Your doctor decides.' },
        { kind: 'tip', title: 'Insurance that covers pregnancy', text: 'Many policies exclude pregnancy and newborn care abroad. The CDC recommends a plan that covers both, plus evacuation. See [is travel insurance worth it?](/how-to/travel-insurance)' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How many weeks pregnant can you fly?', a: 'Most airlines allow it until 36 weeks with one baby and 32 with twins or more, with a letter from about 28 weeks. Delta has no limit; Southwest recommends against flying from week 38.' },
            { q: 'Do I need a fit-to-fly letter?', a: 'On British Airways from week 28; on Emirates and Qatar from week 29; on American if your due date is within 4 weeks of the flight. Delta and Southwest don’t ask for one.' },
            { q: 'Is flying safe in early pregnancy?', a: 'The UK CAA says the cabin isn’t generally hazardous to a normal pregnancy. The CDC notes complications are most likely in the first and third trimesters, so check with your doctor.' },
            { q: 'Can I go on a cruise while pregnant?', a: `Most cruise lines don’t take passengers beyond ${PREGNANCY_CDC.cruiseCutoffWeeks} weeks, according to the CDC, and may ask for a doctor’s note.` },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/fly-pregnant', icon: 'plane', title: 'Can I fly pregnant?', note: 'Your weeks: what each airline allows.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'Cover that includes pregnancy.' },
    { href: '/how-to/babies-by-airline', icon: 'users', title: 'Flying with a baby', note: 'Lap infants, bassinets and car seats.' },
  ],
  sources: [
    { label: 'CDC Yellow Book: pregnant travelers (Apr 2025)', url: 'https://www.cdc.gov/yellow-book/hcp/family-travel/pregnant-travelers.html' },
    { label: 'UK Civil Aviation Authority: pregnancy', url: 'https://caa.co.uk/passengers/before-you-fly/am-i-fit-to-fly/guidance-for-health-professionals/pregnancy' },
    ...PREGNANCY_RULES.map((r) => ({ label: `${r.name}: pregnant passengers`, url: r.url })),
  ],
};

// ---------------------------------------------------------------- Travelling with kids

/** Unaccompanied minor service, read on each airline's page. */
const SOLO_KIDS = [
  { airline: 'American', ages: '5–14 must use it; 15–17 optional', fee: '$150 each way (one fee covers siblings)', rules: 'Ages 5–7 nonstop only; 8+ can connect at 10 hubs; no partner flights', url: 'https://www.aa.com/i18n/travel-info/special-assistance/unaccompanied-minors.html' },
  { airline: 'Delta', ages: '5–14 must use it; 15–17 optional', fee: '$150 each way (covers up to 4 children)', rules: 'Ages 5–7 some nonstops only; no last connection of the day, no red-eyes (9pm–5am)', url: 'https://www.delta.com/us/en/children-infant-travel/unaccompanied-minor-program' },
  { airline: 'Southwest', ages: '5–11', fee: 'Charged each way for each child', rules: 'Nonstop or same-plane flights only; no international flights or connections', url: 'https://support.southwest.com/helpcenter/article/unaccompanied-minors-flying-alone' },
];

const kids: TravelHowto = {
  id: 'travelling-with-kids',
  group: 'people',
  title: 'Travelling with kids: passports, consent letters, car seats and flying alone',
  blurb: 'Children’s passports (both parents, 5 years, $135), the consent letter for travel with one parent, using a car seat on the plane, security and PreCheck for kids, and what American, Delta and Southwest charge for children flying alone.',
  cover: { file: 'Family_Waiting_For_a_Flight_at_the_Airport.jpg', path: 'c/cb', credit: 'Familydestinationsguide.com, CC BY' },
  keywords: ['kids', 'children', 'child', 'toddler', 'family travel', 'travelling with kids', 'traveling with kids', 'car seat', 'car seat on plane', 'cares harness', 'stroller', 'pushchair', 'consent letter', 'child travel consent', 'travelling with one parent', 'child passport', 'passport for child', 'ds-3053', 'unaccompanied minor', 'child flying alone', 'kids flying alone', 'family seating', 'sit together', 'flying with kids'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PLAN_READ,
  glance: [
    { icon: 'lock', label: 'Child passport', value: '5 years, $135' },
    { icon: 'users', label: 'Both parents', value: 'Must agree to it' },
    { icon: 'check', label: 'Car seat on board', value: 'Needs its own seat' },
    { icon: 'plane', label: 'Flying alone', value: '$150 each way (AA, Delta)' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Every child needs their own passport to fly abroad. For under-16s, **both parents** apply together in person, or the absent one signs a notarized consent form. If your child travels with just one parent, bring a **consent letter** from the other. On board, the FAA recommends children under 2 ride in an **approved car seat in their own seat** rather than on a lap.' },
      ],
    },
    {
      heading: 'Passports for children',
      blocks: [
        {
          kind: 'table',
          head: ['US passport, under 16', ''],
          rows: [
            ['**How to apply**', 'In person with form DS-11, every time (it can’t be renewed)'],
            ['**Parents**', 'Both come along, or the absent parent signs form DS-3053 in front of a notary (used within 90 days)'],
            ['**Lasts**', '5 years'],
            ['**Cost**', 'Book: $100 + $35 acceptance fee; book and card: $115 + $35; expedited adds $60'],
            ['**Bring**', 'Birth certificate (original and copy), each parent’s ID (copies of both sides), one photo'],
          ],
          note: 'State Department, read December 18, 2026. Sole custody: bring the court order or a birth certificate naming only you.',
        },
        { kind: 'tip', title: 'Passport waits', text: 'Check current processing times before you book: [passport wait times](/resources/tools/passport-wait).' },
      ],
    },
    {
      heading: 'Travelling with one parent',
      blocks: [
        { kind: 'p', text: 'USA.gov recommends a consent letter, ideally in English and notarized, when a child leaves the country without both parents. If one parent travels, the other signs it; if a grandparent, guardian or group takes the child, both parents sign.' },
        { kind: 'note', title: 'A line that works', text: '“I acknowledge that my child is traveling outside the country with [name of the adult] with my permission.” Add dates, destination and your phone number.' },
      ],
    },
    {
      heading: 'Car seats on the plane',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'The FAA recommends an approved car seat in its **own seat** for children under 2; a lap is allowed but discouraged.',
            'Look for the label: **“This restraint is certified for use in motor vehicles and aircraft.”**',
            'A seat **no wider than 16 inches** fits most airplane seats. If an approved seat doesn’t fit, the airline must find another seat in the same class.',
            'Booster seats, backless seats and baby carriers can’t be used for taxi, takeoff and landing.',
            'The **CARES** harness is approved for children 22–44 lb, up to 40 inches tall (planes only, not cars).',
            'American prefers car seats by the window and doesn’t allow them in exit rows or the rows next to overwing exits.',
          ],
        },
        { kind: 'tip', title: 'Strollers and car seats fly free', text: 'American checks one stroller and one car seat per ticketed customer for free. See [flying with a baby](/how-to/babies-by-airline) for every airline.' },
      ],
    },
    {
      heading: 'At security',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Children **17 and under** can use the PreCheck lane with a PreCheck parent when PreCheck shows on the child’s boarding pass.',
            'Formula, breast milk and baby food can go over 3.4 oz, outside the quart bag. Tell the officer.',
            'Sitting together: see which airlines guarantee it in [family seating by airline](/how-to/family-seating-by-airline).',
          ],
        },
      ],
    },
    {
      heading: 'Children flying alone',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Ages', 'Fee', 'Rules'],
          rows: SOLO_KIDS.map((s) => [`[${s.airline}](${s.url})`, s.ages, s.fee, s.rules]),
          note: 'Read on each airline’s page, December 18, 2026. Children under 5 can’t fly alone on any of them.',
        },
        { kind: 'airlines', codes: ['AA', 'DL', 'WN'] },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Do both parents need to be there for a child’s passport?', a: 'For under-16s, yes, or the parent who can’t come signs form DS-3053 in front of a notary, used within 90 days.' },
            { q: 'Do I need a consent letter to travel with my child?', a: 'If your child leaves the country without the other parent, USA.gov recommends one signed by the other parent, in English and notarized.' },
            { q: 'Can my toddler use a car seat on the plane?', a: 'Yes, if it carries the FAA label and you buy the child a seat. The FAA recommends it for children under 2.' },
            { q: 'How much does it cost for a child to fly alone?', a: '$150 each way on American and Delta. American’s fee covers siblings on the same flight; Delta’s covers up to four children.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/babies-by-airline', icon: 'users', title: 'Flying with a baby', note: 'Lap infants, bassinets and strollers.' },
    { href: '/how-to/family-seating-by-airline', icon: 'users', title: 'Family seating', note: 'Which airlines seat kids with you free.' },
    { href: '/resources/tools/passport-validity', icon: 'lock', title: 'Passport validity check', note: 'Is your passport valid long enough?' },
  ],
  sources: [
    { label: 'State Department: children under 16', url: 'https://travel.state.gov/en/passports/apply/child/under-16.html' },
    { label: 'USA.gov: travel documents for children', url: 'https://usa.gov/travel-documents-children' },
    { label: 'FAA: flying with children', url: 'https://www.faa.gov/travelers/flychildren' },
    { label: 'TSA: travelling with children', url: 'https://www.tsa.gov/travel/special-procedures/traveling-children' },
    { label: 'TSA PreCheck', url: 'https://www.tsa.gov/precheck' },
    { label: 'American Airlines: travelling with children', url: 'https://www.aa.com/i18n/travel-info/special-assistance/traveling-children.html' },
    ...SOLO_KIDS.map((s) => ({ label: `${s.airline}: unaccompanied minors`, url: s.url })),
  ],
};

export const PLAN_HOWTOS: TravelHowto[] = [tipping, insurance, whenToBook, pregnant, kids];

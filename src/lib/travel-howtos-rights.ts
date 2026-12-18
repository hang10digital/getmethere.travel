import { CLAIM_SERVICES } from './claim-services';
import { AIRTAG_AIRLINES, BAG_LIMITS, BAGS_MISHANDLED, BUMP_RATES, DBC_CAPS, DOT_PROMISES, EU_BANDS, EU_REFORM, ON_TIME, RIGHTS_READ, SRC, UK_BANDS } from './passenger-rights';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 8 (December 18, 2026): passenger rights, bags, security and entry papers. Every fact was read
 * on the page in `sources` on RIGHTS_READ; the numbers live in passenger-rights.ts so the bumping calculator and
 * Ask AI use the same figures. Joined into CHECKED_HOWTOS (travel-howtos-checked.ts).
 */

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const yes = (b: boolean) => (b ? 'Yes' : '—');
const airlineHref = (code: string) => (['G4', 'F9'].includes(code) ? undefined : `/airlines/${code}`);

const L = {
  bumpTool: { href: '/resources/tools/bumped', icon: 'banknote', title: 'Bumped from a flight', note: 'The cash a US airline owes you, from your fare.' },
  compTool: { href: '/resources/tools/compensation', icon: 'banknote', title: 'Delay compensation checker', note: 'EU261, UK and US rules for your flight.' },
  delays: { href: '/how-to/flight-delays-and-cancellations', icon: 'clock', title: 'Delays and cancellations', note: 'Refunds in the US, cash in Europe.' },
  bumped: { href: '/how-to/bumped-from-a-flight', icon: 'users', title: 'Bumped from a flight', note: 'Oversold flights and what you’re owed.' },
  lost: { href: '/how-to/lost-luggage', icon: 'luggage', title: 'Lost or delayed bags', note: 'What to do and what airlines pay.' },
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'What a policy covers.' },
  carryOn: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes by airline', note: 'What fits in the cabin, airline by airline.' },
  carryTool: { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Will your bag fit?' },
  adapters: { href: '/how-to/adapters-and-power-banks', icon: 'plug', title: 'Adapters and power banks', note: 'Plugs, voltage and what flies.' },
  validity: { href: '/resources/tools/passport-validity', icon: 'calendar', title: 'Passport validity check', note: 'Is your passport valid long enough, country by country?' },
  passportWait: { href: '/resources/tools/passport-wait', icon: 'clip', title: 'US passport wait times', note: 'Routine vs expedited.' },
  visa: { href: '/resources/tools/visa', icon: 'clip', title: 'Visa checker', note: 'Do I need a visa? Any passport, any country.' },
  countries: { href: '/resources/countries', icon: 'globe', title: 'Travel advisories and visas', note: 'Every country’s entry rules for your passport.' },
  permits: { href: '/how-to/entry-permits', icon: 'link', title: 'ESTA, ETA and ETIAS', note: 'The online permits visa-free visitors need.' },
  passports: { href: '/how-to/passports-and-visas', icon: 'globe', title: 'Passports and visas', note: 'Validity rules, renewing and visas.' },
  documents: { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Passport expiry and traveller numbers, kept private.' },
} as const;

// ---------------------------------------------------------------- Bumped

const bumped: TravelHowto = {
  id: 'bumped-from-a-flight',
  group: 'airport',
  title: 'Bumped from a flight: what you’re owed in the US, Europe and the UK',
  blurb: 'Oversold flight? What a US airline must pay you in cash (up to $2,150), how it’s worked out from your fare, when you get nothing, which airlines bump the most, the EU and UK amounts, and how to get a better volunteer deal.',
  cover: { file: 'Departure_And_Arrival_Board_At_Dulles_Airport_(4128589658).jpg', path: '3/3d', credit: 'paul_houle, CC BY-SA' },
  keywords: ['bumped', 'bumped from', 'got bumped', 'bumping', 'overbooked', 'overbooking', 'oversold', 'denied boarding', 'involuntary denied boarding', 'denied boarding compensation', 'volunteer for a later flight', 'volunteer voucher', 'gate agent offer', 'oversale', 'bumped compensation', 'how much do airlines pay if bumped'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'banknote', label: 'US most', value: `${usd(DBC_CAPS.high)} cash` },
    { icon: 'clock', label: 'Pay starts', value: 'Over 1 hour late' },
    { icon: 'globe', label: 'From the EU', value: '€250–€600' },
    { icon: 'users', label: 'Bumped in the US', value: `${BUMP_RATES.total} in 10,000` },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: `If a US airline bumps you off an oversold flight against your will, it owes you cash: **200% of your one-way fare (up to ${usd(DBC_CAPS.low)})** if the new flight gets you there more than an hour late, and **400% (up to ${usd(DBC_CAPS.high)})** if it’s more than two hours late (four hours on flights leaving the US) or there’s no new flight. Nothing is owed if you land within an hour of your original time.` },
        { kind: 'p', text: 'Leaving the EU or UK, being bumped against your will earns €250 to €600 (£220 to £520), plus meals, a hotel if needed, and the choice of a refund or a new flight.' },
        { kind: 'widget', id: 'bump-pay' },
      ],
    },
    {
      heading: 'Volunteer or bumped: not the same',
      blocks: [
        { kind: 'p', text: 'When a flight is oversold, the airline first asks for volunteers and offers something in return. If not enough people take it, it picks who stays behind. The rules protect the second group much more than the first.' },
        {
          kind: 'cards',
          items: [
            { icon: 'users', title: 'You volunteer', tag: 'A deal', text: 'You agree a price with the airline: a voucher, cash, a hotel, a better seat. There’s no legal minimum, so ask before you say yes.' },
            { icon: 'x', title: 'You’re bumped', tag: 'Protected', text: 'You didn’t agree to stay behind. In the US, EU and UK the airline owes you set compensation on top of getting you there.' },
          ],
        },
      ],
    },
    {
      heading: 'What US airlines must pay',
      blocks: [
        {
          kind: 'table',
          head: ['New flight lands', 'Within the US', 'Leaving the US'],
          rows: [
            ['Up to 1 hour late', 'Nothing', 'Nothing'],
            ['1 to 2 hours late', `**200%** of the fare, up to ${usd(DBC_CAPS.low)}`, `**200%**, up to ${usd(DBC_CAPS.low)}`],
            ['2 to 4 hours late', `**400%**, up to ${usd(DBC_CAPS.high)}`, `**200%**, up to ${usd(DBC_CAPS.low)}`],
            ['Over 4 hours, or no new flight', `**400%**, up to ${usd(DBC_CAPS.high)}`, `**400%**, up to ${usd(DBC_CAPS.high)}`],
          ],
          note: '14 CFR 250.5, caps in force since January 22, 2025. “Fare” is the one-way price to your destination or first stopover, with mandatory taxes and fees, not optional extras.',
        },
        {
          kind: 'checklist',
          items: [
            '**Paid the same day, at the airport**, in cash or a check you can cash right away. If the airline puts you on a flight that leaves before it can pay, it must send the money within 24 hours.',
            '**A voucher only if you agree.** The airline can offer free or cheaper travel instead, but it must be worth at least the cash, the airline must tell you the cash amount and that you can say no, and it must explain the voucher’s limits first.',
            'Covers flights within the US and nonstop flights leaving the US, on planes with **30 or more seats**.',
          ],
        },
        {
          kind: 'table',
          head: ['You get nothing if', 'Why'],
          rows: [
            ['You didn’t follow the check-in or ticketing rules', 'You must have checked in by the airline’s deadline'],
            ['A smaller plane was swapped in for safety or operational reasons', 'Also weight limits on planes with 60 or fewer seats'],
            ['You’re seated in another cabin at no extra charge', 'Moved to a cheaper cabin? You get the fare difference back'],
            ['The new flight lands within 1 hour of your original', 'Counted at your next stopover or final airport'],
          ],
          note: '14 CFR 250.6.',
        },
      ],
    },
    {
      heading: 'Which US airlines bump the most',
      blocks: [
        { kind: 'p', text: `Bumping against your will is rare in the US: ${BUMP_RATES.total} passengers in every 10,000 from ${BUMP_RATES.period}. Delta and Allegiant bumped nobody; Frontier bumped about 1 in 3,700, far more than anyone else.` },
        {
          kind: 'bars',
          items: BUMP_RATES.rows.map((r) => ({ label: r.name, value: r.rate, href: airlineHref(r.code) })),
          note: `Passengers bumped against their will per 10,000, ${BUMP_RATES.period}, each airline with its regional partners. US DOT Air Travel Consumer Report, December 2026.`,
        },
      ],
    },
    {
      heading: 'Flying from Europe or the UK',
      blocks: [
        { kind: 'p', text: 'EU261 (and the UK’s copy of it) covers flights leaving the EU or UK on any airline, and flights into them on an EU or UK airline. Bumped against your will after checking in on time, you’re owed compensation by distance, plus meals and drinks, a hotel and transport to it if you’re stuck overnight, and your pick of a refund or a new flight.' },
        {
          kind: 'table',
          head: ['Flight distance', 'EU', 'UK'],
          rows: EU_BANDS.map((b, i) => [b.band, `€${b.eur}`, `£${UK_BANDS[i].gbp}`]),
          note: 'Can be halved (€125, €200, €300) if the new flight lands within 2, 3 or 4 hours of the original, by distance. Your Europe and UK CAA, read December 18, 2026.',
        },
        { kind: 'note', title: 'New EU rules from late 2027', text: `${EU_REFORM.name}, in force since ${EU_REFORM.inForce}, keeps these amounts and applies from about late October 2027. It also stops airlines refusing you on a return flight because you skipped the outbound.` },
      ],
    },
    {
      heading: 'Getting a good volunteer deal',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Ask what the next **confirmed** flight is, not a standby seat.',
            'Ask for meals and a hotel if the new flight is tomorrow.',
            'Ask whether the voucher covers taxes and fees, and when it expires.',
            'Check your checked bag will follow you to the new flight.',
            'Don’t volunteer by accident: once you accept an offer, you’re a volunteer, not bumped, and the cash rules above don’t apply.',
          ],
        },
        { kind: 'tip', title: 'Know your number first', text: 'Work out what you’d be owed if bumped (the calculator above). An offer below that is worth pushing on.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How much do airlines pay if you get bumped?', a: `In the US, 200% of your one-way fare up to ${usd(DBC_CAPS.low)} if you land 1–2 hours late (1–4 hours on international flights), or 400% up to ${usd(DBC_CAPS.high)} if later. From the EU, €250–€600 by distance.` },
            { q: 'Can I ask for cash instead of a voucher?', a: 'Yes, if you were bumped against your will in the US. The airline must tell you the cash amount and that you can turn the voucher down.' },
            { q: 'Does the fare include taxes?', a: 'Yes. US rules count the one-way price with mandatory taxes and fees, but not optional extras like seats or bags.' },
            { q: 'Which airline bumps the most?', a: `Frontier, by far: ${BUMP_RATES.rows.find((r) => r.code === 'F9')?.rate} passengers in 10,000 from ${BUMP_RATES.period}. Delta and Allegiant bumped none.` },
          ],
        },
      ],
    },
  ],
  tools: [L.bumpTool, L.delays, L.compTool],
  sources: [SRC.dbc, SRC.dbcEx, SRC.dbcPay, { label: '14 CFR 250.1 and 250.2: what “fare” means and which flights (Cornell LII)', url: 'https://www.law.cornell.edu/cfr/text/14/250.2' }, SRC.caps2025, SRC.atcr, SRC.euRights, SRC.ukDelays, SRC.euReform, SRC.euReformNews],
};

// ---------------------------------------------------------------- Delays and cancellations

const promiseRows = DOT_PROMISES.map((p) => [p.name, yes(p.partner), yes(p.meal), yes(p.hotel), p.credit || p.miles ? [p.credit ? 'Credit' : '', p.miles ? 'Miles' : ''].filter(Boolean).join(' + ') : '—']);

const delays: TravelHowto = {
  id: 'flight-delays-and-cancellations',
  group: 'airport',
  title: 'Delayed or cancelled flight: refunds, meals, hotels and EU261 cash',
  blurb: 'What you’re owed when a flight is late or cancelled: US automatic refunds and what each airline promises, EU261 and UK compensation (€250–€600), meals and hotels, the new EU rules, on-time records, and what to do at the airport.',
  cover: { file: 'Departures_board_at_Miami_Airport_in_Florida,_US.jpg', path: 'd/d4', credit: 'Bobby Hidy, CC BY-SA' },
  keywords: ['delay', 'delayed', 'delayed flight', 'cancelled', 'canceled', 'cancelled flight', 'canceled flight', 'cancellation', 'eu261', 'eu 261', 'uk261', 'compensation', 'refund', 'flight refund', 'missed connection', 'rebook', 'rebooking', 'my rights', 'passenger rights', 'airline owes', 'hotel voucher', 'meal voucher', 'automatic refund', 'significant delay', 'on-time', 'on time performance'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'wallet', label: 'US', value: 'Cash refund if you don’t fly' },
    { icon: 'globe', label: 'Europe', value: '€250–€600 at 3+ hours' },
    { icon: 'utensils', label: 'US meals', value: 'Promised from 3 hours' },
    { icon: 'clock', label: 'US refund', value: '7 business days to a card' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'In the US there’s **no law that pays cash for a delay**. What you’re owed is a **full refund to your card** if the flight is cancelled or changed a lot and you choose not to fly. On top of that, the big US airlines promise meals and hotels when the delay is their fault.' },
        { kind: 'p', text: 'Leaving Europe or the UK, it’s different: land **3 hours or more late** and you’re owed €250, €400 or €600 (£220 to £520) unless the cause was outside the airline’s control, plus meals and a hotel whatever the cause.' },
      ],
    },
    {
      heading: 'What to do right away',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Rebook in the app while you queue', text: 'The airline’s app or website often rebooks you faster than the desk. Call at the same time if you can.' },
            { title: 'Find the flight you want', text: 'Look at other flights yourself and ask for one by number. Most big US airlines promise to put you on a partner airline when they caused the problem (table below).' },
            { title: 'Ask why, and write it down', text: 'The reason (weather, crew, a technical fault) decides what you’re owed.' },
            { title: 'Keep every receipt', text: 'Meals, a hotel, taxis. Claim them from the airline, your card or your insurance.' },
            { title: 'Don’t take the new flight if you want a refund', text: 'In the US, flying on the rebooked flight (or taking a voucher) means no refund for that flight.' },
          ],
        },
      ],
    },
    {
      heading: 'US flights: refunds',
      blocks: [
        { kind: 'p', text: 'Under DOT’s automatic refund rule, if your flight is **cancelled** or **significantly changed** and you don’t accept the alternative, you get your money back in cash or to your original card, without having to ask. A voucher or credit is only allowed if you choose it, and it must last at least five years.' },
        {
          kind: 'table',
          head: ['Counts as a significant change', 'Detail'],
          rows: [
            ['Leaves or lands 3+ hours off', 'US domestic flights'],
            ['Leaves or lands 6+ hours off', 'International flights'],
            ['Different airport', 'Origin or destination'],
            ['More connections', 'Than you booked'],
            ['Lower cabin', 'A downgrade'],
            ['Less accessible connections', 'For passengers with disabilities'],
          ],
          note: 'Refunds are due within 7 business days to a card, 20 days otherwise. You also get back fees for things you paid for and didn’t get, like Wi-Fi or a seat. US DOT, read December 18, 2026.',
        },
        { kind: 'note', title: 'One exception for now', text: 'Until July 7, 2027 DOT isn’t enforcing the refund rule when an airline only changes your flight number and rebooks you without a significant change. With a 3-hour (or 6-hour) change, a new airport or a downgrade, the rule applies in full.' },
      ],
    },
    {
      heading: 'US flights: what each airline promises',
      blocks: [
        { kind: 'p', text: 'When a delay or cancellation is the airline’s fault (crew, maintenance, not weather or air traffic control), these are the promises each airline has made on DOT’s dashboard. Every one rebooks you free on its own flights. **None promises cash.**' },
        {
          kind: 'table',
          head: ['Airline', 'Partner airline', 'Meal (3h+)', 'Hotel (overnight)', 'Extra (3h+ delay)'],
          rows: promiseRows,
          note: 'DOT’s airline cancellation and delay dashboard (last updated by DOT December 3, 2024; read December 18, 2026). Hotels come with a ride to and from them. Spirit and Sun Country aren’t on it.',
        },
        { kind: 'note', title: 'When the whole system stops', text: 'An FAA ground stop (like the [nationwide one on November 13, 2026](/news/faa-nationwide-ground-stop)) or bad weather isn’t the airline’s fault, so these promises don’t apply. A cancelled flight you don’t take is still refunded.' },
      ],
    },
    {
      heading: 'Which US airlines are on time',
      blocks: [
        { kind: 'p', text: `Across the big US airlines, ${ON_TIME.total.ytd}% of flights arrived on time (within 15 minutes) from ${ON_TIME.ytd}. Delta led at ${ON_TIME.rows[0].ytd}%; JetBlue was last at ${ON_TIME.rows.find((r) => r.code === 'B6')?.ytd}%.` },
        {
          kind: 'bars',
          items: ON_TIME.rows.map((r) => ({ label: r.name, value: r.ytd, second: r.month, href: airlineHref(r.code) })),
          legend: [ON_TIME.ytd, ON_TIME.month],
          suffix: '%',
          note: 'Flights arriving on time, each airline with its regional partners. US DOT Air Travel Consumer Report, December 2026.',
        },
      ],
    },
    {
      heading: 'Flights in Europe and the UK',
      blocks: [
        { kind: 'p', text: 'EU261 (and the UK’s copy) covers flights **leaving** the EU or UK on any airline, and flights **into** them on an EU or UK airline. Compensation is counted by how late you reach your final destination.' },
        {
          kind: 'table',
          head: ['Flight distance', 'EU (3h+ late)', 'UK (3h+ late)', 'Meals from'],
          rows: EU_BANDS.map((b, i) => [b.band, `€${b.eur}`, `£${UK_BANDS[i].gbp}${UK_BANDS[i].note ? ` (${UK_BANDS[i].note})` : ''}`, b.care]),
          note: 'Meals from the scheduled departure time; a hotel and transport if you’re stuck overnight. Your Europe and UK CAA, read December 18, 2026.',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'utensils', title: 'Care, whatever the cause', text: 'Meals and drinks, two calls or emails, and a hotel overnight. Owed even in a storm.' },
            { icon: 'shuffle', title: 'Refund after 5 hours', text: 'Delayed 5 hours or more, you can give up the trip and get your money back, plus a flight back to where you started if you were mid-journey.' },
            { icon: 'calendar', title: 'Cancelled', text: 'Compensation if you were told less than 14 days ahead, unless you’re offered a close alternative (rules by notice: 2 weeks to 7 days, or under 7 days).' },
            { icon: 'x', title: 'Not owed', text: 'For “extraordinary circumstances” the airline couldn’t avoid. Care and a refund or new flight still are.' },
          ],
        },
        { kind: 'tip', title: 'Check your flight', text: '[Delay compensation checker](/resources/tools/compensation): your route, airline and delay, against EU, UK and US rules.' },
        { kind: 'p', text: 'Claiming on the airline’s own form is free. If the airline stalls or says no, a claims company can take it on for a share of the payout (AirHelp 35% including VAT, Compensair 30%), plus a further cut if it goes to court.' },
        { kind: 'widget', id: 'claim-services' },
      ],
    },
    {
      heading: 'New EU rules from late 2027',
      blocks: [
        { kind: 'p', text: `The EU rewrote EU261 in ${EU_REFORM.name} (in force since ${EU_REFORM.inForce}). It applies from about late October 2027. Until then, today’s rules stand.` },
        {
          kind: 'table',
          head: ['What changes', 'New rule'],
          rows: [
            ['Delay for cash', 'Still 3 hours'],
            ['Amounts', 'Still €250 / €400 / €600'],
            ['Telling you your rights', 'Within 96 hours of the trip ending'],
            ['Paying your claim', 'Pay, or explain why not, within 30 days'],
            ['Refunds', 'Automatic, within 7 days'],
            ['Extraordinary circumstances', 'A written list'],
            ['Personal item', 'Free on every fare, up to 40 × 30 × 15 cm'],
            ['Skipped the outbound?', 'You can’t be refused on the return'],
          ],
          note: 'From the regulation’s text on EUR-Lex and the European Commission, read December 18, 2026.',
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'The airline offered a voucher. Do I have to take it?', a: 'No. In the US and the EU you can insist on a refund to your original payment if the flight is cancelled and you don’t travel.' },
            { q: 'How long does a US airline have to refund me?', a: '7 business days to a credit card, 20 days for other payments.' },
            { q: 'Do US airlines pay compensation for delays?', a: 'Not by law, and none promises cash on DOT’s dashboard. Alaska, Hawaiian, JetBlue and Southwest promise a travel credit for delays of 3+ hours they cause; Alaska and Hawaiian add miles.' },
            { q: 'I missed my connection. Am I covered?', a: 'If both flights were on one booking, the airline must get you to your destination. In Europe, compensation is based on how late you reach your final stop.' },
            { q: 'How do I claim EU261?', a: 'On the airline’s own claim form. It’s free; claims companies like AirHelp (35%) and Compensair (30%) take a share for doing it for you. If the airline says no or doesn’t answer within 2 months, go to the national enforcement body.' },
          ],
        },
      ],
    },
  ],
  tools: [L.compTool, L.bumped, { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card trip cover', note: 'Delay cover your card may include.' }],
  sources: [SRC.refunds, SRC.renumbered, SRC.dashboard, SRC.atcr, SRC.euRights, SRC.ukDelays, SRC.euReform, SRC.euReformNews, ...CLAIM_SERVICES.map((c) => c.source)],
};

// ---------------------------------------------------------------- Lost bags

const lostBags: TravelHowto = {
  id: 'lost-luggage',
  group: 'airport',
  title: 'Lost, delayed or damaged luggage: what to do and what airlines pay',
  blurb: 'Your bag didn’t come out: what to do before you leave the airport, what you can claim while you wait, when a bag counts as lost, the most an airline pays ($4,700 in the US), deadlines, which airlines mishandle the most bags, and using an AirTag.',
  cover: { file: 'Baggage_carousel_at_Zurich_International_Airport.jpg', path: '5/59', credit: 'Stimpy, CC BY-SA' },
  keywords: ['lost luggage', 'lost bag', 'lost my bag', 'lost my luggage', 'lost my suitcase', 'lost suitcase', 'bag is lost', 'delayed bag', 'delayed luggage', 'missing bag', 'baggage claim', 'damaged bag', 'damaged suitcase', 'airtag', 'luggage tracker', 'bag didn’t arrive', 'bag didnt arrive', 'pir', 'property irregularity', 'mishandled baggage', 'baggage compensation', 'share item location'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'pin', label: 'First', value: 'Report before you leave' },
    { icon: 'wallet', label: 'US most', value: `${usd(BAG_LIMITS.usDomestic)} a passenger` },
    { icon: 'clock', label: 'Lost after', value: '21 days (Montreal)' },
    { icon: 'luggage', label: 'Mishandled (US)', value: `${BAGS_MISHANDLED.total} in 100` },
  ],
  sections: [
    {
      heading: 'Your bag didn’t come out',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Report it before you leave the hall', text: 'Go to the airline’s baggage desk at arrivals. You’ll get a file reference: keep it, and a copy of the report.' },
            { title: 'Give a delivery address', text: 'Your hotel and its dates, and a phone number that works abroad.' },
            { title: 'Share your tracker', text: 'If there’s an AirTag in the bag, send the airline a Share Item Location link (below).' },
            { title: 'Buy only what you need, keep receipts', text: 'Toiletries, a change of clothes. Airlines pay reasonable costs while they look; the amount is up for discussion, so ask first what they’ll cover.' },
            { title: 'Claim in writing, on time', text: 'Deadlines are short on international trips: 21 days after you get a delayed bag back, 7 days for damage.' },
          ],
        },
      ],
    },
    {
      heading: 'What airlines owe',
      blocks: [
        {
          kind: 'table',
          head: ['Situation', 'What you can claim'],
          rows: [
            ['**Delayed**', 'Reasonable costs of things you need while you wait'],
            ['**Late enough for a fee refund (US)**', 'Your bag fee back if it’s not delivered within 12 hours of a US flight, or 15 or 30 hours of an international one (by flight length)'],
            ['**Damaged**', 'Repair, or the depreciated value if it can’t be fixed'],
            ['**Lost**', 'The depreciated value of the bag and contents (not the price new), up to the limit'],
          ],
          note: 'US DOT Fly-Rights and automatic refund rule, read December 18, 2026.',
        },
        {
          kind: 'table',
          head: ['Trip', 'Most the airline pays', 'Counts as lost'],
          rows: [
            ['US domestic flight', `${usd(BAG_LIMITS.usDomestic)} a passenger`, 'When the airline declares it lost'],
            ['International (Montreal Convention)', `${BAG_LIMITS.montrealSdr.toLocaleString('en-US')} SDR a passenger (about $2,000)`, 'After 21 days'],
          ],
          note: 'US limit raised from $3,800 on January 22, 2025 (Federal Register). Montreal limit in Special Drawing Rights, an IMF currency basket; it also caps what you can claim for essentials while a bag is late. Wikipedia: Montreal Convention.',
        },
        { kind: 'tip', title: 'Declare valuables, or carry them', text: 'Airlines pay depreciated value, and can refuse extra cover for things like jewellery, cash, antiques and musical instruments. Keep valuables, medicine and electronics in your carry-on.' },
      ],
    },
    {
      heading: 'Deadlines on international trips',
      blocks: [
        {
          kind: 'table',
          head: ['What happened', 'Complain in writing within'],
          rows: [
            ['Damaged bag', '7 days'],
            ['Delayed bag (costs while you waited)', '21 days after you get it back'],
            ['Lost bag', 'Once it counts as lost (21 days); file the airline’s claim form'],
            ['Going to court', '2 years'],
          ],
          note: 'Montreal Convention and EU rules, from Your Europe and France’s Service-Public, read December 18, 2026. US domestic deadlines are set by each airline: check its contract of carriage.',
        },
      ],
    },
    {
      heading: 'Which US airlines mishandle the most bags',
      blocks: [
        {
          kind: 'bars',
          items: BAGS_MISHANDLED.rows.map((r) => ({ label: r.name, value: r.rate, href: airlineHref(r.code) })),
          note: `Bags lost, delayed, damaged or stolen per 100 checked, ${BAGS_MISHANDLED.month}, each airline with its regional partners; all airlines ${BAGS_MISHANDLED.total}. US DOT Air Travel Consumer Report, December 2026.`,
        },
      ],
    },
    {
      heading: 'Track it with an AirTag',
      blocks: [
        { kind: 'p', text: 'With iOS 18.2 or later you can send an airline a **Share Item Location** link for an AirTag (or other Find My tracker) in your bag. The airline sees it on a map that updates; the link stops when you get the bag back, when you turn it off, or after 7 days.' },
        { kind: 'p', text: `Airlines that take the links include ${AIRTAG_AIRLINES.join(', ')}.` },
        { kind: 'note', title: 'Not on the list?', text: 'Apple says it works with more than 50 airlines; the list above is the ones MacRumors named in January 2026. Alaska and Southwest weren’t on it.' },
      ],
    },
    {
      heading: 'Pack so it doesn’t ruin the trip',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Medicine, chargers, glasses and valuables in your carry-on, always.',
            'A change of clothes in your carry-on.',
            'Your name and phone number inside the bag as well as on the tag.',
            'A photo of your bag and what’s in it, for the claim.',
            'Tight connection? Carry-on only is safer.',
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
            { q: 'How much will an airline pay for a lost bag?', a: `The depreciated value of what was in it, up to ${usd(BAG_LIMITS.usDomestic)} a passenger on US domestic flights or ${BAG_LIMITS.montrealSdr.toLocaleString('en-US')} SDR (about $2,000) on international trips.` },
            { q: 'When is a bag officially lost?', a: 'On international trips under the Montreal Convention, after 21 days. US airlines declare it lost themselves.' },
            { q: 'Do I get my bag fee back if it’s late?', a: 'From US airlines, yes, if it isn’t delivered within 12 hours of a domestic flight landing, or 15 or 30 hours after an international one.' },
            { q: 'Which US airline loses the fewest bags?', a: `In ${BAGS_MISHANDLED.month}, Allegiant (${BAGS_MISHANDLED.rows[0].rate} per 100), then JetBlue, Delta and Southwest. American mishandled the most (${BAGS_MISHANDLED.rows[BAGS_MISHANDLED.rows.length - 1].rate}).` },
          ],
        },
      ],
    },
  ],
  tools: [L.carryOn, { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card trip cover', note: 'Bag cover your card may include.' }, L.insurance],
  sources: [SRC.flyRights, SRC.refunds, SRC.caps2025, SRC.montreal, SRC.euRights, SRC.bagDeadlines, SRC.atcr, SRC.appleShare, SRC.appleAirlines],
};

// ---------------------------------------------------------------- Carry-on and liquids

const carryOnRules: TravelHowto = {
  id: 'carry-on-rules',
  group: 'airport',
  title: 'Carry-on rules: liquids, power banks, medicine and what changed in 2026',
  blurb: 'What you can take through security and on the plane: the 3-1-1 liquids rule and its exceptions, shoes at US airports, power bank limits and the airlines that ban using them, the January 2027 change, and how big your bag can be.',
  cover: { file: 'Hakodate-Airport_Security-check.jpg', path: '7/7f', credit: 'MaedaAkihiko, CC0' },
  keywords: ['carry on', 'carry-on', 'carry on rules', 'cabin bag', 'hand luggage', 'liquids', '3-1-1', '311', '100ml', '100 ml', '3.4 oz', 'toiletries', 'power bank', 'power banks', 'battery', 'batteries', 'lithium', 'personal item', 'what can i bring', 'allowed on plane', 'security rules', 'laptop out', 'shoes off', 'medication liquids'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'luggage', label: 'Liquids', value: '100 ml, one clear bag' },
    { icon: 'x', label: 'Never check', value: 'Power banks, spare batteries' },
    { icon: 'check', label: 'US shoes', value: 'Stay on since July 2025' },
    { icon: 'calendar', label: 'From Jan 2027', value: 'No power banks over 100 Wh' },
  ],
  sections: [
    {
      heading: 'The liquids rule',
      blocks: [
        { kind: 'p', text: 'At most airports, liquids, gels, creams and sprays in your carry-on must be in containers of **100 ml (3.4 oz) or less**, all in **one clear, resealable bag** of about a quart (a litre). In the US it’s called 3-1-1: 3.4 oz, a quart bag, one bag each.' },
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Allowed over the limit', text: 'Medicines and medically needed liquids and creams; formula, breast milk and baby food. Take them out to be screened separately.' },
            { icon: 'x', title: 'Counts as a liquid', text: 'Anything you can pour, spread or spray: toothpaste, peanut butter, yoghurt, hummus, mascara.' },
            { icon: 'lightbulb', title: 'Get round it', text: 'Solid shampoo bars, stick deodorant and toothpaste tablets aren’t liquids.' },
          ],
        },
        { kind: 'note', title: 'Bigger bottles at some airports', text: 'Airports with new CT scanners are slowly relaxing the 100 ml limit, but it isn’t the same everywhere, even within one country. Pack for 100 ml unless your departure airport says otherwise on its own site.' },
      ],
    },
    {
      heading: 'US security: shoes stay on',
      blocks: [
        { kind: 'p', text: 'Since July 2025, TSA no longer asks most travellers to take their shoes off at US airports. In TSA PreCheck lanes your laptop and liquids also stay in the bag, and belts and light jackets stay on.' },
      ],
    },
    {
      heading: 'Power banks and batteries',
      blocks: [
        {
          kind: 'table',
          head: ['Battery', 'Rule'],
          rows: [
            ['Power banks, spare lithium batteries', 'Carry-on only. If your bag is checked at the gate, take them out'],
            ['Up to 100 Wh', 'Allowed'],
            ['101 to 160 Wh', 'Up to two, with the airline’s approval (until December 31, 2026)'],
            ['Terminals', 'Protected from short circuits: tape, a case or a pouch'],
            ['Damaged or recalled', 'Not allowed'],
          ],
          note: 'FAA PackSafe, read December 18, 2026. Airlines can set stricter limits on how many power banks you bring.',
        },
        { kind: 'warn', title: 'From January 1, 2027', text: 'IATA’s 2027 Dangerous Goods Regulations, which most airlines follow, ban power banks over 100 Wh for passengers and cap you at two power banks.' },
        {
          kind: 'table',
          head: ['Airline', 'Power bank rule on board'],
          rows: [
            ['Emirates', 'One power bank under 100 Wh. Can’t be used on board or charged from the plane (since October 1, 2025)'],
            ['Lufthansa Group', 'Up to two. Can’t be used or charged on board, or stored in the overhead bin (since January 15, 2026)'],
          ],
          note: 'From each airline’s own announcement. Many other airlines limit power banks too: check yours before you fly.',
        },
      ],
    },
    {
      heading: 'What must go in the cabin',
      blocks: [
        {
          kind: 'checklist',
          items: [
            '**Power banks and spare lithium batteries**, never in checked bags.',
            'Medicines, glasses, keys, passport and anything you couldn’t replace.',
            'A change of clothes, in case your checked bag is late ([lost or delayed bags](/how-to/lost-luggage)).',
          ],
        },
      ],
    },
    {
      heading: 'How big can the bag be?',
      blocks: [
        { kind: 'p', text: 'Every US airline fare includes a personal item that fits under the seat; the overhead-bin bag depends on the airline and fare. See [carry-on sizes by airline](/how-to/carry-on-sizes) for every size, or check yours with the tool.' },
        { kind: 'widget', id: 'carry-on' },
        { kind: 'tip', title: 'Europe’s budget airlines', text: 'Under the EU’s new passenger rules (applying from about late October 2027), every fare must include a free personal item up to 40 × 30 × 15 cm. Until then each airline sets its own.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Can I bring medicine over 3.4 oz?', a: 'Yes. Medically necessary liquids, medicines and creams over 3.4 oz are allowed in your carry-on in the US; take them out to be screened separately.' },
            { q: 'Do I still take my shoes off at US airports?', a: 'Not usually. TSA dropped the shoe rule for most travellers in July 2025.' },
            { q: 'Can I put a power bank in my checked bag?', a: 'No. Power banks and spare lithium batteries go in the cabin only.' },
            { q: 'What changes for power banks in 2027?', a: 'From January 1, 2027, IATA’s rules ban power banks over 100 Wh for passengers and allow two at most.' },
          ],
        },
      ],
    },
  ],
  tools: [L.carryTool, L.carryOn, L.adapters],
  sources: [
    { label: 'Wikipedia: 2006 transatlantic aircraft plot (liquids rules today)', url: 'https://en.wikipedia.org/wiki/2006_transatlantic_aircraft_plot' },
    { label: 'TSA: travelling with medication', url: 'https://www.tsa.gov/travel/frequently-asked-questions/i-am-traveling-medication-are-there-any-requirements-i-should-be' },
    { label: 'TSA: travelling with children', url: 'https://www.tsa.gov/travel/special-procedures/traveling-children' },
    { label: 'NPR/KUOW: TSA drops the shoe rule (July 2025)', url: 'https://www.kuow.org/2025-07-08/shoes-off-at-the-airport-tsa-gives-the-pesky-rule-the-boot' },
    { label: 'FAA PackSafe: lithium batteries', url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries' },
    { label: 'IATA: DGR 68th edition significant changes', url: 'https://www.iata.org/contentassets/852fbcbda9c540b893adee66e9ad81ad/dgr-68-en-significant-changes.pdf' },
    { label: 'Emirates: power bank rules in full effect', url: 'https://www.emirates.com/media-centre/emirates-safety-rules-for-customer-usage-of-power-banks-onboard---now-in-full-effect/' },
    { label: 'Lufthansa Group: power banks on board from January 15, 2026', url: 'https://business.lufthansagroup.com/us/en/program/experts/news/power-banks-on-board--updated-regulations-from-january-2026' },
    SRC.euReform,
  ],
};

// ---------------------------------------------------------------- Entry permits

const PERMITS: string[][] = [
  ['**ESTA**', 'United States', '$40.62', '2 years', '90 days a visit'],
  ['**UK ETA**', 'United Kingdom', '£20', '2 years', 'Up to 6 months'],
  ['**Canada eTA**', 'Canada (by air)', 'CA$7', 'See canada.ca', 'Up to 6 months'],
  ['**NZeTA**', 'New Zealand', 'From NZ$17, plus NZ$100 visitor levy', '2 years', 'Up to 3 months (US)'],
  ['**Australia ETA**', 'Australia', 'Service fee, in the app', '12 months', '3 months a visit'],
  ['**Kenya eTA**', 'Kenya', 'On the official site', 'Per trip', '90 days'],
  ['**ETIAS**', 'Schengen area', '€20 (planned)', 'Not started', '—'],
];

const entryPermits: TravelHowto = {
  id: 'entry-permits',
  group: 'before',
  title: 'ESTA, UK ETA, ETIAS and other online travel permits: costs and who needs them',
  blurb: 'The online permits visa-free visitors now need before they fly: what ESTA, the UK ETA, Canada’s eTA, NZeTA and Australia’s ETA cost and how long they last, where ETIAS stands, Europe’s Entry/Exit System, and how to avoid look-alike sites.',
  cover: { file: 'Irish_passport_stamp_in_a_British_passport.jpg', path: '3/36', credit: 'Asheiou, CC BY-SA' },
  keywords: ['esta', 'esta cost', 'esta fee', 'etias', 'etias start date', 'uk eta', 'eta', 'eta uk', 'uk eta cost', 'eta canada', 'canada eta', 'electronic travel authorization', 'electronic travel authorisation', 'entry exit system', 'ees', 'visa waiver', '90 days', '90/180', 'schengen', 'nzeta', 'travel authorisation', 'travel authorization', 'k-eta', 'australia eta'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'wallet', label: 'ESTA', value: '$40.62, 2 years' },
    { icon: 'wallet', label: 'UK ETA', value: '£20, 2 years' },
    { icon: 'x', label: 'ETIAS', value: 'Not started, no date' },
    { icon: 'clock', label: 'Allow', value: '3 days before you fly' },
  ],
  sections: [
    {
      heading: 'Visa-free doesn’t mean form-free',
      blocks: [
        { kind: 'p', text: 'More countries ask visa-free visitors to get an online permit before they fly. It isn’t a visa: it’s a pre-check that lets you board, and the officer at the border still decides whether to let you in. Airlines check it at check-in.' },
        {
          kind: 'table',
          head: ['Permit', 'For', 'Cost', 'Lasts', 'Stay'],
          rows: PERMITS,
          note: 'Each lasts its full time or until your passport expires, whichever comes first. Read on each government’s site (or Wikipedia where the official page didn’t load) on December 18, 2026.',
        },
      ],
    },
    {
      heading: 'US: ESTA',
      blocks: [
        { kind: 'p', text: 'Citizens of Visa Waiver countries (most of Europe, the UK, Japan, Australia and others) need an ESTA to fly to the US. It costs **$40.62** since October 16, 2026 ($10.62 if refused), lasts two years for any number of trips, and allows stays of up to 90 days, which includes time in Canada, Mexico and the Caribbean if you arrived through the US.' },
        { kind: 'checklist', items: ['Apply at least 72 hours before you fly; most answers come quickly.', 'A new passport, name or nationality means a new ESTA.', 'Apply only on the official CBP site or app.'] },
      ],
    },
    {
      heading: 'UK: ETA',
      blocks: [
        { kind: 'p', text: 'Visitors from the US, Canada, Europe, Australia and other visa-free countries need a UK ETA, including babies and children. It costs **£20** (it went up from £16 on April 8, 2026), lasts two years or until your passport expires, and lets you visit for up to 6 months at a time. British and Irish passport holders don’t need one.' },
        { kind: 'note', title: 'Changing planes in London?', text: 'You need an ETA only if you go through UK passport control. Connecting airside without passing passport control is exempt for now; the UK says it keeps this under review.' },
      ],
    },
    {
      heading: 'Europe: ETIAS and the Entry/Exit System',
      blocks: [
        { kind: 'warn', title: 'There is no ETIAS to apply for yet', text: 'The European Commission says ETIAS “is currently not in operation and no applications for travel authorisations are collected,” and that it will announce the start date several months ahead. The fee is set to be €20. Any site taking ETIAS money today is not official.' },
        { kind: 'p', text: 'What has started is the **Entry/Exit System (EES)**, fully running since April 10, 2026. The first time you enter the Schengen area, the border records your fingerprints and a photo instead of stamping your passport. Allow extra time on that first crossing: queues have been long at some borders.' },
        { kind: 'tip', title: 'The 90/180 rule', text: 'Visa-free visitors can spend up to 90 days in any 180 across all Schengen countries together, not 90 days per country. EES now counts the days automatically.' },
      ],
    },
    {
      heading: 'Elsewhere',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'Canada', tag: 'CA$7', text: 'Visa-exempt visitors flying in need an eTA. US citizens and US green card holders don’t; nor does anyone arriving by land or sea.' },
            { icon: 'globe', title: 'New Zealand', tag: 'NZ$17+', text: 'An NZeTA plus the NZ$100 International Visitor Levy, paid together and not refunded if refused. Allow 72 hours. Australians don’t need one.' },
            { icon: 'globe', title: 'Australia', tag: 'App only', text: 'Americans apply for an ETA in the Australian ETA app. It lasts 12 months, up to 3 months a visit.' },
            { icon: 'globe', title: 'South Korea', tag: 'Free until 2028', text: 'Korea waived its K-ETA for 22 countries, the US included, through December 31, 2027. Fill in the free e-Arrival Card instead.' },
          ],
        },
      ],
    },
    {
      heading: 'How to apply without getting caught out',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Start from the government site', text: 'Look-alike sites charge more for the same form. gov.uk itself warns about them.' },
            { title: 'Apply before you book, or soon after', text: 'Most answers are quick, but some take days: allow at least three.' },
            { title: 'Use the passport you’ll travel on', text: 'The permit is linked to that passport. A new passport needs a new permit.' },
            { title: 'Check every traveller has one', text: 'Children and babies need their own.' },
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
            { q: 'How much is an ESTA now?', a: '$40.62 since October 16, 2026 ($10.62 if your application is refused). It lasts two years.' },
            { q: 'How much is a UK ETA?', a: '£20 since April 8, 2026. It lasts two years or until your passport expires.' },
            { q: 'When does ETIAS start?', a: 'There’s no date. The EU says it will announce one several months ahead, so nothing is needed for Schengen countries yet beyond a valid passport.' },
            { q: 'Do Americans need anything for Europe now?', a: 'For the UK, an ETA. For Schengen countries, just a passport that meets the 3-month rule; your fingerprints and photo are taken at the border the first time.' },
            { q: 'Is an ESTA the same as a visa?', a: 'No. It lets you board under the Visa Waiver Program; the officer at the border still decides whether to let you in.' },
          ],
        },
      ],
    },
  ],
  tools: [L.visa, L.countries, L.passports],
  sources: [
    { label: 'Federal Register: FY2027 ESTA fee $40.62 from October 16, 2026', url: 'https://www.govinfo.gov/content/pkg/FR-2026-10-01/html/2026-20185.htm' },
    { label: 'Wikipedia: Electronic System for Travel Authorization', url: 'https://en.wikipedia.org/wiki/Electronic_System_for_Travel_Authorization' },
    { label: 'GOV.UK: apply for an ETA', url: 'https://www.gov.uk/guidance/apply-for-an-electronic-travel-authorisation-eta' },
    { label: 'Wikipedia: Electronic Travel Authorisation (United Kingdom)', url: 'https://en.wikipedia.org/wiki/Electronic_Travel_Authorisation_(United_Kingdom)' },
    { label: 'European Commission: ETIAS', url: 'https://home-affairs.ec.europa.eu/policies/schengen/smart-borders/european-travel-information-authorisation-system_en' },
    { label: 'Wikipedia: Entry/Exit System', url: 'https://en.wikipedia.org/wiki/Entry/Exit_System' },
    { label: 'Government of Canada: eTA', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta.html' },
    { label: 'Wikipedia: Visa policy of Canada', url: 'https://en.wikipedia.org/wiki/Visa_policy_of_Canada' },
    { label: 'Immigration New Zealand: NZeTA', url: 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta' },
    { label: 'MBIE: International Visitor Levy', url: 'https://www.mbie.govt.nz/immigration-and-tourism/tourism/tourism-funding/international-visitor-conservation-and-tourism-levy/information-for-visitors' },
    { label: 'Australian Home Affairs: ETA (subclass 601)', url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601' },
    { label: 'Korea.net: K-ETA exemption extended through 2027', url: 'https://www.korea.net/NewsFocus/policies/view?articleId=303446' },
    { label: 'US State Department: Kenya', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Kenya.html' },
  ],
};

// ---------------------------------------------------------------- Passports and visas

const VALIDITY: string[][] = [
  ['Schengen (France, Italy, Spain…)', '3 months after you leave the area; issued in the last 10 years'],
  ['UK, Ireland, Japan', 'Valid for your whole stay'],
  ['Canada, Mexico, Australia', 'Valid when you arrive'],
  ['New Zealand', '3 months after you leave'],
  ['Singapore', '6 months after you leave'],
  ['Thailand, Vietnam, Indonesia, Philippines, Malaysia, China, UAE, Egypt, Kenya, Peru', '6 months after you arrive'],
  ['India', '6 months past your visa application'],
  ['Brazil', '1 month when you arrive (and a visa)'],
];

const passports: TravelHowto = {
  id: 'passports-and-visas',
  group: 'before',
  title: 'Passports and visas: validity rules, US renewal costs and wait times',
  blurb: 'How long your passport must be valid for 20 popular countries (it isn’t always six months), what a US passport costs and how long it takes now, who can renew online, the kinds of visa, and the checks to do before every trip.',
  cover: { file: 'Azerbaijan_2023_passport_stamps_entry_and_exit.jpg', path: '6/64', credit: 'Ash Thawley, CC BY-SA' },
  keywords: ['passport', 'visa', 'visas', 'passport validity', 'six months', '6 months', '6 month rule', 'passport expire', 'expiring passport', 'renew passport', 'passport renewal', 'renew passport online', 'passport cost', 'passport fee', 'passport processing time', 'expedited passport', 'real id', 'visa on arrival', 'evisa', 'blank pages', 'entry requirements', 'do i need a visa'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: RIGHTS_READ,
  glance: [
    { icon: 'calendar', label: 'Safe rule', value: '6 months left' },
    { icon: 'wallet', label: 'US adult passport', value: '$165 new, $130 renew' },
    { icon: 'clock', label: 'US routine', value: '4–6 weeks + mail' },
    { icon: 'lock', label: 'Name', value: 'Match your ticket' },
  ],
  sections: [
    {
      heading: 'How long your passport must last',
      blocks: [
        { kind: 'p', text: 'Many countries want your passport valid for a while after you arrive or leave, and **airlines check before you board**: they can refuse you even if the border might have let you in. The rules aren’t all “six months”. Here’s what the US State Department lists for US passports:' },
        {
          kind: 'table',
          head: ['Where', 'Passport must be valid'],
          rows: VALIDITY,
          note: 'Each country’s page on travel.state.gov, read December 18, 2026. Other passports can face different rules. Six months left is still the safe habit: Japan’s page notes airlines may refuse boarding with less.',
        },
        { kind: 'tip', title: 'Check your dates', text: '[Passport validity check](/resources/tools/passport-validity): pick a country and your dates to see the day your passport must last until.' },
        { kind: 'p', text: 'Blank pages matter too: China, India, Indonesia and Kenya want **two** blank pages; most others want one for each stamp.' },
      ],
    },
    {
      heading: 'US passports: cost and wait',
      blocks: [
        {
          kind: 'table',
          head: ['US passport', 'Cost'],
          rows: [
            ['Adult, first time (book)', '$165 ($130 + $35 acceptance fee)'],
            ['Adult renewal (book)', '$130, by mail or online'],
            ['Child under 16 (book)', '$135 ($100 + $35)'],
            ['Passport card (land and sea to Canada, Mexico, Caribbean)', '$30 (+$35 first time)'],
            ['Expedited service', '+$60'],
            ['1–3 day return delivery', '+$26.87'],
          ],
          note: 'travel.state.gov fees page, read December 18, 2026.',
        },
        {
          kind: 'bars',
          items: [
            { label: 'Routine', value: 6 },
            { label: 'Expedited (+$60)', value: 3 },
          ],
          suffix: ' weeks',
          note: 'Processing time at the most, not counting mailing (up to 2 weeks each way). Routine 4–6 weeks, expedited 2–3 weeks, as of State Department’s October 5, 2026 update.',
        },
        { kind: 'p', text: 'Travelling within 14 days? Book an appointment at a passport agency with proof of travel.' },
      ],
    },
    {
      heading: 'Renewing online',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'You’re 25 or older.',
            'Your passport was valid for 10 years and expires within a year, or expired less than 5 years ago.',
            'You’re not changing your name or other details.',
            'You’re not travelling for at least 6 weeks: online renewals can’t be expedited.',
            'You’re in the US when you apply, and you have the passport, undamaged.',
          ],
        },
        { kind: 'p', text: 'Don’t qualify? Renew by mail if your passport was issued in the last 15 years, when you were 16 or older; otherwise apply in person.' },
      ],
    },
    {
      heading: 'The kinds of visa',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'No visa', tag: 'Easiest', text: 'Just a passport. Many visa-free countries now want an online permit or arrival card first: see [ESTA, ETA and ETIAS](/how-to/entry-permits).' },
            { icon: 'link', title: 'eVisa', tag: 'Online', text: 'Apply on the government’s site and get approval by email, like Vietnam or India.' },
            { icon: 'plane', title: 'Visa on arrival', tag: 'At the border', text: 'Bought when you land, like Egypt ($36 by card at Cairo airport) or Indonesia.' },
            { icon: 'pin', title: 'Embassy visa', tag: 'Plan ahead', text: 'An application and often weeks of waiting, like China for most trips.' },
          ],
        },
        { kind: 'tip', title: 'Use the official site', text: 'Look-alike sites charge extra to file the same form. Start from the country’s official site, linked from our [country pages](/resources/countries).' },
      ],
    },
    {
      heading: 'Before every trip abroad',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Passport valid long enough for every country on the trip, including ones you only change planes in.',
            'Enough blank pages.',
            'The name on your ticket matches your passport exactly.',
            'Visa, permit or arrival card done, with a copy on your phone.',
            'A photo of your passport’s photo page saved somewhere other than your phone.',
            'Children’s passports checked too: US passports for under-16s last 5 years, not 10.',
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
            { q: 'My passport expires in four months. Can I still go?', a: 'To Canada, Mexico, Australia or the UK as a US citizen, yes, if it lasts the trip. To Schengen countries only if it’s valid 3 months after you leave. To much of Asia, the Middle East and Africa, no: they want 6 months.' },
            { q: 'How long does a US passport take right now?', a: 'Routine 4–6 weeks and expedited 2–3 weeks (+$60), plus up to 2 weeks of mailing each way.' },
            { q: 'How much is a US passport?', a: '$165 for an adult’s first passport book, $130 to renew, $135 for a child under 16.' },
            { q: 'Will Europe still stamp my passport?', a: 'Less and less. Since April 10, 2026 the EU’s Entry/Exit System records your fingerprints and photo at the border instead.' },
          ],
        },
      ],
    },
  ],
  tools: [L.validity, L.passportWait, L.permits],
  sources: [
    { label: 'travel.state.gov: passport fees', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/fees.html' },
    { label: 'travel.state.gov: processing times', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/processing-times.html' },
    { label: 'travel.state.gov: renew online', url: 'https://travel.state.gov/en/passports/renew-replace/online.html' },
    { label: 'travel.state.gov: renew by mail', url: 'https://travel.state.gov/content/travel/en/passports/have-passport/renew.html' },
    { label: 'travel.state.gov: country information pages', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html' },
    { label: 'Wikipedia: Visa policy of the Schengen Area', url: 'https://en.wikipedia.org/wiki/Visa_policy_of_the_Schengen_Area' },
    { label: 'Wikipedia: Entry/Exit System', url: 'https://en.wikipedia.org/wiki/Entry/Exit_System' },
  ],
};

export const RIGHTS_HOWTOS: TravelHowto[] = [bumped, delays, lostBags, carryOnRules, entryPermits, passports];

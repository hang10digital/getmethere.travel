import { cardGuideHref } from './card-guides';
import { FX_ROWS } from './fx-fees';
import { TTP_PROGRAMS } from './trusted-travel';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 9 (December 18, 2026): card trip cover, PreCheck and Global Entry, phones abroad and money
 * abroad. Every fact was read on the page in `sources` on TRIP_READ. Joined into CHECKED_HOWTOS.
 */

export const TRIP_READ = '2026-12-18';

const ttp = (id: string) => TTP_PROGRAMS.find((p) => p.id === id);

// ---------------------------------------------------------------- Card trip cover

/** Each card's cover as its issuer prints it (Venture X: NerdWallet, Oct 2026, as Capital One’s page gives no amounts). */
const CARD_COVER: { card: string; id: string; delay: string; cancel: string; bags: string; bagDelay: string; car: string }[] = [
  { card: 'Chase Sapphire Reserve', id: 'chase-sapphire-reserve', delay: '$500 after 6 hours or overnight', cancel: '$10,000 a person, $20,000 a trip', bags: '$3,000 a person', bagDelay: '$100 a day, 5 days, after 6 hours', car: 'Primary, up to $75,000' },
  { card: 'Chase Sapphire Preferred', id: 'chase-sapphire-preferred', delay: '$500 after 12 hours or overnight', cancel: '$10,000 a person, $20,000 a trip', bags: '$3,000 a person', bagDelay: '$100 a day, 5 days, after 6 hours', car: 'Primary, up to $60,000' },
  { card: 'Capital One Venture X', id: 'capital-one-venture-x', delay: '$500 after 6 hours or overnight', cancel: '$2,000 a person', bags: '$3,000 a person', bagDelay: '—', car: 'Primary, up to $75,000' },
  { card: 'Amex Platinum', id: 'amex-platinum', delay: '$500 after 6 hours (2 claims a year)', cancel: '$10,000 a trip, $20,000 a year', bags: '—', bagDelay: '—', car: 'Secondary' },
];

const cardCover: TravelHowto = {
  id: 'card-trip-protection',
  group: 'before',
  title: 'Credit card travel insurance: trip delay, cancellation, bags and rental cars compared',
  blurb: 'What the big travel cards pay when a flight is delayed, a trip is cancelled, a bag is late or a rental car is damaged: Sapphire Reserve, Sapphire Preferred, Venture X and Amex Platinum side by side, the rules that void a claim, and when you still need a policy.',
  cover: { file: 'Karty_kredytowe_i_terminale_POS_w_Centrum_Pieniądza_NBP_im._Sławomira_S._Skrzypka_2022.jpg', path: 'e/e4', credit: 'Adrian Grycuk, CC BY-SA' },
  keywords: ['card protection', 'credit card insurance', 'credit card travel insurance', 'card insurance', 'trip delay', 'trip delay insurance', 'trip delay reimbursement', 'trip cancellation insurance', 'card benefits', 'rental car insurance', 'collision damage waiver', 'cdw', 'primary rental', 'primary rental car insurance', 'baggage delay', 'baggage delay insurance', 'lost luggage insurance', 'card cover', 'trip protection', 'sapphire reserve insurance', 'amex platinum trip delay', 'venture x insurance'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: TRIP_READ,
  glance: [
    { icon: 'wallet', label: 'Rule one', value: 'Pay the trip with the card' },
    { icon: 'clock', label: 'Delay cover', value: 'From 6 or 12 hours' },
    { icon: 'car', label: 'Primary rental', value: 'Chase Sapphire, Venture X' },
    { icon: 'shield', label: 'Not a policy', value: 'Medical cover is small or none' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Premium travel cards include insurance when you pay for the trip with them: money for meals and a hotel when a flight is badly delayed, your prepaid costs back if illness cancels the trip, and cover for a rental car. The **Chase Sapphire Reserve** has the widest cover; the **Sapphire Preferred** is close behind for a much lower fee, but its delay cover starts at 12 hours, not 6.' },
        { kind: 'p', text: 'None of these replaces a travel insurance policy for medical care abroad: the Reserve pays up to $2,500 for emergency medical and dental care, and the others less or nothing.' },
      ],
    },
    {
      heading: 'Four cards side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Card', 'Trip delay', 'Cancellation', 'Lost bags', 'Bag delay', 'Rental car'],
          rows: CARD_COVER.map((c) => [`[${c.card}](${cardGuideHref(c.id)})`, c.delay, c.cancel, c.bags, c.bagDelay, c.car]),
          note: 'From Chase’s and American Express’s own pages; Venture X from NerdWallet (updated October 9, 2026), as Capital One’s page lists the cover without amounts. Read December 18, 2026. Citi Strata Premier also includes trip delay, cancellation, lost luggage and rental cover; Citi’s page doesn’t print amounts.',
        },
        { kind: 'card-guides', ids: CARD_COVER.map((c) => c.id) },
      ],
    },
    {
      heading: 'What each kind of cover does',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'clock', title: 'Trip delay', tag: 'Most used', text: 'Meals, a hotel, toiletries when a flight, train or bus is delayed past the card’s hours or overnight. On top of what the airline pays, not instead of it.' },
            { icon: 'calendar', title: 'Cancellation and interruption', tag: 'Prepaid costs', text: 'Non-refundable bookings back if a covered reason (illness, severe weather and others on the card’s list) cancels or cuts short the trip.' },
            { icon: 'luggage', title: 'Bags', tag: 'Late or lost', text: 'Essentials while a bag is late; the value of a lost bag above what the airline pays.' },
            { icon: 'car', title: 'Rental car', tag: 'Primary or secondary', text: '“Primary” pays first, so you never touch your own car insurance. “Secondary” only covers what your own insurance doesn’t.' },
          ],
        },
        {
          kind: 'table',
          head: ['Sapphire Reserve extras', 'Cover'],
          rows: [
            ['Emergency evacuation', 'Up to $100,000, 100+ miles from home'],
            ['Emergency medical and dental', 'Up to $2,500, $50 deductible'],
            ['Travel accident', 'Up to $1,000,000 when you pay the fare with the card'],
            ['Roadside help', 'Up to $50 a call, 4 times a year'],
          ],
          note: 'Chase’s Sapphire Reserve page, read December 18, 2026. The Preferred has none of these except travel and emergency help lines.',
        },
      ],
    },
    {
      heading: 'The rules that void a claim',
      blocks: [
        {
          kind: 'checklist',
          items: [
            '**Pay with the card.** Amex requires the whole round trip on the card; check your own card’s guide to benefits for its rule.',
            '**Decline the rental counter’s damage waiver** (CDW/LDW), and pay for the whole rental with the card.',
            '**Check where you drive.** Amex’s rental cover leaves out Australia, Italy and New Zealand; Chase’s primary cover is secondary inside New York.',
            '**Check the vehicle.** The Preferred covers most cars with a sticker price up to $125,000.',
            '**Liability isn’t included** on Amex or Venture X cover: it’s for damage to and theft of the rental car itself.',
            '**Count your claims.** Amex pays trip delay twice per card in 12 months.',
          ],
        },
      ],
    },
    {
      heading: 'Making a claim',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Get the reason in writing', text: 'Ask the airline for a note giving the cause and length of the delay or cancellation. Most can email one.' },
            { title: 'Keep itemised receipts', text: 'Meals, the hotel, a toothbrush: itemised receipts, not just card slips.' },
            { title: 'Claim from the airline first', text: 'Card cover pays what isn’t reimbursed. Send the airline’s answer with your claim.' },
            { title: 'Start early', text: 'Use the benefits website in your card’s guide to benefits. Claims have time limits; upload what you have and add the rest later.' },
          ],
        },
      ],
    },
    {
      heading: 'Card cover or a policy?',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Card cover is often enough', items: ['Trips in the US', 'Delays and late bags', 'Rental cars, with a primary-cover card', 'Trips with little prepaid and non-refundable'] },
          poor: { title: 'Buy a policy too', items: ['Medical care abroad', 'Medical evacuation beyond the card’s limit', 'Expensive prepaid tours or cruises', 'Cancelling for reasons the card doesn’t list'] },
        },
        { kind: 'tip', title: 'Compare policies', text: 'See [travel insurance: what each kind covers](/how-to/travel-insurance-types) and the [insurance cost tool](/resources/tools/travel-insurance-cost).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which credit card has the best travel insurance?', a: 'Of the big cards, the Chase Sapphire Reserve: trip delay from 6 hours ($500), cancellation up to $10,000 a person, primary rental cover up to $75,000, and evacuation up to $100,000.' },
            { q: 'Does the Sapphire Preferred cover delays?', a: 'Yes, up to $500 a person when the delay is over 12 hours or needs an overnight stay.' },
            { q: 'Is Amex Platinum rental cover primary?', a: 'No, it’s secondary, and it doesn’t cover rentals in Australia, Italy or New Zealand.' },
            { q: 'Do I need to pay the whole trip with the card?', a: 'For Amex, yes: the round trip must be paid entirely with the card. Check your own card’s guide to benefits for its rule.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/travel-card-perks', icon: 'wallet', title: 'What travel cards include', note: 'Lounges, bags and status, card by card.' },
    { href: '/how-to/travel-insurance-types', icon: 'shield', title: 'Travel insurance types', note: 'Medical, comprehensive and cancel for any reason.' },
    { href: '/how-to/flight-delays-and-cancellations', icon: 'clock', title: 'Delays and cancellations', note: 'What the airline owes you first.' },
  ],
  sources: [
    { label: 'Chase: Sapphire Reserve', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve' },
    { label: 'Chase: Sapphire Preferred travel protections guide', url: 'https://www.chase.com/personal/credit-cards/education/chase-cards/sapphire-preferred-travel-protections-guide' },
    { label: 'American Express: Platinum Card', url: 'https://www.americanexpress.com/us/credit-cards/card/platinum/' },
    { label: 'Capital One: Venture X', url: 'https://www.capitalone.com/credit-cards/venture-x/' },
    { label: 'NerdWallet: Capital One Venture X travel insurance (Oct 2026)', url: 'https://www.nerdwallet.com/travel/learn/capital-one-venture-x-card-travel-insurance' },
    { label: 'Citi: Strata Premier', url: 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card' },
  ],
};

// ---------------------------------------------------------------- PreCheck and Global Entry

const pre = ttp('precheck');
const ge = ttp('global-entry');
const clear = ttp('clear');

const fastLanes: TravelHowto = {
  id: 'precheck-global-entry-clear',
  group: 'airport',
  title: 'How to get TSA PreCheck or Global Entry: costs, applying, kids and using it',
  blurb: 'Which fast lane to get, what PreCheck costs at each enrollment company, how the Global Entry interview works, the rules for children, adding your Known Traveler Number, and how CLEAR fits in.',
  cover: { file: 'TSA_Security_Checkpoint_at_Airport.jpg', path: 'e/e7', credit: 'Tony Webster, CC BY' },
  keywords: ['precheck', 'pre check', 'tsa precheck', 'how to get precheck', 'precheck cost', 'global entry', 'how to get global entry', 'global entry interview', 'clear', 'clear plus', 'known traveler number', 'ktn', 'trusted traveler', 'security line', 'skip the line', 'mobile passport control', 'precheck kids', 'precheck renewal'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: TRIP_READ,
  glance: [
    { icon: 'shield', label: 'PreCheck', value: '$77.95–$85, 5 years' },
    { icon: 'globe', label: 'Global Entry', value: `${ge?.cost ?? '$120'}, includes PreCheck` },
    { icon: 'users', label: 'Kids 17 and under', value: 'Ride along on PreCheck' },
    { icon: 'clock', label: 'Global Entry', value: 'Interview wait can be months' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: `Fly abroad even once a year? Get **Global Entry** (${ge?.cost}, ${ge?.lasts}): it gets you past the passport line coming home and includes PreCheck. Only fly in the US? **PreCheck** (${pre?.cost}) is quicker to get. **CLEAR+** (${clear?.cost}) only skips the ID check, so it’s an add-on, not a replacement.` },
        { kind: 'widget', id: 'trusted-pick' },
        { kind: 'tip', title: 'The full comparison', text: 'Costs, NEXUS, SENTRI and which cards pay the fee: [PreCheck vs Global Entry vs CLEAR vs NEXUS](/how-to/trusted-traveller-programs).' },
      ],
    },
    {
      heading: 'Getting TSA PreCheck',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Apply online', text: 'The form takes about 5 minutes. Pick an enrollment company with a location near you.' },
            { title: 'Go to an enrollment centre', text: 'About 10 minutes: fingerprints, documents, a photo and payment. CLEAR’s centres take walk-ins.' },
            { title: 'Get your Known Traveler Number', text: 'Once approved, add it to every airline profile and to trips you’ve already booked.' },
            { title: 'Renew online', text: 'In as little as 5 minutes, and cheaper than joining.' },
          ],
        },
        {
          kind: 'table',
          head: ['Enrollment company', 'Join', 'Renew online', 'Centres'],
          rows: [
            ['IDEMIA', '$78', '$70', '623'],
            ['Telos', '$85', '$70', '161'],
            ['CLEAR', '$77.95', '$68.95', '55'],
          ],
          note: 'TSA’s PreCheck page, read December 18, 2026. Same program whoever you enroll with; membership lasts five years.',
        },
      ],
    },
    {
      heading: 'Getting Global Entry',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Apply and pay $120', text: 'Through CBP’s Trusted Traveler Programs site. The fee isn’t refunded if you’re turned down. Children under 18 pay nothing when a parent applies at the same time or is already a member.' },
            { title: 'Wait for conditional approval', text: 'The application asks for five years of jobs and addresses, and the background check is wider than PreCheck’s.' },
            { title: 'Book the interview', text: 'Fingerprints and a photo, and a lesson on the kiosks. Waits for a slot can run from months to a year in busy areas.' },
            { title: 'Use it', text: 'Coming home, have your photo taken at a kiosk or in CBP’s app and answer the officer’s questions. Carry your passport.' },
          ],
        },
        { kind: 'p', text: 'You can renew from a year before it expires. Renewal costs the same $120, and some renewals need a new interview.' },
      ],
    },
    {
      heading: 'Travelling with children',
      blocks: [
        {
          kind: 'table',
          head: ['Program', 'Children'],
          rows: [
            ['TSA PreCheck', 'Children 17 and under can go through with a PreCheck adult when PreCheck shows on the child’s boarding pass'],
            ['Global Entry', 'Each child needs their own membership; free under 18 with a member parent'],
            ['CLEAR+', 'Under 18 free with a member'],
          ],
          note: 'TSA PreCheck page and Wikipedia’s Global Entry article (fees since October 2024), read December 18, 2026; CLEAR from our trusted traveller comparison.',
        },
      ],
    },
    {
      heading: 'After you’re approved',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Add your **Known Traveler Number** to every airline profile and to bookings made before you had it.',
            'Look for PreCheck on your boarding pass. No mark, no PreCheck lane: TSA leaves some members out at random on some flights.',
            'The name on the booking must match your membership.',
            'Save the number in [travel documents](/settings/travel) so it’s handy when you book.',
          ],
        },
        { kind: 'note', title: 'No Global Entry yet?', text: 'Mobile Passport Control is a free CBP app that gets you into a shorter passport line at supported US airports.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How much is TSA PreCheck?', a: '$77.95 to $85 to join for five years, depending on the enrollment company, and $68.95 to $70 to renew online.' },
            { q: 'Does Global Entry include PreCheck?', a: 'Yes, Global Entry members can use PreCheck.' },
            { q: 'Can my kids use my PreCheck?', a: 'Children 17 and under can go through with you when PreCheck appears on their boarding pass.' },
            { q: 'How long is the wait for a Global Entry interview?', a: 'It varies by airport: months, and up to a year in busy areas.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/precheck-or-global-entry', icon: 'shield', title: 'PreCheck or Global Entry?', note: 'Three questions to the program that fits.' },
    { href: '/how-to/trusted-traveller-programs', icon: 'check', title: 'All fast-lane programs compared', note: 'PreCheck, Global Entry, CLEAR, NEXUS, SENTRI.' },
    { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Keep your Known Traveler Number handy.' },
  ],
  sources: [
    { label: 'TSA: PreCheck', url: 'https://www.tsa.gov/precheck' },
    { label: 'Wikipedia: Global Entry', url: 'https://en.wikipedia.org/wiki/Global_Entry' },
    { label: 'Wikipedia: TSA PreCheck', url: 'https://en.wikipedia.org/wiki/TSA_PreCheck' },
    { label: 'Our comparison: PreCheck vs Global Entry vs CLEAR vs NEXUS', url: 'https://getmethere.travel/how-to/trusted-traveller-programs' },
  ],
};

// ---------------------------------------------------------------- Phones abroad

const phones: TravelHowto = {
  id: 'phones-and-esims',
  group: 'trip',
  title: 'How to use your phone abroad: roaming, eSIMs and settings that avoid a big bill',
  blurb: 'Set up your phone for a trip abroad: your carrier’s roaming cost against a travel eSIM for your trip, how to install and switch an eSIM on an iPhone, keeping your number for codes, and the settings that stop surprise charges.',
  cover: { file: 'App-augmented-reality-game-gps-163042.jpg', path: '3/36', credit: 'Pixabay, CC0' },
  keywords: ['esim', 'e-sim', 'sim card', 'sim', 'roaming', 'data abroad', 'phone abroad', 'cell phone abroad', 'mobile data', 'international plan', 'wifi calling', 'wi-fi calling', 'unlocked phone', 'internet abroad', 'travel sim', 'pocket wifi', 'how to use esim', 'install esim', 'dual sim'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: TRIP_READ,
  glance: [
    { icon: 'wifi', label: 'Cheapest data', value: 'A travel eSIM' },
    { icon: 'check', label: 'Needs', value: 'An unlocked phone' },
    { icon: 'lock', label: 'Keep', value: 'Your number on for codes' },
    { icon: 'phone', label: 'Two eSIMs', value: 'Active at once on iPhone' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'For a week or two abroad, a **travel eSIM** is usually the cheapest way to get data; your carrier’s day pass is the easiest. Work out both for your trip below. Either way, keep your home number switched on for calls and texts so bank and login codes still reach you.' },
        { kind: 'widget', id: 'roaming' },
        { kind: 'tip', title: 'Prices side by side', text: 'Carrier plans in [phone plans abroad compared](/how-to/phone-plans-abroad), eSIM sellers in [travel eSIMs compared](/how-to/esim-providers).' },
      ],
    },
    {
      heading: 'Your three options',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'Your carrier’s roaming', tag: 'Zero effort', text: 'Some plans include roaming in many countries at no extra cost; others charge a day pass. It works the same with an eSIM as with a plastic SIM.' },
            { icon: 'wifi', title: 'Travel eSIM', tag: 'Cheapest data', text: 'A data plan you buy in an app and add to your phone with a QR code or the seller’s app. Your home line stays on.' },
            { icon: 'pin', title: 'Local SIM or eSIM', tag: 'Long stays', text: 'From a local carrier on arrival: good value for weeks in one country, and a local number.' },
          ],
        },
      ],
    },
    {
      heading: 'Setting up a travel eSIM on an iPhone',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Check your phone is unlocked', text: 'Settings › General › About: “No SIM Restrictions” next to Carrier Lock. A locked phone only works with your own carrier.' },
            { title: 'Install it before you go', text: 'Use the seller’s QR code or app on Wi-Fi at home. Many plans only start counting days when you connect abroad.' },
            { title: 'Pick the line for data', text: 'Settings › Cellular › Cellular Data: choose the travel eSIM. Turn on Low Data Mode if asked.' },
            { title: 'Leave your home line on', text: 'Calls and texts keep working on it; FaceTime and iMessage stay on your home number even if you only use the travel eSIM.' },
          ],
        },
        { kind: 'p', text: 'Supported iPhones can have **two eSIMs active at once**; an iPhone with a SIM tray can use a plastic SIM and an eSIM together. You can’t use a mainland China carrier’s eSIM on a phone bought outside mainland China.' },
        { kind: 'widget', id: 'esim' },
        { kind: 'p', text: 'Where to buy one: each seller has plans for single countries and regions.' },
        { kind: 'widget', id: 'esim-sellers' },
      ],
    },
    {
      heading: 'Avoid a surprise bill',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'If your plan charges for roaming, set the travel eSIM as the data line before you land.',
            'Download offline maps and translation packs at home.',
            'Ask your carrier whether its day pass charges only on days you use the phone (Verizon’s does).',
            'If your travel eSIM is data only, call with WhatsApp, FaceTime or other apps.',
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
            { q: 'Will I still get texts on my US number with a travel eSIM?', a: 'Yes, if you leave your home line switched on. On an iPhone, calls and texts keep working on the primary line while the travel eSIM carries data.' },
            { q: 'How do I know if my phone is unlocked?', a: 'On an iPhone: Settings › General › About, and look for “No SIM Restrictions” next to Carrier Lock.' },
            { q: 'Can I have two eSIMs?', a: 'Supported iPhones can have two eSIMs active at the same time.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/phone-abroad', icon: 'phone', title: 'Phone abroad: roaming vs eSIM', note: 'Your carrier’s cost for the trip next to an eSIM.' },
    { href: '/how-to/esim-providers', icon: 'wifi', title: 'Travel eSIMs compared', note: 'Airalo, Saily, Yesim and more.' },
    { href: '/how-to/phone-plans-abroad', icon: 'globe', title: 'Phone plans abroad', note: 'Verizon, AT&T, T-Mobile and Google Fi.' },
  ],
  sources: [
    { label: 'Apple: use eSIM while traveling internationally', url: 'https://support.apple.com/en-us/118227' },
    { label: 'Our comparison: phone plans abroad (carriers’ own pages)', url: 'https://getmethere.travel/how-to/phone-plans-abroad' },
    { label: 'Our comparison: travel eSIMs (sellers’ own pages)', url: 'https://getmethere.travel/how-to/esim-providers' },
  ],
};

// ---------------------------------------------------------------- Money abroad

const fxRow = (id: string) => FX_ROWS.find((r) => r.id === id);

const money: TravelHowto = {
  id: 'money-abroad',
  group: 'trip',
  title: 'Money abroad: card fees, ATMs and why to always pay in the local currency',
  blurb: 'How to pay abroad without losing 3 to 8% to fees: what foreign transaction fees and “pay in dollars?” really cost, which cards and debit cards charge nothing, getting cash from ATMs, and what to do if a shop converts without asking.',
  cover: { file: 'Euro_coins_and_banknotes_(cropped).jpg', path: '2/20', credit: 'Avij, public domain' },
  keywords: ['money abroad', 'currency', 'exchange rate', 'exchange money', 'foreign transaction fee', 'atm', 'atm abroad', 'atm fees abroad', 'cash machine', 'cash abroad', 'dynamic currency conversion', 'dcc', 'pay in dollars', 'pay in local currency', 'euros', 'travel money', 'how much cash', 'contactless', 'debit card abroad', 'bureau de change', 'schwab debit card'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: TRIP_READ,
  glance: [
    { icon: 'wallet', label: 'Card fee', value: 'Up to 3% a purchase' },
    { icon: 'x', label: '“Pay in dollars?”', value: `Costs ${fxRow('dcc')?.low}–${fxRow('dcc')?.high}% more` },
    { icon: 'check', label: 'Answer', value: 'Pay in local money' },
    { icon: 'banknote', label: 'ATM fees back', value: 'Schwab debit card' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Pay with a card that has **no foreign transaction fee**, and whenever a card machine or ATM asks, choose to pay **in the local currency**. Those two habits avoid the two biggest costs. Get cash from a bank’s ATM with a debit card that doesn’t charge abroad.' },
        { kind: 'widget', id: 'fx-fee' },
      ],
    },
    {
      heading: 'What each way of paying costs',
      blocks: [
        {
          kind: 'bars',
          items: FX_ROWS.map((r) => ({ label: r.label, value: r.high })),
          suffix: '%',
          note: 'The most each adds to a purchase abroad. Issuer fees from NerdWallet (December 2026) and Chase’s and Capital One’s own pages; paying in dollars from The Points Guy. The two can stack.',
        },
        {
          kind: 'table',
          head: ['Card', 'Foreign fee', 'Who'],
          rows: FX_ROWS.map((r) => [r.label, r.low === r.high ? `${r.high}%` : `${r.low}–${r.high}%`, r.note]),
        },
        { kind: 'tip', title: 'Which cards charge nothing', text: 'Our list: [cards with no foreign transaction fee](/how-to/no-foreign-fee-cards).' },
      ],
    },
    {
      heading: 'Always pay in the local currency',
      blocks: [
        { kind: 'p', text: 'Card machines, ATMs and websites abroad often offer to charge you in dollars. That’s **dynamic currency conversion**: the shop’s provider sets the rate and adds a markup, usually worse than your own card’s rate. Visa and Mastercard require that you’re asked and agree.' },
        {
          kind: 'compare',
          good: { title: 'Choose', items: ['Pay in euros (or the local money)', '“Without conversion”', 'Let your own card convert it'] },
          poor: { title: 'Decline', items: ['Pay in dollars', '“Guaranteed rate” or “conversion offered”', 'A receipt showing two currencies and a markup'] },
        },
        { kind: 'warn', title: 'Converted without asking?', text: 'If a shop charged you in dollars without giving you the choice, you can dispute it with your card issuer: Visa has a chargeback reason for exactly that.' },
      ],
    },
    {
      heading: 'Cash',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Use a debit card that doesn’t charge abroad', text: 'Schwab Bank’s Investor Checking debit card has no foreign transaction fee and refunds ATM fees worldwide, with no limit (it needs a linked Schwab brokerage account).' },
            { title: 'Decline the conversion there too', text: 'Choose to be charged in the local currency. Schwab’s refund doesn’t cover conversion fees.' },
            { title: 'Take out fewer, larger amounts', text: 'ATM owners’ fees are usually per withdrawal.' },
          ],
        },
      ],
    },
    {
      heading: 'Before you go',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Check your card’s foreign transaction fee in its terms or app.',
            'Bring two cards on different networks (Visa and Mastercard), kept in different places.',
            'Check your banking app works abroad and can freeze a card.',
            'Know roughly what things cost in your own money: [currency converter](/how-to/currency).',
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
            { q: 'Should I pay in dollars or the local currency abroad?', a: 'The local currency. Paying in dollars lets the shop’s provider set the rate, usually 3% to 5% worse.' },
            { q: 'How much is a foreign transaction fee?', a: 'Usually 3% at most US banks and 2.7% on Amex cards that charge one. Many travel cards charge nothing.' },
            { q: 'What’s the cheapest way to get cash abroad?', a: 'A bank’s ATM with a debit card that has no foreign fee and refunds ATM fees, like Schwab’s, choosing the local currency.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/paying-abroad', icon: 'banknote', title: 'Paying abroad', note: 'Card fees, ATM fees and “pay in dollars?” compared.' },
    { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
    { href: '/how-to/tipping', icon: 'utensils', title: 'Tipping around the world', note: 'Who to tip, and how much.' },
  ],
  sources: [
    { label: 'Our comparison: cards with no foreign transaction fee (issuers’ pages)', url: 'https://getmethere.travel/how-to/no-foreign-fee-cards' },
    { label: 'Wikipedia: Dynamic currency conversion', url: 'https://en.wikipedia.org/wiki/Dynamic_currency_conversion' },
    { label: 'Schwab Bank: Investor Checking', url: 'https://www.schwab.com/checking' },
  ],
};

export const TRIP_HOWTOS: TravelHowto[] = [cardCover, fastLanes, phones, money];

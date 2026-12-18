/**
 * Resources → Gear: long-form buying guides for travel gear, each with our picks ("Check price on Amazon").
 *
 * HOW TO ADD A GEAR GUIDE (for later content threads):
 * 1. Add each product to `P` in gear-picks.ts: name, one-line `why`, icon, Amazon `asin` (or `search` for products
 *    sold in many sizes under many IDs), and an independent `reviews` link (a real review you read). Only products
 *    with strong independent reviews (Mark's rule, 2026-12-18). Confirm the ASIN is a live amazon.com/dp listing
 *    with the right title (amazon.com blocks fetches; a web search of amazon.com shows the listing).
 * 2. Write the guide here as a TravelHowto with `group: 'gear'`. List products with `{ kind: 'gear', ids: [...] }`
 *    (ids are keys of GEAR). Never show Amazon prices (only allowed from Amazon's API); a brand's own list price is
 *    fine in tables, labelled with where it came from.
 * 3. Every fact comes from a page read at write time: put those pages in `sources` (manufacturer pages and review
 *    sites count; see source-tiers.ts) and the day in `read`. Specs from makers, verdicts from reviewers.
 * 4. A unique Commons cover (`npm run check:covers`), keywords for Ask AI, and 2–3 `tools` links to our own pages.
 * The page shows the Amazon disclosure itself (how-to page, group 'gear'), and the guide appears on /resources/gear.
 */
import { CARRY_ON_LIMITS } from './carry-on';
import { GEAR_GUIDES_2 } from './gear-guides-2';
import { CARRY_ON_BAGS, usAirlinesFor } from './luggage';
import type { TravelHowto } from './travel-howtos';

const READ = '2026-12-18';

const covers = {
  adapters: { file: 'Travel_adapters_and_power_strips_in_Montevideo_grocery_store.jpg', path: '0/08', credit: 'Grandmaster Huon, CC0' },
  banks: { file: 'Charge_Box.jpeg', path: 'd/d3', credit: 'Chargespot, CC BY-SA' },
  carryOn: { file: '20180520_Away_carryon_(1).jpg', path: '5/53', credit: 'TonyTheTiger, CC BY-SA' },
  cubes: { file: '2009-365-172_All_Packed_Up_(3648989619).jpg', path: '6/6d', credit: 'cogdogblog, CC BY' },
  sleep: { file: 'Different_Blindfolds_for_sleeping_and_resting.JPG', path: 'a/a4', credit: 'Mattes, CC BY-SA' },
  trackers: { file: 'Airtag_attached_to_the_backpack.jpg', path: 'e/e6', credit: 'KKPCW, CC BY-SA' },
};

const GEAR_TAB = { href: '/resources/gear', icon: 'luggage', title: 'All gear guides', note: 'Adapters, power banks, luggage, sleep and trackers.' } as const;

// ---------------------------------------------------------------------------------------------- Adapters

const adapters: TravelHowto = {
  id: 'best-travel-adapters',
  group: 'gear',
  title: 'The best travel adapters (and when you need a converter)',
  blurb: 'Which plug adapter to buy for the UK, Europe, Australia or a trip through several countries, why most travellers never need a voltage converter, and the four we’d pack, each backed by an independent review.',
  cover: covers.adapters,
  keywords: ['best travel adapter', 'best travel adapters', 'best plug adapter', 'universal adapter', 'universal travel adapter', 'which travel adapter', 'uk adapter', 'europe adapter', 'european adapter', 'australia adapter', 'adapter for italy', 'adapter for london', 'travel adapter amazon', 'best voltage converter', 'epicka', 'ceptics'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'plug', label: 'One country', value: 'A single-country adapter' },
    { icon: 'globe', label: 'Several countries', value: 'A universal adapter' },
    { icon: 'check', label: 'Chargers', value: 'Work on 100–240 V' },
    { icon: 'x', label: 'Converter', value: 'Only for 120 V-only things' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Going to **one country**? Buy a small adapter made for its plug: Type G for the UK and Ireland, Type C (with E/F) for most of Europe, Type I for Australia, New Zealand and China. Going to **several**, or travelling a lot? Get a **universal adapter** with USB-C ports, so one wall socket charges your phone and laptop at once.' },
        { kind: 'p', text: 'An adapter only changes the shape of the plug. Phone, laptop and camera chargers that say **INPUT 100–240 V** then work anywhere. Only things marked 120 V and nothing higher, like many US hair dryers and straighteners, need a **voltage converter**, and most small converters can’t run a hair dryer anyway. Our [plug checker](/resources/tools/plugs) shows what your trip needs.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [
        { kind: 'gear', ids: ['adapter', 'ukAdapter', 'euAdapter', 'auAdapter'] },
        { kind: 'tip', title: 'Only taking a phone and a laptop?', text: 'A single small USB-C charger that says 100–240 V, plus the right plug adapter, is lighter than a big universal block. The [Anker Nano II 65W](/how-to/best-power-banks-for-flying) runs on 100–240 V and charges most laptops.' },
      ],
    },
    {
      heading: 'Which adapter for where',
      blocks: [
        {
          kind: 'table',
          head: ['Going to', 'Plug', 'What to buy'],
          rows: [
            ['UK, Ireland, Hong Kong, Singapore, UAE', 'G', 'Type G adapter (Ceptics 2 pack) or a universal one'],
            ['France, Germany, Spain, Italy, Greece and most of Europe', 'C, E/F (Italy also L)', 'European combo (Type C + E/F) or a universal one'],
            ['Australia, New Zealand, China', 'I', 'Type I adapter or a universal one'],
            ['Mexico, Canada, Japan, most of the Caribbean', 'A, B', 'Usually nothing: US plugs fit'],
            ['India, South Africa, Brazil', 'D, M, N', 'Check our [plug checker](/resources/tools/plugs): most universal adapters (EPICKA included) don’t do D or M'],
          ],
          note: 'Plug types from Wikipedia’s mains electricity table (IEC World Plugs data). Every country is in our plug and voltage checker (Resources → Tools).',
          flex: [1.4, 0.8, 1.6],
        },
        { kind: 'widget', id: 'plugs' },
      ],
    },
    {
      heading: 'Universal or single-country?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'globe', title: 'Universal adapter', tag: 'Several countries', text: 'One block with slide-out plugs. The EPICKA TA-105 Max covers Types A, C, G and I and has three USB-C and two USB-A ports sharing 75W (T3’s review). Bigger and heavier than a single plug.' },
            { icon: 'plug', title: 'Single-country adapter', tag: 'One trip', text: 'Small, cheap and sits firmly in the wall. The Ceptics ones take two US plugs and add USB ports. Buy a 2 pack so you can charge in two rooms.' },
            { icon: 'x', title: 'Voltage converter', tag: 'Rarely needed', text: 'Steps 220–240 V down to 120 V for things that only take 120 V. Rolling Stone’s top pick, the BESTEK, is rated 250 W: fine for a shaver, far too little for a hair dryer.' },
          ],
        },
        { kind: 'gear', ids: ['converter'] },
      ],
    },
    {
      heading: 'How to choose',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Check the plug types for every country on your route (our [checker](/resources/tools/plugs)).',
            'Look for USB-C ports with Power Delivery (PD) if you charge a laptop or a recent phone.',
            'Read the label on each charger: INPUT 100–240 V means an adapter is all you need.',
            'Pack dual-voltage hair tools, or use the hotel’s, instead of carrying a converter.',
            'Get a grounded (three-pin) adapter if your laptop charger has a third pin.',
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
            { q: 'Is a universal adapter worth it?', a: 'If you travel to more than one plug region a year, yes: one block covers the UK, Europe, Australia and North America. For a single trip to one country, a small single-country adapter is cheaper and sits more firmly in the socket.' },
            { q: 'Do I need a converter for Europe?', a: 'Not for chargers marked 100–240 V, which is almost every phone, tablet, laptop and camera charger. Only things that say 120 V alone need one.' },
            { q: 'Can I use a US hair dryer in Europe with an adapter?', a: 'Only if it’s dual-voltage (it will say 120–240 V or have a switch). A 120 V-only dryer can overheat on 230 V, and small travel converters aren’t powerful enough to run it.' },
            { q: 'Does the EPICKA work in India or South Africa?', a: 'No. T3’s review notes it has no Type D (India) or Type M (South Africa) plug.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/plugs', icon: 'globe', title: 'Plug and voltage checker', note: 'Your plugs against any country.' },
    { href: '/how-to/adapters-and-power-banks', icon: 'plug', title: 'Plugs, chargers and power banks', note: 'The rules for each, country by country.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'T3: EPICKA TA-105 Max review', url: 'https://www.t3.com/home-living/travel/epicka-ta-105-max-world-travel-adapter-review-the-perfect-solution-for-globetrotters' },
    { label: 'Digital Camera World: Ceptics travel adapter review', url: 'https://www.digitalcameraworld.com/reviews/ceptics-70w-world-travel-plug-adapter-review' },
    { label: 'Rolling Stone: best voltage converters', url: 'https://www.rollingstone.com/product-recommendations/lifestyle/best-voltage-converter-transformer-travel-adapter-1064363/' },
    { label: 'Anker Nano II 65W (input 100–240 V)', url: 'https://anker.com/products/a2663' },
    { label: 'Wikipedia: Mains electricity by country', url: 'https://en.wikipedia.org/wiki/Mains_electricity_by_country' },
  ],
};

// ---------------------------------------------------------------------------------------------- Power banks

const powerBanks: TravelHowto = {
  id: 'best-power-banks-for-flying',
  group: 'gear',
  title: 'The best power banks for flying',
  blurb: 'Three power banks that are allowed on every airline, what the 100 Wh rule means in mAh, which airlines now limit how many you bring or ban using them on board, and which size to get for a phone, a laptop or an iPhone with MagSafe.',
  cover: covers.banks,
  keywords: ['best power bank', 'best power banks', 'best power bank for travel', 'best portable charger', 'power bank for flying', 'airline approved power bank', 'tsa approved power bank', 'magsafe power bank', 'laptop power bank', 'anker power bank', 'portable charger for travel', 'battery pack for travel'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'phone', label: 'Phone', value: '10,000 mAh' },
    { icon: 'briefcase', label: 'Laptop', value: '20,000 mAh, 65W+' },
    { icon: 'luggage', label: 'Where', value: 'Carry-on only' },
    { icon: 'check', label: 'Limit', value: '100 Wh (about 27,000 mAh)' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'For most trips a **10,000 mAh** power bank is the right size: small enough for a pocket, and about 37 Wh, far under the 100 Wh limit every airline allows. If you want to charge a **laptop**, get a 20,000 mAh one that puts out 65W or more. If you have an iPhone 12 or newer, a **MagSafe** pack snaps on and charges with no cable.' },
        { kind: 'p', text: 'Whatever you buy, it goes in your **carry-on, never a checked bag**, and some airlines now limit how many you bring or ban using them during the flight (below).' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['powerBank', 'bigBank', 'magBank'] }],
    },
    {
      heading: 'The three side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Anker Nano 10K', 'Anker 20K 87W', 'Anker MagGo 10K slim'],
          rows: [
            ['Capacity', '10,000 mAh (≈37 Wh)', '20,000 mAh (≈74 Wh)', '10,000 mAh (≈37 Wh)'],
            ['Fastest port', '30W USB-C', '65W to one device, 87W total', '15W wireless (Qi2), 30W USB-C'],
            ['Cable', 'USB-C built in', 'USB-C built in', 'None needed on iPhone'],
            ['Weight', '215 g', '439 g', '216 g'],
            ['Best for', 'Phones, earbuds', 'Laptops, a group', 'iPhone 12 or newer'],
          ],
          note: 'Capacity, outputs and weights from Anker’s product pages, except the 20K’s weight (TechRadar). Wh worked out at 3.7 V, the FAA’s formula. Read December 2026.',
          flex: [0.8, 1, 1, 1],
        },
        { kind: 'note', title: 'Real capacity is less than the label', text: 'Some energy is lost as heat. Trusted Reviews measured about 28 Wh of usable power from the 37 Wh Anker Nano 10K, and TechRadar got about 1.8 charges of an iPhone 15 Pro from the MagGo 10K.' },
      ],
    },
    {
      heading: 'The rules for flying with one',
      blocks: [
        {
          kind: 'table',
          head: ['Battery size', 'Allowed?'],
          rows: [
            ['Up to 100 Wh', 'Yes, carry-on only'],
            ['101–160 Wh', 'Only with the airline’s approval; two spares at most'],
            ['Over 160 Wh', 'Not as a spare battery'],
          ],
          note: 'FAA rules for spare lithium-ion batteries. If your bag is checked at the gate, take power banks out and keep them with you.',
        },
        {
          kind: 'bars',
          suffix: ' Wh',
          items: [
            { label: '10,000 mAh', value: 37 },
            { label: '20,000 mAh', value: 74 },
            { label: '26,800 mAh', value: 99 },
          ],
          note: 'Wh = mAh ÷ 1,000 × volts (3.7 V on most packs). Anything up to 100 Wh flies without asking.',
        },
        {
          kind: 'table',
          head: ['Airline', 'Extra rule'],
          rows: [
            ['[Southwest](/airlines/WN)', 'One power bank per person; keep it visible if you use it'],
            ['[American](/airlines/AA)', 'Two power banks per person; keep it visible if you use it'],
            ['[Emirates](/airlines/EK)', 'Carry it, but don’t use or charge it on board'],
            ['[Singapore Airlines](/airlines/SQ), Scoot, [Etihad](/airlines/EY), flydubai', 'No using power banks on board'],
          ],
          note: 'Southwest and American from U.S. PIRG (April 2026); Emirates and others from Khaleej Times (August 2025). More in our how-to on plugs, chargers and power banks.',
        },
      ],
    },
    {
      heading: 'How to choose',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Worth paying for', items: ['A built-in cable (one less thing to forget)', 'USB-C Power Delivery, 30W for phones, 65W+ for laptops', 'The Wh printed on the case, so security can check it fast', 'A known brand: cheap packs often overstate capacity'] },
          poor: { title: 'Skip', items: ['Anything over 27,000 mAh unless you’ve checked it’s under 100 Wh', 'Solar power banks: slow and heavy', 'Packs with no Wh or mAh printed on them', 'Two or more packs if you fly Southwest'] },
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is a 20,000 mAh power bank allowed on a plane?', a: 'Yes. At 3.7 V it’s about 74 Wh, under the 100 Wh limit. It must go in your carry-on.' },
            { q: 'Can I charge a laptop from a power bank?', a: 'Only if it puts out enough: most laptops want 45–65W over USB-C. The Anker 20K gives up to 65W to one device; the 10K packs top out at 30W.' },
            { q: 'Can I use a power bank during the flight?', a: 'On US airlines, yes, as long as it’s in view. Emirates, Singapore Airlines, Scoot, Etihad and flydubai don’t allow it.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/adapters-and-power-banks', icon: 'plug', title: 'Plugs, chargers and power banks', note: 'Every rule in one place.' },
    { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids rules', note: 'What goes in the cabin bag.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'Anker Nano Power Bank (30W, built-in USB-C cable)', url: 'https://www.anker.com/products/a1259-built-in-cable-power-bank-10000mah' },
    { label: 'Anker Power Bank (20K, 87W, built-in USB-C cable)', url: 'https://anker.com/products/a1383' },
    { label: 'Anker MagGo Power Bank (10K, slim)', url: 'https://anker.com/products/a1664-maggo-10000mah-power-bank' },
    { label: 'Trusted Reviews: Anker Nano Power Bank 30W', url: 'https://www.trustedreviews.com/reviews/anker-nano-power-bank-30w' },
    { label: 'TechRadar: Anker 20,000mAh 87W review', url: 'https://www.techradar.com/phones/phone-accessories/anker-20-000mah-87w-power-bank-review' },
    { label: 'TechRadar: Anker MagGo 10K slim review', url: 'https://techradar.com/phones/phone-accessories/anker-maggo-power-bank-10k-slim-review' },
    { label: 'FAA PackSafe: lithium batteries', url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries' },
    { label: 'U.S. PIRG: Southwest and American power bank limits', url: 'https://pirg.org/updates/southwest-airliness-new-policy-allows-only-one-portable-phone-charger/' },
    { label: 'Khaleej Times: Emirates power bank ban and other airlines', url: 'https://www.khaleejtimes.com/business/aviation/emirates-bans-power-banks-on-board-what-rules-do-other-airlines-follow' },
  ],
};

// ---------------------------------------------------------------------------------------------- Carry-on luggage

const platinum = CARRY_ON_BAGS.find((b) => b.brand === 'Travelpro' && b.name.startsWith('Platinum Elite'));
const fitsList = (dims: number[]) => {
  const ok = usAirlinesFor(dims);
  return ok.length === CARRY_ON_LIMITS.length ? 'Every US airline we track' : ok.length ? ok.join(', ') : 'None at the listed size';
};

const carryOns: TravelHowto = {
  id: 'best-carry-on-luggage',
  group: 'gear',
  title: 'The best carry-on luggage',
  blurb: 'The carry-on reviewers rate best, the lightest one worth buying and the best-value hard case, with each bag’s real size (wheels included) against American, Delta, United and Southwest limits, and what each warranty covers.',
  cover: covers.carryOn,
  keywords: ['best carry on', 'best carry-on', 'best carry on luggage', 'best carry-on luggage', 'best carry on suitcase', 'best carry-on suitcase', 'best spinner carry on', 'lightest carry on', 'travelpro', 'platinum elite', 'maxlite', 'samsonite freeform', 'carry on luggage amazon', 'which carry on to buy'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'check', label: 'Best overall', value: 'Travelpro Platinum Elite' },
    { icon: 'luggage', label: 'Lightest', value: 'Travelpro Maxlite 5 (5.4 lb)' },
    { icon: 'tag', label: 'Best value hard case', value: 'Samsonite Freeform' },
    { icon: 'info', label: 'US limit', value: '22 × 14 × 9 in, wheels in' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'The **Travelpro Platinum Elite 21"** is the carry-on reviewers keep coming back to: OutdoorGearLab gives it its top score (92) and Travelpro says it is Wirecutter’s top pick. It’s tough, organised and has a warranty that covers airline damage once you register it, but it’s heavy (about 8 lb) and expensive.' },
        { kind: 'p', text: 'Want something lighter and cheaper? The **Travelpro Maxlite 5** weighs 5.4 lb. Prefer a hard shell on a budget? The **Samsonite Freeform** is OutdoorGearLab’s best buy, though it’s bigger than strict airline limits. Whatever you buy, check the size **with wheels and handles** against your airline below.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['carryOn', 'carryOnLight', 'freeform'] }],
    },
    {
      heading: 'Sizes against airline limits',
      blocks: [
        {
          kind: 'table',
          head: ['Bag', 'Size with wheels', 'Weight', 'Fits as listed'],
          rows: [
            ['Travelpro Platinum Elite 21"', platinum ? `${platinum.inches.join(' × ')} in` : '23.5 × 14.5 × 9 in', platinum ? `${platinum.lb} lb` : '7.8 lb', fitsList(platinum?.inches ?? [23.5, 14.5, 9])],
            ['Travelpro Maxlite 5 21"', '23 × 14.5 × 9 in', '5.4 lb', fitsList([23, 14.5, 9])],
            ['Samsonite Freeform 21"', '23 × 15 × 10 in', '6.6 lb', fitsList([23, 15, 10])],
          ],
          note: 'Platinum Elite and Maxlite 5 sizes from Travelpro’s own pages (Travelpro says both are “sizer bin tested” to fit the overhead bins of major US airlines); Samsonite Freeform from OutdoorGearLab’s test. Limits: American, Delta and United 22 × 14 × 9 in, Southwest 24 × 16 × 10 in.',
          flex: [1.3, 1.1, 0.6, 1.4],
        },
        { kind: 'widget', id: 'carry-on' },
        { kind: 'note', title: 'Sizers are rarely enforced to the inch', text: 'Most 21-inch spinners are a little over 22 inches with wheels, and gate agents mostly check bags that look oversized. On regional jets even a legal carry-on may be gate-checked. If you fly Basic Economy on United, you get a personal item only.' },
      ],
    },
    {
      heading: 'The three compared',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Platinum Elite', tag: 'Best overall', text: 'OutdoorGearLab: top-notch build, magnetically aligned wheels, excellent organisation. Downsides: heavy, a little over airline sizes, about $390 list. Lifetime warranty covers airline damage if registered.' },
            { icon: 'luggage', title: 'Maxlite 5', tag: 'Lightest', text: 'Travelpro lists 5.4 lb and $160. OutdoorGearLab liked the weight, price and outside handles, but the wheels are small and it can tip when packed full. Expands about 2 in.' },
            { icon: 'shield', title: 'Freeform', tag: 'Hard shell', text: 'OutdoorGearLab’s best buy: roomy (41.2 L), with a tough, flexible shell, about $220 list. The handle is weak, it scratches easily, and it’s over 22 × 14 × 9 in.' },
          ],
        },
      ],
    },
    {
      heading: 'How to choose',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Measure with wheels and handles: that’s what airlines measure.',
            'Weigh it empty. Under 7 lb leaves more room before you hit an airline weight limit abroad.',
            'Soft sides squeeze into tight bins and have outside pockets; hard shells protect fragile things and shrug off rain.',
            'Spinners (four wheels) are easy in airports; two wheels roll better on cobbles and lose less space inside.',
            'Read the warranty: Travelpro covers airline damage on registered bags; most budget brands cover defects only.',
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
            { q: 'Will a 21-inch spinner fit as a carry-on?', a: 'Usually. The case is about 21 inches, but with wheels and handle most measure 22–23.5 inches. Travelpro says its 21-inch bags are sizer bin tested on major US airlines.' },
            { q: 'Is a hard or soft carry-on better?', a: 'Soft bags squeeze into tight bins and have outside pockets. Hard shells protect what’s inside and are easier to wipe clean but scuff. Both work; pick the size and weight first.' },
            { q: 'What size carry-on works for international flights?', a: 'Many non-US airlines are stricter, often 55 × 40 × 20–23 cm with a weight limit of 7–10 kg. Check [carry-on sizes by airline](/how-to/carry-on-sizes).' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Your bag against every airline.' },
    { href: '/how-to/carry-on-luggage-compared', icon: 'table', title: 'Carry-on luggage compared', note: 'Monos, Away, Travelpro, Briggs & Riley.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'OutdoorGearLab: best carry-on luggage', url: 'https://outdoorgearlab.com/topics/travel/best-carry-on-luggage' },
    { label: 'Travelpro: Platinum Elite as Wirecutter’s top pick (Jan 2026)', url: 'https://travelpro.com/pages/nyt-wirecutter-top-pick-platinum-elite-carry-on' },
    { label: 'Travelpro: Maxlite 5 21" carry-on spinner', url: 'https://travelpro.com/products/maxlite-5-21-expandable-carry-on-spinner' },
    { label: 'Travelpro: Platinum Elite 21" carry-on spinner', url: 'https://travelpro.com/products/platinum-elite-21-expandable-carry-on-spinner' },
    ...CARRY_ON_LIMITS.slice(0, 4).map((a) => a.source),
  ],
};

// ---------------------------------------------------------------------------------------------- Packing cubes

const cubes: TravelHowto = {
  id: 'best-packing-cubes',
  group: 'gear',
  title: 'The best packing cubes (and how to use them)',
  blurb: 'Compression or regular, mesh or solid, which sizes to buy, the two sets we’d pack, and a simple way to pack a week into a carry-on with them.',
  cover: covers.cubes,
  keywords: ['best packing cubes', 'packing cubes', 'compression packing cubes', 'are packing cubes worth it', 'do packing cubes save space', 'eagle creek packing cubes', 'gonex packing cubes', 'how to use packing cubes', 'packing cube sizes'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'luggage', label: 'Best budget', value: 'Gonex compression' },
    { icon: 'eye', label: 'See inside', value: 'Eagle Creek Reveal' },
    { icon: 'check', label: 'Saves space?', value: 'Compression ones do' },
    { icon: 'list', label: 'Sizes', value: 'Small, medium, large' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Plain packing cubes **organise** a bag; **compression** cubes, with a second zip around the edge, also **squeeze clothes smaller**, which is what lets a week fit in a carry-on. For most people a three-size compression set is the right buy.' },
        { kind: 'p', text: 'The **Gonex** compression set is the budget pick Pack Hacker rates well (7.6/10). The **Eagle Creek Pack-It Reveal** cubes are lighter, open wide on three sides and have a mesh window, for more money.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['cubes', 'cubesEagle'] }],
    },
    {
      heading: 'The two side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Gonex compression', 'Eagle Creek Pack-It Reveal'],
          rows: [
            ['Pack Hacker score', '7.6 / 10', '7.1 / 10'],
            ['Fabric', 'Water-resistant nylon', 'Recycled polyester, mesh top'],
            ['Weight', '8.5 oz for three cubes (S, M, L)', 'XS 1.6 oz, S 2.5 oz, M 4 oz (set of three)'],
            ['Opening', 'Half zip: easy to cram, slower to see in', 'Lid opens on three sides, mesh window'],
            ['Watch out for', 'Fabric can catch in the compression zip', 'You can’t pick which sizes come in a set'],
          ],
          note: 'From Pack Hacker’s reviews of each, read December 2026.',
          flex: [0.8, 1, 1],
        },
      ],
    },
    {
      heading: 'How to pack a week into a carry-on',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Large cube: bottoms and layers', text: 'Roll trousers, shorts and a light jumper. Zip it shut, then pull the compression zip to squeeze the air out.' },
            { title: 'Medium cube: tops', text: 'Roll or fold T-shirts and shirts the same width so they stand in rows and you can see each one.' },
            { title: 'Small cube: underwear and socks', text: 'One small cube is usually enough for a week. Socks can also go inside shoes.' },
            { title: 'Cubes in, gaps filled', text: 'Stand the cubes on edge, shoes and toiletries in the gaps. Keep liquids in a separate clear bag for security.' },
            { title: 'A spare cube for laundry', text: 'On the way home, worn clothes go in one cube so they stay apart from clean ones.' },
          ],
        },
        { kind: 'tip', title: 'Watch the weight, not just the space', text: 'Compression lets you pack more than many airlines allow abroad, where carry-ons are often limited to 7–10 kg. Weigh the bag before you leave.' },
        { kind: 'gear', ids: ['scale'] },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Do packing cubes actually save space?', a: 'Regular cubes mostly keep things tidy. Compression cubes do save space, by squeezing air out of soft clothes.' },
            { q: 'Which sizes should I buy?', a: 'A small, medium and large set covers most trips. For a carry-on, two mediums and a small often fit better than one large.' },
            { q: 'Mesh or solid?', a: 'Mesh lets you see what’s inside and lets clothes breathe; solid fabric keeps smells and damp things separate.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/packing-light', icon: 'luggage', title: 'Packing light', note: 'Travel with one bag.' },
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Your bag against every airline.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'Pack Hacker: Gonex compression packing cubes review', url: 'https://packhacker.com/travel-gear/gonex/compression-packing-cubes/' },
    { label: 'Pack Hacker: Eagle Creek Pack-It Reveal review', url: 'https://packhacker.com/travel-gear/eagle-creek/pack-it-reveal-packing-cubes/' },
    { label: 'Eagle Creek: Pack-It Reveal cube set (fabric, weights, sizes)', url: 'https://eaglecreek.com/products/pack-it-reveal-cube-set' },
    { label: 'TODAY: Etekcity luggage scale review', url: 'https://www.today.com/shop/etekcity-digital-luggage-scale-review-t253406' },
  ],
};

// ---------------------------------------------------------------------------------------------- Long-haul sleep kit

const sleepKit: TravelHowto = {
  id: 'long-haul-sleep-kit',
  group: 'gear',
  title: 'The long-haul sleep kit: pillow, mask, earplugs, headphones',
  blurb: 'The four things that make it possible to sleep in economy on a long flight, the one of each we’d pack, what reviewers found, and how to use them together with a simple plan for the flight.',
  cover: covers.sleep,
  keywords: ['sleep on a plane', 'how to sleep on a plane', 'best travel pillow', 'best neck pillow', 'best sleep mask', 'best eye mask for travel', 'best earplugs for flying', 'best noise cancelling headphones for flying', 'trtl', 'manta sleep mask', 'loop earplugs', 'sony xm5', 'long haul flight essentials', 'red eye flight'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'moon', label: 'Pillow', value: 'Trtl (4.5 oz)' },
    { icon: 'eye', label: 'Mask', value: 'Manta (no pressure)' },
    { icon: 'moon', label: 'Earplugs', value: 'Loop Quiet 2 (14 dB)' },
    { icon: 'sun', label: 'Headphones', value: 'Sony WH-1000XM5' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Sleep on a plane comes down to four things: **holding your head up**, **blocking light**, **cutting noise** and timing it well. A wrap-style pillow like the **Trtl** beats a bulky U-shaped ring, a **Manta** mask blacks out the cabin without pressing on your eyes, and either **Loop** earplugs (cheap, good for side sleeping) or **Sony noise-cancelling headphones** (better against engine drone) handle the noise.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['pillow', 'mask', 'earplugs', 'headphones'] }],
    },
    {
      heading: 'What reviewers found',
      blocks: [
        {
          kind: 'table',
          head: ['', 'What’s good', 'What to know'],
          rows: [
            ['Trtl pillow', 'Packs flat, supports the neck, machine-washable, 4.5 oz (CNN Underscored)', 'Can push out an earbud on one side; over-ear headphones fare better'],
            ['Manta mask', 'Blocks all light, even around the nose; no pressure on the eyes; machine-washable (SmarterTravel)', 'The moulded cups take a little more room than a flat mask'],
            ['Loop Quiet 2', '14 dB on the US NRR scale (Tom’s Guide), 24 dB SNR (Loop); soft silicone that sits flush for side sleepers; four tip sizes, XS to L', 'Can fall out in the night; doesn’t cancel noise'],
            ['Sony WH-1000XM5', 'Class-leading noise cancelling, about 30 hours with it on, 250 g (TechRadar)', 'Don’t fold flat, so the case is bulky; no water resistance'],
          ],
          flex: [0.8, 1.4, 1.2],
        },
        { kind: 'tip', title: 'Earplugs or headphones?', text: 'Noise-cancelling headphones are best against the low drone of the engines and let you watch a film. Earplugs are cheaper, smaller and comfier if you sleep on your side. Many people pack both.' },
      ],
    },
    {
      heading: 'A plan for the flight',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pick the seat', text: 'A window seat gives you something to lean on and no one climbing over you. See [legroom by airline](/how-to/legroom-by-airline).' },
            { title: 'Set your watch to arrival time', text: 'Sleep when it’s night where you’re going, not when the meal service ends. Our [jet lag planner](/resources/tools/jet-lag) works out when.' },
            { title: 'Skip the extra coffee and the nightcap', text: 'Drink water. Caffeine and alcohol both make cabin sleep worse.' },
            { title: 'Kit on, belt over the blanket', text: 'Mask, earplugs or headphones, pillow. Fasten your seatbelt over the blanket so the crew doesn’t wake you to check.' },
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
            { q: 'Is the Trtl better than a U-shaped pillow?', a: 'For most people, yes: it holds your head from the side rather than propping your chin, and it packs flat. CNN Underscored’s reviewer found it comfortable on long flights.' },
            { q: 'Do I need noise-cancelling headphones to sleep on a plane?', a: 'No, but they help most against engine drone. Earplugs like the Loop Quiet 2 cut about 14 dB and are comfier for side sleeping.' },
            { q: 'Can I use my own headphones with the seat-back screen?', a: 'Wired ones, yes; many planes need a two-prong or single-jack plug. The Sony XM5 come with a cable.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/long-haul-flights', icon: 'plane', title: 'Long-haul flights', note: 'Surviving 10+ hours in the air.' },
    { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'When to sleep before and after.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'CNN Underscored: Trtl travel pillow review', url: 'https://amp.cnn.com/cnn/cnn-underscored/reviews/trtl-travel-pillow' },
    { label: 'SmarterTravel: Manta sleep mask review', url: 'https://www.smartertravel.com/manta-sleep-mask-review-a-100-percent-blackout-mask-for-light-sleepers/' },
    { label: 'Tom’s Guide: Loop Quiet 2 review', url: 'https://www.tomsguide.com/wellness/sleep-tech/loop-quiet-2-earplugs-review' },
    { label: 'Loop: Quiet 2 earplugs (noise rating, tip sizes)', url: 'https://www.loopearplugs.com/products/quiet' },
    { label: 'TechRadar: Sony WH-1000XM5 review', url: 'https://www.techradar.com/reviews/sony-wh-1000xm5-wireless-headphones' },
    { label: 'Sony: WH-1000XM5 specifications (battery, weight, cable)', url: 'https://www.sony.co.uk/electronics/headband-headphones/wh-1000xm5/specifications' },
  ],
};

// ---------------------------------------------------------------------------------------------- Luggage trackers

const trackers: TravelHowto = {
  id: 'best-luggage-trackers',
  group: 'gear',
  title: 'The best luggage trackers: AirTag, SmartTag2 and Chipolo',
  blurb: 'Which tracker to put in your checked bag for an iPhone, a Samsung Galaxy or any Android phone, whether they’re allowed on planes, and how to share a lost bag’s location with your airline.',
  cover: covers.trackers,
  keywords: ['luggage tracker', 'luggage trackers', 'best luggage tracker', 'airtag in luggage', 'airtag checked bag', 'are airtags allowed on planes', 'airtag airline', 'share airtag location with airline', 'share item location', 'tracker for android', 'samsung smarttag', 'chipolo', 'tile tracker', 'track my suitcase'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'phone', label: 'iPhone', value: 'Apple AirTag' },
    { icon: 'phone', label: 'Samsung Galaxy', value: 'Galaxy SmartTag2' },
    { icon: 'users', label: 'Any phone', value: 'Chipolo POP' },
    { icon: 'check', label: 'In checked bags', value: 'Allowed (FAA)' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Put a tracker in every checked bag. Match it to your phone: an **AirTag** for iPhone, a **Galaxy SmartTag2** for Samsung Galaxy phones, and a **Chipolo POP** for other Android phones or a family with both. They use the phones of strangers nearby to report where your bag is, so they work across the world, not just within Bluetooth range.' },
        { kind: 'p', text: 'The FAA says small trackers like the AirTag are **allowed in checked bags**. If a bag goes missing, you can **share its location with your airline** straight from the Find My app.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['airtag', 'smartTag', 'chipolo'] }],
    },
    {
      heading: 'The three side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'AirTag (2nd gen)', 'Galaxy SmartTag2', 'Chipolo POP'],
          rows: [
            ['Works with', 'iPhone, iPad (iOS 26+)', 'Samsung Galaxy only', 'Apple Find My or Google Find Hub'],
            ['Battery', 'CR2032, over a year', 'CR2032, up to 500 days', 'CR2032, about a year'],
            ['Water', 'IP67', 'IP67', 'IP55'],
            ['Precise finding', 'Yes (Ultra Wideband)', 'Yes (Ultra Wideband)', 'No'],
            ['Share with airlines', 'Yes, 50+ airlines', 'No', 'Through Find My, when set up on Apple'],
          ],
          note: 'AirTag from apple.com; SmartTag2 from Tom’s Guide’s review; Chipolo POP from Engadget and Tom’s Guide. Read December 2026.',
          flex: [0.8, 1, 1, 1],
        },
        { kind: 'note', title: 'One network at a time', text: 'A Chipolo POP is set up on either Apple’s or Google’s network. Pick the one that matches the phone that will look for the bag.' },
      ],
    },
    {
      heading: 'Are trackers allowed on planes?',
      blocks: [
        { kind: 'p', text: 'Yes. In October 2022 the FAA said luggage trackers with lithium cells of **0.3 g of lithium or less** can go in checked bags, and that AirTags meet this. After a brief scare, Lufthansa confirmed the same week that they’re allowed on its flights too. Trackers on button cells (CR2032), like all three here, are tiny batteries.' },
      ],
    },
    {
      heading: 'If your bag goes missing',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Check the map before you leave the airport', text: 'If the bag is still at your departure airport, tell the baggage desk: it’s the fastest way to get it on the next flight.' },
            { title: 'File the report at the desk', text: 'Get a file reference before you leave arrivals. See [lost or late luggage](/how-to/lost-luggage).' },
            { title: 'Share the location (AirTag)', text: 'In Find My, open the item and choose Share Item Location. Send the link to the airline. It stops after seven days or when you get the bag back.' },
            { title: 'Keep checking', text: 'Screenshots of where the bag was and when help if you claim for delay costs later.' },
          ],
        },
        { kind: 'note', title: 'Which airlines take shared locations', text: 'Apple lists more than 50 airlines, including American, Delta, JetBlue and United in the US, and Air Canada, British Airways, Lufthansa, Qantas, Singapore Airlines and Virgin Atlantic.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Can I use an AirTag with an Android phone?', a: 'Not to track it: setting one up needs an iPhone or iPad. Android phones do get alerts if someone else’s AirTag is travelling with them. Use a SmartTag2 (Samsung) or Chipolo POP instead.' },
            { q: 'Do trackers work abroad?', a: 'Yes. They report through nearby phones on the same network, which covers most busy airports and cities. In remote places updates can be slow.' },
            { q: 'Will a tracker set off airport security?', a: 'No. They’re allowed in carry-on and checked bags.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/lost-luggage', icon: 'luggage', title: 'Lost or late luggage', note: 'What to do and what you’re owed.' },
    { href: '/how-to/checked-bag-fees', icon: 'banknote', title: 'Checked bag fees', note: 'What each airline charges.' },
    GEAR_TAB,
  ],
  sources: [
    { label: 'Apple: AirTag', url: 'https://www.apple.com/airtag/' },
    { label: 'Apple Newsroom: share the location of lost items (Nov 2024)', url: 'https://www.apple.com/newsroom/2024/11/apples-find-my-enables-sharing-location-of-lost-items-with-third-parties' },
    { label: 'Afar: FAA says AirTags are allowed in checked bags (Oct 2022)', url: 'https://www.afar.com/magazine/faa-says-you-can-put-apple-airtags-in-your-checked-bag' },
    { label: 'Tom’s Guide: Galaxy SmartTag2 review', url: 'https://tomsguide.com/tech/samsung-galaxy-smarttag-2-review' },
    { label: 'Engadget: Chipolo POP', url: 'https://www.engadget.com/mobile/chipolos-pop-bluetooth-tracker-works-with-both-apples-and-googles-find-my-networks-120014022.html' },
    { label: 'Tom’s Guide: Chipolo POP review', url: 'https://www.tomsguide.com/tech/chipolo-pop-review' },
  ],
};

/** Resources → Gear, in the order the tab shows them. */
export const GEAR_GUIDES: TravelHowto[] = [adapters, powerBanks, carryOns, trackers, sleepKit, cubes, ...GEAR_GUIDES_2];

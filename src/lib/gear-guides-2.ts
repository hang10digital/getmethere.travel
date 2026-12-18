/**
 * Resources → Gear, batch 2 (December 18, 2026): noise-cancelling headphones, personal-item bags, toiletry bottles,
 * filter water bottles and checked luggage. Same rules as gear-guides.ts (read its header): picks in gear-picks.ts,
 * each backed by an independent review read that day; specs from reviewers' measurements or makers' pages; airline
 * limits from our own carry-on and bag-fee data, so they stay in step with the comparison guides.
 */
import { BAG_FEES, BAG_FEES_VARY, HEAVY_BAG_FEES } from './bag-fees';
import { CARRY_ON_LIMITS } from './carry-on';
import type { TravelHowto } from './travel-howtos';

const READ = '2026-12-18';

const covers = {
  headphones: { file: 'Headphones-Sennheiser-HD555.jpg', path: 'b/b3', credit: 'Adamantios, CC BY-SA' },
  personal: { file: 'Kånken.jpg', path: 'e/e5', credit: 'Djupsjo, CC BY-SA' },
  toiletries: { file: 'Kulturbeutel1.jpg', path: 'b/be', credit: 'Peng, CC BY-SA' },
  water: { file: 'Filtered_water_bottle.JPG', path: '0/00', credit: 'Amraepowell, CC BY-SA' },
  checked: { file: 'Luggage_awaiting_loading_at_airport_IMG_3140.JPG', path: '2/26', credit: 'Billy Hathorn, CC BY' },
};

const GEAR_TAB = { href: '/resources/gear', icon: 'luggage', title: 'All gear guides', note: 'Adapters, power banks, luggage, sleep and more.' } as const;

const SRC = {
  trHeadphones: { label: 'TechRadar: best travel headphones (Aug 2026)', url: 'https://techradar.com/audio/headphones/wireless-headphones/best-travel-headphones' },
  trSony: { label: 'TechRadar: Sony WH-1000XM6 review', url: 'https://www.techradar.com/audio/wireless-headphones/sony-wh-1000xm6-review' },
  trBose: { label: 'TechRadar: Bose QuietComfort Ultra Earbuds (2nd gen) review', url: 'https://www.techradar.com/audio/earbuds-airpods/bose-quietcomfort-ultra-earbuds-2nd-gen-review' },
  trSonoflow: { label: 'TechRadar: 1More SonoFlow Pro HQ51 review', url: 'https://www.techradar.com/audio/wireless-headphones/1more-sonoflow-pro-hq51-review' },
  apple: { label: 'Apple: AirPods Pro 3', url: 'https://www.apple.com/airpods-pro/' },
  airfly: { label: 'AppleInsider: Twelve South AirFly Pro review', url: 'https://appleinsider.com/articles/23/09/02/twelve-south-airfly-pro-review-boost-your-in-flight-audio-quality' },
  phPersonal: { label: 'Pack Hacker: best personal item bags (Dec 2026)', url: 'https://packhacker.com/blog/general/best-personal-item-bags/' },
  phBottles: { label: 'Pack Hacker: best travel-size bottles (Sep 2025)', url: 'https://packhacker.com/blog/general/travel-size-bottles/' },
  phGotoob: { label: 'Pack Hacker: humangear GoToob+ review (Feb 2026)', url: 'https://packhacker.com/travel-gear/humangear/gotoob-plus' },
  cdcWater: { label: 'CDC Yellow Book: water disinfection for travelers', url: 'https://cdc.gov/yellow-book/hcp/preparing-international-travelers/water-disinfection-for-travelers.html' },
  cdcFood: { label: 'CDC Yellow Book: food and water precautions', url: 'https://cdc.gov/yellow-book/hcp/preparing-international-travelers/food-and-water-precautions-for-travelers.html' },
  cnnWater: { label: 'CNN Underscored: best filtered water bottles', url: 'https://amp.cnn.com/cnn/cnn-underscored/reviews/best-filtered-water-bottle' },
  treeline: { label: 'Treeline Review: Grayl GeoPress (Sep 2026)', url: 'https://www.treelinereview.com/gearreviews/grayl-geopress-purifier-travel-water-bottle-review' },
  ogl: { label: 'OutdoorGearLab: best luggage (Jul 2026)', url: 'https://www.outdoorgearlab.com/topics/travel/best-luggage' },
};

// ---------------------------------------------------------------------------------------------- Headphones

const headphones: TravelHowto = {
  id: 'best-noise-cancelling-headphones-for-flying',
  group: 'gear',
  title: 'The best noise-cancelling headphones for flying',
  blurb: 'Over-ear or earbuds for a long flight, the five we’d pack (from a budget pair under $100 to the best noise cancelling there is), and how to hear the seatback movie through wireless headphones.',
  cover: covers.headphones,
  keywords: ['noise cancelling headphones', 'noise canceling headphones', 'best headphones for flying', 'headphones for plane', 'headphones for travel', 'best travel headphones', 'best earbuds for flying', 'airpods on plane', 'airpods seatback', 'airfly', 'bluetooth transmitter plane', 'sony xm6', 'bose quietcomfort', 'airpods pro 3', 'in-flight entertainment headphones'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'sun', label: 'Best overall', value: 'Sony WH-1000XM6' },
    { icon: 'sun', label: 'Best earbuds', value: 'Bose QC Ultra (2nd gen)' },
    { icon: 'banknote', label: 'Budget', value: '1MORE SonoFlow Pro' },
    { icon: 'plug', label: 'Seatback screen', value: 'Cable or AirFly Pro' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'For long flights, **over-ear headphones** block the most engine drone and last the longest: the **Sony WH-1000XM6** are TechRadar’s best travel headphones, with 30 hours of noise cancelling and a fold-up case. If you’d rather travel light or sleep on your side, the **Bose QuietComfort Ultra Earbuds (2nd gen)** have the strongest noise cancelling in earbuds; on an iPhone, **AirPods Pro 3** are the easy choice. On a budget, the **1MORE SonoFlow Pro** cost under $100 and run 65 hours.' },
        { kind: 'p', text: 'To watch the seatback screen, bring the **3.5 mm cable** that comes with most over-ear headphones, or an **AirFly Pro** that plugs into the seat and sends the sound to wireless earbuds.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['sonyXm6', 'boseEarbuds', 'airpodsPro3', 'sonoflow', 'airfly'] }],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Battery (noise cancelling on)', 'Weight', 'Wired for the seat', 'Launch price'],
          rows: [
            ['**Sony WH-1000XM6**', '30 hours', '254 g', 'Yes, cable in the box', '$449'],
            ['**Bose QC Ultra Earbuds (2nd gen)**', '6 hours, 24 with the case', '7.7 g a bud', 'No', '$299'],
            ['**AirPods Pro 3**', 'Up to 8 hours', '5.6 g a bud', 'No', '–'],
            ['**1MORE SonoFlow Pro**', '65 hours', '246 g', 'Yes, 3.5 mm input', '$89'],
            ['**AirFly Pro** (transmitter)', 'Up to 25 hours', '–', 'Plugs into the seat', '$54.99'],
          ],
          note: 'TechRadar reviews and its travel headphones guide (Aug 2026); AirPods Pro 3 battery from Apple; AirFly Pro from AppleInsider. Prices are launch or list prices, not today’s.',
        },
      ],
    },
    {
      heading: 'Over-ear or earbuds?',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'plug', title: 'Over-ear', text: 'The most battery (30 to 65 hours on our picks), usually a cable for the seatback screen, and comfortable for hours if they fit.' },
            { icon: 'moon', title: 'Earbuds', text: 'Tiny and pocketable, better for sleeping on your side, but 6 to 8 hours a charge, topped up from the case.' },
          ],
        },
        { kind: 'tip', title: 'Check the noise-cancelling battery figure', text: 'TechRadar’s advice: noise cancelling drains the battery faster, so compare the hours with it on, not the bigger number with it off.' },
      ],
    },
    {
      heading: 'Hearing the seatback movie',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Over-ear with a cable', text: 'Plug the 3.5 mm cable into the seat’s headphone jack. The Sony and 1MORE picks both take one.' },
            { title: 'Wireless earbuds', text: 'Plug a transmitter like the AirFly Pro into the jack and pair your earbuds to it. It connects two pairs at once, so you can watch together.' },
            { title: 'Or download before you fly', text: 'Films downloaded to your phone or tablet play over Bluetooth with no extra gear.' },
          ],
        },
        { kind: 'note', title: 'Earbuds that do it themselves', text: 'TechRadar picks the Bowers & Wilkins Pi8 for in-flight movies: its case takes a wired feed from the seat and sends it to the buds.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Are the Sony XM6 better than the XM5?', a: 'TechRadar says yes: better sound and noise cancelling, and they fold again like the XM4. They cost $50 more at launch ($449).' },
            { q: 'Can AirPods connect to the seatback screen?', a: 'Not on their own where the seat has only a headphone jack. A transmitter such as the AirFly Pro plugs in and pairs with them.' },
            { q: 'What are the best cheap noise-cancelling headphones for flying?', a: 'The 1MORE SonoFlow Pro HQ51: $89 list, 65 hours with noise cancelling, a hard case and a 3.5 mm input. TechRadar calls them some of the best-value over-ears you can buy.' },
            { q: 'Do noise-cancelling earbuds work as well as headphones?', a: 'The best do: TechRadar gives both the Bose QC Ultra Earbuds and AirPods Pro 3 full marks for noise cancelling. They just run fewer hours per charge.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/long-haul-sleep-kit', icon: 'moon', title: 'Long-haul sleep kit', note: 'Pillow, mask and earplugs that work.' },
    { href: '/how-to/long-haul-flights', icon: 'plane', title: 'Surviving a long-haul flight', note: 'Seats, cabin air and a plan for the hours on board.' },
    GEAR_TAB,
  ],
  sources: [SRC.trHeadphones, SRC.trSony, SRC.trBose, SRC.trSonoflow, SRC.apple, SRC.airfly],
};

// ---------------------------------------------------------------------------------------------- Personal item

type Bag = { id: string; name: string; dims: [number, number, number]; litres: number; lb: number };
const PERSONAL_BAGS: Bag[] = [
  { id: 'kanken', name: 'Fjällräven Kånken Laptop 13"', dims: [13.8, 9.8, 6.3], litres: 13, lb: 0.76 },
  { id: 'cabinZero', name: 'CabinZero Military 28L', dims: [16.9, 11.8, 5.9], litres: 28, lb: 1.81 },
  { id: 'allpa28', name: 'Cotopaxi Allpa 28L', dims: [19, 12, 9], litres: 28, lb: 2.5 },
  { id: 'underseat', name: 'Travelpro Maxlite 5 underseat', dims: [17.5, 14.5, 8.5], litres: 26, lb: 5.5 },
];

const sorted = (d: number[]) => [...d].sort((a, b) => b - a);
/** True when each of the bag's sides, longest first, is within the limit's sides, longest first. */
const fitsIn = (bag: number[], limit: number[]) => {
  const b = sorted(bag);
  const l = sorted(limit);
  return b.every((x, i) => x <= l[i]);
};
const PERSONAL_LIMITS = CARRY_ON_LIMITS.filter((a) => a.personal);
const dimText = (d: number[]) => d.join(' × ');

const personalItem: TravelHowto = {
  id: 'best-personal-item-bags',
  group: 'gear',
  title: 'The best personal item bags that fit under the seat',
  blurb: 'Personal item size limits on US airlines, which of four well-reviewed bags fits each one, and how to pick between a small daypack, a 28-litre travel pack and a rolling underseat bag.',
  cover: covers.personal,
  keywords: ['personal item', 'personal item bag', 'personal item backpack', 'best personal item', 'under seat bag', 'underseat bag', 'underseat luggage', 'personal item size', 'personal item dimensions', 'backpack under seat', 'basic economy bag', 'frontier personal item', 'spirit personal item', 'travel backpack'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'briefcase', label: 'Strictest US limit', value: 'United: 17 × 10 × 9 in' },
    { icon: 'briefcase', label: 'Common limit', value: '18 × 14 × 8 in' },
    { icon: 'check', label: 'Fits them all', value: 'Kånken Laptop 13"' },
    { icon: 'luggage', label: 'On wheels', value: 'Maxlite 5 underseat' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A personal item is the free bag that goes **under the seat in front of you**, and on basic economy and budget airlines it’s often the only free bag. Several US airlines set the limit at **18 × 14 × 8 in**; United’s is the strictest at **17 × 10 × 9 in**.' },
        { kind: 'p', text: 'For the strictest limits, take a small daypack like the **Fjällräven Kånken Laptop 13"**. For a weekend out of one bag, a slim **28-litre** pack like the **CabinZero Military** still fits most US limits. Prefer wheels? The **Travelpro Maxlite 5 underseat** rolls.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['kanken', 'cabinZero', 'allpa28', 'underseat'] }],
    },
    {
      heading: 'Which bag fits which airline',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Personal item limit (in)', ...PERSONAL_BAGS.map((b) => b.name.split(' ').slice(0, 2).join(' '))],
          rows: PERSONAL_LIMITS.map((a) => [`**${a.name}**`, dimText(a.personal!), ...PERSONAL_BAGS.map((b) => (fitsIn(b.dims, a.personal!) ? 'Fits' : 'Too big'))]),
          note: 'Bag sizes as measured by Pack Hacker; limits from each airline (see carry-on sizes compared). “Fits” compares each side, longest first, when the bag is packed to its listed size; soft bags that aren’t stuffed full can squeeze smaller.',
        },
        { kind: 'tip', title: 'Every airline’s limits', text: 'Carry-on and personal item sizes for US and foreign airlines are in [carry-on sizes compared](/how-to/carry-on-sizes), and our [carry-on checker](/resources/tools/carry-on) tests your own bag.' },
      ],
    },
    {
      heading: 'The four side by side',
      blocks: [
        {
          kind: 'table',
          head: ['Bag', 'Size (in)', 'Capacity', 'Weight'],
          rows: PERSONAL_BAGS.map((b) => [`**${b.name}**`, dimText(b.dims), `${b.litres} L`, `${b.lb} lb`]),
          note: 'Pack Hacker, updated December 2, 2026.',
        },
      ],
    },
    {
      heading: 'How to choose',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Flying basic economy or budget airlines', text: 'Size first. Measure the bag packed, not empty: overstuffing is what pushes a bag over.' },
            { icon: 'briefcase', title: 'A carry-on as well', text: 'The personal item can be smaller: a laptop, a jacket and what you want at your seat.' },
            { icon: 'globe', title: 'Abroad', text: 'European limits are tighter: Lufthansa and British Airways allow 40 × 30 × 15 cm (about 16 × 12 × 6 in).' },
            { icon: 'luggage', title: 'Bad back or heavy load', text: 'A rolling underseat bag takes the weight off your shoulders, at the cost of 5.5 lb and some budget-airline gate checks.' },
          ],
        },
        { kind: 'note', title: 'How strict the gate is', text: 'Pack Hacker’s experience: enforcement varies, and staff were often relaxed when a bag was over on just one side and otherwise looked reasonable. It rates Ryanair, Lufthansa and Air France as the strictest.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What size is a personal item?', a: 'It depends on the airline. American, Frontier and Allegiant allow 18 × 14 × 8 in, JetBlue 17 × 13 × 8, Sun Country 17 × 13 × 9 and United 17 × 10 × 9.' },
            { q: 'Can a backpack be a personal item?', a: 'Yes, if it fits the airline’s personal item size and goes under the seat in front of you.' },
            { q: 'Is a 28-litre backpack too big?', a: 'Not always. Pack Hacker’s CabinZero 28L is only 5.9 in deep, so it fits most US limits; its Cotopaxi Allpa 28L is 19 in long and too big for most of them.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes compared', note: 'Every airline’s bag limits.' },
    { href: '/resources/tools/carry-on', icon: 'check', title: 'Carry-on checker', note: 'Will your bag fit?' },
    GEAR_TAB,
  ],
  sources: [SRC.phPersonal, ...CARRY_ON_LIMITS.filter((a) => a.personal).map((a) => a.source).filter((s, i, all) => all.findIndex((x) => x.url === s.url) === i)],
};

// ---------------------------------------------------------------------------------------------- Toiletry bottles

const toiletries: TravelHowto = {
  id: 'best-travel-toiletry-bottles',
  group: 'gear',
  title: 'The best travel toiletry bottles (that pass security and don’t leak)',
  blurb: 'Silicone squeeze bottles, hard screw-top bottles or a ready-made set with a clear bag: which kind suits which toiletry, the 100 ml rule they have to meet, and the three we’d pack.',
  cover: covers.toiletries,
  keywords: ['travel bottles', 'travel size bottles', 'toiletry bottles', 'travel toiletry bottles', 'tsa bottles', 'tsa approved bottles', 'gotoob', 'leak proof travel bottles', 'silicone travel bottles', 'quart bag', '3-1-1 bag', 'toiletry bag', 'shampoo travel', 'liquids bag'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'check', label: 'Size limit', value: '100 ml (3.4 oz) each' },
    { icon: 'luggage', label: 'All in', value: 'One clear quart bag' },
    { icon: 'check', label: 'Best squeeze bottle', value: 'GoToob+' },
    { icon: 'banknote', label: 'Cheap and tough', value: 'Nalgene kit' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'In your carry-on, every liquid, gel and cream has to be in a container of **100 ml (3.4 oz) or less**, and they all have to fit in **one clear, quart-size bag**. The container size is what counts, not how full it is, so a half-empty full-size bottle won’t pass.' },
        { kind: 'p', text: 'For shampoo, conditioner and lotion, **silicone squeeze bottles** like the **humangear GoToob+** are easiest to empty. For thin liquids that could seep, **hard screw-top bottles** like Nalgene’s are tough and cheap. First time? An **Eagle Creek** set comes with its own clear bag.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['gotoob', 'nalgene', 'eagleBottles'] }],
    },
    {
      heading: 'Side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Material', 'Sizes', 'Good for', 'Watch for'],
          rows: [
            ['**GoToob+**', 'Silicone', '1.7, 2.5, 3.4 oz', 'Thick and thin liquids', 'Not for DEET or alcohol-based liquids; hair sticks to it'],
            ['**Nalgene kit**', 'HDPE plastic', 'Several', 'Anything; tough', 'Largest sizes are over the limit; slippery when wet'],
            ['**Eagle Creek set**', 'Silicone', '2 × 3 oz, 2 × 2 oz', 'A first set, with a bag', 'The bag isn’t very durable'],
          ],
          note: 'Pack Hacker’s GoToob+ review (Feb 2026) and travel bottle guide (Sep 2025).',
        },
      ],
    },
    {
      heading: 'Pack them so they don’t leak',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Test every bottle at home before the trip: fill it, close it, squeeze it over the sink',
            'Thick products (lotion, conditioner) suit squeeze bottles; for very thick creams use a small tub',
            'Label each bottle: GoToob+ has a spot near the cap for a marker',
            'Keep the bag at the top of your carry-on: some airports ask you to take it out at security',
          ],
        },
        { kind: 'tip', title: 'Skip the liquids altogether', text: 'Shampoo bars, stick deodorant and toothpaste tablets aren’t liquids, so they don’t need a bottle or space in the bag. More in [carry-on rules](/how-to/carry-on-rules).' },
        { kind: 'warn', title: 'More counts as a liquid than you’d think', text: 'Toothpaste, mascara, peanut butter, hummus and yoghurt all go in the bag. Medicines and baby food are allowed over the limit, screened separately.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What size bottles can I take on a plane?', a: '100 ml (3.4 oz) or smaller each, all in one clear quart-size bag, one bag per person. That’s the US 3-1-1 rule, and most airports abroad use the same limit.' },
            { q: 'Can I take a bigger bottle if it’s nearly empty?', a: 'No. The size printed on the container is what counts.' },
            { q: 'Are silicone bottles better than plastic?', a: 'They’re easier to squeeze empty and handle thick liquids, but hard plastic screw tops are tougher and easier to label and clean.' },
            { q: 'Do I still need a clear bag?', a: 'Yes, at most airports. A few with new CT scanners are relaxing the rules, but it isn’t consistent, so pack for the 100 ml rule unless your airport says otherwise.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids rules', note: 'What goes in the cabin bag.' },
    { href: '/how-to/packing-light', icon: 'luggage', title: 'Packing light', note: 'A week in a carry-on.' },
    GEAR_TAB,
  ],
  sources: [SRC.phGotoob, { label: 'humangear: GoToob+ (sizes, TSA, label spot)', url: 'https://www.humangear.com/gotoob' }, SRC.phBottles, { label: 'Wikipedia: 2006 transatlantic aircraft plot (liquids rules today)', url: 'https://en.wikipedia.org/wiki/2006_transatlantic_aircraft_plot' }],
};

// ---------------------------------------------------------------------------------------------- Water bottles

const waterBottles: TravelHowto = {
  id: 'best-filter-water-bottles-for-travel',
  group: 'gear',
  title: 'The best filter water bottles for travel (and which ones stop viruses)',
  blurb: 'What the CDC says filters, purifiers, UV and boiling each remove, why it matters where tap water isn’t safe, and the three bottles we’d pack: a purifier, a light filter and a UV cap.',
  cover: covers.water,
  keywords: ['filter water bottle', 'water filter bottle', 'water purifier bottle', 'travel water bottle', 'best water bottle for travel', 'grayl', 'geopress', 'lifestraw', 'uv water bottle', 'crazycap', 'larq', 'safe drinking water abroad', 'tap water abroad', 'water purification travel'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'check', label: 'Stops viruses too', value: 'A purifier or UV' },
    { icon: 'x', label: 'Most filters', value: 'Don’t stop viruses' },
    { icon: 'clock', label: 'Boiling', value: '1 full minute' },
    { icon: 'utensils', label: 'Cloudy water', value: 'Use bottled' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Where tap water isn’t safe, you need something that stops **bacteria, parasites and viruses**. Most filters only stop the first two. The CDC says ordinary microfilters don’t reliably remove viruses such as norovirus; a bottle sold as a **purifier**, or **UV light** on clear water, does.' },
        { kind: 'p', text: 'For travel abroad we’d take the **GRAYL GeoPress**, a purifier you press in about 8 seconds. For hiking where the risk is bacteria and parasites, the light **LifeStraw Peak squeeze bottle** is enough. For clear city tap water, a **CrazyCap Pro** UV bottle looks and works like a normal steel bottle.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['geopress', 'lifestrawPeak', 'crazycap'] }],
    },
    {
      heading: 'What each method removes',
      blocks: [
        {
          kind: 'table',
          head: ['Method', 'Bacteria', 'Parasites', 'Viruses', 'Catch'],
          rows: [
            ['**Boiling** (1 full minute)', 'Yes', 'Yes', 'Yes', 'Needs a kettle or stove'],
            ['**Microfilter** (under 1 micron)', 'Yes', 'Yes', 'Not reliably', 'Most squeeze and straw filters'],
            ['**Purifier** (EPA standard)', '99.9999%', '99.9%', '99.99%', 'The maker tests it; the EPA doesn’t check'],
            ['**UV light**', 'Yes', 'Yes', 'Yes', 'Water must be clear'],
            ['**Chlorine or iodine**', 'Yes', 'Poor on Cryptosporidium', 'Yes', 'Chlorine dioxide does kill Cryptosporidium'],
          ],
          note: 'CDC Yellow Book, water disinfection for travelers, read December 18, 2026.',
        },
        { kind: 'warn', title: 'Cloudy or discoloured water', text: 'The CDC says it may hold chemicals that boiling or disinfection won’t remove. Use sealed bottled water instead, and skip ice made from tap water.' },
      ],
    },
    {
      heading: 'The three side by side',
      blocks: [
        {
          kind: 'table',
          head: ['', 'Type', 'Holds', 'Weight', 'Lasts'],
          rows: [
            ['**GRAYL GeoPress**', 'Purifier', '24 oz', '15.9 oz', '350 presses, about 65 gallons ($30 cartridge)'],
            ['**LifeStraw Peak squeeze**', 'Filter (no viruses)', '1 L', '3.9 oz', '2,000 L'],
            ['**CrazyCap Pro**', 'UV', '17 or 25 oz', '12.6 oz (17 oz)', 'Charge about weekly'],
          ],
          note: 'Treeline Review (Sep 2026) for the GeoPress; CNN Underscored’s tests for the others. Virus claims are the makers’; the reviewers didn’t lab-test them.',
        },
        { kind: 'tip', title: 'Through airport security', text: 'Carry the bottle empty through security (it’s over the 100 ml liquids limit when full), then fill it at a fountain airside.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Does a LifeStraw remove viruses?', a: 'The Peak Series squeeze bottle doesn’t: LifeStraw says it removes bacteria and parasites. For viruses use a purifier, UV or boiling.' },
            { q: 'Is a filter bottle enough for tap water abroad?', a: 'Only a purifier or UV bottle covers viruses as well, and neither makes cloudy or chemically polluted water safe. In doubt, use sealed bottled water.' },
            { q: 'How long should I boil water?', a: 'For a full minute, says the CDC. Water still boils hot enough to kill germs even at high altitude.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/food-and-water-safety', icon: 'utensils', title: 'Food and water safety', note: 'What to eat and drink, country by country.' },
    { href: '/how-to/health-entry-rules', icon: 'shield', title: 'Health rules and vaccines', note: 'What each country asks for.' },
    GEAR_TAB,
  ],
  sources: [SRC.cdcWater, SRC.cdcFood, SRC.treeline, SRC.cnnWater],
};

// ---------------------------------------------------------------------------------------------- Checked luggage

type Case = { id: string; name: string; dims: [number, number, number]; lb: number; litres: number; price: string; warranty: string };
const CHECKED_CASES: Case[] = [
  { id: 'travelproLarge', name: 'Travelpro Platinum Elite Large', dims: [29.5, 20.5, 13], lb: 11.7, litres: 128.8, price: '$485', warranty: 'Limited lifetime' },
  { id: 'swissgearSion', name: 'SwissGear Sion Large', dims: [28.5, 17.25, 12.5], lb: 11.1, litres: 87, price: '$160', warranty: '10-year limited' },
  { id: 'briggsBaseline', name: 'Briggs & Riley Baseline Large', dims: [29, 20.25, 12.5], lb: 13.7, litres: 92.5, price: '$929', warranty: 'Lifetime on function' },
  { id: 'away', name: 'Away The Large (hard shell)', dims: [29, 20.5, 12.5], lb: 11.6, litres: 99.2, price: '$375', warranty: '5 years for defects and airline damage' },
  { id: 'freeform', name: 'Samsonite Freeform Large', dims: [31.1, 20.9, 13.8], lb: 9.4, litres: 112.5, price: '$300', warranty: 'Limited' },
];
const linear = (d: number[]) => Math.round(d.reduce((a, b) => a + b, 0) * 10) / 10;

const checkedLuggage: TravelHowto = {
  id: 'best-checked-luggage',
  group: 'gear',
  title: 'The best checked luggage (and how big a suitcase airlines take)',
  blurb: 'The 62-inch and 50-lb limits most airlines use, what going over costs on each US airline, five large suitcases measured against them, and the three we’d check in.',
  cover: covers.checked,
  keywords: ['checked luggage', 'best checked luggage', 'best suitcase', 'large suitcase', 'checked bag size', 'checked bag dimensions', '62 linear inches', 'oversize bag', 'overweight bag', 'suitcase for checked bag', 'travelpro platinum elite', 'samsonite freeform', 'briggs and riley', 'swissgear'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: READ,
  glance: [
    { icon: 'luggage', label: 'Usual size limit', value: '62 linear inches' },
    { icon: 'luggage', label: 'Usual weight limit', value: '50 lb' },
    { icon: 'check', label: 'Best overall', value: 'Travelpro Platinum Elite' },
    { icon: 'banknote', label: 'Best value', value: 'SwissGear Sion' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Most US airlines charge extra once a checked bag is over **62 linear inches** (length + width + height) or **50 lb**. Some of the most popular large suitcases are over 62 inches as measured, so check before you buy.' },
        { kind: 'p', text: 'OutdoorGearLab’s best checked bag is the **Travelpro Platinum Elite Large**, tough and well organised, though at 63 inches it’s just over. The **SwissGear Sion Large** (58 in, about $160) is the value pick, and the **Briggs & Riley Baseline Large** (62 in) the one to buy for life. Weigh whatever you pack: an overweight fee can be $100 or more each way.' },
      ],
    },
    {
      heading: 'What we’d pack',
      blocks: [{ kind: 'gear', ids: ['travelproLarge', 'swissgearSion', 'briggsBaseline', 'scale'] }],
    },
    {
      heading: 'Five large suitcases against the 62-inch limit',
      blocks: [
        {
          kind: 'bars',
          items: CHECKED_CASES.map((c) => ({ label: c.name.split(' ')[0].replace('Briggs', 'Briggs & Riley'), value: linear(c.dims) })),
          suffix: ' in',
          note: 'Length + width + height as measured by OutdoorGearLab (July 2026). Most US airlines charge oversize fees above 62 inches.',
        },
        {
          kind: 'table',
          head: ['Suitcase', 'Size (in)', 'Weight', 'Capacity', 'List price', 'Warranty'],
          rows: CHECKED_CASES.map((c) => [`**${c.name}**`, c.dims.join(' × '), `${c.lb} lb`, `${c.litres} L`, c.price, c.warranty]),
          note: 'OutdoorGearLab, updated July 14, 2026. List prices, not today’s.',
        },
        { kind: 'note', title: 'Empty weight counts', text: 'Each pound of suitcase is a pound less for your things under a 50 lb limit. The Samsonite Freeform is the lightest here at 9.4 lb, but it’s also the biggest, at 66 inches.' },
      ],
    },
    {
      heading: 'What going over costs',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Over 50 lb', 'Over 70 lb', 'Oversize'],
          rows: HEAVY_BAG_FEES.map((f) => [`**${f.name}**`, f.over50, f.over70, f.oversize]),
          note: 'Each way, on top of the normal bag fee. From each airline’s own pages, read December 2026.',
        },
        { kind: 'tip', title: 'All the bag fees', text: 'First and second bag prices for every US airline are in [checked bag fees](/how-to/checked-bag-fees), and the [bag fee calculator](/resources/tools/bag-fees) adds up your trip.' },
      ],
    },
    {
      heading: 'How to choose',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'luggage', title: 'Soft-sided', text: 'Usually expands and has outside pockets (SwissGear Sion). Rugged ballistic nylon lasts (Briggs & Riley); cheaper fabric is thinner.' },
            { icon: 'shield', title: 'Hard-shell', text: 'A good shell handles scuffs (Away), but cheaper ones scratch (Samsonite Freeform), and some don’t expand.' },
          ],
        },
        { kind: 'checklist', items: ['Add up length, width and height, wheels and handles included', 'Check the empty weight', 'Read the warranty: does it cover airline damage?'] },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What size suitcase can I check?', a: 'On most US airlines, up to 62 linear inches (length + width + height) and 50 lb without extra fees.' },
            { q: 'Is a 29-inch suitcase too big?', a: 'It can be: a 29 × 20.5 × 12.5 in bag is 62 inches, right at the limit, and a deeper one goes over. Add all three sides.' },
            { q: 'What happens if my bag is 51 lb?', a: 'You pay the overweight fee: $100 on Delta and Southwest, $150 on JetBlue, and $30 on American up to 53 lb. Move a few things to your carry-on at the counter.' },
            { q: 'Do I need a luggage scale?', a: 'It’s the cheapest way to avoid a $100 fee, especially on the way home with souvenirs.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/checked-bag-fees', icon: 'banknote', title: 'Checked bag fees', note: 'What each airline charges.' },
    { href: '/how-to/best-luggage-trackers', icon: 'pin', title: 'Luggage trackers', note: 'Know where your bag is.' },
    GEAR_TAB,
  ],
  sources: [
    SRC.ogl,
    // The overweight and oversize table: each airline's own fee page (bag-fees.ts).
    ...[...BAG_FEES, ...BAG_FEES_VARY].filter((r) => HEAVY_BAG_FEES.some((f) => f.code === r.code)).map((r) => r.source),
  ],
};

export const GEAR_GUIDES_2: TravelHowto[] = [headphones, personalItem, checkedLuggage, toiletries, waterBottles];

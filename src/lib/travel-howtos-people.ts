import { SPORTS_RULES } from './sports-gear';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 11, part 1 (December 18, 2026): travelling solo, planning a surf trip and the travel
 * glossary. Every fact was read on the page in `sources` on PEOPLE_READ (GOV.UK, State Department,
 * Smartraveller, NOAA/NWS, Which?, Wikipedia) or comes from our own sourced data files (sports gear rules).
 * Joined into CHECKED_HOWTOS.
 */

export const PEOPLE_READ = '2026-12-18';

const wiki = (title: string) => ({ label: `Wikipedia: ${title.replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${title}` });

// ---------------------------------------------------------------- Travelling solo

const solo: TravelHowto = {
  id: 'solo-travel',
  group: 'people',
  title: 'Travelling solo: meeting people, staying safe and dodging the single supplement',
  blurb: 'How to meet people on the road, where to stay, how to avoid paying extra for a room alone, and the safety habits that government travel advisers give solo travellers, from booking the first night to the door wedge.',
  cover: { file: 'Peaceful_-_Flickr_-_Jaykhuang.jpg', path: 'f/fb', credit: 'Jay Huang, CC BY' },
  keywords: ['solo', 'solo travel', 'travel alone', 'travelling alone', 'traveling alone', 'by myself', 'on my own', 'single supplement', 'solo female', 'solo female travel', 'women travelling alone', 'meet people', 'hostel', 'hostels', 'walking tour', 'free walking tour', 'solo cruise', 'travel solo'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PEOPLE_READ,
  glance: [
    { icon: 'bed', label: 'First night', value: 'Book it before you go' },
    { icon: 'share', label: 'Plans', value: 'Leave them with someone' },
    { icon: 'wallet', label: 'Single supplement', value: '10–100% extra' },
    { icon: 'phone', label: 'US citizens abroad', value: '+1 202-501-4444' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Travelling alone means every choice is yours: when to get up, where to eat, how long to stay in a museum. The trade-offs are cost (rooms and tours are usually priced for two) and the fact that nobody is watching your back, so a few habits matter more than they do in a group.' },
        { kind: 'p', text: 'The advice from the UK, US and Australian governments lines up: **book your first night before you go, arrive in daylight, leave your plans with someone at home, use licensed taxis only, and lock your door from the inside**. The rest of this guide covers meeting people, keeping costs down and what to do if something goes wrong.' },
      ],
    },
    {
      heading: 'Meeting people',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'bed', title: 'Hostels', text: 'Bunk beds in dorms of 4 to 20 people, with a shared lounge and usually a kitchen. Most have no age limit, and many also have private rooms. Some run movie nights, shared dinners, tours or cooking classes.' },
            { icon: 'route', title: 'Walking tours', text: 'Many cities have tours run on tips: the “pay what you want” model started around 2004 and is now found in many countries. An easy first-day way to get your bearings and meet people.' },
            { icon: 'utensils', title: 'Classes and day trips', text: 'Cooking classes, food tours and small-group day trips put you with the same people for hours, which makes conversation easy.' },
            { icon: 'users', title: 'Hostelling International', text: '60 member associations and over 2,650 hostels worldwide. Membership is needed to book them and can be bought online or at a hostel.' },
          ],
        },
        {
          kind: 'compare',
          good: { title: 'A hostel suits you if', items: ['You want to meet other travellers easily', 'You’re on a budget', 'You want a central location: hostels are usually more central than Airbnbs'] },
          poor: { title: 'Pick a hotel or a private room if', items: ['You need privacy and your own bathroom', 'You’re a light sleeper', 'The hostel is known as a party hostel and you want quiet'] },
        },
        { kind: 'tip', title: 'Pick the right hostel', text: 'Hostels differ a lot: some are known for parties, some are quiet, some cater to older travellers and digital nomads with private rooms. Read the description and recent reviews for the mood, not just the price.' },
      ],
    },
    {
      heading: 'The single supplement, and how to avoid it',
      blocks: [
        { kind: 'p', text: 'Tours, cruises and package holidays are usually priced **per person, sharing a room for two**. Book alone and you pay a **single supplement**: anywhere from **10% to 100%** of the standard room rate. Companies say a room costs the same to clean and prepare whether one or two people sleep in it.' },
        {
          kind: 'bars',
          items: [
            { label: 'Per-person price, sharing', value: 100 },
            { label: 'Alone, 10% supplement', value: 110 },
            { label: 'Alone, 50% supplement', value: 150 },
            { label: 'Alone, 100% supplement', value: 200 },
          ],
          unit: '$',
          note: 'What a $100-per-person tour night costs on your own. The supplement range (10–100%) is from Wikipedia’s single supplement article.',
        },
        {
          kind: 'checklist',
          items: [
            '**Look for companies that have dropped the supplement** or run solo departures.',
            '**Look for solo cabins and rooms** built for one person, which some cruise lines and hotels offer.',
            '**Ask about room-share programs**, where the company pairs you with another solo traveller of the same sex.',
            '**Book early or as a repeat customer**: those discounts can take the sting out.',
            '**Skip the package**: booking your own hotel, a hostel private room or an apartment avoids the supplement entirely.',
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
            '**Read the travel advice** for your destination and sign up for alerts. US citizens can enrol in the free **STEP** program; see [travel advisories](/resources/countries).',
            '**Leave your itinerary with someone at home** and agree how often you’ll be in touch.',
            '**Leave copies of your passport and insurance policy** with them too.',
            '**Have a backup plan**: your accommodation’s address and somewhere else you could stay.',
            '**Make sure you can get money in an emergency**, with a second card kept apart from your wallet.',
            '**Buy travel insurance**, even if you’re staying with friends.',
          ],
        },
        { kind: 'tip', title: 'Share your trip', text: 'Your trip on Getmethere can be shared with family as a link, so someone at home always has your flights, hotels and plans.' },
      ],
    },
    {
      heading: 'Staying safe on the ground',
      blocks: [
        {
          kind: 'table',
          head: ['Where', 'What the advisers say'],
          rows: [
            ['**Arriving**', 'Book your first night before you travel: “you are at your most vulnerable when you first arrive” (GOV.UK). Arrive in daylight and arrange your airport transfer ahead.'],
            ['**Taxis**', 'Use only official, licensed taxis. Don’t hitchhike.'],
            ['**Trains and buses**', 'Sit in busy train carriages; on buses, sit near the driver.'],
            ['**Walking**', 'Avoid poorly lit streets at night; don’t carry lots of cash or wear lots of jewellery.'],
            ['**Your room**', 'Keep your room number out of sight, lock the door when you’re in, check the peephole or chain before opening, close windows on low floors. A door wedge is worth packing.'],
            ['**Being alone**', 'Don’t advertise that you’re on your own.'],
            ['**Drinks**', 'Watch your drink being poured and never leave it unattended (State Department).'],
            ['**If it feels wrong**', 'Being safe matters more than being polite. Make a fuss, leave, and call the local police if you fear for your safety.'],
          ],
          note: 'GOV.UK solo and independent travel (updated June 12, 2025), Smartraveller solo safety tips and the State Department’s page for women travellers.',
        },
      ],
    },
    {
      heading: 'Women travelling alone',
      blocks: [
        { kind: 'p', text: 'The State Department has a page for women travellers. Some of its advice: research how women are expected to dress and behave where you’re going, register with only your first initial and no title (so “J. Smith”, not “Ms. Jane Smith”), and don’t leave your drink unattended.' },
        { kind: 'warn', title: 'If you’re assaulted abroad', text: 'Get to a safe place and get medical care: some treatments, such as for preventing pregnancy or HIV, only work within about **72 hours**. US citizens can call the embassy on **+1 202-501-4444** from abroad (**888-407-4747** from the US and Canada); consular staff can help you find medical care, contact family and understand the local police process.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is it safe to travel alone?', a: 'Millions do every year. Check your destination’s travel advisory first, then follow the basics: first night booked, daylight arrival, licensed taxis, plans shared with someone at home.' },
            { q: 'Are hostels only for young people?', a: 'No. Most hostels have no age limit. The typical guest is 16 to 34, but many hostels have private rooms and some aim at older travellers.' },
            { q: 'How do I avoid the single supplement?', a: 'Look for tour companies and cruise lines that have dropped it or offer solo rooms and cabins, ask about room shares, or book your own room instead of a package.' },
            { q: 'What should I do in an emergency abroad?', a: 'Call the local emergency number first. Then, as a US citizen, the nearest embassy or +1 202-501-4444. Our [emergency numbers](/resources/tools/emergency) tool has every country’s number.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/countries', icon: 'globe', title: 'Travel advisories', note: 'Every country’s advisory level.' },
    { href: '/resources/tools/emergency', icon: 'phone', title: 'Emergency numbers', note: 'Police, ambulance and fire, by country.' },
    { href: '/how-to/scams-and-safety', icon: 'shield', title: 'Scams and safety', note: 'The tricks to know about.' },
  ],
  sources: [
    { label: 'GOV.UK: solo and independent travel (updated June 12, 2025)', url: 'https://www.gov.uk/guidance/solo-and-independent-travel' },
    { label: 'State Department: women travelers', url: 'https://travel.state.gov/en/international-travel/planning/personal-needs/women.html' },
    { label: 'Smartraveller: safety tips for solo travellers', url: 'https://www.smartraveller.gov.au/news-and-updates/safety-tips-solo-travellers' },
    wiki('Single_supplement'),
    wiki('Hostel'),
    wiki('Hostelling_International'),
    wiki('Walking_tour'),
  ],
};

// ---------------------------------------------------------------- Surf trips

/** WSL 2026 Championship Tour stops (Wikipedia, "2026 World Surf League", read December 18, 2026). */
const WSL_2026: [string, string, string][] = [
  ['Apr 1–11', 'Bells Beach', 'Victoria, Australia'],
  ['Apr 16–26', 'Margaret River', 'Western Australia'],
  ['May 2–12', 'Snapper Rocks, Gold Coast', 'Queensland, Australia'],
  ['May 15–25', 'Raglan', 'New Zealand'],
  ['Jun 5–15', 'Punta Roca', 'El Salvador'],
  ['Jun 19–27', 'Saquarema', 'Brazil'],
  ['Aug 8–18', 'Teahupoʻo', 'Tahiti, French Polynesia'],
  ['Aug 25–Sep 4', 'Cloudbreak', 'Fiji'],
  ['Sep 11–20', 'Lower Trestles', 'California'],
  ['Oct 16–25', 'Supertubos, Peniche', 'Portugal'],
  ['Oct 31–Nov 10', 'Cloud 9', 'Siargao, Philippines'],
  ['Dec 8–20', 'Pipeline (Pipe Masters)', 'North Shore of Oʻahu, Hawaiʻi'],
];

const surf: TravelHowto = {
  id: 'surf-trips',
  group: 'trip',
  title: 'Planning a surf trip: where the waves are by month, flying with a board and staying safe',
  blurb: 'When the famous breaks work (from Hawaii’s North Shore to Bali, Morocco, Portugal and J-Bay), the pro tour calendar as a season guide, where beginners should go, airline surfboard rules, insurance and rip currents.',
  cover: { file: 'Surfer_at_the_Cayucos_Pier,_Cayucos,_CA.jpg', path: '0/03', credit: 'Mike Baird, CC BY' },
  keywords: ['surf trip', 'surf trips', 'surfing trip', 'where to surf', 'best surf', 'surf camp', 'surf season', 'surf in', 'surf holiday', 'surf spots', 'learn to surf', 'surfing', 'surfboard on plane', 'fly with surfboard', 'surf bali', 'surf portugal', 'surf morocco', 'surf hawaii', 'rip current', 'beginner surf'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PEOPLE_READ,
  glance: [
    { icon: 'sun', label: 'Northern winter', value: 'Hawaii, Morocco, Sri Lanka' },
    { icon: 'sunrise', label: 'Southern winter', value: 'Bali, Tahiti, Fiji, J-Bay' },
    { icon: 'luggage', label: 'Boards on US airlines', value: 'Usually a normal bag' },
    { icon: 'shield', label: 'Rip current', value: 'Swim sideways' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Surf follows storms. The big swells come in each hemisphere’s winter, so **November to March** is the season for Hawaii’s North Shore, Morocco and Sri Lanka’s south-west coast, while **May to October** is the dry, offshore season in Bali and when Tahiti, Fiji and South Africa’s Jeffreys Bay host their pro contests.' },
        { kind: 'p', text: 'If you’re learning, the famous names aren’t where to start: the North Shore’s winter waves, Pipeline, Coxos in Ericeira and Puerto Escondido are expert waves. Go somewhere known for soft, rolling surf and lots of schools, such as **Waikīkī**, **Tamarindo** or **Canggu**.' },
      ],
    },
    {
      heading: 'Where and when',
      blocks: [
        {
          kind: 'table',
          head: ['Where', 'When', 'Level', 'Why go'],
          rows: [
            ['**North Shore, Oʻahu**', 'Northern winter', 'Experts', 'Big North Pacific swells; Pipeline, Waimea Bay, Sunset Beach. Schools teach beginners in sheltered coves.'],
            ['**Waikīkī, Oʻahu**', 'All year', 'Beginners', 'A long, rolling break, ideal for longboards and first lessons'],
            ['**Taghazout, Morocco**', 'Sep–Apr', 'All levels', 'Long right-hand point breaks; winter is Morocco’s high season'],
            ['**Hikkaduwa, Sri Lanka**', 'Nov–Mar', 'All levels', 'Shore breaks and reefs for every level'],
            ['**Ericeira, Portugal**', 'Pro contest at Peniche in Oct', 'All levels; Coxos for experts', 'A World Surfing Reserve 35 km from Lisbon, with around 40 beaches nearby'],
            ['**Uluwatu, Bali**', 'May–Oct', 'Experienced', 'Bali’s dry season, with south-east winds'],
            ['**Canggu, Bali**', 'May–Oct', 'Beginners and longboarders', 'One of Bali’s few longboard-friendly spots'],
            ['**Jeffreys Bay, South Africa**', 'Southern winter; contest in July', 'Experienced', 'One of the best right-hand point breaks in the world'],
            ['**Puerto Escondido, Mexico**', 'Mid to late summer', 'Experts', 'The “Mexican Pipeline” at Zicatela; contests every November'],
            ['**Tamarindo, Costa Rica**', 'All year', 'Beginner to advanced', 'Lots of schools, waves for every level'],
          ],
          note: 'From each place’s Wikipedia article (Bali months from the Uluwatu and Climate of Indonesia articles). Seasons are patterns, not forecasts: check a surf forecast a week out.',
        },
      ],
    },
    {
      heading: 'The pro tour as a season guide',
      blocks: [
        { kind: 'p', text: 'The World Surf League’s Championship Tour holds its contests at the world’s best-known waves. The 2026 calendar shows when each one hosted the pros, a useful pointer to its season:' },
        {
          kind: 'table',
          head: ['Dates (2026)', 'Wave', 'Where'],
          rows: WSL_2026.map(([d, w, p]) => [d, `**${w}**`, p]),
          note: 'Wikipedia: 2026 World Surf League. Jeffreys Bay was dropped for 2026 (Raglan took its place) and the Abu Dhabi wave-pool event was cancelled.',
        },
      ],
    },
    {
      heading: 'Learning to surf',
      blocks: [
        { kind: 'p', text: 'Most lessons start on land with a safety briefing, then instructors push you into waves on a long **soft-top board** (“softboard”), which is safer and more stable than a short board. **Surf camps** are multi-day lessons for beginners and improvers that focus on the basics.' },
        {
          kind: 'cards',
          items: [
            { icon: 'map', title: 'Beach break', text: 'Waves break over a sandy seabed, and change as the sandbars move. Hossegor in France is a famous one.' },
            { icon: 'compass', title: 'Point break', text: 'Waves hit a point of land or rocks jutting out from the coast and peel along it. Bells Beach and J-Bay are point breaks.' },
            { icon: 'shield', title: 'Reef break', text: 'Waves break over coral or a rocky seabed, close to shore or far out. A fall hurts more. Cloudbreak and Pipeline are reef breaks.' },
          ],
        },
        {
          kind: 'compare',
          good: { title: 'A surf camp suits', items: ['Beginners and improvers', 'Solo travellers who want company', 'Coasts where the good spots are hard to reach without a guide'] },
          poor: { title: 'Go it alone if', items: ['You already surf well', 'You want to chase swells along a coast', 'You’re renting a car anyway'] },
        },
      ],
    },
    {
      heading: 'Flying with your board',
      blocks: [
        { kind: 'p', text: 'On the big US airlines below, a board bag counts as a **normal checked bag**, with no oversize fee up to the airline’s size limit. Weight is where it gets expensive: pack wetsuits and towels as padding, but watch the 50 lb line.' },
        {
          kind: 'table',
          head: ['Airline', 'How it’s charged', 'Surfboard rules'],
          rows: SPORTS_RULES.map((r) => [`[${r.name}](/airlines/${r.code})`, r.chargedAs, r.regional?.text ? `${r.surfboards}. ${r.regional.text}` : r.surfboards]),
          note: 'Each airline’s own sports equipment page, read December 2026. Southwest flies surfboards free for Hawaiʻi residents.',
        },
        { kind: 'widget', id: 'sports-gear' },
        {
          kind: 'checklist',
          items: [
            'A padded board bag, with the fins out (Southwest requires it) and nose and tail wrapped.',
            'Take a photo of your board before check-in in case of damage.',
            'Check the size limit before you book: regional jets often take shorter boards.',
            'On a short trip, renting a board can cost less than flying one.',
          ],
        },
      ],
    },
    {
      heading: 'Insurance and safety',
      blocks: [
        { kind: 'warn', title: 'Check your policy covers surfing', text: 'Which? lists surfing among the higher-risk sports, and adventure cover is often an add-on to a basic policy rather than included. Check that surfing is named in the small print and whether there are conditions, and that the policy covers medical evacuation.' },
        { kind: 'p', text: 'Rip currents are narrow channels of water flowing out to sea through a gap in the sandbar. In the US they cause an average of **71 drownings a year** (NOAA, 2013–2022) and are behind **80% of beach lifeguard rescues**.' },
        {
          kind: 'steps',
          items: [
            { title: 'Swim at a guarded beach', text: 'Find the nearest lifeguard before you set down your towel, and follow their advice.' },
            { title: 'If a rip catches you, stay calm', text: 'Don’t swim straight back to shore against it. Signal for help toward the lifeguards.' },
            { title: 'Swim sideways', text: 'Swim parallel to the beach until you’re out of the current, then head back in at an angle.' },
            { title: 'If someone else is caught', text: 'Don’t swim out after them. Throw them something that floats and get a lifeguard.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/sports-gear-by-airline', icon: 'luggage', title: 'Surfboards, skis and golf clubs', note: 'Sports gear fees by airline.' },
    { href: '/resources/tools/sports-gear', icon: 'luggage', title: 'Sports gear check', note: 'Will your board bag fly, and what will it cost?' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'What a policy covers.' },
  ],
  sources: [
    wiki('2026_World_Surf_League'),
    wiki('North_Shore_(Oʻahu)'),
    wiki('Waikīkī'),
    wiki('Taghazout'),
    wiki('Surfing_in_Morocco'),
    wiki('Surfing_in_Sri_Lanka'),
    wiki('Ericeira'),
    wiki('Peniche,_Portugal'),
    wiki('Uluwatu,_Bali'),
    wiki('Climate_of_Indonesia'),
    wiki('Canggu'),
    wiki('Jeffreys_Bay'),
    wiki('Puerto_Escondido'),
    wiki('Tamarindo,_Costa_Rica'),
    wiki('Surf_break'),
    wiki('Surfing'),
    wiki('Rip_current'),
    { label: 'NWS Melbourne: rip current safety rules', url: 'https://www.weather.gov/mlb/ripcurrent_rules' },
    { label: 'Which?: travel insurance for adventure holidays (Aug 2024)', url: 'https://www.which.co.uk/news/article/what-travel-insurance-do-you-need-for-adventure-holidays-a5haT4g910q1' },
    ...SPORTS_RULES.map((r) => r.source),
  ],
};

// ---------------------------------------------------------------- Travel glossary

const glossary: TravelHowto = {
  id: 'travel-glossary',
  group: 'before',
  title: 'Travel glossary: what airline and hotel jargon actually means',
  blurb: 'Codeshare, interline, open jaw, fare basis, PNR, hidden-city, wet lease, fifth freedom, resort fee, rack rate and more: 40 travel words in plain English, with what each one means for you.',
  cover: { file: 'Latin_dictionary.jpg', path: '6/6e', credit: 'Dr. Marcus Gossler, CC BY-SA' },
  keywords: ['what does', 'what is a', 'meaning of', 'glossary', 'jargon', 'fare class', 'fare bucket', 'fare basis', 'booking class', 'positioning flight', 'hidden city', 'skiplagging', 'throwaway ticket', 'codeshare', 'code share', 'interline', 'layover vs stopover', 'stopover', 'layover', 'open jaw', 'pnr', 'record locator', 'red eye', 'wet lease', 'fifth freedom', 'deadhead', 'seat pitch', 'mistake fare', 'error fare', 'rack rate', 'resort fee', 'mileage run', 'status challenge', 'alliance', 'hub'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: PEOPLE_READ,
  glance: [
    { icon: 'plane', label: 'Booking', value: '11 terms' },
    { icon: 'route', label: 'Flying', value: '12 terms' },
    { icon: 'bed', label: 'Hotels', value: '7 terms' },
    { icon: 'wallet', label: 'Points and status', value: '6 terms' },
  ],
  sections: [
    {
      heading: 'Booking and tickets',
      blocks: [
        {
          kind: 'table',
          head: ['Term', 'What it means', 'Why it matters'],
          rows: [
            ['**Basic economy**', 'The cheapest fare type: fewer or no changes, no seat choice, last to board. Delta brought it to the US in 2012.', '[What you give up, airline by airline](/how-to/basic-economy-compared)'],
            ['**Booking class (fare bucket)**', 'The single letter your seat is booked in (Y, B, M…). Each letter has its own price and rules.', 'Decides what you can change and how many miles you earn'],
            ['**Fare basis code**', 'The code that names your fare’s rules. It starts with the booking class letter and is usually 3–7 characters long (up to 8).', 'Printed on your ticket receipt; agents use it to look up the rules'],
            ['**Record locator (PNR)**', 'The booking reference (letters, or letters and numbers) for your passenger name record.', 'What you type to manage your booking or check in'],
            ['**E-ticket**', 'An electronic ticket. Mandatory for IATA member airlines since June 1, 2008.', 'Your ticket number (13 digits) is separate from the booking code'],
            ['**Open jaw**', 'A return ticket that flies into one city and home from another (or back to a different home city).', 'Saves backtracking on a trip through several places'],
            ['**Stopover vs layover**', 'Officially, a stop of more than 4 hours on US and Canadian domestic trips, or more than 24 hours on most international trips, is a stopover. Shorter is a connection.', '[Some airlines let you stop over for free](/rewards/learn/stopovers)'],
            ['**Codeshare**', 'One flight sold by several airlines under their own flight numbers. The **operating carrier** flies it; the others are **marketing carriers**.', 'The operating airline’s bag rules and check-in usually apply'],
            ['**Interline**', 'An agreement letting you connect between two airlines on one ticket without collecting and re-checking bags. Agreements are one-way: A may ticket B, but not the other way round.', 'If a delay makes you miss the next flight, the airlines may rebook you'],
            ['**Throwaway and hidden-city ticketing**', 'Buying a ticket and not using all of it: a return used one-way, or A→C via B, getting off at B (“skiplagging”).', 'Breaks the airline’s contract. Missing a flight cancels the rest of the trip, and checked bags go to the final city.'],
            ['**Mistake fare (error fare)**', 'A price an airline or site posts by accident, such as a misplaced decimal point or a currency glitch.', 'Whether it’s honoured depends on the airline and local rules; don’t book hotels until it is'],
          ],
        },
        { kind: 'warn', title: 'Hidden-city tickets can backfire', text: 'Airlines cancel the rest of your trip once you skip a flight, so it only works one-way with carry-on only. In 2025 Germany’s Federal Court of Justice ruled that Lufthansa couldn’t charge extra fees for missing connections on purpose, but that refusing to carry you further is lawful.' },
      ],
    },
    {
      heading: 'Flying and airlines',
      blocks: [
        {
          kind: 'table',
          head: ['Term', 'What it means'],
          rows: [
            ['**Hub**', 'An airport where an airline concentrates its flights so passengers connect there (hub-and-spoke).'],
            ['**Red-eye**', 'A flight that leaves at night and lands in the morning, usually too short for a full night’s sleep.'],
            ['**Seat pitch**', 'The distance from a point on one seat to the same point on the seat in front. Legroom depends on pitch and how thick the seat back is. [Legroom by airline](/how-to/legroom-by-airline)'],
            ['**Seat width**', 'Either the space between the armrests or armrest-centre to armrest-centre; airlines don’t all measure it the same way. [Seat width by plane](/how-to/seat-width-by-plane)'],
            ['**Premium economy**', 'A cabin between economy and business, with more padding, pitch, width and recline. [Is it worth it?](/how-to/premium-economy-compared)'],
            ['**Overbooking**', 'Selling more seats than the plane has, because some people don’t show up (“no-shows”). [What you get if you’re bumped](/how-to/bumped-from-a-flight)'],
            ['**Wet lease (ACMI)**', 'One airline renting another’s plane with crew, maintenance and insurance. The flight uses the renting airline’s flight number. Usually 1–24 months, often in busy seasons.'],
            ['**Deadheading**', 'Airline staff flying as passengers, free, to get to where their next shift starts.'],
            ['**Fifth freedom flight**', 'An airline flying between two foreign countries on a route that starts or ends at home, such as Singapore Airlines’ Singapore–Frankfurt–New York flight, selling tickets on each leg.'],
            ['**GDS**', 'Global distribution system: the network that connects airlines, hotels and rental firms with travel agents and booking sites.'],
            ['**Alliance**', 'A group of airlines that share lounges, elite perks and connections. The three are **Star Alliance**, **SkyTeam** and **oneworld**. [How they work](/rewards/learn/alliances)'],
            ['**Operating carrier**', 'The airline actually flying the plane on a codeshare. Check-in desks, bag fees and seat maps are usually theirs.'],
          ],
        },
        {
          kind: 'bars',
          items: [
            { label: 'Star Alliance', value: 762 },
            { label: 'SkyTeam', value: 630 },
            { label: 'oneworld', value: 535 },
          ],
          suffix: 'M',
          note: 'Passengers carried by each alliance in 2019, in millions (Wikipedia: airline alliance).',
        },
      ],
    },
    {
      heading: 'Hotels and stays',
      blocks: [
        {
          kind: 'table',
          head: ['Term', 'What it means'],
          rows: [
            ['**Resort fee**', 'A daily charge on top of the room rate, also called a facility, destination, amenity or urban fee. Started in North America; most common in US tourist areas. Since May 12, 2025 US hotels and booking sites must show the total price, fees included.'],
            ['**Rack rate**', 'A hotel’s full published price, with no discount. Higher than what most travel agents and booking sites can get.'],
            ['**Hostel**', 'Cheap shared lodging: bunk beds in dorms of 4 to 20, a shared lounge and usually a kitchen, often with private rooms too.'],
            ['**B&B**', 'Bed and breakfast: a small place that offers a room for the night and breakfast.'],
            ['**Star rating**', 'A hotel’s quality class: more stars, more luxury. In the US, AAA uses diamonds instead.'],
            ['**Online travel agency (OTA)**', 'A booking site such as Expedia or Booking.com that sells rooms for many hotels. [Booking direct or through a site?](/how-to/hotel-booking-sites)'],
            ['**Single supplement**', 'The extra (10–100% of the room rate) charged when one person takes a room priced for two. [How to avoid it](/how-to/solo-travel)'],
          ],
        },
      ],
    },
    {
      heading: 'Points and status',
      blocks: [
        {
          kind: 'table',
          head: ['Term', 'What it means'],
          rows: [
            ['**Award**', 'A flight or stay paid for with points or miles.'],
            ['**Elite status**', 'A loyalty tier earned by flying or staying a lot. Programs often give elites 25–100% bonus miles.'],
            ['**Mileage run**', 'A trip taken just to earn miles or elite status, usually as cheaply as possible.'],
            ['**Status challenge**', 'An offer to earn elite status by flying a set amount in a short time, usually 90 days.'],
            ['**Carrier-imposed surcharge (YQ)**', 'Extra cash an airline adds to an award ticket, often called a fuel surcharge. Can be hundreds of dollars.'],
            ['**Transfer partner**', 'An airline or hotel program your credit card points can move to.'],
          ],
          },
        { kind: 'tip', title: 'More points words', text: 'Saver awards, positioning flights, redeposits: see [points words, explained](/rewards/learn/points-glossary).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What’s the difference between a layover and a stopover?', a: 'The official line is time: more than 4 hours on a US or Canadian domestic trip, or more than 24 hours on most international trips, makes it a stopover. A shorter stop is a connection (what most people call a layover).' },
            { q: 'What’s the difference between a codeshare and an interline?', a: 'A codeshare is one flight sold under several airlines’ flight numbers. An interline agreement lets you connect between two airlines on one ticket and check your bags through.' },
            { q: 'Is hidden-city ticketing illegal?', a: 'It isn’t a crime, but it breaks the airline’s contract. Airlines can cancel the rest of your trip and refuse to carry you further.' },
            { q: 'Where do I find my booking code?', a: 'It’s the record locator on your confirmation email: a short code of letters, or letters and numbers. Your 13-digit ticket number is different.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/ask', icon: 'chat', title: 'Ask AI', note: 'Ask what any other term means.' },
    { href: '/rewards/learn', icon: 'wallet', title: 'Points how-tos', note: 'The basics of points and miles.' },
    { href: '/resources/compare', icon: 'table', title: 'Compare airlines', note: 'Bag fees, legroom, wifi and more.' },
  ],
  sources: [
    wiki('Basic_economy_class'),
    wiki('Fare_basis_code'),
    wiki('Passenger_name_record'),
    wiki('Electronic_ticket'),
    wiki('Open-jaw_ticket'),
    wiki('Layover'),
    wiki('Codeshare_agreement'),
    wiki('Interlining'),
    wiki('Airline_booking_ploys'),
    wiki('Mistake_fare'),
    wiki('Airline_hub'),
    wiki('Red-eye_flight'),
    wiki('Airline_seat'),
    wiki('Travel_class'),
    wiki('Overselling'),
    wiki('Aircraft_lease'),
    wiki('Deadheading_(employee)'),
    wiki('Freedoms_of_the_air'),
    wiki('Global_distribution_system'),
    wiki('Airline_alliance'),
    wiki('Resort_fee'),
    wiki('List_price'),
    wiki('Hostel'),
    wiki('Bed_and_breakfast'),
    wiki('Hotel_rating'),
    wiki('Single_supplement'),
    wiki('Frequent-flyer_program'),
    { label: 'FTC: rule banning junk ticket and hotel fees (in effect May 12, 2025)', url: 'https://www.ftc.gov/news-events/news/press-releases/2024/12/federal-trade-commission-announces-bipartisan-rule-banning-junk-ticket-hotel-fees' },
    { label: 'AwardWallet: airlines without fuel surcharges on awards (Jul 2026)', url: 'https://awardwallet.com/blog/airlines-no-surcharges-award-flights/' },
  ],
};

export const PEOPLE_HOWTOS: TravelHowto[] = [solo, surf, glossary];

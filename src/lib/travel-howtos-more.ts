import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

/**
 * Second batch of travel how-tos (December 2026): bumped flights, driving abroad, medicine, accessible travel,
 * pregnancy, solo trips, long flights, when to book, hotel tips, multi-city trips, food and water, drones,
 * surf trips, the glossary, and "travelling with…" pieces. Same rules as travel-howtos.ts: our own words,
 * facts checked, "Checked <month>", no prices except where the comparison is the point.
 */

const L = {
  rights: { href: '/how-to/flight-delays-and-cancellations', icon: 'clock', title: 'Delays and cancellations', note: 'Refunds, rebooking and EU261.' },
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'What a policy covers.' },
  documents: { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Passport expiry and traveller numbers.' },
  entry: { href: '/how-to/entry-permits', icon: 'globe', title: 'ESTA, ETA and ETIAS', note: 'Online permits before you fly.' },
  search: { href: '/flights/search', icon: 'search', title: 'Flight search', note: 'Every flight on a route, with times and stops.' },
  deals: { href: '/flights/deals', icon: 'tag', title: 'Flight deals', note: 'Cheap fares from your airport.' },
  alerts: { href: '/settings/notifications', icon: 'clock', title: 'Fare alerts', note: 'Hear when a route gets cheaper.' },
  hotels: { href: '/hotels', icon: 'bed', title: 'Hotels', note: 'Stays travellers picked, with prices.' },
  brands: { href: '/hotel-brands', icon: 'bed', title: 'Hotel groups', note: 'Which brands belong to which program.' },
  planner: { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'A whole trip drafted in a minute.' },
  cities: { href: '/world', icon: 'pin', title: 'Cities', note: 'Where travellers go and what they do.' },
  airports: { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Terminals, lounges and getting into town.' },
  kids: { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and keeping everyone sane.' },
  jetlag: { href: '/how-to/jet-lag', icon: 'moon', title: 'Beating jet lag', note: 'Shift your sleep before you land.' },
  safety: { href: '/how-to/scams-and-safety', icon: 'shield', title: 'Scams and safety', note: 'The tricks to know about.' },
  sports: { href: '/how-to/sports-gear-by-airline', icon: 'luggage', title: 'Surfboards, skis and golf clubs', note: 'Sports gear fees by airline.' },
  carRental: { href: '/how-to/rental-car-companies', icon: 'car', title: 'Rental car companies compared', note: 'Hidden fees and who charges what.' },
  glossary: { href: '/how-to/travel-glossary', icon: 'info', title: 'Travel glossary', note: 'Fare classes, open jaws and other jargon.' },
} satisfies Record<string, Tool>;

export const MORE_HOWTOS: TravelHowto[] = [
  // ---------------------------------------------------------------- At the airport
  {
    id: 'bumped-from-a-flight',
    group: 'airport',
    title: 'Bumped from a flight: your rights',
    blurb: 'What you’re owed when a full flight leaves without you, and how to get the most from a volunteer offer.',
    cover: { file: 'Departure_And_Arrival_Board_At_Dulles_Airport_(4128589658).jpg', path: '3/3d', credit: 'paul_houle, CC BY-SA' },
    keywords: ['bumped', 'bumped from', 'got bumped', 'bumping', 'overbooked', 'overbooking', 'oversold', 'denied boarding', 'involuntary denied boarding', 'volunteer for a later flight', 'volunteer voucher', 'gate agent offer', 'oversale'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'banknote', label: 'US maximum', value: '$2,150 cash' },
      { icon: 'clock', label: 'Pay starts at', value: '1 hour late' },
      { icon: 'globe', label: 'From the EU', value: '€250–€600' },
      { icon: 'check', label: 'Ask for', value: 'Cash, not a voucher' },
    ],
    sections: [
      {
        heading: 'Volunteer or bumped: not the same',
        blocks: [
          { kind: 'p', text: 'When a flight is oversold, the airline first asks for volunteers and offers something in return. If not enough people take it, it picks people to leave behind. The rules protect the second group much more than the first.' },
          {
            kind: 'cards',
            items: [
              { icon: 'users', title: 'You volunteer', tag: 'A deal', text: 'You agree a price with the airline: a voucher, cash, a hotel, a better seat. There’s no legal minimum, so negotiate before you say yes.' },
              { icon: 'x', title: 'You’re bumped', tag: 'Protected', text: 'You didn’t agree to stay behind. In the US and EU the airline owes you set compensation, paid in cash if you ask, on top of a seat on a later flight.' },
            ],
          },
        ],
      },
      {
        heading: 'What US airlines must pay',
        blocks: [
          {
            kind: 'table',
            head: ['How late you arrive', 'US domestic', 'Leaving the US'],
            rows: [
              ['Less than 1 hour', 'Nothing', 'Nothing'],
              ['1–2 hours (1–4 hours abroad)', '**200%** of the one-way fare, up to $1,075', '**200%**, up to $1,075'],
              ['More than 2 hours (4 hours abroad), or no new flight', '**400%**, up to $2,150', '**400%**, up to $2,150'],
            ],
            note: 'US DOT oversales rules (14 CFR 250), checked December 2026. Applies to flights from US airports with 30+ seats. You must have checked in on time.',
          },
          { kind: 'tip', title: 'You can insist on cash', text: 'Airlines often offer travel vouchers first. If you were bumped against your will, you’re entitled to a cheque or cash instead. Vouchers can be worth taking when they’re bigger, but read the expiry date.' },
        ],
      },
      {
        heading: 'Flying from Europe or the UK',
        blocks: [
          { kind: 'p', text: 'Under EU261 (and the UK’s copy of it), being bumped earns the same compensation as a long delay: **€250** for flights up to 1,500 km, **€400** up to 3,500 km and **€600** beyond, plus meals, a hotel if needed, and a choice of refund or rerouting. It covers any flight leaving the EU or UK, and EU or UK airlines flying in.' },
          {
            kind: 'steps',
            items: [
              { title: 'Don’t volunteer by accident', text: 'If you accept an offer, you lose the bumped-passenger compensation. Wait until the gate agent says who is being denied.' },
              { title: 'Get it in writing', text: 'Ask the gate for the written notice of your rights. US airlines must hand it to bumped passengers.' },
              { title: 'Keep receipts', text: 'Meals, taxis and hotel costs the airline didn’t cover can be claimed later.' },
            ],
          },
        ],
      },
      {
        heading: 'Getting a good volunteer deal',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Ask what the next confirmed flight is, not a standby seat.',
              'Ask for meals and a hotel if the new flight is tomorrow.',
              'Ask whether the voucher works for taxes and fees, and when it expires.',
              'Check your checked bag will follow you to the new flight.',
              'Offers often go up if nobody bites: there’s no rush to say yes first.',
            ],
          },
        ],
      },
    ],
    tools: [L.rights, L.search, L.insurance],
  },
  {
    id: 'long-haul-flights',
    group: 'airport',
    title: 'Surviving a long-haul flight',
    blurb: 'Seats, sleep, food and moving about, for flights of 10 hours and more.',
    cover: { file: 'Xian_China_Eastern_Airlines_Aircraft_Cabins_n_Flight_attendant_n_Airline_Meal_Services.JPG', path: '2/24', credit: 'Xianxing, CC BY-SA' },
    keywords: ['long haul', 'long-haul', 'long flight', 'overnight flight', 'red eye', 'red-eye', 'sleep on a plane', 'sleep on the plane', 'ultra long haul', 'best seat', '14 hour flight', '12 hour flight', 'dvt', 'compression socks'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'moon', label: 'Sleep', value: 'Window seat, eye mask' },
      { icon: 'clock', label: 'Move', value: 'Every 1–2 hours' },
      { icon: 'utensils', label: 'Drink', value: 'Water over alcohol' },
      { icon: 'sun', label: 'Clock', value: 'Switch to arrival time' },
    ],
    sections: [
      {
        heading: 'Pick the right seat',
        blocks: [
          {
            kind: 'table',
            head: ['If you want to…', 'Choose', 'Why'],
            rows: [
              ['Sleep', '**Window**, ahead of the wing', 'Something to lean on, nobody climbing over you'],
              ['Get up often', '**Aisle**', 'Stretch and walk without waking anyone'],
              ['Legroom', 'Exit row or bulkhead', 'Bulkhead has no under-seat storage and often hosts baby bassinets'],
              ['Quiet', 'Away from galleys and toilets', 'Less light and foot traffic through the night'],
            ],
          },
          { kind: 'tip', title: 'Check the seat map before you pay', text: 'Some rows have a missing window or seats that don’t recline. A quick look at a seat map site saves 12 hours of regret.' },
        ],
      },
      {
        heading: 'On board',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Set your watch to arrival time', text: 'Eat and sleep on that clock from take-off. It’s the simplest jet lag cure there is.' },
              { title: 'Drink water, go easy on alcohol', text: 'Cabin air is very dry. Alcohol makes sleep worse and dehydration stronger.' },
              { title: 'Move', text: 'Walk the aisle or flex your calves every hour or two. It helps with stiffness and lowers the small risk of blood clots on very long flights.' },
              { title: 'Layer up', text: 'Cabins swing between warm and cold. A hoodie and socks beat the thin airline blanket.' },
            ],
          },
          {
            kind: 'checklist',
            items: [
              'Eye mask and earplugs or noise-cancelling headphones',
              'Neck pillow that actually fits you',
              'Refillable water bottle (fill it after security)',
              'Shows downloaded in case the screen or Wi-Fi fails',
              'Lip balm, moisturiser, toothbrush',
              'Compression socks if your doctor suggests them',
            ],
          },
        ],
      },
    ],
    tools: [L.jetlag, { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' }, { href: '/how-to/premium-economy-compared', icon: 'up', title: 'Premium economy compared', note: 'Is the upgrade worth it?' }],
  },
  // ---------------------------------------------------------------- Before you go
  {
    id: 'when-to-book-flights',
    group: 'before',
    title: 'When to book flights',
    blurb: 'How far ahead to book, which myths to ignore, and the free tools that do the watching for you.',
    cover: { file: 'Prague_Airport_Flight_Information_Display_(2018-06-03_14.48.52_Piqsels.com).jpg', path: '1/18', credit: 'Piqsels, CC0' },
    keywords: ['when to book', 'when should i book', 'best time to book', 'cheapest day to book', 'book on tuesday', 'how far in advance', 'cheap flights', 'flight prices', 'fares go up', 'incognito', 'cheapest time to fly', 'when are flights cheapest', '24 hour rule'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'calendar', label: 'Domestic', value: '1–3 months ahead' },
      { icon: 'globe', label: 'International', value: '2–6 months ahead' },
      { icon: 'x', label: 'Myth', value: 'Book on a Tuesday' },
      { icon: 'clock', label: 'US safety net', value: '24-hour free cancel' },
    ],
    sections: [
      {
        heading: 'Rough timing that works',
        blocks: [
          {
            kind: 'table',
            head: ['Trip', 'Start looking', 'Book by'],
            rows: [
              ['Domestic, normal dates', '3 months out', '3–6 weeks before'],
              ['International, normal dates', '6–8 months out', '2–3 months before'],
              ['School holidays, Christmas, Thanksgiving', 'As soon as schedules open', 'Early: prices mostly rise'],
              ['Big events (festivals, finals)', 'As soon as dates are known', 'Early'],
            ],
            note: 'These are habits, not laws. Fares move with demand, so a fare alert beats any rule of thumb.',
          },
        ],
      },
      {
        heading: 'What matters, and what doesn’t',
        blocks: [
          {
            kind: 'compare',
            good: {
              title: 'Moves the price',
              items: [
                'Which **day you fly**: midweek and Saturdays are often cheaper',
                'Flexible dates: a day either side can change a lot',
                'Nearby airports (both ends)',
                'Time of day: first and last flights are cheaper',
                'Fare type: basic fares drop the price but add rules',
              ],
            },
            poor: {
              title: 'Mostly myths',
              items: [
                'Booking on a Tuesday',
                'Searching in incognito mode',
                'Waiting for a last-minute bargain (rare on popular routes)',
                'Clearing cookies before you book',
              ],
            },
          },
          { kind: 'tip', title: 'The US 24-hour rule', text: 'For flights to, from or within the US booked at least 7 days ahead, airlines must let you cancel for a full refund within 24 hours (or hold the fare without paying). Book when you see a good price, then keep looking for a day.' },
        ],
      },
      {
        heading: 'Let the price come to you',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Set a fare alert', text: 'Pick the route and rough dates, and get a note when the price drops.' },
              { title: 'Watch deals from your home airport', text: 'If you’re flexible on where, deals find the trip for you.' },
              { title: 'Keep watching after you book', text: 'US airlines don’t charge change fees on main cabin fares, so if the price drops you can often rebook and keep the difference as credit.' },
            ],
          },
        ],
      },
    ],
    tools: [L.alerts, L.deals, L.search],
  },
  {
    id: 'multi-city-trips',
    group: 'before',
    title: 'Booking multi-city and open-jaw trips',
    blurb: 'Fly into one city and home from another without paying two one-way fares.',
    cover: { file: 'Athens_airport_waiting_area.jpg', path: '4/46', credit: 'George Kokkinidis, CC BY-SA' },
    keywords: ['multi city', 'multi-city', 'open jaw', 'open-jaw', 'fly into one city', 'fly home from another', 'two cities', 'one way tickets', 'one-way', 'stopover', 'round the world', 'rtw', 'multiple destinations'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'route', label: 'Open jaw', value: 'In to A, out of B' },
      { icon: 'wallet', label: 'Often costs', value: 'About a round trip' },
      { icon: 'search', label: 'Use', value: 'Multi-city search' },
      { icon: 'shield', label: 'One ticket', value: 'Protects connections' },
    ],
    sections: [
      {
        heading: 'Why it saves time and money',
        blocks: [
          { kind: 'p', text: 'A round trip makes you end where you started. On a trip through Italy that means trekking back from Rome to Milan for your flight home. An **open-jaw** ticket flies you into Milan and home from Rome on one booking, usually for about the price of a round trip.' },
          {
            kind: 'cards',
            items: [
              { icon: 'route', title: 'Open jaw', text: 'Into one city, home from another. The bit between you do by train, bus or a cheap short flight.' },
              { icon: 'plane', title: 'Multi-city', text: 'Three or more flights on one ticket: London → Rome → Athens → home.' },
              { icon: 'bed', title: 'Stopover', text: 'Some airlines let you stop a few days in their hub for little or nothing extra (Iceland, Portugal, Qatar, Turkey and others).' },
            ],
          },
        ],
      },
      {
        heading: 'How to book one',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Use the “multi-city” option', text: 'Most airline and search sites have it next to round trip and one way. Enter each flight in order.' },
              { title: 'Compare with two one-ways', text: 'Sometimes separate tickets on low-cost airlines are cheaper. Check both.' },
              { title: 'Stay with one alliance', text: 'One airline or alliance on one ticket keeps your bags checked through and protects you if a delay breaks a connection.' },
              { title: 'Mind the gaps', text: 'Separate tickets mean a missed flight is your problem. Leave long gaps, or buy cover that includes missed connections.' },
            ],
          },
          { kind: 'warn', title: 'Don’t skip legs', text: 'If you don’t fly one flight on a ticket, airlines usually cancel the rest of it. Never plan to skip a leg.' },
        ],
      },
    ],
    tools: [L.search, L.planner, { href: '/rewards/learn/stopovers', icon: 'bed', title: 'Free stopovers on points', note: 'Add a city to an award trip.' }],
  },
  {
    id: 'medication-abroad',
    group: 'before',
    title: 'Taking medication abroad',
    blurb: 'Prescriptions, banned medicines, time zones and what to carry on board.',
    cover: { file: 'Detail_facade_Engel_Apotheke_-_Vienna.jpg', path: '7/7d', credit: 'Alberto Fernandez Fernandez, CC BY' },
    keywords: ['medication', 'medicine', 'medicines', 'prescription', 'prescriptions', 'pills', 'insulin', 'adderall', 'codeine', 'sudafed', 'controlled drugs', 'bring medicine', 'pharmacy abroad', 'cbd', 'syringes', 'epipen'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Pack it', value: 'In your carry-on' },
      { icon: 'check', label: 'Keep', value: 'Original labelled boxes' },
      { icon: 'clip', label: 'Bring', value: 'Prescription or letter' },
      { icon: 'info', label: 'Check', value: 'The country’s rules' },
    ],
    sections: [
      {
        heading: 'Some normal medicines are banned elsewhere',
        blocks: [
          { kind: 'p', text: 'A pill that’s ordinary at home can be a controlled drug somewhere else. Travellers have been held at airports for medicine their doctor prescribed. Check before you fly, using the embassy or health ministry site of the country you’re visiting.' },
          {
            kind: 'table',
            head: ['Where', 'Watch out for', 'What to do'],
            rows: [
              ['**Japan**', 'Stimulant ADHD medicines (like Adderall) are banned; pseudoephedrine cold medicines (Sudafed) and some others are restricted', 'Check Japan’s ministry of health list; some need an import certificate before you travel'],
              ['**United Arab Emirates**', 'Codeine, strong painkillers, some sleeping pills and anxiety medicines', 'Bring a prescription; some need approval in advance'],
              ['**Singapore**', 'Controlled sleeping pills, strong painkillers, some ADHD medicines', 'Some need a permit applied for online before you arrive'],
              ['**Many countries**', 'CBD and cannabis products, even where legal at home', 'Leave them at home'],
            ],
            note: 'Examples only, checked December 2026. Rules change and lists are long: check your own medicines with the country’s official site or embassy.',
          },
        ],
      },
      {
        heading: 'Packing it',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Carry medicine in your **cabin bag**, never only in checked luggage.',
              'Keep it in the **original packaging** with the pharmacy label showing your name.',
              'Bring a copy of the prescription, or a doctor’s letter listing the generic names.',
              'Pack a few days extra in case of delays.',
              'Liquid medicines, insulin and baby formula are allowed through US security over 3.4 oz: tell the officer.',
              'Needles and syringes are fine with the medicine they’re for.',
            ],
          },
          { kind: 'tip', title: 'Time zones and doses', text: 'For time-sensitive medicines (insulin, the pill, seizure medicines), ask your pharmacist how to shift the schedule across time zones before you go.' },
        ],
      },
    ],
    tools: [L.insurance, { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids rules', note: 'What goes through security.' }, L.documents],
  },
  {
    id: 'driving-abroad',
    group: 'before',
    title: 'Driving abroad',
    blurb: 'International driving permits, renting a car, tolls and the road rules that catch visitors out.',
    cover: { file: 'Brenner-Autobahn_mit_der_Europabrücke_bei_Patsch.jpg', path: '3/33', credit: 'Ralf Pfeifer, CC BY-SA' },
    keywords: ['driving abroad', 'drive abroad', 'international driving permit', 'idp', 'driving permit', 'drive in europe', 'drive in japan', 'drive on the left', 'left side of the road', 'tolls', 'vignette', 'speed cameras', 'driving licence', "driver's license"],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'clip', label: 'Permit', value: 'Often needed' },
      { icon: 'wallet', label: 'From the US', value: 'AAA or AATA only' },
      { icon: 'route', label: 'Tolls', value: 'Vignettes, tags, booths' },
      { icon: 'car', label: 'Left side', value: 'UK, Japan, Australia…' },
    ],
    sections: [
      {
        heading: 'Do I need an International Driving Permit?',
        blocks: [
          { kind: 'p', text: 'An International Driving Permit (IDP) is a translation of your licence in a standard booklet. You carry it **with** your licence, never instead of it. Some countries require it by law even when the rental desk doesn’t ask; without it, a police stop or an insurance claim can go badly.' },
          {
            kind: 'table',
            head: ['Country', 'IDP with a US licence', 'Good to know'],
            rows: [
              ['**Japan**', 'Required', 'Must be the 1949-convention type the US issues; no IDP, no car'],
              ['**Italy, Spain, Greece, Austria**', 'Required by law', 'Rental desks often don’t check; police do'],
              ['**France, Germany, UK, Ireland**', 'Usually not needed for short visits', 'Some rental firms still ask'],
              ['**Mexico, Canada**', 'Not needed', 'Mexico needs Mexican liability insurance'],
            ],
            note: 'Checked December 2026. In the US, only AAA and the American Automobile Touring Alliance may issue IDPs; anyone else selling one online is a scam.',
          },
        ],
      },
      {
        heading: 'Rules that catch visitors',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'route', title: 'Tolls and vignettes', text: 'Austria, Switzerland, Czechia and others need a motorway sticker or e-vignette before you drive on the motorway. France and Italy use toll booths; some roads are camera-only.' },
              { icon: 'clock', title: 'Speed cameras', text: 'Fines follow you home through the rental company, plus their admin fee.' },
              { icon: 'pin', title: 'Restricted zones', text: 'Italian old towns (ZTL), and low-emission zones in many European cities, fine cars that drive in without a permit.' },
            ],
          },
          {
            kind: 'checklist',
            items: [
              'Drive on the left in the UK, Ireland, Japan, Australia, New Zealand, South Africa, Thailand and others.',
              'Book an automatic early in Europe: most rental cars are manual.',
              'No turning right on red in most of Europe.',
              'Headlights on in the daytime in some countries (Nordics, Baltics).',
              'Check what your rental includes: see [rental car companies compared](/how-to/rental-car-companies).',
            ],
          },
        ],
      },
    ],
    tools: [L.carRental, L.insurance, { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card rental car cover', note: 'When your card covers the car.' }],
  },
  {
    id: 'drone-rules',
    group: 'before',
    title: 'Travelling with a drone',
    blurb: 'Registering, packing the batteries, and the countries that don’t let drones in.',
    cover: { file: 'Drone_with_GoPro_digital_camera_mounted_underneath_-_22_April_2013.jpg', path: 'd/d2', credit: 'Don McCullough, CC BY' },
    keywords: ['drone', 'drones', 'dji', 'fly a drone', 'drone rules', 'drone laws', 'drone registration', 'drone batteries', 'aerial photos', 'dji mini'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Batteries', value: 'Cabin bag only' },
      { icon: 'clip', label: 'Register', value: 'Often, even small ones' },
      { icon: 'x', label: 'Never fly', value: 'Near airports, crowds' },
      { icon: 'globe', label: 'Check', value: 'Each country first' },
    ],
    sections: [
      {
        heading: 'Rules change at every border',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'The short version'],
            rows: [
              ['**United States**', 'Recreational flyers pass the free TRUST test; drones over 250 g must be registered with the FAA. Stay under 400 ft and away from airports.'],
              ['**EU countries**', 'Register as an operator in the country you fly in first if your drone has a camera (even under 250 g) or weighs 250 g+. One registration then covers the whole EU.'],
              ['**United Kingdom**', 'A Flyer ID for most drones with a camera, and an Operator ID for drones 100 g and up.'],
              ['**Some countries**', 'Ban or seize drones at customs without a permit; Morocco and Egypt are well-known examples. National parks often ban them too.'],
            ],
            note: 'Checked December 2026. Look up your destination’s aviation authority before you pack it.',
          },
        ],
      },
      {
        heading: 'Packing it',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Lithium batteries go in your **cabin bag**, never checked; tape the terminals or use battery bags.',
              'Batteries over 100 Wh need airline approval; most consumer drone batteries are under that.',
              'Carry proof of registration and insurance.',
              'Respect privacy: many countries have strict rules on filming people.',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and batteries', note: 'What must go in the cabin.' }, L.insurance],
  },
  {
    id: 'travel-glossary',
    group: 'before',
    title: 'Travel glossary',
    blurb: 'Fare classes, open jaws, positioning flights and other words airlines and hotels use.',
    cover: { file: 'Latin_dictionary.jpg', path: '6/6e', credit: 'Dr. Marcus Gossler, CC BY-SA' },
    keywords: ['what does', 'what is a', 'meaning of', 'glossary', 'jargon', 'fare class', 'fare bucket', 'positioning flight', 'hidden city', 'codeshare', 'interline', 'layover vs stopover', 'married segment', 'pnr', 'record locator', 'mct', 'minimum connection time', 'red eye'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'plane', label: 'Flights', value: '14 terms' },
      { icon: 'bed', label: 'Hotels', value: '6 terms' },
      { icon: 'wallet', label: 'Points', value: '5 terms' },
      { icon: 'info', label: 'Ask AI', value: 'For anything else' },
    ],
    sections: [
      {
        heading: 'Flights',
        blocks: [
          {
            kind: 'table',
            head: ['Term', 'What it means'],
            rows: [
              ['**Basic economy**', 'The cheapest fare: usually no seat choice, last to board, few or no changes'],
              ['**Fare class (fare bucket)**', 'The letter code behind a fare (Y, B, M…) that sets its price, rules and miles earned'],
              ['**Codeshare**', 'One flight sold under two airlines’ flight numbers; the one flying it runs the show'],
              ['**Interline**', 'Two airlines that accept each other’s tickets and check bags through'],
              ['**Layover**', 'A short stop between flights, usually under 24 hours (domestic under 4)'],
              ['**Stopover**', 'A stop of more than 24 hours on the way, priced as part of one ticket'],
              ['**Open jaw**', 'Into one city, home from another, on one ticket'],
              ['**Minimum connection time (MCT)**', 'The shortest connection an airline will sell at an airport'],
              ['**Positioning flight**', 'A separate flight to get to the airport where a cheap fare starts'],
              ['**Hidden-city ticketing**', 'Booking A→C via B and getting off at B; airlines ban it and may cancel the rest of your trip'],
              ['**Record locator (PNR)**', 'The 6-character booking code'],
              ['**Red-eye**', 'An overnight flight that lands in the morning'],
              ['**Wet lease**', 'One airline flying a route for another, with its own plane and crew'],
              ['**Equipment swap**', 'A plane change that can move or remove your seat'],
            ],
          },
        ],
      },
      {
        heading: 'Hotels',
        blocks: [
          {
            kind: 'table',
            head: ['Term', 'What it means'],
            rows: [
              ['**Resort fee (destination fee)**', 'A mandatory nightly charge on top of the room rate'],
              ['**Rack rate**', 'The full published price, before discounts'],
              ['**Best rate guarantee**', 'A chain’s promise to match a lower price you find elsewhere'],
              ['**Run of house**', 'You get whatever room type is free at check-in'],
              ['**Incidentals hold**', 'Money held on your card at check-in for extras'],
              ['**Elite status**', 'Loyalty tier that can bring upgrades, late check-out and breakfast'],
            ],
          },
        ],
      },
      {
        heading: 'Points and miles',
        blocks: [
          {
            kind: 'table',
            head: ['Term', 'What it means'],
            rows: [
              ['**Award**', 'A flight or stay booked with points'],
              ['**Saver award**', 'The cheapest award price; seats are limited'],
              ['**Transfer partner**', 'An airline or hotel program your card points can move to'],
              ['**Fuel surcharge (YQ)**', 'A carrier charge some programs add to awards'],
              ['**Cents per point**', 'How much value you got from each point'],
            ],
            note: 'More in our [points how-tos](/rewards/learn).',
          },
        ],
      },
    ],
    tools: [{ href: '/ask', icon: 'chat', title: 'Ask AI', note: 'Ask what any other term means.' }, { href: '/rewards/learn', icon: 'wallet', title: 'Points how-tos', note: 'The basics of points and miles.' }],
  },
  // ---------------------------------------------------------------- On the trip
  {
    id: 'hotel-tips',
    group: 'trip',
    title: 'Hotel tips worth knowing',
    blurb: 'Resort fees, booking direct, late check-out and asking for a better room.',
    cover: { file: 'Ahwahnee_Hotel_-_Lobby.jpeg', path: '4/40', credit: 'Myrna Litt, CC BY' },
    keywords: ['hotel tips', 'resort fee', 'resort fees', 'destination fee', 'late checkout', 'late check-out', 'early check in', 'early check-in', 'hotel upgrade', 'room upgrade', 'book direct', 'booking direct', 'hotel hacks', 'hotel deposit', 'incidentals'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'tag', label: 'US prices', value: 'Must include resort fees' },
      { icon: 'bed', label: 'Points and perks', value: 'Book direct' },
      { icon: 'clock', label: 'Late check-out', value: 'Ask the day before' },
      { icon: 'chat', label: 'Upgrade', value: 'Ask nicely, at check-in' },
    ],
    sections: [
      {
        heading: 'Fees you can see coming',
        blocks: [
          { kind: 'p', text: 'Since May 2025, a US federal rule (the FTC’s junk fees rule) makes hotels and booking sites show the **total price**, mandatory resort and destination fees included, up front. Taxes can still be shown separately. Outside the US, resort fees may still appear only at check-in, so read the fine print.' },
          {
            kind: 'table',
            head: ['Charge', 'What it is', 'Can you avoid it?'],
            rows: [
              ['Resort or destination fee', 'Pool, Wi-Fi, gym, “credits”', 'Rarely; some chains waive it on points stays'],
              ['Parking', 'Often per night, valet only in cities', 'Park nearby, or skip the car in town'],
              ['Incidentals hold', 'Money held on your card for extras', 'Comes back a few days after check-out'],
              ['Early check-in', 'Some hotels charge to arrive early', 'Ask; status members often get it free'],
            ],
          },
        ],
      },
      {
        heading: 'Small asks that pay off',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Join the free loyalty program', text: 'Members usually get free Wi-Fi, sometimes a better rate, and a better chance at late check-out.' },
              { title: 'Book direct when it’s close', text: 'You only earn hotel points and status perks on direct (or approved) bookings, and fixing a problem is easier.' },
              { title: 'Ask for late check-out the day before', text: 'The front desk knows by then how full tomorrow is.' },
              { title: 'Ask at check-in, kindly', text: '“Any chance of a higher floor or a quieter room?” costs nothing. Mention a birthday or anniversary if there is one.' },
              { title: 'Message the hotel before you arrive', text: 'Cots, connecting rooms, accessible rooms and late arrivals are easier sorted ahead.' },
            ],
          },
        ],
      },
    ],
    tools: [L.hotels, { href: '/how-to/hotel-booking-sites', icon: 'search', title: 'Hotel booking sites compared', note: 'Direct vs Booking, Expedia and others.' }, L.brands],
  },
  {
    id: 'food-and-water-safety',
    group: 'trip',
    title: 'Food and water safety abroad',
    blurb: 'Tap water, street food and what to do if your stomach doesn’t agree.',
    cover: { file: 'Street_food_vendor_in_Cambodia.jpg', path: 'f/fc', credit: 'Oliver Spalt, CC BY' },
    keywords: ['tap water', 'drink the water', 'safe to drink', 'street food', 'food poisoning', 'travellers diarrhea', "traveler's diarrhea", 'travelers diarrhea', 'delhi belly', 'upset stomach', 'ice cubes', 'salad abroad', 'water bottle filter'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'utensils', label: 'Street food', value: 'Busy, hot, cooked fresh' },
      { icon: 'info', label: 'Rule of thumb', value: 'Boil, cook, peel' },
      { icon: 'check', label: 'Pack', value: 'Rehydration salts' },
      { icon: 'clock', label: 'See a doctor', value: 'Fever, blood, 3+ days' },
    ],
    sections: [
      {
        heading: 'Water',
        blocks: [
          { kind: 'p', text: 'Tap water is fine in most of Western Europe, the US, Canada, Japan, Singapore, Australia and New Zealand. In much of Southeast Asia, South Asia, Africa and Latin America, drink sealed bottled, boiled or filtered water, and be careful with ice from unknown sources. The US CDC’s destination pages say country by country.' },
          { kind: 'tip', title: 'A filter bottle cuts plastic', text: 'A bottle with a proper filter (or a UV pen) makes tap water safe in most places and saves buying dozens of plastic bottles.' },
        ],
      },
      {
        heading: 'Street food without the regret',
        blocks: [
          {
            kind: 'compare',
            good: {
              title: 'Good signs',
              items: ['A queue of locals', 'Cooked in front of you, served hot', 'Fruit you peel yourself', 'Busy stalls with fast turnover'],
            },
            poor: {
              title: 'Think twice',
              items: ['Food sitting out lukewarm', 'Raw salads washed in tap water (where tap water isn’t safe)', 'Shellfish in the heat', 'Unpasteurised milk and juices'],
            },
          },
        ],
      },
      {
        heading: 'If it goes wrong',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Drink, drink, drink', text: 'Rehydration salts in safe water replace what you lose. Most bouts pass in a few days.' },
              { title: 'Eat plain food', text: 'Rice, bread, bananas, as soon as you feel able.' },
              { title: 'Know when to get help', text: 'A high fever, blood, signs of dehydration, or no improvement after three days: see a doctor. Your travel insurance helpline can find one.' },
            ],
          },
        ],
      },
    ],
    tools: [L.insurance, L.safety, L.cities],
  },
  {
    id: 'surf-trips',
    group: 'trip',
    title: 'Planning a surf trip',
    blurb: 'Where the waves are by month, getting your board there, and surf camps vs going it alone.',
    cover: { file: 'Surfer_at_the_Cayucos_Pier,_Cayucos,_CA.jpg', path: '0/03', credit: 'Mike Baird, CC BY' },
    keywords: ['surf trip', 'surf trips', 'surfing trip', 'where to surf', 'best surf', 'surf camp', 'surf season', 'surf in', 'surf holiday', 'surf spots', 'learn to surf', 'surfing'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'sun', label: 'Northern winter', value: 'Hawaii, Portugal, Morocco' },
      { icon: 'sunrise', label: 'Northern summer', value: 'Bali, Sri Lanka south…' },
      { icon: 'luggage', label: 'Board fees', value: 'Check the airline first' },
      { icon: 'shield', label: 'Insurance', value: 'Make sure surfing’s covered' },
    ],
    sections: [
      {
        heading: 'Where the waves are, by season',
        blocks: [
          {
            kind: 'table',
            head: ['Months', 'Good bets', 'Notes'],
            rows: [
              ['**Nov–Mar**', 'Hawaii (North Shore), Portugal (Ericeira, Peniche), Morocco (Taghazout), Canary Islands, Barbados, Sri Lanka (south coast)', 'Big northern-hemisphere swells; Hawaii’s north shore is for experts in winter'],
              ['**Apr–Oct**', 'Bali, Mentawais, Sri Lanka east coast (Arugam Bay), Fiji, South Africa, Peru', 'Southern-hemisphere swells and dry seasons'],
              ['**All year**', 'Southern California, Costa Rica, Nicaragua, Mexico (Pacific side)', 'Bigger south swells in summer, cleaner winters'],
              ['**Learners**', 'Waikiki, Biarritz, Byron Bay, Tamarindo, Canggu', 'Soft, rolling waves and lots of schools'],
            ],
            note: 'General patterns, not forecasts. Check a surf forecast a week out.',
          },
        ],
      },
      {
        heading: 'Getting your board there',
        blocks: [
          { kind: 'p', text: 'Board fees range from free (counted as a normal checked bag) to a big fee each way, and some airlines don’t take boards on small planes. Compare before you book: [surfboards, skis and golf clubs by airline](/how-to/sports-gear-by-airline).' },
          {
            kind: 'checklist',
            items: [
              'A padded board bag, fins out, nose and tail wrapped.',
              'Pack wetsuit and towels around the board as padding (watch the weight limit).',
              'Photograph the board before check-in in case of damage.',
              'Renting can be cheaper than flying a board for a short trip.',
            ],
          },
        ],
      },
      {
        heading: 'Surf camp or go it alone?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Surf camp suits', items: ['Beginners and improvers', 'Solo travellers wanting company', 'Places where spots are hard to reach'] },
            poor: { title: 'Go it alone if', items: ['You already surf well', 'You want to chase swells around a coast', 'You’re renting a car anyway'] },
          },
          { kind: 'warn', title: 'Check your insurance', text: 'Some policies leave out surfing, or only cover it at beginner level. Read the sports list before you buy.' },
        ],
      },
    ],
    tools: [L.sports, L.insurance, L.cities],
  },
  // ---------------------------------------------------------------- Travelling with…
  {
    id: 'accessible-travel',
    group: 'people',
    title: 'Accessible travel',
    blurb: 'Wheelchair help at airports, your rights on board, and finding rooms that really work.',
    cover: { file: 'Happisburgh_Beach_Access_ramp_19_March_2014_(2).JPG', path: '7/77', credit: 'cheeseladder, CC BY' },
    keywords: ['wheelchair', 'accessible', 'accessibility', 'disability', 'disabled', 'reduced mobility', 'mobility aid', 'mobility scooter', 'special assistance', 'airport assistance', 'accessible hotel', 'service animal', 'blind', 'deaf', 'hidden disabilities', 'sunflower lanyard'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'clock', label: 'Request help', value: '48+ hours ahead' },
      { icon: 'plane', label: 'Assistance', value: 'Free, by law (US/EU)' },
      { icon: 'luggage', label: 'Wheelchairs', value: 'Fly free' },
      { icon: 'bed', label: 'Hotels', value: 'Ask for photos' },
    ],
    sections: [
      {
        heading: 'At the airport and on board',
        blocks: [
          { kind: 'p', text: 'In the US (the Air Carrier Access Act) and the EU and UK, airlines and airports must provide free help getting through the airport and onto the plane, and carry wheelchairs and mobility aids free of charge. Asking at least 48 hours before you fly makes sure it’s ready.' },
          {
            kind: 'steps',
            items: [
              { title: 'Book the help when you book the flight', text: 'Add it in “manage booking” or call the airline. Say whether you can walk short distances, climb steps, or need help to your seat.' },
              { title: 'Tell them about your wheelchair', text: 'Size, weight and battery type (for powered chairs) so it can be loaded safely. Take off loose parts and carry them on.' },
              { title: 'Ask for the gate-side return', text: 'You can ask to get your own chair back at the aircraft door rather than at baggage claim.' },
              { title: 'Hidden disabilities', text: 'Many airports recognise the Sunflower lanyard for autism, anxiety, dementia and other unseen conditions.' },
            ],
          },
          { kind: 'tip', title: 'If something goes wrong', text: 'US airlines must have a Complaints Resolution Official (CRO) on duty. Ask for one at the airport; they can fix problems on the spot.' },
        ],
      },
      {
        heading: 'Rooms that really work',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Ask for photos of the bathroom: roll-in shower or tub, grab bars, toilet height.',
              'Check door widths, bed height and whether there’s a step at the entrance.',
              'Book the accessible room directly with the hotel so it’s guaranteed, not “requested”.',
              'Old European towns can be cobbled and hilly: check the route from the hotel to transport.',
            ],
          },
        ],
      },
    ],
    tools: [L.airports, L.insurance, L.hotels],
  },
  {
    id: 'pregnant-travel',
    group: 'people',
    title: 'Flying while pregnant',
    blurb: 'Airline cut-off weeks, doctor’s letters, insurance and staying comfortable.',
    cover: { file: 'Antalya_from_an_airplane_window_2022.jpg', path: 'b/bd', credit: 'Liilia Moroz, CC BY-SA' },
    keywords: ['pregnant', 'pregnancy', 'flying pregnant', 'fly while pregnant', 'weeks pregnant', 'babymoon', 'fit to fly letter', 'fit to fly', 'expecting'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'calendar', label: 'Usual cut-off', value: '36 weeks (32 for twins)' },
      { icon: 'clip', label: 'Letter needed', value: 'Often from 28 weeks' },
      { icon: 'shield', label: 'Insurance', value: 'Check pregnancy cover' },
      { icon: 'check', label: 'Easiest time', value: 'Second trimester' },
    ],
    sections: [
      {
        heading: 'Airline rules',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Last week you can fly', 'Paperwork'],
            rows: [
              ['[Delta](/airlines/DL)', 'No set limit', 'None routinely'],
              ['[United](/airlines/UA)', 'No set limit', 'A doctor’s note may be asked for in the last weeks'],
              ['[American](/airlines/AA)', 'Up to 7 days before the due date (domestic)', 'Medical form close to the due date'],
              ['[Southwest](/airlines/WN)', 'Advises against flying from 38 weeks', 'None routinely'],
              ['British Airways, Ryanair, Emirates, Cathay, Singapore', 'End of week 36 (week 32 with twins)', 'Fit-to-fly letter from about week 28'],
            ],
            note: 'Checked December 2026. Rules for your return flight count too: check the week you’ll be flying home.',
          },
        ],
      },
      {
        heading: 'Before you book',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Talk to your doctor or midwife first, especially with any complications.',
              'Check your travel insurance covers pregnancy and the baby if born early abroad.',
              'Check Zika advice for your destination (the CDC lists affected countries).',
              'Aisle seat for easy loo trips; move about and drink water on long flights.',
              'Wear the lap belt low, under the bump.',
            ],
          },
        ],
      },
    ],
    tools: [L.insurance, { href: '/how-to/babies-by-airline', icon: 'users', title: 'Flying with a baby by airline', note: 'For next time.' }, L.documents],
  },
  {
    id: 'solo-travel',
    group: 'people',
    title: 'Travelling solo',
    blurb: 'Meeting people, staying safe, saving on single rooms and enjoying your own company.',
    cover: { file: 'Peaceful_-_Flickr_-_Jaykhuang.jpg', path: 'f/fb', credit: 'Jay Huang, CC BY' },
    keywords: ['solo', 'solo travel', 'travel alone', 'travelling alone', 'traveling alone', 'by myself', 'on my own', 'single supplement', 'solo female', 'meet people', 'hostel'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'users', label: 'Meet people', value: 'Tours, classes, hostels' },
      { icon: 'share', label: 'Share plans', value: 'With someone at home' },
      { icon: 'wallet', label: 'Single rooms', value: 'Look for no supplement' },
      { icon: 'pin', label: 'Arrive', value: 'In daylight' },
    ],
    sections: [
      {
        heading: 'Why it’s worth it',
        blocks: [
          { kind: 'p', text: 'You choose every meal, every museum and every lie-in. Travelling alone also makes you easier to talk to, so locals and other travellers strike up conversations more often than with a group.' },
          {
            kind: 'cards',
            items: [
              { icon: 'users', title: 'Meet people', text: 'Free walking tours, cooking classes, day trips and hostel common rooms. Many hostels have private rooms too.' },
              { icon: 'utensils', title: 'Eating alone', text: 'Sit at the bar or counter: you get faster service and someone to chat to.' },
              { icon: 'wallet', title: 'Single supplements', text: 'Tours and cruises often charge solo travellers extra. Some run solo departures with no supplement.' },
            ],
          },
        ],
      },
      {
        heading: 'Staying safe',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Share your trip with someone at home and check in daily.',
              'Arrive in a new city in daylight, with the first night booked.',
              'Keep a card and some cash separate from your wallet.',
              'Trust your gut: leave a place that feels wrong.',
              'Pick stays with good reviews from other solo travellers.',
              'Know the scams first: see [scams and safety](/how-to/scams-and-safety).',
            ],
          },
        ],
      },
    ],
    tools: [{ href: '/trips', icon: 'share', title: 'Share your trip', note: 'Let family follow your plans.' }, L.safety, L.planner],
  },
  {
    id: 'health-entry-rules',
    group: 'before',
    title: 'Vaccines and health rules for entry',
    blurb: 'Which countries want a yellow fever certificate, where malaria tablets make sense, and when to see a travel clinic.',
    cover: { file: 'Yellow_fever_vaccine.jpg', path: '8/82', credit: 'Dvortygirl, CC BY-SA' },
    keywords: ['yellow fever', 'yellow card', 'vaccination certificate', 'vaccine', 'vaccines', 'vaccinations', 'jabs', 'shots for travel', 'travel clinic', 'malaria', 'malaria tablets', 'icvp', 'health entry', 'proof of vaccination', 'do i need vaccines'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'shield', label: 'Proof needed by', value: '21 countries' },
      { icon: 'clock', label: 'Get the jab', value: '10+ days before' },
      { icon: 'calendar', label: 'See a clinic', value: '4–8 weeks out' },
      { icon: 'check', label: 'Yellow card lasts', value: 'For life' },
    ],
    sections: [
      {
        heading: 'Yellow fever: the one vaccine borders check',
        blocks: [
          { kind: 'p', text: 'Most vaccines are advice. Yellow fever is the exception: some countries won’t let you in without proof, on the yellow **International Certificate of Vaccination or Prophylaxis** (ICVP). Airlines may check it at check-in too.' },
          {
            kind: 'table',
            head: ['Who has to show it', 'Countries'],
            rows: [
              ['**Every arriving traveller**, Africa', 'Angola, Benin, Burkina Faso, Burundi, Cameroon, Central African Republic, Republic of the Congo, Côte d’Ivoire, DR Congo, Gabon, Ghana, Guinea, Guinea-Bissau, Mali, Niger, Sierra Leone, South Sudan, Togo, Uganda'],
              ['**Every arriving traveller**, the Americas', 'Bolivia, French Guiana'],
              ['**Only if you arrive from a yellow fever country**', 'Many more, across Asia, Africa, the Caribbean and Latin America. A stop of over 12 hours in an airport in a risk country can count.'],
            ],
            note: 'CDC Yellow Book, table 4.21.4 (last reviewed September 2024), checked December 2026. Age limits vary (often 9 months or 1 year and up). Confirm with the embassy before you go.',
          },
          {
            kind: 'steps',
            items: [
              { title: 'Get it at least 10 days before you arrive', text: 'The certificate is only valid from 10 days after the jab. One dose now lasts for life under WHO rules.' },
              { title: 'Find an approved clinic', text: 'Only registered yellow fever centres can give it and stamp the card. In the US, the CDC keeps a list; many travel clinics are on it.' },
              { title: 'Carry the original', text: 'Keep the yellow card with your passport. A photo on your phone is a good backup but borders want the paper.' },
              { title: 'Can’t have it?', text: 'If a doctor says you shouldn’t (pregnancy, some allergies or illnesses), ask for a medical waiver letter on the certificate. Some countries accept it; some don’t.' },
            ],
          },
        ],
      },
      {
        heading: 'Malaria',
        blocks: [
          { kind: 'p', text: 'There’s no malaria entry rule, but it’s the illness that most often sends travellers home ill. Risk is high across much of sub-Saharan Africa and parts of South and Southeast Asia and South America, and often limited to rural areas. A travel clinic will say whether you need tablets for your exact route, which kind, and when to start them (some start a day or two before, one a week or more).' },
          { kind: 'tip', title: 'Bites are the real risk', text: 'Repellent with DEET or picaridin, long sleeves at dusk and a net or air-con at night matter as much as the tablets.' },
        ],
      },
      {
        heading: 'Before any big trip',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'See a travel clinic or your doctor 4–8 weeks before you go: some vaccines take more than one dose.',
              'Check you’re up to date on routine vaccines like measles and tetanus.',
              'Ask about hepatitis A, typhoid, rabies and Japanese encephalitis for long or rural trips in Asia, Africa and Latin America.',
              'Pack prescription medicine in its original box, with a copy of the prescription.',
              'Check your travel insurance covers medical care and evacuation where you’re going.',
            ],
          },
          { kind: 'note', title: 'We flag it on your trips', text: 'If a trip includes a country that wants a yellow fever certificate from everyone, your trip page and Trip check tell you, with an Add to To do button.' },
        ],
      },
    ],
    tools: [L.insurance, L.documents, L.entry],
  },
];

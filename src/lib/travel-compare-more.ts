import type { Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

/**
 * Second batch of comparisons (December 2026). 'compare' = airline-by-airline tables; 'services' = the things
 * around a trip (eSIMs, insurance, booking sites, rental cars, luggage, rail passes, lounge passes, getting
 * into town). Prices only where comparing them is the point, each with "Checked <month>", refreshed in the
 * weekly slot (project memory travel-howtos.md). Provider names are facts, not endorsements: no paid placement.
 */

const L = {
  insurance: { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'What a policy covers.' },
  phones: { href: '/how-to/phones-and-esims', icon: 'wifi', title: 'Phones and eSIMs', note: 'Staying connected without roaming bills.' },
  hotels: { href: '/hotels', icon: 'bed', title: 'Hotels', note: 'Stays travellers picked, with prices.' },
  hotelTips: { href: '/how-to/hotel-tips', icon: 'lightbulb', title: 'Hotel tips', note: 'Resort fees, late check-out, upgrades.' },
  driving: { href: '/how-to/driving-abroad', icon: 'car', title: 'Driving abroad', note: 'Permits, tolls and road rules.' },
  cardCover: { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Trip cover from your card', note: 'Including rental car cover.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Lounges at 25 airports.' },
  wallet: { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Which of your cards open lounges.' },
  basic: { href: '/how-to/basic-economy-compared', icon: 'tag', title: 'Basic economy compared', note: 'What the cheapest fares leave out.' },
  bags: { href: '/how-to/checked-bag-fees', icon: 'luggage', title: 'Bag fees by airline', note: 'Checked bag prices side by side.' },
  sizes: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'What fits on each airline.' },
  legroom: { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
  kids: { href: '/how-to/travelling-with-kids', icon: 'users', title: 'Travelling with kids', note: 'Documents, seats and sanity.' },
  airports: { href: '/airports', icon: 'plane', title: 'Airport guides', note: 'Terminals, lounges and getting into town.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  programs: { href: '/rewards/airlines', icon: 'globe', title: 'Program guides', note: 'Earning and spending, program by program.' },
  cities: { href: '/world', icon: 'pin', title: 'Cities', note: 'Where travellers go and what they do.' },
} satisfies Record<string, Tool>;

export const MORE_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Compare airlines
  {
    id: 'seat-and-change-fees',
    group: 'compare',
    title: 'Seat selection and change fees by airline',
    blurb: 'What it costs to pick a seat, change a flight or cancel, on each US airline’s cheapest and standard fares.',
    cover: { file: 'Airplane_seat_belt_1.jpg', path: 'b/bc', credit: 'Daniel Schwen, CC BY-SA' },
    keywords: ['seat selection', 'seat fee', 'seat fees', 'pick a seat', 'choose my seat', 'change fee', 'change fees', 'cancel fee', 'cancellation fee', 'change my flight', 'cancel my flight', 'flight credit', 'future flight credit', 'ecredit', 'sit together'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'check', label: 'Main cabin changes', value: 'No fee (big US airlines)' },
      { icon: 'x', label: 'Basic fares', value: 'Fee or no changes' },
      { icon: 'tag', label: 'Seat fees', value: 'Extra-legroom and basic' },
      { icon: 'users', label: 'Kids under 14', value: 'Seated free with a parent' },
    ],
    sections: [
      {
        heading: 'Changing or cancelling',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Standard economy', 'Cheapest fare'],
            rows: [
              ['[American](/airlines/AA)', 'No change fee; cancel for credit', 'No changes. Cancel for credit, minus $99–$199, only for AAdvantage members'],
              ['[Delta](/airlines/DL)', 'No change fee; cancel for credit', 'Main Basic (bought since Nov 2025): change or cancel for $99 (US, Canada, Mexico, Caribbean) or $199'],
              ['[United](/airlines/UA)', 'No change fee; cancel for credit', 'No changes. Cancel for credit minus $99 round trip in the US ($199 abroad)'],
              ['[Alaska](/airlines/AS)', 'No change fee; cancel for credit', 'Saver: no changes; cancel 14+ days out for 50% credit'],
              ['[JetBlue](/airlines/B6)', 'No change fee on Blue and up', 'Base (booked since July 30, 2026): change or cancel for $150'],
              ['[Southwest](/airlines/WN)', 'Choice fares: free changes', 'Basic: upgrade the fare to change; cancel by 10 minutes before for credit that lasts 6 months'],
            ],
            note: 'Checked December 2026. You still pay any fare difference when you change. Credits usually expire after 12 months.',
          },
          { kind: 'tip', title: 'The 24-hour rule', text: 'On US flights booked 7+ days ahead you can cancel for a full refund within 24 hours of booking, on any fare.' },
        ],
      },
      {
        heading: 'Picking a seat',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Standard seat on a normal fare', 'On the cheapest fare'],
            rows: [
              ['[American](/airlines/AA)', 'Free; Main Cabin Extra and “preferred” seats cost extra', 'Pay to choose, or get one at check-in'],
              ['[Delta](/airlines/DL)', 'Free; Comfort and preferred seats cost extra', 'Pay to choose on most routes, or get one at check-in'],
              ['[United](/airlines/UA)', 'Free; Economy Plus and preferred seats cost extra', 'Pay to choose, or get one at check-in'],
              ['[Southwest](/airlines/WN)', 'Assigned seats since January 2026; extra-legroom costs more', 'Seat given at check-in, pay to choose'],
              ['Low-cost airlines', 'Every chosen seat costs extra', 'Random seat for free'],
            ],
            note: 'Seat prices change with route and demand, from a few dollars to over $100 for extra legroom.',
          },
          { kind: 'note', title: 'Families sit together', text: 'American, Alaska, Frontier, JetBlue and United promise to seat children 13 and under next to an adult at no extra cost, even on basic fares, when booked on the same reservation.' },
        ],
      },
    ],
    tools: [L.basic, L.legroom, L.bags],
  },
  {
    id: 'pets-by-airline',
    group: 'compare',
    title: 'Flying with pets by airline',
    blurb: 'In-cabin pet fees, carrier sizes and where your dog or cat can fly, on each US airline.',
    cover: { file: 'Air_Travel_With_A_Cat.jpg', path: '6/66', credit: 'Anthony Baratier, CC BY-SA' },
    keywords: ['pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'fly with my dog', 'fly with my cat', 'pet fee', 'pet carrier', 'pet in cabin', 'puppy', 'kitten', 'pet travel', 'animal on plane', 'emotional support animal', 'service dog'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wallet', label: 'Usual fee', value: '$95–$150 each way' },
      { icon: 'luggage', label: 'Counts as', value: 'Your carry-on, often' },
      { icon: 'x', label: 'Emotional support', value: 'No longer free' },
      { icon: 'globe', label: 'Abroad', value: 'Paperwork months ahead' },
    ],
    sections: [
      {
        heading: 'In-cabin pet fees',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Fee each way', 'Soft carrier (in)', 'Good to know'],
            rows: [
              ['[Alaska](/airlines/AS)', '$100', '17 × 11 × 9.5', 'Also takes pets in the hold'],
              ['[American](/airlines/AA)', '$150', '18 × 11 × 11', 'Some international routes only'],
              ['[Delta](/airlines/DL)', '$150 US, $200 international', '18 × 11 × 11', 'Not to some places, including Hawaii'],
              ['[United](/airlines/UA)', '$150', '18 × 11 × 11', 'Not to Hawaii, the UK or Ireland'],
              ['[Southwest](/airlines/WN)', '$125', '18.5 × 13.5 × 9.5', 'US only; replaces a bag'],
              ['[JetBlue](/airlines/B6)', '$150', '17 × 12.5 × 8.5', 'Not on most international flights'],
              ['[Hawaiian](/airlines/HA)', '$35 between islands, $100 to the mainland', '17 × 11 × 9.5', ''],
              ['[Frontier](/airlines/F9)', '$99', '18 × 14 × 8', 'Domestic only'],
            ],
            note: 'Checked December 2026. Most airlines cap how many pets ride in each cabin: book the pet when you book your seat.',
          },
        ],
      },
      {
        heading: 'Before you fly',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'The pet must stay in its carrier under the seat in front for the whole flight.',
              'Emotional support animals are treated as pets by US airlines (since 2021). Trained service dogs fly free with the DOT form.',
              'Many airlines don’t take snub-nosed breeds in the hold.',
              'Abroad: microchip, rabies jab and health certificate, often months in advance. The UK, Australia, New Zealand and Hawaii are strictest.',
              'Book a direct flight if you can, and avoid hot summer days for pets in the hold.',
            ],
          },
        ],
      },
    ],
    tools: [L.bags, L.sizes, L.airports],
  },
  {
    id: 'babies-by-airline',
    group: 'compare',
    title: 'Flying with a baby by airline',
    blurb: 'Lap infant fees, bassinets, strollers and car seats, airline by airline.',
    cover: { file: 'Stroller&baby,japan.JPG', path: '2/22', credit: 'katorisi, CC BY' },
    keywords: ['baby', 'babies', 'infant', 'lap infant', 'lap child', 'bassinet', 'stroller', 'pushchair', 'car seat', 'flying with a baby', 'baby on plane', 'toddler', 'under 2', 'formula', 'breast milk'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'users', label: 'Lap infant (US)', value: 'Free, under 2' },
      { icon: 'globe', label: 'Lap infant abroad', value: '~10% of fare + taxes' },
      { icon: 'bed', label: 'Bassinet', value: 'Ask early, long-haul' },
      { icon: 'luggage', label: 'Stroller and car seat', value: 'Free to check' },
    ],
    sections: [
      {
        heading: 'Seat or lap?',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'users', title: 'Lap infant', tag: 'Under 2', text: 'Free on US domestic flights. On international trips airlines charge about 10% of the adult fare plus taxes. One lap infant per adult.' },
              { icon: 'check', title: 'Own seat', tag: 'Safest', text: 'Pay for a seat and bring an FAA-approved car seat. Many airlines sell infant seats at a discount on international flights.' },
            ],
          },
          {
            kind: 'table',
            head: ['Airline', 'Bassinets', 'Free to check'],
            rows: [
              ['[American](/airlines/AA)', 'Long-haul widebodies, request ahead', 'Stroller and car seat'],
              ['[Delta](/airlines/DL)', 'Long-haul widebodies, request ahead', 'Stroller and car seat'],
              ['[United](/airlines/UA)', 'Long-haul widebodies, request ahead', 'Stroller and car seat'],
              ['[Alaska](/airlines/AS)', 'None', 'Stroller and car seat'],
              ['[Southwest](/airlines/WN)', 'None', 'Stroller and car seat'],
              ['British Airways, Emirates, Qatar, Singapore', 'Most long-haul flights, request ahead', 'Stroller and car seat'],
            ],
            note: 'Checked December 2026. Bassinets have weight and size limits (often around 10–11 kg) and are first come, first served.',
          },
        ],
      },
      {
        heading: 'Making it easier',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Baby formula, breast milk and baby food are allowed through security in reasonable amounts: tell the officer.',
              'Feed on take-off and landing to help little ears.',
              'Gate-check the stroller and get it back at the aircraft door.',
              'Bring a birth certificate for a lap infant; airlines can ask for proof of age.',
              'Babies need their own passport to fly abroad.',
            ],
          },
        ],
      },
    ],
    tools: [L.kids, { href: '/how-to/seat-and-change-fees', icon: 'users', title: 'Family seating rules', note: 'Which airlines seat kids with you free.' }, { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on and liquids', note: 'Milk and formula through security.' }],
  },
  {
    id: 'premium-economy-compared',
    group: 'compare',
    title: 'Premium economy compared',
    blurb: 'What you get for the step up from economy, and how it differs from extra-legroom seats.',
    cover: { file: 'Lucky_Air.A320-200.aircraft_cabin.2013.jpg', path: '9/95', credit: 'FRED, CC BY-SA' },
    keywords: ['premium economy', 'premium select', 'premium plus', 'comfort plus', 'comfort+', 'economy plus', 'extra legroom', 'main cabin extra', 'is premium economy worth it', 'upgrade from economy'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'expand', label: 'Seat', value: 'Wider, more recline' },
      { icon: 'utensils', label: 'Food', value: 'Better meals, amenity kit' },
      { icon: 'luggage', label: 'Bags', value: 'Often 2 free checked' },
      { icon: 'clock', label: 'Worth it', value: 'On 8+ hour flights' },
    ],
    sections: [
      {
        heading: 'Two very different products',
        blocks: [
          {
            kind: 'compare',
            good: {
              title: 'True premium economy',
              items: ['A separate cabin with wider seats (about 2 inches more)', 'More legroom and recline, leg rests', 'Better meals, noise-cancelling headphones, amenity kit', 'Earlier boarding and often extra bags', 'Mostly on long-haul widebody jets'],
            },
            poor: {
              title: 'Extra-legroom economy',
              items: ['The same economy seat, a few more inches of legroom', 'Same food (sometimes free drinks)', 'Sold as Comfort, Economy Plus, Main Cabin Extra', 'Common on short flights too', 'Much cheaper add-on'],
            },
          },
        ],
      },
      {
        heading: 'US airlines side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Airline', 'Premium economy', 'Extra-legroom economy'],
            rows: [
              ['[American](/airlines/AA)', 'Premium Economy (787, 777, A321XLR)', 'Main Cabin Extra'],
              ['[Delta](/airlines/DL)', 'Premium Select (long-haul and some domestic)', 'Comfort'],
              ['[United](/airlines/UA)', 'Premium Plus (long-haul and some domestic)', 'Economy Plus'],
              ['[Alaska](/airlines/AS) and [Hawaiian](/airlines/HA)', 'On Hawaiian’s A330s and 787s', 'Premium Class'],
              ['International examples', 'British Airways, Air France, Lufthansa, Singapore, Qantas, ANA, Emirates', ''],
            ],
            note: 'Checked December 2026. Seats vary by plane: check the seat map for your flight.',
          },
          { kind: 'tip', title: 'Often the best upgrade on points', text: 'Premium economy awards and cash upgrades can cost far less than business class while fixing the worst of a long flight.' },
        ],
      },
    ],
    tools: [L.legroom, { href: '/how-to/long-haul-flights', icon: 'moon', title: 'Surviving a long-haul flight', note: 'Seats, sleep and food.' }, { href: '/rewards/sweet-spots', icon: 'lightbulb', title: 'Sweet spots', note: 'Upgrades that cost fewer points.' }],
  },
  {
    id: 'airline-status-compared',
    group: 'compare',
    title: 'Airline elite status compared',
    blurb: 'What each status level actually gets you on the big US airlines, from free bags to lounges.',
    cover: { file: 'Mobile_boarding_pass_KLM.JPG', path: '5/5f', credit: 'Mtcv, CC BY-SA' },
    keywords: ['elite status', 'airline status', 'medallion', 'premier silver', 'premier gold', 'premier 1k', 'aadvantage gold', 'executive platinum', 'mvp', 'a-list', 'status perks', 'upgrades', 'is status worth it', 'diamond medallion', 'oneworld emerald', 'star alliance gold'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'Lowest tier', value: 'Free bag, better seats' },
      { icon: 'up', label: 'Upgrades', value: 'Grow with each tier' },
      { icon: 'plane', label: 'Lounges abroad', value: 'Alliance mid-tier+' },
      { icon: 'wallet', label: 'Earned by', value: 'Spend, not miles flown' },
    ],
    sections: [
      {
        heading: 'What you get, tier by tier',
        blocks: [
          {
            kind: 'table',
            head: ['', 'Entry tier', 'Middle tiers', 'Top tier'],
            rows: [
              ['**Names**', 'AAdvantage Gold, Silver Medallion, Premier Silver, MVP', 'Platinum, Gold/Platinum Medallion, Premier Gold/Platinum, MVP Gold', 'Executive Platinum, Diamond, Premier 1K, MVP Gold 75K/100K'],
              ['**Bags**', 'Usually 1 free', '2–3 free', '3 free'],
              ['**Seats**', 'Free preferred seats', 'Free extra-legroom seats', 'Best seats free'],
              ['**Domestic upgrades**', 'Last in line', 'Better odds', 'Near the top of the list'],
              ['**Alliance level**', 'Ruby / Silver', 'Sapphire / Gold', 'Emerald / Gold'],
              ['**Lounges**', 'No', 'International lounges on long-haul trips (mid-tier+)', 'Same, plus more'],
            ],
            note: 'Checked December 2026. Exact earning thresholds change yearly; see each program guide.',
          },
        ],
      },
      {
        heading: 'Is chasing it worth it?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Worth it if', items: ['You fly one airline from your home airport anyway', 'Free bags and seats save you money every trip', 'A co-brand card already gets you most of the way'] },
            poor: { title: 'Skip it if', items: ['You fly a few times a year', 'You’d pay more just to stay loyal', 'A card with free bags and lounges does the job'] },
          },
          { kind: 'tip', title: 'Status match', text: 'Many airlines will match status from a rival for a trial period. See [status matches](/rewards/learn/status-match).' },
        ],
      },
    ],
    tools: [L.status, L.programs, L.wallet],
  },
  // ---------------------------------------------------------------- Compare services
  {
    id: 'esim-providers',
    group: 'services',
    title: 'Travel eSIMs compared',
    blurb: 'Airalo, Holafly, Saily, Nomad and your own carrier’s day pass: which fits which trip.',
    cover: { file: 'Young_people_texting_on_smartphones_using_thumbs.JPG', path: 'd/d0', credit: 'Tomwsulcer, CC0' },
    keywords: ['esim', 'e-sim', 'esims', 'airalo', 'holafly', 'saily', 'nomad esim', 'ubigi', 'travel sim', 'data abroad', 'international data', 'data day pass', 'travelpass', 'roaming', 'best esim', 'unlimited data abroad'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wifi', label: 'Light use', value: 'Pay-per-GB eSIM' },
      { icon: 'trending', label: 'Heavy use', value: 'Unlimited-day plans' },
      { icon: 'clock', label: 'Short trip', value: 'Carrier day pass' },
      { icon: 'check', label: 'First check', value: 'Phone is unlocked' },
    ],
    sections: [
      {
        heading: 'The main options',
        blocks: [
          {
            kind: 'table',
            head: ['Option', 'How it charges', 'Best for', 'Watch for'],
            rows: [
              ['**Airalo**', 'Data packs by GB, country, regional or global', 'Light users, many countries', 'Packs run out; top up in the app'],
              ['**Holafly**', 'Unlimited data by the day', 'Heavy users, streaming, hotspots on some plans', 'Costs more for long trips; tethering limits'],
              ['**Saily**', 'Data packs by GB', 'Security extras (ad and tracker blocking)', 'Fewer regional bundles'],
              ['**Nomad**', 'Data packs, some unlimited', 'Regional plans (Europe, Asia)', 'Check network speeds by country'],
              ['**Your carrier’s day pass**', 'A daily fee, around $10–15 on the big US carriers', 'Short trips, keeping your number with no setup', 'Adds up fast on long trips'],
              ['**Local SIM**', 'Bought on arrival', 'Long stays, cheapest data', 'Passport registration, a shop visit'],
            ],
            note: 'Checked December 2026. Prices change often; compare the plan for your country and length of stay.',
          },
        ],
      },
      {
        heading: 'Setting one up',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Check your phone', text: 'It must support eSIM and be unlocked by your carrier. iPhone XS and later, and most recent Pixels and Galaxies, do.' },
              { title: 'Install before you leave', text: 'Add it at home on Wi-Fi, but set it to start on arrival so you don’t burn days.' },
              { title: 'Keep your home line for texts', text: 'Leave your normal SIM on for calls and codes, with data roaming off.' },
              { title: 'Turn on data roaming for the eSIM', text: 'The travel eSIM uses partner networks, so roaming must be on for that line only.' },
            ],
          },
        ],
      },
    ],
    tools: [L.phones, { href: '/how-to/money-abroad', icon: 'banknote', title: 'Money abroad', note: 'Cards, cash and fees.' }, L.cities],
  },
  {
    id: 'travel-insurance-providers',
    group: 'services',
    title: 'Travel insurance providers compared',
    blurb: 'Big trip policies, medical-only plans, nomad subscriptions and comparison sites, side by side.',
    cover: { file: 'Russell_square_ambulances.jpg', path: 'b/b3', credit: 'Francis Tyers, CC BY-SA' },
    keywords: ['allianz', 'travel guard', 'travelex', 'world nomads', 'safetywing', 'geoblue', 'img', 'squaremouth', 'insuremytrip', 'medjet', 'genki', 'which travel insurance', 'best travel insurance', 'travel insurance company', 'compare travel insurance', 'nomad insurance'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'search', label: 'Easiest start', value: 'A comparison site' },
      { icon: 'shield', label: 'Medical only', value: 'Cheaper, no cancellation' },
      { icon: 'refresh', label: 'Long trips', value: 'Monthly subscriptions' },
      { icon: 'plane', label: 'Remote places', value: 'Add evacuation cover' },
    ],
    sections: [
      {
        heading: 'Kinds of cover, and who sells them',
        blocks: [
          {
            kind: 'table',
            head: ['Type', 'Examples', 'Good for', 'Not for'],
            rows: [
              ['**Comprehensive trip policy**', 'Allianz, Travel Guard (AIG), Travelex, Generali', 'Expensive prepaid trips: cancellation plus medical', 'Cheap refundable trips'],
              ['**Medical-only**', 'GeoBlue, IMG', 'Health cover abroad when cancellation doesn’t matter', 'Covering prepaid costs'],
              ['**Adventure-friendly**', 'World Nomads', 'Sports and activities other policies leave out', 'The lowest price'],
              ['**Monthly subscription**', 'SafetyWing, Genki', 'Long trips and remote workers', 'Short holidays with big prepaid costs'],
              ['**Evacuation membership**', 'Medjet, Global Rescue', 'Getting you home to your own hospital', 'Paying hospital bills'],
              ['**Comparison sites**', 'Squaremouth, InsureMyTrip', 'Seeing many policies at once, filtering by cover', ''],
            ],
            note: 'Checked December 2026. We don’t take payment for listings here. Read the policy wording: two “comprehensive” plans can cover very different things.',
          },
        ],
      },
      {
        heading: 'Comparing like for like',
        blocks: [
          {
            kind: 'checklist',
            items: [
              'Medical limit (look for $100,000+ abroad, more in the US) and evacuation (often $250,000+).',
              'Whether medical is **primary** (pays first) or secondary (after your own plan).',
              'Pre-existing condition waiver, and how soon after booking you must buy.',
              'Sports and activities you’ll do (surfing, skiing, diving).',
              'Cancel for any reason add-on, if you want it.',
              'Claims reviews, not just the price.',
            ],
          },
        ],
      },
    ],
    tools: [L.insurance, L.cardCover, { href: '/how-to/medication-abroad', icon: 'clip', title: 'Medication abroad', note: 'What to bring and declare.' }],
  },
  {
    id: 'hotel-booking-sites',
    group: 'services',
    title: 'Hotel booking sites compared',
    blurb: 'Booking direct vs Booking.com, Expedia, Hotels.com and Agoda: price, perks and what happens when it goes wrong.',
    cover: { file: 'Digital_nomad_telecommuting_work_on_laptop_computer.jpg', path: 'f/f3', credit: 'perzon seo, CC BY' },
    keywords: ['booking.com', 'expedia', 'hotels.com', 'agoda', 'vrbo', 'one key', 'genius', 'book direct', 'booking direct', 'where to book hotels', 'best site to book hotels', 'cheapest hotel site', 'hotel booking site', 'ota'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'bed', label: 'Points and status', value: 'Book direct' },
      { icon: 'search', label: 'Widest choice', value: 'Booking.com' },
      { icon: 'gift', label: 'Rewards', value: 'Expedia One Key' },
      { icon: 'globe', label: 'Asia', value: 'Agoda often cheapest' },
    ],
    sections: [
      {
        heading: 'Side by side',
        blocks: [
          {
            kind: 'table',
            head: ['Where', 'Rewards', 'Strengths', 'Watch for'],
            rows: [
              ['**Hotel’s own site**', 'Hotel points, elite perks, member rates', 'Easiest changes and complaints; best-rate guarantees', 'Comparing means opening many sites'],
              ['**Booking.com**', 'Genius discounts and perks', 'Huge choice, lots of free cancellation, apartments', 'Hotel points and status usually don’t count'],
              ['**Expedia, Hotels.com, Vrbo**', 'One Key, shared across all three', 'Hotel plus flight bundles can be cheap', 'Changes go through them, not the hotel'],
              ['**Agoda**', 'AgodaCash and points', 'Often lowest prices in Asia', 'Read whether taxes are included'],
              ['**Card travel portals**', 'Card points, sometimes hotel perks (luxury collections)', 'Extra points on paid stays', 'Not always the lowest rate'],
            ],
            note: 'Checked December 2026. Prices on all of them include mandatory fees in the US since May 2025.',
          },
        ],
      },
      {
        heading: 'A simple way to choose',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Search widely', text: 'Use a booking site or our hotel search to see prices across sites.' },
              { title: 'Check the hotel’s own price as a member', text: 'If it’s the same or close, book direct for points, perks and easier fixes.' },
              { title: 'Use a site for independent places', text: 'Small hotels and apartments without loyalty programs are where booking sites shine.' },
              { title: 'Prefer free cancellation', text: 'Then keep an eye out: if the price drops, rebook.' },
            ],
          },
        ],
      },
    ],
    tools: [L.hotels, L.hotelTips, { href: '/hotel-brands', icon: 'bed', title: 'Hotel groups', note: 'Which brands belong to which program.' }],
  },
  {
    id: 'rental-car-companies',
    group: 'services',
    title: 'Rental car companies compared',
    blurb: 'Who owns which brand, the hidden fees, and how to skip the counter.',
    cover: { file: 'House_parking_and_car_rental,_Prague_Airport.jpg', path: '0/08', credit: 'Pavel Hrdlička, CC BY-SA' },
    keywords: ['rental car', 'rent a car', 'car rental', 'car hire', 'hertz', 'avis', 'enterprise', 'national', 'alamo', 'budget', 'sixt', 'europcar', 'thrifty', 'dollar', 'young driver fee', 'under 25', 'one way rental', 'cdw', 'collision damage waiver', 'toll pass'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'car', label: 'Big groups', value: 'Enterprise, Hertz, Avis' },
      { icon: 'tag', label: 'Under 25', value: 'Daily young driver fee' },
      { icon: 'route', label: 'Tolls', value: 'Daily device fees add up' },
      { icon: 'clock', label: 'Skip the line', value: 'Join the free program' },
    ],
    sections: [
      {
        heading: 'Who owns what',
        blocks: [
          {
            kind: 'table',
            head: ['Group', 'Brands', 'Free program perk'],
            rows: [
              ['**Enterprise Holdings**', 'Enterprise, National, Alamo', 'National Emerald Club: pick any car in the aisle at many US airports'],
              ['**Hertz**', 'Hertz, Dollar, Thrifty', 'Gold Plus Rewards: go straight to the car'],
              ['**Avis Budget**', 'Avis, Budget, Payless, Zipcar', 'Avis Preferred: skip the counter'],
              ['**Sixt**', 'Sixt', 'Strong in Europe, often newer cars'],
              ['**Europcar**', 'Europcar, Keddy', 'Common across Europe'],
            ],
          },
        ],
      },
      {
        heading: 'Fees to look for',
        blocks: [
          {
            kind: 'table',
            head: ['Fee', 'What to know'],
            rows: [
              ['**Young driver**', 'Drivers under 25 pay a daily fee; some companies don’t rent under 21'],
              ['**Extra driver**', 'Often free for a spouse or partner in the US; charged daily elsewhere'],
              ['**One-way**', 'Drop-off in another city can cost a lot; across borders even more'],
              ['**Toll devices**', 'A daily fee for every rental day, plus tolls. Pay tolls online yourself where you can'],
              ['**Fuel**', 'Bring it back full. Prepaid fuel only pays off if you return it empty'],
              ['**Collision damage waiver**', 'Often covered by your credit card: check before you pay at the desk'],
              ['**Airport fees**', 'Airport pick-ups add taxes; an off-airport branch can be cheaper'],
            ],
            note: 'Checked December 2026.',
          },
          { kind: 'tip', title: 'Photograph the car', text: 'Take a quick video round the car, the fuel gauge and the mileage before you drive off, and again when you return it.' },
        ],
      },
    ],
    tools: [L.driving, L.cardCover, { href: '/trips', icon: 'car', title: 'Need a car? on your trip', note: 'Rental links on trips with a drive.' }],
  },
  {
    id: 'lounge-day-passes',
    group: 'services',
    title: 'Airport lounge passes compared',
    blurb: 'Day passes, Priority Pass tiers and pay-at-the-door lounges, for when you don’t have a fancy card.',
    cover: { file: 'Inside_an_American_Airlines_Admirals_Club.jpg', path: 'e/e8', credit: 'MasonJ0890, CC BY' },
    keywords: ['lounge pass', 'lounge day pass', 'day pass', 'priority pass', 'admirals club', 'united club', 'sky club', 'alaska lounge', 'plaza premium', 'pay for lounge', 'lounge access', 'get into a lounge', 'buy lounge access'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'wallet', label: 'Airline day pass', value: '$59–$79' },
      { icon: 'x', label: 'Delta Sky Club', value: 'No day passes' },
      { icon: 'tag', label: 'Pay at door', value: 'Plaza Premium $40–65' },
      { icon: 'refresh', label: 'Priority Pass', value: 'From $99 a year' },
    ],
    sections: [
      {
        heading: 'Buying your way in',
        blocks: [
          {
            kind: 'table',
            head: ['Lounge or program', 'Price', 'Good to know'],
            rows: [
              ['American **Admirals Club**', '$79 a visit', 'Must be flying American or a oneworld partner that day'],
              ['United **United Club**', 'One-time passes at some clubs', 'Not sold at every club; check the app'],
              ['**Alaska Lounge**', '$65 a visit', 'Alaska or partner flight needed'],
              ['Delta **Sky Club**', 'Not sold', 'Card, status or premium ticket only'],
              ['**Plaza Premium** and other independents', 'About $40–65 for 2–3 hours', 'Anyone can pay at the door'],
              ['**Priority Pass** Standard', '$99 a year + $35 a visit ($38 from 6 Jan 2027)', 'Good for 2–3 visits a year'],
              ['**Priority Pass** Standard Plus', '$329 a year, 10 visits ($349 + 1 guest visit from 6 Jan 2027)', ''],
              ['**Priority Pass** Prestige', '$469 a year, unlimited ($499 for 20 visits + 1 guest from 6 Jan 2027)', 'Many travel cards include it. [What’s changing](/news/priority-pass-2027-changes)'],
            ],
            note: 'Checked December 2026. Busy lounges can turn day-pass holders away at peak times.',
          },
          { kind: 'tip', title: 'Check your wallet first', text: 'Many travel cards include Priority Pass, airline club visits or bank lounges. Add your cards to the Wallet and each lounge page shows whether you get in.' },
        ],
      },
    ],
    tools: [L.lounges, L.wallet, { href: '/rewards/cards', icon: 'wallet', title: 'Travel cards', note: 'Cards that include lounges.' }],
  },
  {
    id: 'carry-on-luggage-compared',
    group: 'services',
    title: 'Carry-on luggage compared',
    blurb: 'Hard vs soft, sizes that fit every airline, and what warranties really cover.',
    cover: { file: 'All_our_luggage.jpg', path: 'e/e4', credit: 'Kathryn Greenhill, CC BY-SA' },
    keywords: ['luggage', 'suitcase', 'best carry on', 'best carry-on', 'carry on bag', 'hard shell', 'hardside', 'softside', 'away luggage', 'monos', 'samsonite', 'travelpro', 'briggs and riley', 'luggage warranty', 'which suitcase'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'luggage', label: 'US size', value: '22 × 14 × 9 in' },
      { icon: 'globe', label: 'Europe and Asia', value: 'Also check the weight' },
      { icon: 'shield', label: 'Warranty', value: 'Read the airline damage part' },
      { icon: 'check', label: 'Wheels', value: 'Spinner vs two-wheel' },
    ],
    sections: [
      {
        heading: 'Hard or soft?',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Hard shell suits', items: ['Fragile things inside', 'Rain and snow', 'A clean look that wipes down', 'Spinner wheels on smooth floors'] },
            poor: { title: 'Soft side suits', items: ['Squeezing into a sizer', 'Outside pockets for a laptop and liquids', 'Cobbles (two big wheels roll better)', 'Lighter weight on strict airlines'] },
          },
        ],
      },
      {
        heading: 'What to compare',
        blocks: [
          {
            kind: 'table',
            head: ['Thing', 'Why it matters'],
            rows: [
              ['**Outside size, wheels included**', '22 × 14 × 9 in fits nearly every US airline; Europe often 55 × 40 × 20 cm'],
              ['**Empty weight**', 'Many airlines abroad cap carry-ons at 7–10 kg in total'],
              ['**Warranty**', 'Briggs & Riley covers airline damage for life; Travelpro, Samsonite and Away have limited warranties: read what’s included'],
              ['**Wheels and handle**', 'The parts that break first; replaceable wheels are a plus'],
              ['**Compression or expansion**', 'An expander can push a bag over the size limit'],
            ],
            note: 'Checked December 2026. Brand names are examples, not paid placements.',
          },
        ],
      },
    ],
    tools: [L.sizes, { href: '/how-to/packing-light', icon: 'check', title: 'Packing light', note: 'Carry-on only, without missing anything.' }, L.bags],
  },
  {
    id: 'rail-passes',
    group: 'services',
    title: 'Rail passes vs single tickets',
    blurb: 'When a Japan Rail Pass, Eurail or Swiss Travel Pass saves money, and when it doesn’t.',
    cover: { file: 'Mount_Ibuki_and_N700_Series_Shinkansen.jpg', path: '7/73', credit: 'kazu2011, CC BY-SA' },
    keywords: ['rail pass', 'jr pass', 'japan rail pass', 'eurail', 'interrail', 'swiss travel pass', 'train pass', 'shinkansen', 'bullet train', 'train in europe', 'train in japan', 'amtrak pass', 'usa rail pass', 'is the jr pass worth it'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'train', label: 'JR Pass 7 days', value: '¥53,000' },
      { icon: 'calendar', label: 'Europe', value: 'Advance tickets often cheaper' },
      { icon: 'tag', label: 'Eurail extras', value: 'Seat reservations' },
      { icon: 'check', label: 'Pass wins', value: 'Many long rides, flexible' },
    ],
    sections: [
      {
        heading: 'The main passes',
        blocks: [
          {
            kind: 'table',
            head: ['Pass', 'Covers', 'Price', 'Usually worth it when'],
            rows: [
              ['**Japan Rail Pass**', 'JR trains, most bullet trains (not Nozomi/Mizuho without a supplement)', '7 days ¥53,000, 14 days ¥84,000, 21 days ¥105,000 (from Oct 1, 2026)', 'Tokyo–Kyoto–Hiroshima and back, or more; a single Tokyo–Kyoto round trip usually isn’t enough'],
              ['**Regional JR passes**', 'One region (Kansai, Hokkaido, Kyushu…)', 'Much cheaper', 'Staying in one part of Japan'],
              ['**Eurail / Interrail**', 'Trains in up to 33 countries', 'Set days within a month or more', 'Lots of spontaneous travel; fast trains need paid seat reservations'],
              ['**Swiss Travel Pass**', 'Trains, buses, boats, most museums, discounts on mountain trains', 'By consecutive days', 'Moving around Switzerland several days in a row'],
              ['**Amtrak USA Rail Pass**', '10 rides in 30 days', 'Fixed price, sales often', 'Long-distance US train trips'],
            ],
            note: 'Checked December 2026. JR Pass prices are for ordinary class, adult. Check each pass’s own site for current prices.',
          },
        ],
      },
      {
        heading: 'Doing the maths',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'List your train rides', text: 'Write down each journey you know you’ll take.' },
              { title: 'Price them one by one', text: 'Use the national rail site. In Europe, book 1–3 months ahead for the cheapest fares.' },
              { title: 'Add the extras', text: 'Seat reservations on fast trains in France, Italy, Spain and Eurostar can cost almost as much as a cheap ticket.' },
              { title: 'Compare with the pass', text: 'A pass also buys freedom to change plans, which is worth something.' },
            ],
          },
        ],
      },
    ],
    tools: [L.cities, { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'Plan a rail trip in a minute.' }, L.airports],
  },
  {
    id: 'airport-to-city',
    group: 'services',
    title: 'Airport to city: the best way in',
    blurb: 'Train, bus or taxi from 16 big airports, with rough times, so you know before you land.',
    cover: { file: 'The_Narita_Express_train_running_a_natural_woodland.JPG', path: '2/29', credit: 'Nanashinodenshaku, CC BY-SA' },
    keywords: ['airport to city', 'airport to downtown', 'get from the airport', 'get to the city', 'airport train', 'airport express', 'heathrow express', 'elizabeth line', 'narita express', 'airtrain', 'rer b', 'leonardo express', 'how do i get from', 'taxi from airport', 'uber from airport'],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: 'train', label: 'Fastest, often', value: 'Airport train' },
      { icon: 'bus', label: 'Cheapest, often', value: 'Bus or metro' },
      { icon: 'car', label: 'Groups and bags', value: 'Taxi or rideshare' },
      { icon: 'plane', label: 'More airports', value: 'Our airport guides' },
    ],
    sections: [
      {
        heading: '16 airports at a glance',
        blocks: [
          {
            kind: 'table',
            head: ['Airport', 'Best rail link', 'Time to centre', 'Other good options'],
            rows: [
              ['[London Heathrow](/airports/LHR)', 'Elizabeth line, or Heathrow Express to Paddington', '30–40 min / 15 min', 'Piccadilly line (cheapest, ~50 min)'],
              ['[Paris CDG](/airports/CDG)', 'RER B to Gare du Nord and Châtelet', '~35 min', 'Roissybus to Opéra; flat-fare taxis'],
              ['[Amsterdam Schiphol](/airports/AMS)', 'Train to Amsterdam Centraal', '~15 min', 'Bus 397 to Museumplein'],
              ['[Rome Fiumicino](/airports/FCO)', 'Leonardo Express to Termini', '~32 min', 'Flat-fare taxis to the centre'],
              ['[Barcelona](/airports/BCN)', 'R2 Nord train (Terminal 2)', '~25 min', 'Aerobús to Plaça Catalunya'],
              ['[Tokyo Narita](/airports/NRT)', 'Keisei Skyliner to Ueno, or Narita Express', '~40 min / ~1 hr', 'Limousine buses to hotels'],
              ['[Tokyo Haneda](/airports/HND)', 'Keikyu line or Tokyo Monorail', '~20–30 min', 'Taxis are reasonable'],
              ['[Hong Kong](/airports/HKG)', 'Airport Express to Hong Kong station', '~24 min', 'Free shuttle buses to big hotels'],
              ['[Singapore Changi](/airports/SIN)', 'MRT (East–West line)', '~1 hr', 'Taxi or Grab, ~25 min'],
              ['[Dubai](/airports/DXB)', 'Metro Red line', '~20–30 min', 'Taxis'],
              ['[Sydney](/airports/SYD)', 'Airport Link train', '~15 min', 'Train includes a station access fee'],
              ['[New York JFK](/airports/JFK)', 'AirTrain to the subway or LIRR at Jamaica', '~50–60 min', 'Taxi flat fare to Manhattan'],
              ['[Newark](/airports/EWR)', 'AirTrain to NJ Transit or Amtrak', '~30–40 min to Penn Station', ''],
              ['[San Francisco](/airports/SFO)', 'BART', '~30 min', ''],
              ['[Chicago O’Hare](/airports/ORD)', 'CTA Blue Line', '~45 min to the Loop', ''],
              ['[Los Angeles](/airports/LAX)', 'Metro via the LAX/Metro Transit Center', 'Varies', 'FlyAway bus to Union Station; rideshare from LAX-it'],
            ],
            note: 'Checked December 2026. Times are typical, not guaranteed. Each airport guide has more.',
          },
          { kind: 'tip', title: 'Ignore anyone offering a taxi inside', text: 'At most big airports, use the official taxi rank or the rideshare pick-up zone. Touts in the arrivals hall overcharge.' },
        ],
      },
    ],
    tools: [L.airports, L.driving, { href: '/how-to/scams-and-safety', icon: 'shield', title: 'Scams and safety', note: 'Taxi tricks and more.' }],
  },
];

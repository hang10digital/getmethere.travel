import type { Tool } from './rewards-learn';
import { CHECKED_HOWTOS } from './travel-howtos-checked';
import type { TravelHowto } from './travel-howtos';

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const found = CHECKED_HOWTOS.find((h) => h.id === id);
  if (!found) throw new Error(`No checked article ${id}`);
  return found;
}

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
  alerts: { href: '/alerts', icon: 'clock', title: 'Fare alerts', note: 'Hear when a route gets cheaper.' },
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
  checked('bumped-from-a-flight'),
  checked('long-haul-flights'),
  // ---------------------------------------------------------------- Before you go
  checked('when-to-book-flights'),
  checked('multi-city-trips'),
  checked('medication-abroad'),
  checked('driving-abroad'),
  checked('drone-rules'),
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
  checked('hotel-tips'),
  checked('food-and-water-safety'),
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
  checked('accessible-travel'),
  checked('pregnant-travel'),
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
  checked('health-entry-rules'),
];

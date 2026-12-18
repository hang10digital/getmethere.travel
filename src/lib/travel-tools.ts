/** Every Resources tool, grouped (Discover → Resources → Tools, and the site search). */
import type { ToolLink } from '@/components/article-ui';

export const TOOL_GROUPS: { title: string; note: string; items: ToolLink[] }[] = [
  {
    title: 'Countries',
    note: 'Is it safe, do I need a visa, which plug?',
    items: [
      { href: '/resources/tools/visa', icon: 'clip', title: 'Visa checker', note: 'Do I need a visa? Any passport, any country, and where you can go visa-free.' },
      { href: '/resources/countries', icon: 'globe', title: 'Travel advisories and visas', note: 'Every country: live US advisory level, entry rules for your passport, plugs, driving side.' },
      { href: '/resources/tools/holidays', icon: 'calendar', title: 'Public holidays', note: 'When things close and prices jump, for any country.' },
      { href: '/resources/tools/passport-wait', icon: 'clip', title: 'US passport wait times', note: 'Routine vs expedited, and what to do in a hurry.' },
      { href: '/resources/tools/plugs', icon: 'plug', title: 'Plugs and voltage', note: 'Do I need an adapter or a converter? Home vs where you’re going.' },
      { href: '/resources/tools/emergency', icon: 'phone', title: 'Emergency numbers', note: 'Police, ambulance and fire in 150+ countries, tap to call.' },
    ],
  },
  {
    title: 'Flights',
    note: 'Before you fly, and when it goes wrong.',
    items: [
      { href: '/resources/tools/airport-delays', icon: 'clock', title: 'US airport delays now', note: 'Live FAA ground stops and delay programs.' },
      { href: '/resources/tools/airport-to-city', icon: 'train', title: 'Airport to city', note: 'Train, bus or taxi into town from 28 big airports, with times and fares.' },
      { href: '/resources/tools/jr-pass', icon: 'train', title: 'Japan Rail Pass check', note: 'Your bullet train rides as single tickets against the 7-, 14- and 21-day pass.' },
      { href: '/resources/tools/layover', icon: 'clock', title: 'Layover checker', note: 'Is your connection long enough?' },
      { href: '/resources/tools/compensation', icon: 'banknote', title: 'Delay compensation checker', note: 'What you’re owed under EU261, UK and US rules.' },
      { href: '/resources/tools/fly-pregnant', icon: 'plane', title: 'Can I fly pregnant?', note: 'Your weeks on the flight home: what each airline allows.' },
      { href: '/resources/tools/bumped', icon: 'banknote', title: 'Bumped from a flight', note: 'Your fare and how late you land: the cash a US airline owes you.' },
      { href: '/resources/tools/flight-distance', icon: 'plane', title: 'Flight distance and CO₂', note: 'Miles, flying time and carbon between any two airports.' },
      { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Will your bag fit? US airlines and Europe’s budget airlines.' },
      { href: '/resources/tools/sports-gear', icon: 'luggage', title: 'Surfboard, ski and golf bag check', note: 'Your bag’s size and weight: which airlines take it and what it costs.' },
      { href: '/resources/tools/landing-time', icon: 'planeLanding', title: 'Landing time', note: 'What time and day you land, in local time.' },
      { href: '/resources/tools/pet-fees', icon: 'heart', title: 'Pet fee checker', note: 'What each airline charges for a pet in the cabin, and the rules.' },
      { href: '/resources/tools/precheck-or-global-entry', icon: 'shield', title: 'PreCheck or Global Entry?', note: 'Three questions to the fast-lane program that fits you.' },
    ],
  },
  {
    title: 'Time and place',
    note: 'Clocks, body clocks and daylight.',
    items: [
      { href: '/resources/tools/world-clock', icon: 'globe', title: 'World clock', note: 'The time around the world, and when to call home.' },
      { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'How long it lasts and how to beat it.' },
      { href: '/resources/tools/weather', icon: 'sun', title: 'Weather by month', note: 'Highs, lows and rainy days, and the best months to go.' },
      { href: '/resources/tools/sunrise', icon: 'sunrise', title: 'Sunrise and sunset', note: 'For any city and date.' },
      { href: '/resources/tools/time-zones', icon: 'shuffle', title: 'Time zone converter', note: 'A time on any date, in every city you need.' },
      { href: '/resources/tools/drive-time', icon: 'car', title: 'Drive time', note: 'How long the drive is between two places, and how far.' },
    ],
  },
  {
    title: 'Money and paperwork',
    note: 'Prices abroad and documents.',
    items: [
      { href: '/resources/tools/trip-cost', icon: 'wallet', title: 'Trip cost estimator', note: 'A rough budget for any city or country.' },
      { href: '/resources/tools/travel-insurance-cost', icon: 'shield', title: 'Travel insurance cost', note: 'What medical-only, comprehensive and cancel-for-any-reason plans cost.' },
      { href: '/resources/tools/phrases', icon: 'chat', title: 'Phrases to learn', note: 'Hello, thank you and the bill in 18 languages, with how to say them.' },
      { href: '/resources/tools/tipping', icon: 'banknote', title: 'Tipping by country', note: 'What to leave, with a bill splitter.' },
      { href: '/resources/tools/book-direct', icon: 'bed', title: 'Book direct or a booking site?', note: 'Hotel points against Booking.com Genius and Expedia One Key for your stay.' },
      { href: '/resources/tools/bag-fees', icon: 'luggage', title: 'Bag fee calculator', note: 'Checked bags for the whole group, both ways.' },
      { href: '/resources/tools/passport-validity', icon: 'calendar', title: 'Passport validity check', note: 'The 6-month rule, country by country.' },
      { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
      { href: '/resources/tools/paying-abroad', icon: 'banknote', title: 'Paying abroad', note: 'Card fees, ATM fees and “pay in dollars?” compared.' },
      { href: '/resources/tools/phone-abroad', icon: 'phone', title: 'Phone abroad: roaming vs eSIM', note: 'Your carrier’s roaming cost for the trip, next to a travel eSIM.' },
      { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Passport expiry and traveller numbers, kept private.' },
      { href: '/rewards/tools', icon: 'wallet', title: 'Points calculators', note: 'Award value, transfers and status.' },
    ],
  },
];

export const ALL_TOOLS: ToolLink[] = TOOL_GROUPS.flatMap((g) => g.items);

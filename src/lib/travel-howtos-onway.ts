import { BAG_FEES } from './bag-fees';
import { CARRY_ON_LIMITS } from './carry-on';
import { EMERGENCY_SOURCE, emergencyLabel, emergencyNumbers } from './emergency-numbers';
import { countryByCode } from './countries';
import { FX_ROWS } from './fx-fees';
import { BAGS_MISHANDLED, SRC } from './passenger-rights';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 10, part 2 (December 18, 2026): scams and safety, long-haul flights, packing light, hotel
 * tips and multi-city trips. Every fact was read on the page in `sources` on ONWAY_READ (State Department, CDC,
 * FTC, IHG, TAP, Wikipedia, Thrifty Traveler) or comes from our own sourced data files (bag fees, carry-on
 * limits, DOT bag figures, emergency numbers, FX fees). Joined into CHECKED_HOWTOS.
 */

export const ONWAY_READ = '2026-12-18';

// ---------------------------------------------------------------- Scams and safety

const EMERGENCY_PICKS = ['US', 'MX', 'GB', 'FR', 'IT', 'ES', 'IN', 'TH', 'JP', 'AU'];

const dcc = FX_ROWS.find((r) => r.id === 'dcc');

const scams: TravelHowto = {
  id: 'scams-and-safety',
  group: 'trip',
  title: 'Travel scams and staying safe: the tricks to know and what to do if it goes wrong',
  blurb: 'The bar bill, tea house and gem shop scams, the dropped wallet and the broken bottle, “pay in dollars?” at the card machine, plus emergency numbers, STEP alerts, and what to do if your passport is stolen abroad.',
  cover: { file: 'Pickpocket_warning_sign,_train_station,_Turin,_Italy_(17783621312).jpg', path: '7/7e', credit: 'Cory Doctorow, CC BY-SA' },
  keywords: ['scam', 'scams', 'travel scams', 'tourist scams', 'safe', 'safety', 'is it safe', 'pickpocket', 'pickpockets', 'theft', 'stolen', 'robbed', 'taxi scam', 'tourist trap', 'travel advisory', 'emergency number', 'lost passport', 'stolen passport', 'lost passport abroad', 'emergency passport', 'smart traveler', 'step', 'tea scam', 'gem scam', 'bar scam', 'embassy'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ONWAY_READ,
  glance: [
    { icon: 'shield', label: 'Alerts', value: 'STEP is free' },
    { icon: 'phone', label: 'Embassy help', value: '+1 202-501-4444' },
    { icon: 'lock', label: 'Stolen passport', value: 'Cancelled within 1 business day' },
    { icon: 'x', label: '“Pay in dollars?”', value: 'Say no' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Most travel scams work the same way: a friendly stranger, an unpriced menu or a moment of distraction. Be wary of anyone who walks you somewhere to spend money, ask for prices before you order, and keep your bag close when something odd happens.' },
        { kind: 'p', text: 'Before you go, US citizens can sign up for the State Department’s free **STEP** alerts. If something goes wrong, call local emergency services first, then the nearest US embassy: **+1 202-501-4444** from abroad, **888-407-4747** from the US and Canada.' },
      ],
    },
    {
      heading: 'Scams to know',
      blocks: [
        {
          kind: 'table',
          head: ['Scam', 'How it goes', 'Seen in'],
          rows: [
            ['**Bar bill**', 'Friendly strangers suggest a bar; the menu has no prices or gets swapped, the bill is huge, and you’re walked to an ATM', 'Europe, especially Budapest'],
            ['**Tea house**', 'New “friends” invite you to a tea ceremony with no menu; the bill can top $100 a head', 'Beijing and other big Chinese cities'],
            ['**Gem shop**', 'A tuk-tuk ride from one helpful stranger to the next ends at a jewellery (or tailor) shop selling overpriced gems', 'Bangkok'],
            ['**Broken bottle**', 'Someone bumps into you, drops a bottle or glasses, and demands money for it', 'Big tourist cities'],
            ['**Dropped wallet**', 'You hand back a dropped wallet and are accused of taking money from it', 'Eastern Europe, Chinese railway stations'],
            ['**Street card game**', 'A “find the queen” crowd draws a crowd while a partner picks pockets', 'Barcelona'],
            ['**Short change**', 'Confusing swaps of notes while changing money, sometimes by taxi drivers', 'Anywhere cash is used'],
          ],
          note: 'From Wikipedia’s list of scams, read December 18, 2026.',
        },
        { kind: 'warn', title: '“Would you like to pay in dollars?”', text: `That’s dynamic currency conversion, and it costs about ${dcc?.low}–${dcc?.high}% more than paying in the local currency. Always choose local currency on card machines and ATMs. More in [money abroad](/how-to/money-abroad).` },
      ],
    },
    {
      heading: 'Before you go',
      blocks: [
        {
          kind: 'checklist',
          items: [
            '**Read the travel advisory** for every country on your trip: [advisories and entry rules](/resources/countries).',
            '**Enrol in STEP** (US citizens): free email alerts on security, health, weather and protests from the embassy, and a way for it to reach you or your emergency contact.',
            '**Copy your passport** and store it somewhere other than the passport. A copy helps prove citizenship if it’s stolen.',
            '**Save the emergency number** for each country, and your embassy’s.',
          ],
        },
      ],
    },
    {
      heading: 'Emergency numbers',
      blocks: [
        {
          kind: 'table',
          head: ['Country', 'Number'],
          rows: EMERGENCY_PICKS.map((c) => {
            const n = emergencyNumbers(c);
            return [`**${countryByCode(c)?.name ?? c}**`, n ? emergencyLabel(n) : '—'];
          }),
          note: `${EMERGENCY_SOURCE.name}, ${EMERGENCY_SOURCE.checked}. 112 works across the EU.`,
        },
        { kind: 'tip', title: 'Every country', text: '[Emergency numbers](/resources/tools/emergency): look up any country.' },
      ],
    },
    {
      heading: 'If your passport is lost or stolen abroad',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Report it right away', text: 'Online or at the embassy. Once reported, it’s cancelled (within 1 business day online) and can’t be used to travel, even if you find it.' },
            { title: 'Go to the embassy or consulate', text: 'Bring a photo, ID, proof of citizenship (a copy of the passport helps), your itinerary and form DS-11. A police report helps but isn’t required.' },
            { title: 'Leaving soon? Ask for an emergency passport', text: 'It’s valid for up to 1 year and can be swapped for a full passport later. Most embassies don’t issue passports at weekends; after-hours duty officers handle urgent travel.' },
          ],
        },
        { kind: 'note', title: 'If you can’t pay', text: 'Victims of a serious crime or disaster who can’t pay may get a free limited-validity emergency passport.' },
      ],
    },
    {
      heading: 'If you’re the victim of a crime',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'The embassy can', items: ['Replace a stolen passport', 'Contact family or your employer (with your consent)', 'Share information on local medical care', 'Explain financial help, including getting home', 'Ask the police for updates on your case', 'Give you a list of English-speaking lawyers'] },
          poor: { title: 'The embassy can’t', items: ['Investigate the crime', 'Give legal advice or represent you in court', 'Act as an official interpreter', 'Pay your legal, medical or other bills'] },
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'What should I do if my passport is stolen abroad?', a: 'Report it (online or at the embassy), then go to the nearest US embassy or consulate with a photo, ID, proof of citizenship and form DS-11. If you’re leaving soon, ask for an emergency passport, valid for up to 1 year.' },
            { q: 'What is STEP?', a: 'The State Department’s free Smart Traveler Enrollment Program: email alerts from US embassies on security, health, weather and protests, and a way for them to reach you in an emergency.' },
            { q: 'What is the bar bill scam?', a: 'Friendly strangers suggest a bar, the menu has no prices or is swapped, and the bill is many times what you expected; you’re pushed to pay before leaving. The bar shares the money with them.' },
            { q: 'Should I pay in dollars or local currency abroad?', a: `Local currency. Paying in dollars (dynamic currency conversion) costs about ${dcc?.low}–${dcc?.high}% more.` },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/emergency', icon: 'phone', title: 'Emergency numbers', note: 'Police, ambulance and fire, by country.' },
    { href: '/resources/countries', icon: 'globe', title: 'Travel advisories', note: 'Every country’s advisory level.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Is travel insurance worth it?', note: 'Theft and medical cover.' },
  ],
  sources: [
    { label: 'Wikipedia: list of scams', url: 'https://en.wikipedia.org/wiki/List_of_scams' },
    { label: 'State Department: lost or stolen passport abroad', url: 'https://travel.state.gov/en/international-travel/help-abroad/lost-stolen-passport.html' },
    { label: 'State Department: help for victims of crime', url: 'https://travel.state.gov/en/international-travel/help-abroad/victims-crime.html' },
    { label: 'State Department: STEP', url: 'https://travel.state.gov/content/travel/en/international-travel/before-you-go/step.html' },
    { label: EMERGENCY_SOURCE.name, url: EMERGENCY_SOURCE.url },
  ],
};

// ---------------------------------------------------------------- Long-haul flights

/** The longest scheduled nonstops (Wikipedia, "Longest flights", read December 18, 2026). */
const LONGEST: { flight: string; route: string; km: number; hours: string; time: number }[] = [
  { flight: 'Singapore Airlines SQ21', route: 'Newark – Singapore', km: 15344, hours: '19h 10m', time: 19 + 10 / 60 },
  { flight: 'Singapore Airlines SQ23', route: 'New York JFK – Singapore', km: 15349, hours: '18h 55m', time: 18 + 55 / 60 },
  { flight: 'Qantas QF4 / Air New Zealand NZ1', route: 'New York JFK – Auckland', km: 14207, hours: '17h 50m', time: 17 + 50 / 60 },
  { flight: 'Qantas QF22', route: 'Dallas/Fort Worth – Melbourne', km: 14472, hours: '17h 40m', time: 17 + 40 / 60 },
  { flight: 'Qantas QF9', route: 'Perth – London Heathrow', km: 14499, hours: '17h 30m', time: 17.5 },
  { flight: 'Emirates EK449', route: 'Auckland – Dubai', km: 14200, hours: '17h 25m', time: 17 + 25 / 60 },
  { flight: 'Qatar Airways QR921', route: 'Auckland – Doha', km: 14535, hours: '17h 10m', time: 17 + 10 / 60 },
  { flight: 'Qantas QF33', route: 'Perth – Paris', km: 14264, hours: '17h 10m', time: 17 + 10 / 60 },
];

const miles = (km: number) => Math.round(km / 1.609344).toLocaleString('en-US');

const longHaul: TravelHowto = {
  id: 'long-haul-flights',
  group: 'airport',
  title: 'Surviving a long-haul flight: seats, blood clots, cabin air and sleep',
  blurb: 'What the CDC says about blood clots on flights over 4 hours (and who should wear compression socks), why an aisle seat helps, how dry and high the cabin is on older planes and on the 787 and A350, the world’s longest flights, and a plan for the hours on board.',
  cover: { file: 'Xian_China_Eastern_Airlines_Aircraft_Cabins_n_Flight_attendant_n_Airline_Meal_Services.JPG', path: '2/24', credit: 'Xianxing, CC BY-SA' },
  keywords: ['long haul', 'long-haul', 'long flight', 'overnight flight', 'red eye', 'red-eye', 'sleep on a plane', 'sleep on the plane', 'ultra long haul', 'best seat', '14 hour flight', '12 hour flight', 'dvt', 'blood clot', 'blood clots flying', 'compression socks', 'compression stockings', 'longest flight', 'longest flights in the world', 'cabin pressure', 'cabin altitude', 'dry cabin air'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ONWAY_READ,
  glance: [
    { icon: 'clock', label: 'Clot risk starts', value: 'Flights over 4 hours' },
    { icon: 'users', label: 'Best seat for clots', value: 'Aisle' },
    { icon: 'plane', label: 'Cabin altitude', value: '6,000–8,000 ft' },
    { icon: 'globe', label: 'Longest flight', value: '19h 10m' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'On flights over **4 hours**, the risk of a blood clot in the legs goes up, though it stays low for most people: about 1 in 4,656 to 1 in 6,000 person-flights in the studies the CDC cites. Walk the aisle and flex your calves, and pick an **aisle seat**: window passengers had about twice the risk. If you have a risk factor, ask your doctor about compression stockings.' },
        { kind: 'p', text: 'The cabin is pressurised to the equivalent of up to **8,000 feet** on most planes, and about **6,000 feet** on the Boeing 787 and Airbus A350, which also keep the air more humid. On a long flight, those newer planes are kinder.' },
      ],
    },
    {
      heading: 'Blood clots: who’s at risk',
      blocks: [
        {
          kind: 'table',
          head: ['', 'What the CDC says'],
          rows: [
            ['**Under 4 hours**', 'Negligible risk of a symptomatic clot'],
            ['**Over 4 hours**', 'About 1 in 4,656 to 1 in 6,000 person-flights; long travel may raise risk 2–4 times'],
            ['**Over 8 hours**', 'About 0.5% in low- and medium-risk travellers across five studies'],
            ['**When**', 'Most clots appear within 1–2 weeks of the flight; risk is back to normal by 8 weeks'],
            ['**Height**', 'Higher risk under 1.6 m (5 ft 3 in) or over 1.9 m (6 ft 3 in)'],
          ],
          note: 'CDC Yellow Book, deep vein thrombosis and pulmonary embolism (April 2025).',
        },
        {
          kind: 'compare',
          good: { title: 'Everyone', items: ['Walk the aisle often', 'Do calf exercises in your seat', 'Choose an aisle seat (window seats about 2× the risk, about 6× with a BMI of 30+)'] },
          poor: { title: 'Higher risk: talk to your doctor', items: ['Recent surgery, hospital stay or injury', 'Pregnancy or a recent birth', 'Estrogen (the pill or HRT)', 'Active cancer, a past clot or a clotting disorder', 'Obesity (BMI 30+) or age over 40'] },
        },
        { kind: 'note', title: 'Compression stockings and aspirin', text: 'For travellers at increased risk on long flights, guidelines suggest fitted below-the-knee stockings (15–30 mmHg at the ankle). They aren’t recommended for people without risk factors, and neither is aspirin.' },
        { kind: 'warn', title: 'Symptoms to act on', text: 'Pain, swelling, warmth or redness in one leg; or sudden shortness of breath, chest pain or fainting. Get medical help.' },
      ],
    },
    {
      heading: 'Cabin air: older planes vs the 787 and A350',
      blocks: [
        {
          kind: 'bars',
          items: [
            { label: 'Most airliners (FAA maximum)', value: 8000, href: '/resources/planes' },
            { label: 'Boeing 787', value: 6000, href: '/how-to/boeing-787' },
            { label: 'Airbus A350', value: 6000, href: '/how-to/airbus-a350' },
          ],
          suffix: ' ft',
          note: 'Cabin altitude at cruise. Lower means more air pressure. Airbus says the A350 also keeps about 20% humidity. From Wikipedia, Cabin pressurization.',
        },
        { kind: 'tip', title: 'Find out what you’re flying', text: 'Your booking shows the plane type. [Know your plane](/resources/planes) has seats, widths and who flies each one.' },
      ],
    },
    {
      heading: 'Pick the right seat',
      blocks: [
        {
          kind: 'table',
          head: ['If you want to…', 'Choose'],
          rows: [
            ['Lower your clot risk and stretch', '**Aisle**'],
            ['Lean on something to sleep', '**Window**'],
            ['More legroom', 'Exit row (rules apply) or a paid extra-legroom seat'],
            ['Wider seat', 'Check the plane: [seat width by plane](/how-to/seat-width-by-plane)'],
          ],
        },
        { kind: 'tip', title: 'Worth paying for?', text: 'On 12+ hours, compare [premium economy](/how-to/premium-economy-compared) and [legroom by airline](/how-to/legroom-by-airline).' },
      ],
    },
    {
      heading: 'The world’s longest flights',
      blocks: [
        {
          kind: 'bars',
          items: LONGEST.map((f) => ({ label: `${f.route}`, value: Math.round(f.time * 10) / 10 })),
          suffix: ' h',
          note: 'Scheduled flight time, longest direction. Wikipedia, Longest flights, read December 18, 2026.',
        },
        {
          kind: 'table',
          head: ['Flight', 'Route', 'Distance', 'Scheduled'],
          rows: LONGEST.map((f) => [f.flight, f.route, `${miles(f.km)} mi`, f.hours]),
          note: 'Great-circle distance. Singapore’s New York flights use the Airbus A350-900ULR.',
        },
      ],
    },
    {
      heading: 'A plan for the flight',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Set your watch to arrival time', text: 'Eat and sleep on that clock where you can. See [jet lag](/how-to/jet-lag) for when to get light and when to avoid it.' },
            { title: 'Get up every hour or two', text: 'A walk to the galley and calf exercises in your seat.' },
            { title: 'Pack for sleep', text: 'Eye mask, earplugs or noise-cancelling headphones, a layer for when the cabin cools down.' },
            { title: 'Download before you board', text: 'Shows, maps and boarding passes, in case Wi-Fi or the screen fails: [Wi-Fi by airline](/how-to/wifi-by-airline).' },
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
            { q: 'Should I wear compression socks on a long flight?', a: 'Only if you’re at increased risk of a clot (recent surgery, pregnancy, estrogen, a past clot and so on): guidelines suggest fitted below-the-knee stockings at 15–30 mmHg. They aren’t recommended for people without risk factors.' },
            { q: 'Is the aisle or window seat better on a long flight?', a: 'For clots, the aisle: the CDC notes window passengers had about twice the risk. For sleep, many prefer the window.' },
            { q: 'What is the longest flight in the world?', a: 'By schedule, Singapore Airlines’ Newark to Singapore (SQ21) at 19 hours 10 minutes; by distance, New York JFK to Singapore (SQ23) at 15,349 km.' },
            { q: 'Why do I feel better on a 787 or A350?', a: 'Their cabins are pressurised to about 6,000 feet instead of up to 8,000, and they keep the air more humid.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'A plan for your time zones.' },
    { href: '/resources/planes', icon: 'plane', title: 'Know your plane', note: 'Seats and widths by aircraft.' },
    { href: '/how-to/premium-economy-compared', icon: 'up', title: 'Premium economy compared', note: 'Is the upgrade worth it?' },
  ],
  sources: [
    { label: 'CDC Yellow Book: deep vein thrombosis and pulmonary embolism (Apr 2025)', url: 'https://www.cdc.gov/yellow-book/hcp/travel-air-sea/deep-vein-thrombosis-and-pulmonary-embolism.html' },
    { label: 'Wikipedia: cabin pressurization', url: 'https://en.wikipedia.org/wiki/Cabin_pressurization' },
    { label: 'Wikipedia: longest flights', url: 'https://en.wikipedia.org/wiki/Longest_flights' },
  ],
};

// ---------------------------------------------------------------- Packing light

const bigThree = BAG_FEES.filter((r) => ['AA', 'DL', 'UA'].includes(r.code));
const personalOnly = CARRY_ON_LIMITS.filter((l) => /personal item only/i.test(l.cheapest));

const packing: TravelHowto = {
  id: 'packing-light',
  group: 'trip',
  title: 'Packing light: how to travel carry-on only, with a list',
  blurb: 'What checking a bag costs and how often bags go astray, how big a carry-on can be, which fares only allow a personal item, the liquids and battery rules, and a carry-on packing list for a week or more.',
  cover: { file: 'Clothes-travel-voyage-backpack_(24324553095).jpg', path: 'd/d1', credit: 'Pixel.la, CC0' },
  keywords: ['packing', 'pack', 'packing list', 'what to pack', 'carry on only', 'carry-on only', 'one bag', 'one bag travel', 'packing cubes', 'suitcase', 'backpack', 'what should i bring', 'travel light', 'pack light', 'packing light', 'carry on packing list', 'how to pack a carry on'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ONWAY_READ,
  glance: [
    { icon: 'wallet', label: 'First checked bag', value: `$${bigThree[0]?.first ?? 45} each way (big 3)` },
    { icon: 'luggage', label: 'US carry-on', value: '22 × 14 × 9 in on most' },
    { icon: 'check', label: 'Liquids', value: '3.4 oz, one quart bag' },
    { icon: 'x', label: 'Never check', value: 'Power banks' },
  ],
  sections: [
    {
      heading: 'Why carry-on only',
      blocks: [
        { kind: 'p', text: `A checked bag costs **$${bigThree.map((r) => r.first).join('/')}** each way on American, Delta and United when you pay ahead, and **$${bigThree.map((r) => r.second).join('/')}** for a second. A family of four checking one bag each on a round trip pays about **$${(bigThree[0]?.first ?? 45) * 8}**. And bags do go astray: in ${BAGS_MISHANDLED.month}, US airlines mishandled **${BAGS_MISHANDLED.total} in every 100** checked.` },
        {
          kind: 'bars',
          unit: '$',
          items: bigThree.map((r) => ({ label: r.name, value: r.first, second: r.second })),
          legend: ['First bag', 'Second bag'],
          note: 'Each way, paid online ahead of time. From each airline’s own page, December 2026: [checked bag fees compared](/how-to/checked-bag-fees).',
        },
      ],
    },
    {
      heading: 'Will your bag fit?',
      blocks: [
        { kind: 'widget', id: 'carry-on' },
        { kind: 'warn', title: 'The cheapest fare may not include a carry-on', text: `On ${personalOnly.map((l) => l.name).join(', ')}, the cheapest fare includes a personal item only (it goes under the seat). Pack to the personal-item size or pay for the bag ahead. See [carry-on sizes by airline](/how-to/carry-on-sizes).` },
      ],
    },
    {
      heading: 'The rules that shape what you pack',
      blocks: [
        {
          kind: 'cards',
          items: [
            { icon: 'check', title: 'Liquids', tag: '3-1-1', text: 'Containers of 3.4 oz (100 ml) or less, in one clear quart bag. Solid shampoo, stick deodorant and toothpaste tablets aren’t liquids.' },
            { icon: 'x', title: 'Power banks', tag: 'Cabin only', text: 'Never in a checked bag. From January 1, 2027 most airlines follow IATA’s new limit: two power banks, none over 100 Wh.' },
            { icon: 'check', title: 'Medicines', tag: 'Over the limit OK', text: 'Medically needed liquids can go over 3.4 oz; take them out for screening. Keep them in your carry-on.' },
          ],
        },
        { kind: 'tip', title: 'All the details', text: '[Carry-on rules](/how-to/carry-on-rules): liquids, batteries, medicine and what changed in 2026.' },
      ],
    },
    {
      heading: 'How to make it fit',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pack for a week, whatever the trip length', text: 'Plan a laundry stop, or pick a stay with a washer.' },
            { title: 'Pick two or three colours that go together', text: 'Every top works with every bottom, so fewer pieces make more outfits.' },
            { title: 'Wear the bulky things on the plane', text: 'Heaviest shoes, jacket and jumper.' },
            { title: 'Use packing cubes or compression bags', text: 'They keep things in order and squeeze clothes smaller.' },
            { title: 'Go solid on toiletries', text: 'Solids skip the liquids bag; buy the rest when you land.' },
          ],
        },
      ],
    },
    {
      heading: 'A carry-on list for a week',
      blocks: [
        {
          kind: 'checklist',
          items: [
            '**Documents:** passport, cards, a little local cash, insurance details, a copy of your passport stored separately',
            '**Tech:** phone, charger, [plug adapter](/resources/tools/plugs), power bank (cabin only)',
            '**Medicine:** in original packaging, with a copy of prescriptions: see [medication abroad](/how-to/medication-abroad)',
            '**Clothes:** 4–5 tops, 2 bottoms, 1 warm layer, 1 rain jacket, underwear and socks for 5–7 days, sleepwear, swimwear',
            '**Shoes:** walking shoes (worn) and one lighter pair',
            '**Toiletries:** solids where you can, liquids in a quart bag',
            '**For the flight:** eye mask, earplugs, an empty water bottle to fill after security',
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
            { q: 'What size is a carry-on?', a: '22 × 14 × 9 inches on American, Delta, United, Alaska and JetBlue; Southwest and Frontier allow 24 × 16 × 10. Air Canada and Lufthansa allow 55 × 40 × 23 cm, British Airways 56 × 45 × 25 cm, and some airlines abroad set a weight limit.' },
            { q: 'Can I take a power bank in checked luggage?', a: 'No. Power banks and spare lithium batteries go in the cabin only. From January 1, 2027, most airlines limit you to two, none over 100 Wh.' },
            { q: 'How much does a checked bag cost?', a: `On American, Delta and United, $${bigThree.map((r) => r.first).join('/')} each way for the first bag when paid ahead, $${bigThree.map((r) => r.second).join('/')} for the second.` },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/carry-on', icon: 'luggage', title: 'Carry-on size checker', note: 'Will your bag fit?' },
    { href: '/how-to/carry-on-luggage-compared', icon: 'luggage', title: 'Carry-on luggage compared', note: 'Bags that fit every US airline.' },
    { href: '/resources/tools/bag-fees', icon: 'wallet', title: 'Bag fee calculator', note: 'What your bags will cost.' },
  ],
  sources: [
    ...bigThree.map((r) => r.source),
    ...CARRY_ON_LIMITS.filter((l) => personalOnly.includes(l)).map((l) => l.source),
    SRC.atcr,
    { label: 'FAA: PackSafe lithium batteries', url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries' },
  ],
};

// ---------------------------------------------------------------- Hotel tips

const hotels: TravelHowto = {
  id: 'hotel-tips',
  group: 'trip',
  title: 'Hotel tips worth knowing: total prices, booking direct, late checkout and card holds',
  blurb: 'Why US hotel prices now show resort fees up front, when booking direct earns you points and perks (and when Marriott gives none), who gets late checkout, how long a card hold can take to drop off, and the small asks that pay off.',
  cover: { file: 'Ahwahnee_Hotel_-_Lobby.jpeg', path: '4/40', credit: 'Myrna Litt, CC BY' },
  keywords: ['hotel tips', 'resort fee', 'resort fees', 'destination fee', 'junk fees', 'late checkout', 'late check-out', 'early check in', 'early check-in', 'hotel upgrade', 'room upgrade', 'book direct', 'booking direct', 'hotel hacks', 'hotel deposit', 'incidentals', 'incidental hold', 'hotel card hold', 'authorization hold', 'hotel hold on card'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ONWAY_READ,
  glance: [
    { icon: 'tag', label: 'US prices', value: 'Must include mandatory fees' },
    { icon: 'bed', label: 'Points and perks', value: 'Book direct' },
    { icon: 'clock', label: 'Late checkout', value: '2–4 p.m. with status' },
    { icon: 'wallet', label: 'Card holds', value: 'Up to 30 business days' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Since **May 12, 2025**, the FTC’s fees rule makes US hotels and booking sites show the **total price, mandatory fees included**, as the main price. Book direct when the price is close: you earn points and get status perks, which Marriott doesn’t give on stays booked through travel sites. Join the free loyalty program, and ask for what you want.' },
      ],
    },
    {
      heading: 'Fees and holds',
      blocks: [
        {
          kind: 'table',
          head: ['Charge', 'What to know'],
          rows: [
            ['**Resort or destination fee**', 'In the US, must be in the advertised total price. Taxes can be shown separately, before you pay. Hyatt Globalists don’t pay resort fees'],
            ['**Card hold**', 'Covers the room, taxes and expected extras. IHG says the release can take up to 30 business days, depending on your bank'],
            ['**Points stays**', 'Some programs give the fifth night free on award stays: see [award nights](/how-to/hotel-award-nights)'],
          ],
          note: 'FTC (rule in effect May 12, 2025), IHG customer care, and our hotel program guides.',
        },
        { kind: 'tip', title: 'Use a credit card for the hold', text: 'A hold on a debit card ties up your own money until your bank releases it.' },
      ],
    },
    {
      heading: 'Book direct or through a site?',
      blocks: [
        { kind: 'widget', id: 'book-direct' },
        { kind: 'p', text: 'See the full comparison in [hotel booking sites compared](/how-to/hotel-booking-sites).' },
      ],
    },
    {
      heading: 'Late checkout, breakfast and upgrades',
      blocks: [
        {
          kind: 'table',
          head: ['Status', 'Late checkout'],
          rows: [
            ['**Marriott Gold, Hyatt Discoverist**', '2 p.m.'],
            ['**Marriott Platinum, Hyatt Globalist, Hilton Diamond Reserve**', '4 p.m.'],
            ['**Others**', 'When available'],
          ],
          note: 'From each program’s tier pages, December 2026. Full table: [hotel elite perks compared](/how-to/hotel-elite-perks).',
        },
        {
          kind: 'steps',
          items: [
            { title: 'Join the free program', text: 'Even the base tier is how you earn points and get member rates.' },
            { title: 'Ask for late checkout the day before', text: 'With no status it’s up to the hotel; asking early helps the desk plan.' },
            { title: 'Ask kindly at check-in', text: 'A higher floor or a quieter room costs nothing to ask for.' },
            { title: 'Message ahead for special requests', text: 'Cribs, connecting rooms, accessible rooms and late arrivals are easier sorted before you arrive.' },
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
            { q: 'Do US hotels have to show resort fees?', a: 'Yes. Since May 12, 2025, the FTC rule requires the advertised price to be the total including mandatory fees. Taxes can be shown separately before you pay.' },
            { q: 'How long does a hotel hold stay on my card?', a: 'It depends on your bank. IHG says the release can take up to 30 business days.' },
            { q: 'Do I get points if I book through Expedia or Booking.com?', a: 'Usually not. At Marriott, stays booked through a travel site earn no points and get no elite benefits.' },
            { q: 'How do I get late checkout?', a: 'Ask the day before. Some status tiers promise it: 2 p.m. for Marriott Gold and Hyatt Discoverist, 4 p.m. for Marriott Platinum, Hyatt Globalist and Hilton Diamond Reserve.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/hotel-booking-sites', icon: 'search', title: 'Hotel booking sites compared', note: 'Direct vs Booking.com, Expedia and others.' },
    { href: '/how-to/hotel-elite-perks', icon: 'bed', title: 'Hotel elite perks', note: 'Breakfast, upgrades and late checkout.' },
    { href: '/hotels', icon: 'bed', title: 'Hotels', note: 'Browse hotels and deals.' },
  ],
  sources: [
    { label: 'FTC: rule banning junk ticket and hotel fees (Dec 2024; in effect May 12, 2025)', url: 'https://www.ftc.gov/news-events/news/press-releases/2024/12/federal-trade-commission-announces-bipartisan-rule-banning-junk-ticket-hotel-fees' },
    { label: 'IHG: authorization hold release', url: 'https://www.ihg.com/content/us/en/customer-care/main/billing/authorization-hold-release' },
  ],
};

// ---------------------------------------------------------------- Multi-city and open-jaw trips

const multiCity: TravelHowto = {
  id: 'multi-city-trips',
  group: 'before',
  title: 'Multi-city and open-jaw trips: fly into one city, home from another',
  blurb: 'What an open-jaw ticket is and why it usually beats two one-ways, free stopovers in Lisbon, Porto and Iceland, round-the-world tickets, why hidden-city tricks can backfire, and how to plan the ground in between.',
  cover: { file: 'Athens_airport_waiting_area.jpg', path: '4/46', credit: 'George Kokkinidis, CC BY-SA' },
  keywords: ['multi-city', 'multi city', 'multicity', 'open jaw', 'open-jaw', 'stopover', 'free stopover', 'icelandair stopover', 'tap stopover', 'portugal stopover', 'round the world', 'round-the-world ticket', 'rtw ticket', 'hidden city', 'skiplagging', 'throwaway ticket', 'fly into one city out of another', 'one way vs round trip'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: ONWAY_READ,
  glance: [
    { icon: 'shuffle', label: 'Open-jaw', value: 'Priced like a round trip' },
    { icon: 'globe', label: 'TAP stopover', value: 'Up to 10 days, free' },
    { icon: 'globe', label: 'Icelandair', value: 'Up to 7 days' },
    { icon: 'x', label: 'Hidden city', value: 'Breaks the contract' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Flying into one city and home from another is called an **open-jaw** ticket. It’s priced as a round trip, so it’s usually cheaper than two one-way tickets: fly into London, take trains around Europe, fly home from Rome. Search it with the **multi-city** option on any airline or flight search site.' },
        { kind: 'p', text: 'Some airlines add a free stopover on the way: **TAP** lets you stop in Lisbon or Porto for up to **10 days** at no extra airfare, and **Icelandair** in Iceland for up to **7**.' },
      ],
    },
    {
      heading: 'The kinds of trip',
      blocks: [
        {
          kind: 'table',
          head: ['Kind', 'Example', 'Good for'],
          rows: [
            ['**Destination open-jaw**', 'London → New York, Philadelphia → London', 'Touring between two cities by train or car'],
            ['**Origin open-jaw**', 'London → New York, New York → Manchester', 'Going home to a different airport'],
            ['**Double open-jaw**', 'London → New York, Boston → Manchester', 'Two different ends at both sides'],
            ['**Multi-city**', 'Three or more flights on one ticket', 'Longer trips with several stops'],
          ],
          note: 'Wikipedia, Open-jaw ticket. Two airports in the same city (JFK and Newark) count as a normal round trip.',
        },
        { kind: 'note', title: 'The rule to know', text: 'The gap you cover on the ground usually has to be shorter than the flights, and sometimes in the same region or country.' },
      ],
    },
    {
      heading: 'Free stopovers',
      blocks: [
        {
          kind: 'table',
          head: ['Airline', 'Where', 'How long', 'Cost'],
          rows: [
            ['**[TAP Air Portugal](https://www.flytap.com/en-uy/stopover)**', 'Lisbon or Porto, going or coming back', 'Up to 10 days', 'No extra airfare; 25% off a TAP flight within Portugal'],
            ['**[Icelandair](https://thriftytraveler.com/guides/airlines/icelandair-stopover/)**', 'Iceland, going or coming back', 'Up to 7 days (Economy Classic and up), 3 on Economy Light', 'Often little or nothing extra'],
          ],
          note: 'TAP’s own stopover page and Thrifty Traveler’s Icelandair guide (updated September 2026), read December 18, 2026.',
        },
        { kind: 'tip', title: 'How to book', text: 'TAP offers “Add a free Stopover” when you search an eligible trip on flytap.com. Icelandair has a “Stopover in Iceland” trip type on its own site.' },
      ],
    },
    {
      heading: 'Round-the-world tickets',
      blocks: [
        { kind: 'p', text: 'Alliances such as Star Alliance, oneworld and SkyTeam sell tickets that circle the globe. They’re priced by class, starting country, continents and miles, usually **$2,500–6,000 in economy** and **$5,000–14,000 in business**. You usually start and end in the same country, cross the Atlantic and the Pacific once each, and make **5 to 16 stops**.' },
      ],
    },
    {
      heading: 'Hidden-city tickets: why they backfire',
      blocks: [
        { kind: 'p', text: '“Skiplagging” means buying a cheaper ticket that connects in the city you want, and getting off there. It only works one way and with carry-on only (checked bags go to the final city), and the airline cancels the rest of your trip once you skip a flight.' },
        { kind: 'warn', title: 'It breaks the contract', text: 'Airlines treat it as a breach of the contract of carriage. In 2025 Germany’s top court said Lufthansa can’t charge extra fees for it, but can refuse to fly you further.' },
      ],
    },
    {
      heading: 'Planning the ground in between',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Check the train or drive between your two cities: [drive time](/resources/tools/drive-time) and [rail passes](/how-to/rail-passes).',
            'Renting a car one way? Compare fees in [rental car companies compared](/how-to/rental-car-companies).',
            'Connections on separate tickets need time: [layover checker](/resources/tools/layover).',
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
            { q: 'What is an open-jaw ticket?', a: 'A round-trip ticket where you fly into one city and home from another (or home to a different city). It’s priced like a round trip, so it’s usually cheaper than two one-ways.' },
            { q: 'Which airlines offer free stopovers?', a: 'TAP Air Portugal (Lisbon or Porto, up to 10 days, no extra airfare) and Icelandair (Iceland, up to 7 days on Economy Classic and higher).' },
            { q: 'Is skiplagging illegal?', a: 'It isn’t a crime, but it breaks the airline’s contract of carriage. Airlines cancel the rest of the ticket and can refuse to carry you further.' },
            { q: 'How much is a round-the-world ticket?', a: 'Usually $2,500–6,000 in economy and $5,000–14,000 in business, depending on miles, continents and where you start.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/layover', icon: 'clock', title: 'Layover checker', note: 'Is your connection long enough?' },
    { href: '/how-to/rail-passes', icon: 'train', title: 'Rail passes', note: 'Eurail, JR Pass and more.' },
    { href: '/how-to/when-to-book-flights', icon: 'calendar', title: 'When to book flights', note: 'How far ahead, by route.' },
  ],
  sources: [
    { label: 'Wikipedia: open-jaw ticket', url: 'https://en.wikipedia.org/wiki/Open-jaw_ticket' },
    { label: 'Wikipedia: round-the-world ticket', url: 'https://en.wikipedia.org/wiki/Round-the-world_ticket' },
    { label: 'Wikipedia: airline booking ploys', url: 'https://en.wikipedia.org/wiki/Airline_booking_ploys' },
    { label: 'TAP Air Portugal: Portugal Stopover', url: 'https://www.flytap.com/en-uy/stopover' },
    { label: 'Thrifty Traveler: Icelandair stopover (Sep 2026)', url: 'https://thriftytraveler.com/guides/airlines/icelandair-stopover/' },
  ],
};

export const ONWAY_HOWTOS: TravelHowto[] = [scams, longHaul, packing, hotels, multiCity];

import type { LineIconName } from '@/components/line-icon';

import type { LearnBlock, Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

/**
 * "Know your plane": a short guide to each of the 13 jets travellers fly most, plus the numbers for one comparison
 * table on Resources → Planes. Figures are typical (each airline fits its own seats), checked December 2026
 * against the makers' published specs and airlines' fleet pages. Each guide is a TravelHowto in group 'planes',
 * so it opens at /how-to/<id> and Ask AI finds it by keyword like any other article.
 */

export type PlaneSpec = {
  id: string;
  name: string;
  /** Short name for the table. */
  short: string;
  body: 'Narrow-body' | 'Wide-body' | 'Regional jet' | 'Double-decker';
  layout: string;
  /** Typical economy seat width, in inches. */
  width: string;
  seats: string;
  /** Furthest it flies, in miles (the longest-range version). */
  rangeMi: string;
  makes: string;
  /** Who flies it that US travellers will meet. */
  flies: string;
};

const P = {
  seats: { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
  long: { href: '/how-to/long-haul-flights', icon: 'clock', title: 'Surviving long flights', note: 'Sleep, seats and what to bring.' },
  jet: { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'How long it lasts and how to beat it.' },
  bins: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'What fits on each airline.' },
  planes: { href: '/resources/planes', icon: 'plane', title: 'All planes compared', note: 'Seats, layout and range side by side.' },
  wifi: { href: '/how-to/wifi-by-airline', icon: 'wifi', title: 'Wi-Fi by airline', note: 'Who has free, fast Wi-Fi.' },
  premium: { href: '/how-to/premium-economy-compared', icon: 'up', title: 'Premium economy compared', note: 'Is the middle cabin worth it?' },
} satisfies Record<string, Tool>;

type Extra = {
  cover: TravelHowto['cover'];
  blurb: string;
  keywords: string[];
  like: string[];
  best: string;
  spot: string;
  more?: LearnBlock[];
  faq?: { q: string; a: string }[];
  tools?: Tool[];
};

export const PLANE_SPECS: PlaneSpec[] = [
  { id: 'airbus-a220', name: 'Airbus A220', short: 'A220', body: 'Narrow-body', layout: '2-3', width: '18.5', seats: '100–150', rangeMi: '3,900', makes: 'Airbus (designed by Bombardier as the CSeries)', flies: 'Delta, JetBlue, Breeze, Air Canada, Air France, Swiss' },
  { id: 'airbus-a320-family', name: 'Airbus A319, A320 and A321', short: 'A320 family', body: 'Narrow-body', layout: '3-3', width: '18', seats: '120–240', rangeMi: '5,400', makes: 'Airbus', flies: 'American, United, Delta, JetBlue, Frontier, Alaska, almost every airline in Europe and Asia' },
  { id: 'boeing-737', name: 'Boeing 737 (700, 800, 900)', short: '737', body: 'Narrow-body', layout: '3-3', width: '17–18', seats: '126–189', rangeMi: '3,500', makes: 'Boeing', flies: 'Southwest, United, American, Delta, Alaska, WestJet, Ryanair' },
  { id: 'boeing-737-max', name: 'Boeing 737 MAX', short: '737 MAX', body: 'Narrow-body', layout: '3-3', width: '17–18', seats: '160–200', rangeMi: '4,000', makes: 'Boeing', flies: 'Southwest, United, American, Alaska, Air Canada, WestJet, Copa, Ryanair' },
  { id: 'embraer-e175', name: 'Embraer E175 (and E-Jets)', short: 'E175', body: 'Regional jet', layout: '2-2', width: '18.25', seats: '76 in the US', rangeMi: '2,500', makes: 'Embraer (Brazil)', flies: 'American Eagle, Delta Connection, United Express, Alaska (Horizon, SkyWest)' },
  { id: 'bombardier-crj', name: 'Bombardier CRJ', short: 'CRJ', body: 'Regional jet', layout: '2-2', width: '17.3', seats: '50–76', rangeMi: '1,800', makes: 'Bombardier (now supported by Mitsubishi)', flies: 'Delta Connection, American Eagle, United Express' },
  { id: 'boeing-757', name: 'Boeing 757', short: '757', body: 'Narrow-body', layout: '3-3', width: '17–17.5', seats: '160–234', rangeMi: '4,500', makes: 'Boeing (last built 2004)', flies: 'Delta, United' },
  { id: 'boeing-767', name: 'Boeing 767', short: '767', body: 'Wide-body', layout: '2-3-2', width: '18', seats: '210–260', rangeMi: '6,800', makes: 'Boeing (passenger version no longer built)', flies: 'Delta, United, LATAM' },
  { id: 'boeing-787', name: 'Boeing 787 Dreamliner', short: '787', body: 'Wide-body', layout: '3-3-3', width: '17.2', seats: '240–330', rangeMi: '8,600', makes: 'Boeing', flies: 'United, American, Air Canada, British Airways, Qatar, ANA, JAL, Norse' },
  { id: 'boeing-777', name: 'Boeing 777', short: '777', body: 'Wide-body', layout: '3-4-3 (some 3-3-3)', width: '17–18', seats: '300–400', rangeMi: '8,500', makes: 'Boeing', flies: 'United, American, Emirates, Qatar, Air France, Korean, Cathay' },
  { id: 'airbus-a330', name: 'Airbus A330 (and A330neo)', short: 'A330', body: 'Wide-body', layout: '2-4-2', width: '18', seats: '250–300', rangeMi: '8,300', makes: 'Airbus', flies: 'Delta, Hawaiian, Aer Lingus, TAP, ITA, Turkish, Qantas' },
  { id: 'airbus-a350', name: 'Airbus A350', short: 'A350', body: 'Wide-body', layout: '3-3-3', width: '18', seats: '300–410', rangeMi: '9,300', makes: 'Airbus', flies: 'Delta, Singapore, Qatar, Cathay, British Airways, Air France, JAL, Iberia' },
  { id: 'airbus-a380', name: 'Airbus A380', short: 'A380', body: 'Double-decker', layout: '3-4-3 main deck', width: '18', seats: '480–615', rangeMi: '9,200', makes: 'Airbus (last built 2021)', flies: 'Emirates, Singapore, Qantas, British Airways, Lufthansa, Qatar, Etihad, Korean' },
];

const EXTRA: Record<string, Extra> = {
  'airbus-a220': {
    cover: { file: 'JetBlue_Airways_Airbus_A220-300_N3008J_(Rob_Dewar)_approaching_JFK_Airport.jpg', path: '1/10', credit: 'Adam Moreira, CC BY-SA' },
    blurb: 'The small Airbus travellers love: the widest economy seats on any narrow-body, big windows, and only one middle seat per row.',
    keywords: ['a220', 'a220-100', 'a220-300', 'cseries', 'cs300', 'bombardier cseries'],
    like: [
      'Economy is 2-3, so only one side has a middle seat, and seats are about 18.5 inches wide, wider than many long-haul jets.',
      'Windows are noticeably bigger than on a 737 or A320, and the cabin is quiet.',
      'Overhead bins take a standard roll-aboard wheels first.',
    ],
    best: 'Travelling as two? Take the pair (seats A and C on most airlines). Alone, the aisle or window on the two-seat side means nobody climbs over you.',
    spot: 'Slim and small, with big engines that look oversized for the plane and large windows along the side.',
  },
  'airbus-a320-family': {
    cover: { file: 'American_Airbus_A321neo_N448AN_on_final_approach_to_Boston_Feb_2025.jpg', path: '4/43', credit: '4300streetcar, CC BY' },
    blurb: 'The A319, A320 and A321: the most common jets in the world, from short hops to transatlantic flights on the long-range A321XLR.',
    keywords: ['a320', 'a321', 'a319', 'a321neo', 'a320neo', 'a321xlr', 'a321lr', 'xlr', 'airbus narrow body'],
    like: [
      'Economy is 3-3. The cabin is a few inches wider than a 737’s, so seats are often about 18 inches.',
      'The A321neo is the long one (up to about 240 seats). The A321XLR flies up to about 5,400 miles, so it now crosses the Atlantic on routes too small for a wide-body.',
      'The newer “neo” versions are quieter, with bigger bins on many airlines.',
    ],
    best: 'Front rows empty fastest when you land. On an XLR crossing the Atlantic, pay for a premium seat if you can: it’s a long night in a narrow-body.',
    spot: 'Short nose, small upturned “sharklets” on the wingtips on newer ones, and engines hanging lower than a 737’s.',
  },
  'boeing-737': {
    cover: { file: 'Sunwing-Airlines-Boeing-737-800-20150507-full.jpg', path: 'c/c7', credit: 'Mark King, CC BY-SA' },
    blurb: 'The workhorse of US domestic flying: the 737-700, 800 and 900, the planes most Southwest, United and Alaska flights use.',
    keywords: ['737', '737-800', '737-700', '737-900', 'boeing 737', '737 ng', '738', '739'],
    like: [
      'Economy is 3-3 in a slightly narrower cabin than the A320, so seats are about 17 to 18 inches.',
      'Newer ones have the “Sky Interior”: mood lighting and big pivoting bins that fit a roll-aboard on its side.',
      'Most have Wi-Fi and power, but older ones may have neither.',
    ],
    best: 'Exit rows (around row 14–16) have the most legroom in economy; the row in front of an exit often doesn’t recline.',
    spot: 'Pointed nose, flat-bottomed engines (so they clear the ground), and short landing gear: it sits low.',
  },
  'boeing-737-max': {
    cover: { file: 'Copa_Airlines_Boeing_737_MAX_9_HP-9903CMP_taxiing_at_JFK_Airport.jpg', path: '9/99', credit: 'Adam Moreira, CC BY-SA' },
    blurb: 'The newest 737: what changed, its safety history, and how to tell if your flight is on one.',
    keywords: ['737 max', 'max 8', 'max 9', 'max 10', 'max 7', '737-8', '737-9', 'boeing max', 'is the max safe', 'door plug'],
    like: [
      'The cabin is the same 3-3 width as other 737s, but with quieter, more efficient engines and the newer interior.',
      'Ryanair’s version squeezes in 197 seats; US airlines fit about 160–180 on the MAX 8 and more on the longer MAX 9.',
      'It flies further than older 737s, so it’s used on flights to Hawaii and Central America.',
    ],
    best: 'Same as any 737: exit rows for legroom, and the bulkhead row if you don’t want anyone reclining into you.',
    spot: 'Split, two-pronged winglets and saw-toothed (“chevron”) engine covers at the back of the engines.',
    more: [
      {
        kind: 'note',
        title: 'Its safety history',
        text: 'The MAX was grounded worldwide from March 2019 to late 2020 after two crashes caused by a flight-control system, which was redesigned before it returned. In January 2024 a door plug blew out of an Alaska MAX 9 and the MAX 9 was grounded for about three weeks for inspections. Regulators now watch Boeing’s production closely.',
      },
      { kind: 'p', text: 'Your booking shows the aircraft type before you pay, usually as “Boeing 737 MAX 8” or “737-8”. If you’d rather avoid it, most airlines will rebook you for a fee or fare difference; few waive it.' },
    ],
  },
  'embraer-e175': {
    cover: { file: 'Republic_(United_Express)_Embraer_175_N723YX_on_final_approach_to_Boston_Dec_2024_1.jpg', path: '2/29', credit: '4300streetcar, CC BY' },
    blurb: 'The comfiest regional jet in the US: no middle seats, a first class cabin, and roomier than it looks.',
    keywords: ['e175', 'e-175', 'embraer', 'erj 175', 'e170', 'e190', 'e195', 'regional jet', 'small plane'],
    like: [
      'Economy is 2-2, so there’s no middle seat, and seats are about 18 inches wide.',
      'US versions have 76 seats, usually with 12 in first class, because pilot contracts cap the size of regional jets.',
      'Flown by partner airlines (Republic, SkyWest, Envoy, Horizon) under the big airlines’ names.',
    ],
    best: 'Any seat works for one person. Bigger roll-aboards are often tagged and loaded at the plane door, then handed back as you get off.',
    spot: 'Small, with engines under the wings (unlike the CRJ’s rear engines) and a rounded nose.',
  },
  'bombardier-crj': {
    cover: { file: 'EC-JNB_CRJ900_Air_Nostrum_SCQ.jpg', path: '3/37', credit: 'Bene Riobó, CC BY-SA' },
    blurb: 'The narrow regional jet with engines at the back: what to expect and how to make the most of it.',
    keywords: ['crj', 'crj-200', 'crj200', 'crj-700', 'crj700', 'crj-900', 'crj900', 'canadair', 'regional jet', 'tiny plane'],
    like: [
      'Economy is 2-2 in a narrow, low tube; taller travellers will duck in the aisle.',
      'Overhead bins are small. Roll-aboards almost always go plane-side: tagged at the door and returned when you land.',
      'The 50-seat CRJ-200 is being retired; the CRJ-700 and CRJ-900 have a small first class.',
    ],
    best: 'Sit ahead of the engines (front half) for a much quieter ride.',
    spot: 'Two engines mounted on the tail, a T-shaped tail, and a long thin body.',
  },
  'boeing-757': {
    cover: { file: 'Boeing_757-200_(American_Airlines)_092.jpg', path: '5/51', credit: 'Xavier2000, CC BY-SA' },
    blurb: 'The long, powerful single-aisle jet still flying coast to coast and across the Atlantic, though not for much longer.',
    keywords: ['757', '757-200', '757-300', 'boeing 757', '752'],
    like: [
      'Economy is 3-3 in the same width as a 737, but the plane is much longer, so boarding and getting off take a while.',
      'It climbs fast and handles short runways and long routes, which is why it’s lasted so long.',
      'Interiors vary a lot: Delta and United have updated many, but some are old.',
    ],
    best: 'Sit in the front cabin section to get off quicker; the 757 has a door between first and economy that’s often used as the main door.',
    spot: 'Long, thin body on very tall landing gear, with big engines and a pointed nose.',
  },
  'boeing-767': {
    cover: { file: 'Alitalia_Boeing_767-300ER_EI-DBP_in_SkyTeam_livery.jpg', path: 'e/ef', credit: 'Brian, CC BY-SA' },
    blurb: 'The wide-body couples love: economy is 2-3-2, so window pairs have no stranger beside you.',
    keywords: ['767', '767-300', '767-300er', '767-400', 'boeing 767', '763'],
    like: [
      'Economy is 2-3-2: just one middle seat per row, in the middle section.',
      'It’s the smallest wide-body, so it’s used on thinner routes to Europe, South America and Hawaii.',
      'Most are older; airlines are replacing them with 787s and A330neos, and cabins can feel dated.',
    ],
    best: 'Couples: book the window pair (A–B or J–K style). Solo: an aisle in the middle section, or a window pair on a quiet flight.',
    spot: 'A wide-body with only two engines and a slim, almost narrow-body look; shorter than a 777.',
  },
  'boeing-787': {
    cover: { file: 'Japan_Airlines,_Boeing_787-9_JA861J_NRT_(19455285040).jpg', path: '4/49', credit: 'Masakatsu Ukon, CC BY-SA' },
    blurb: 'Why the Dreamliner is easier on your body on long flights, and the one catch with its economy seats.',
    keywords: ['787', '787-8', '787-9', '787-10', 'dreamliner', 'boeing 787', '789', '788'],
    like: [
      'The carbon-fibre body lets the cabin be pressurised like 6,000 feet instead of 8,000, with more humidity: many people land less tired and less dried out.',
      'The windows are the biggest on any airliner, dimmed with a button instead of a shade.',
      'The catch: most airlines fit 9 seats across (3-3-3), so economy seats are about 17.2 inches, a little narrow.',
    ],
    best: 'Exit and bulkhead rows for legroom; the back rows often have pairs where the cabin narrows. The dim-button windows are controlled by the crew at night.',
    spot: 'Smooth, swept wings that flex upward in flight, a curved nose, and saw-tooth (“chevron”) edges on the engines.',
    tools: [P.long, P.jet, P.premium, P.planes],
  },
  'boeing-777': {
    cover: { file: 'Turkish_Airlines_Boeing_777-300ER_TC-JJH_(7861046000).jpg', path: '2/24', credit: 'BriYYZ, CC BY-SA' },
    blurb: 'The big twin-engine long-hauler: great business cabins, but check the economy layout before you book.',
    keywords: ['777', '777-200', '777-300', '777-300er', '777-200er', '777x', '777-9', 'triple seven', 'boeing 777', '77w'],
    like: [
      'Most airlines now fit 10 seats across in economy (3-4-3), about 17 inches each. A few still fit 9 (3-3-3), which is much roomier.',
      'Business class on many 777s is excellent: United Polaris, Qatar and Emirates fly their best seats on them.',
      'A new 777X family with folding wingtips is on the way.',
    ],
    best: 'Check the seat map: if a row is 3-4-3, consider premium economy on a long flight. The two-seat rows where the cabin narrows at the back go fast.',
    spot: 'Huge round engines (the biggest on any airliner), six wheels on each main gear, and a flat, blade-like tail cone.',
    tools: [P.long, P.premium, P.seats, P.planes],
  },
  'airbus-a330': {
    cover: { file: 'Delta_Airbus_A330-900_N415DX_departing_Boston_June_2025_1.jpg', path: '6/69', credit: '4300streetcar, CC BY' },
    blurb: 'A long-haul favourite with 2-4-2 economy: window pairs for couples and no 3-seat rows by the windows.',
    keywords: ['a330', 'a330-200', 'a330-300', 'a330-900', 'a330neo', 'airbus a330', '333', '339'],
    like: [
      'Economy is 2-4-2, so the window seats come in pairs and seats are about 18 inches wide.',
      'The newer A330neo (Delta, Aer Lingus, TAP, ITA) has new engines, a quieter cabin and mood lighting.',
      'It flies to Europe, Hawaii and across the Pacific on medium-sized routes.',
    ],
    best: 'Couples: the window pair. Solo: a pair on the side where the cabin narrows at the back, which often has more space by the window.',
    spot: 'Two engines, long wings with small upturned tips, and a rounded nose; the neo has curved “sharklet” tips.',
  },
  'airbus-a350': {
    cover: { file: 'Japan_Airlines_Airbus_A350-900_JA04XJ_(49165956363).jpg', path: 'e/e5', credit: 'Melv_L, CC BY-SA' },
    blurb: 'The quietest long-haul jet, with wider 9-across seats than the 787 and a cabin that’s easier on your body.',
    keywords: ['a350', 'a350-900', 'a350-1000', 'airbus a350', '359', '351', 'xwb'],
    like: [
      'Economy is 3-3-3 like the 787, but the cabin is wider, so seats are about 18 inches.',
      'Like the 787, it’s pressurised more comfortably with more humidity, and it’s one of the quietest cabins flying.',
      'It flies the longest routes in the world, like Singapore to New York.',
    ],
    best: 'Bulkhead rows for legroom. Seats over the wing are the smoothest in bumpy air.',
    spot: 'A black “mask” painted around the cockpit windows and curved wingtips.',
    tools: [P.long, P.jet, P.premium, P.planes],
  },
  'airbus-a380': {
    cover: { file: 'Emirates_Airbus_A380-861_A6-EER_MUC_2015_01.jpg', path: '5/57', credit: 'Julian Herzog, CC BY' },
    blurb: 'The double-decker: why it’s still worth seeking out, and where to sit when you can.',
    keywords: ['a380', 'airbus a380', 'double decker', 'double-decker', 'superjumbo', 'two floors'],
    like: [
      'Two full decks: on most airlines, economy is downstairs (3-4-3, about 18 inches) and business and first are upstairs.',
      'It’s one of the quietest planes in the air, and so big it rides out turbulence well.',
      'No US airline flies it, but Emirates, Singapore, Qantas, British Airways and others bring it to New York, Los Angeles, San Francisco and other big airports.',
    ],
    best: 'If your airline has economy upstairs (British Airways does at the back), book it: fewer rows, quieter, with bins along the windows.',
    spot: 'Unmistakable: two full rows of windows, four engines, and a huge, rounded body.',
    tools: [P.long, P.jet, P.premium, P.planes],
  },
};

const DEFAULT_TOOLS = [P.seats, P.bins, P.wifi, P.planes];

const icon = (body: PlaneSpec['body']): LineIconName => (body === 'Regional jet' ? 'route' : 'plane');

export const PLANE_GUIDES: TravelHowto[] = PLANE_SPECS.map((s) => {
  const x = EXTRA[s.id];
  return {
    id: s.id,
    group: 'planes',
    title: `Know your plane: ${s.name}`,
    blurb: x.blurb,
    cover: x.cover,
    keywords: [...new Set([...x.keywords, s.short.toLowerCase()])],
    checked: 'December 2026',
    updated: 'December 2026',
    glance: [
      { icon: icon(s.body), label: 'Type', value: s.body },
      { icon: 'users', label: 'Economy layout', value: s.layout },
      { icon: 'expand', label: 'Economy seat', value: `About ${s.width} in wide` },
      { icon: 'route', label: 'Flies up to', value: `${s.rangeMi} mi` },
    ],
    sections: [
      { heading: 'What it’s like on board', blocks: [{ kind: 'checklist', items: x.like }, ...(x.more ?? [])] },
      { heading: 'Best seats', blocks: [{ kind: 'tip', title: 'Where to sit', text: x.best }] },
      {
        heading: 'Who flies it',
        blocks: [
          { kind: 'table', head: ['Seats', 'Made by', 'You’ll fly it on'], rows: [[s.seats, s.makes, s.flies]] },
          { kind: 'p', text: `How to spot it: ${x.spot}` },
        ],
      },
      {
        heading: 'Is my flight on one?',
        blocks: [
          { kind: 'p', text: 'Your booking shows the aircraft before you pay, in the flight details or on the seat map. Airlines can swap planes, so check again a few days before you fly.' },
          ...(x.faq ? [{ kind: 'faq' as const, items: x.faq }] : []),
        ],
      },
    ],
    tools: x.tools ?? DEFAULT_TOOLS,
  };
});

export const planeSpec = (id: string) => PLANE_SPECS.find((p) => p.id === id) ?? null;

const NAMED: Record<string, RegExp> = {
  'airbus-a220': /\bA220\b/,
  'airbus-a320-family': /\bA3(19|20|21)/,
  'boeing-737': /\b737(?!\s*MAX)(?!-[789]\b)/,
  'boeing-737-max': /737\s*MAX|737-[789]\b|737s? \(including MAX\)/,
  'embraer-e175': /\bE-?17[05]|Embraer/,
  'bombardier-crj': /\bCRJ/,
  'boeing-757': /\b757/,
  'boeing-767': /\b767/,
  'boeing-787': /\b787|Dreamliner/,
  'boeing-777': /\b777/,
  'airbus-a330': /\bA330/,
  'airbus-a350': /\bA350/,
  'airbus-a380': /\bA380/,
};

/** Our plane guides for the planes a piece of text names (an airline's fleet line), in table order. */
export const planesNamedIn = (text: string) => PLANE_SPECS.filter((p) => NAMED[p.id].test(text));

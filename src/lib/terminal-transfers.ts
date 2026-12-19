/**
 * How you change terminals when you change planes, for airports whose OWN website says how (Mark, 19 Dec 2026:
 * only facts we can verify directly from the airport itself). Every line below was read on the airport operator's
 * page in `sources` on the `checked` date, and carries the index of that source. Where the airport's site doesn't
 * say something (whether a link is inside security, how long it takes), we leave it out rather than guess, and an
 * airport with no readable official page has no entry at all, so nothing shows there.
 *
 * Never gate-to-gate directions: terminal to terminal only, plus "check the signs on the day".
 *
 * Terminal names in `terminals` match airport-details-data.ts `terminals[].name` (update both when terminals
 * change). `codes` are what flight data (AeroDataBox) and people type for that terminal, normalised by
 * normTerminal: "Terminal 2" / "T2" / "2" → "2".
 *
 * No React: Ask AI and the API import it.
 *
 * Not yet verified (no entry): MIA (miami-airport.com doesn't say how concourses join), SFO (flysfo.com blocks
 * our fetches), BOS (massport.com blocks our fetches). Re-try those in the weekly slot.
 */

export type Source = { name: string; url: string };
/** One fact and the index of the source (in `sources`) it was read on. */
export type Fact = { text: string; src: number };

export type AirportTransfers = {
  /** ISO date the sources were read. */
  checked: string;
  sources: Source[];
  /** Airport-wide facts, shown when we can't tell the two terminals or no pair fact fits. */
  facts: Fact[];
  /** Our guide's terminal names, with the flight-data codes for each. */
  terminals?: { name: string; codes: string[] }[];
  /** Groups of terminals the airport says are joined inside security, and how. */
  airside?: { names: string[]; how: Fact }[];
  /** Pair-specific facts, keyed "A|B" by terminal name, either order. "A|A" is a fact for staying in one terminal. */
  pairs?: Record<string, Fact[]>;
  /** For a US airport: what the airport says about connecting after arriving from abroad (customs, bags, security). */
  fromAbroad?: Fact;
  /** When the from-abroad fact covers only some terminals: leave it out when the next flight leaves from another. */
  fromAbroadAt?: string[];
};

const ISO = '2026-12-19';
export const TRANSFERS_CHECKED_ISO = ISO;
/** "19 December 2026", for lines under the facts. */
export const TRANSFERS_CHECKED = '19 December 2026';

export const TERMINAL_TRANSFERS: Record<string, AirportTransfers> = {
  SAN: {
    checked: ISO,
    sources: [{ name: 'san.org: Shuttles', url: 'https://www.san.org/to-from/Shuttles' }],
    terminals: [
      { name: 'Terminal 1 (new)', codes: ['1'] },
      { name: 'Terminal 2 East', codes: ['2E', '2 EAST'] },
      { name: 'Terminal 2 West', codes: ['2W', '2 WEST'] },
    ],
    facts: [{ text: 'The free Inter-Terminal Shuttle runs between Terminals 1 and 2 daily, 4 a.m. to 2 a.m.', src: 0 }],
  },
  ATL: {
    checked: ISO,
    sources: [
      { name: 'atl.com: navigate ATL', url: 'https://www.atl.com/traveling-soon-heres-how-to-navigate-atl-like-a-pro/' },
      { name: 'atl.com: FAQ', url: 'https://www.atl.com/?p=25' },
    ],
    facts: [{ text: 'The Plane Train connects all seven concourses (T, A, B, C, D, E and F) and runs through the Transportation Mall.', src: 0 }],
    fromAbroad: {
      text: 'Connecting to another US flight after arriving from abroad: turn left to the baggage recheck counters, then follow signs to the Concourse F Plane Train or the pedestrian walkway, which both connect with all the other concourses and the Domestic Terminal.',
      src: 1,
    },
  },
  DFW: {
    checked: ISO,
    sources: [{ name: 'dfwairport.com: Get around DFW', url: 'https://dfwairport.com/explore/plan/connect' }],
    terminals: ['A', 'B', 'C', 'D', 'E'].map((t) => ({ name: `Terminal ${t}`, codes: [t] })),
    airside: [
      {
        names: ['Terminal A', 'Terminal B', 'Terminal C', 'Terminal D', 'Terminal E'],
        how: { text: 'Skylink runs inside the secure area and stops at every terminal, about every 2 minutes from 6 a.m. to 9:30 p.m. The average ride is about 5 minutes, the longest up to 9.', src: 0 },
      },
    ],
    facts: [
      { text: 'Skylink runs inside the secure area and stops at every terminal, about every 2 minutes from 6 a.m. to 9:30 p.m. The average ride is about 5 minutes, the longest up to 9.', src: 0 },
      { text: 'Terminal Link buses also join the terminals, outside security.', src: 0 },
    ],
  },
  DEN: {
    checked: ISO,
    sources: [
      { name: 'flydenver.com: facilities', url: 'https://www.flydenver.com/about-den/facilities/' },
      { name: 'flydenver.com: international travelers', url: 'https://www.flydenver.com/international-travelers/' },
    ],
    terminals: ['A', 'B', 'C'].map((t) => ({ name: `Concourse ${t}`, codes: [t] })),
    airside: [
      {
        names: ['Concourse A', 'Concourse B', 'Concourse C'],
        how: { text: 'The Train to the Gates runs after security and connects Jeppesen Terminal with all three concourses (A, B and C). Stations are in the middle of each concourse.', src: 0 },
      },
    ],
    facts: [{ text: 'The Train to the Gates runs after security and connects Jeppesen Terminal with all three concourses (A, B and C). The ride from the terminal to the C gates is under 10 minutes.', src: 0 }],
    fromAbroad: { text: 'After arriving from abroad: clear customs in Jeppesen Terminal, re-check your bags, go through TSA screening, then take the train to your A, B or C gate.', src: 1 },
  },
  ORD: {
    checked: ISO,
    sources: [{ name: 'flychicago.com: connecting travelers', url: 'https://www.flychicago.com/ohare/tofrom/connecting' }],
    terminals: ['1', '2', '3', '5'].map((t) => ({ name: `Terminal ${t}`, codes: [t] })),
    airside: [{ names: ['Terminal 1', 'Terminal 2', 'Terminal 3'], how: { text: 'Terminals 1, 2 and 3 are connected: you can reach any of them after landing without clearing security again.', src: 0 } }],
    pairs: Object.fromEntries(
      ['Terminal 1|Terminal 5', 'Terminal 2|Terminal 5', 'Terminal 3|Terminal 5'].map((k) => [
        k,
        [{ text: 'The Terminal Transfer Bus runs between Terminals 1, 3 and 5 for connecting passengers with a same-day flight (show your boarding pass). It stops at Gate C18B in Terminal 1, Gates G17 and K20 in Terminal 3, and Gate M13 in Terminal 5.', src: 0 }],
      ]),
    ),
    facts: [
      { text: 'Terminals 1, 2 and 3 are connected: you can reach any of them after landing without clearing security again.', src: 0 },
      { text: 'The Terminal Transfer Bus runs between Terminals 1, 3 and 5 for connecting passengers with a same-day flight (show your boarding pass). It stops at Gate C18B in Terminal 1, Gates G17 and K20 in Terminal 3, and Gate M13 in Terminal 5.', src: 0 },
    ],
    fromAbroad: { text: 'After arriving from abroad: clear customs, collect your checked bags and re-check them, then go through TSA screening again. For a flight from Terminal 1, 2 or 3, take the free 24-hour ATS train.', src: 0 },
  },
  LAX: {
    checked: ISO,
    sources: [{ name: 'flylax.com: inter-terminal connections', url: 'https://www.flylax.com/inter-terminal-connections' }],
    terminals: [
      ...['1', '2', '3', '4', '5', '6'].map((t) => ({ name: `Terminal ${t}`, codes: [t] })),
      { name: 'Terminals 7 and 8', codes: ['7', '8'] },
      { name: 'Tom Bradley International (B)', codes: ['B', 'TBIT', 'I', 'TOM BRADLEY'] },
    ],
    airside: [
      {
        names: ['Terminal 1', 'Terminal 2', 'Terminal 3', 'Terminal 4', 'Terminal 5', 'Terminal 6', 'Terminals 7 and 8', 'Tom Bradley International (B)'],
        how: { text: 'Every terminal is joined after security, so you can walk between them: about 2 miles from Terminal 1 to Terminal 8.', src: 0 },
      },
    ],
    facts: [
      { text: 'Every terminal is joined after security, so you can walk between them: about 2 miles from Terminal 1 to Terminal 8.', src: 0 },
      { text: 'Free shuttles also run between terminals for airline connections, and airside buses link the American Eagle remote terminal with Terminals 4 and 6.', src: 0 },
    ],
  },
  JFK: {
    checked: ISO,
    sources: [
      { name: 'jfkairport.com: connections guide', url: 'https://www.jfkairport.com/flights/connections-guide' },
      { name: 'jfkairport.com: Terminal 6 connections', url: 'https://www.jfkairport.com/explore-jfk/terminals/terminal-6/connecting-passengers' },
    ],
    terminals: [
      { name: 'Terminal 1', codes: ['1'] },
      { name: 'Terminal 4', codes: ['4'] },
      { name: 'Terminal 5', codes: ['5'] },
      { name: 'Terminal 6 (new)', codes: ['6'] },
      { name: 'Terminal 8', codes: ['8'] },
    ],
    airside: [
      {
        names: ['Terminal 5', 'Terminal 6 (new)'],
        how: { text: 'Terminals 5 and 6 are joined by an indoor corridor after security: domestic connections stay inside, with no need to collect checked bags. It’s about a 3–5 minute walk between gates.', src: 1 },
      },
    ],
    pairs: {
      'Terminal 4|Terminal 4': [{ text: 'Delta runs a free shuttle bus between Terminal 4’s concourses (stops at Gates B23 and B54 and near A9), with no second TSA check. It isn’t always quicker than walking.', src: 0 }],
    },
    facts: [
      { text: 'AirTrain JFK is free between terminals. Changing terminals means going through TSA screening again, so allow extra time.', src: 0 },
      { text: 'The exception is Terminals 5 and 6, joined by an indoor corridor after security.', src: 1 },
    ],
    fromAbroadAt: ['Terminal 5', 'Terminal 6 (new)'],
    fromAbroad: { text: 'Arriving from abroad and connecting in Terminal 5 or 6: clear customs, collect your bags and re-check them at the belt in the Terminal 6 arrivals hall, then go upstairs and use the Connections TSA lane.', src: 1 },
  },
  LAS: {
    checked: ISO,
    sources: [{ name: 'harryreidairport.com: D gates', url: 'https://harryreidairport.com/Terminals/DGates' }],
    terminals: [
      { name: 'Terminal 1 (A, B, C, D gates)', codes: ['1'] },
      { name: 'Terminal 3 (D and E gates)', codes: ['3'] },
    ],
    airside: [
      {
        names: ['Terminal 1 (A, B, C, D gates)', 'Terminal 3 (D and E gates)'],
        how: { text: 'The D gates are reached after security by tram: the Blue Line from Terminal 1, and the Red Line from Terminal 3 (Level 0).', src: 0 },
      },
    ],
    facts: [{ text: 'The D gates are reached after security by tram: the Blue Line from Terminal 1, and the Red Line from Terminal 3 (Level 0).', src: 0 }],
  },
  MCO: {
    checked: ISO,
    sources: [{ name: 'flymco.com: domestic connections', url: 'https://flymco.com/connect-transfer/domestic-connections/' }],
    terminals: [
      { name: 'Terminal A (gates 1–59)', codes: ['A'] },
      { name: 'Terminal B (gates 70–129)', codes: ['B'] },
      { name: 'Terminal C (gates 230–254)', codes: ['C'] },
    ],
    pairs: {
      'Terminal C (gates 230–254)|Terminal C (gates 230–254)': [{ text: 'Terminal C connections stay inside the secured area: walk to your next gate.', src: 0 }],
      'Terminal A (gates 1–59)|Terminal B (gates 70–129)': [
        { text: 'Gates 1–59 and gates 70–129 are separate secure areas, each reached by its own Gate Link, about a 5–10 minute walk apart. If you leave the secured area into the terminal, you go through the TSA checkpoint again.', src: 0 },
      ],
      ...Object.fromEntries(
        ['Terminal A (gates 1–59)', 'Terminal B (gates 70–129)'].map((ab) => [
          `${ab}|Terminal C (gates 230–254)`,
          [
            { text: 'Between Terminal C and Terminals A/B: take the Terminal Link train (Level 4 in Terminal C, across the bridge to the Train Station), or the Terminal A and B shuttle bus from Level 1 of Terminal C, which stops at Terminal B.', src: 0 },
            { text: 'Arriving in Terminal C from A/B, the security checkpoint is on Level 2. If you leave the secured area, you go through TSA again.', src: 0 },
          ],
        ]),
      ),
    },
    facts: [
      { text: 'Terminal C connections stay inside the secured area. Between Terminal C and Terminals A/B, take the Terminal Link train or the A and B shuttle bus, and go through security again.', src: 0 },
      { text: 'In Terminals A and B, gates 1–59 and gates 70–129 are separate secure areas, about a 5–10 minute walk apart. If you leave the secured area, you go through TSA again.', src: 0 },
    ],
  },
  CLT: {
    checked: ISO,
    sources: [{ name: 'cltairport.com: prepare for travel', url: 'https://cltairport.com/airport-info/prepare-for-travel' }],
    terminals: [
      { name: 'Concourse A', codes: ['A'] },
      { name: 'Concourses B and C', codes: ['B', 'C'] },
      { name: 'Concourse D', codes: ['D'] },
      { name: 'Concourse E', codes: ['E'] },
    ],
    airside: [
      {
        names: ['Concourse A', 'Concourses B and C', 'Concourse D', 'Concourse E'],
        how: { text: 'One terminal building joins all five concourses (A–E) under one roof, with no trains or shuttles, and every gate can be reached from any security checkpoint.', src: 0 },
      },
    ],
    facts: [{ text: 'One terminal building joins all five concourses (A–E) under one roof, with no trains or shuttles, and every gate can be reached from any security checkpoint.', src: 0 }],
  },
  SEA: {
    checked: ISO,
    sources: [{ name: 'portseattle.org: train guide', url: 'https://www.portseattle.org/blog/users-guide-train-sea-airport' }],
    terminals: [
      { name: 'Concourse A', codes: ['A'] },
      { name: 'Concourse B', codes: ['B'] },
      { name: 'Concourses C and D', codes: ['C', 'D'] },
      { name: 'North Satellite', codes: ['N'] },
      { name: 'South Satellite', codes: ['S'] },
    ],
    airside: [
      {
        names: ['Concourse A', 'Concourse B', 'Concourses C and D', 'North Satellite', 'South Satellite'],
        how: { text: 'All airlines at SEA are connected after security, so you don’t go through TSA screening again for your next flight. Trains reach the N and S gates.', src: 0 },
      },
    ],
    facts: [{ text: 'All airlines at SEA are connected after security, so you don’t go through TSA screening again for your next flight. Trains reach the N and S gates.', src: 0 }],
  },
  EWR: {
    checked: ISO,
    sources: [{ name: 'newarkairport.com: connections guide', url: 'https://www.newarkairport.com/flights/connections-guide' }],
    terminals: ['A', 'B', 'C'].map((t) => ({ name: `Terminal ${t}`, codes: [t] })),
    pairs: {
      'Terminal A|Terminal C': [
        { text: 'United customers arriving on a domestic flight in Terminal A or C with a connection in either terminal don’t go through TSA again: United’s free shuttle bus runs between Gate A28 and Gate C71, 3:30 a.m. to 11 p.m. (United sets the times).', src: 0 },
        { text: 'Otherwise, AirTrain Newark is free between terminals; allow extra time, as many connecting passengers go through TSA screening again.', src: 0 },
      ],
      'Terminal A|Terminal B': [{ text: 'United’s shuttle to Terminal B (gates B60–B68) runs one way from Gate A28 or C71, 1 p.m. to 11 p.m. Otherwise ride the AirTrain and go through TSA again.', src: 0 }],
      'Terminal B|Terminal C': [{ text: 'United’s shuttle to Terminal B (gates B60–B68) runs one way from Gate A28 or C71, 1 p.m. to 11 p.m. Otherwise ride the AirTrain and go through TSA again.', src: 0 }],
    },
    facts: [
      { text: 'AirTrain Newark is free between terminals; for Terminal A, ride to the Terminal A station, then take the shuttle bus or walk the covered path (about 15 minutes). Allow extra time: many connecting passengers go through TSA screening again.', src: 0 },
      { text: 'United runs a free airside shuttle bus between Terminals A and C (Gates A28 and C71), with no second TSA check for its domestic arrivals.', src: 0 },
    ],
    fromAbroad: { text: 'After arriving from abroad: clear customs, collect and re-check your bags, then go through security again.', src: 0 },
  },
  PHX: {
    checked: ISO,
    sources: [{ name: 'skyharbor.com: transferring', url: 'https://www.skyharbor.com/flying-to-phx/transferring/' }],
    terminals: [
      { name: 'Terminal 3', codes: ['3'] },
      { name: 'Terminal 4', codes: ['4'] },
    ],
    facts: [
      { text: 'The PHX Sky Train runs between Terminals 3 and 4 (from Level 4 in Terminal 3). Allow time to change terminals and go through security for your next flight; same-airline connections may keep you behind security.', src: 0 },
    ],
  },
  IAH: {
    checked: ISO,
    sources: [{ name: 'fly2houston.com: connecting passengers', url: 'https://www.fly2houston.com/iah/connecting-passengers/' }],
    terminals: ['A', 'B', 'C', 'D', 'E'].map((t) => ({ name: `Terminal ${t}`, codes: [t] })),
    airside: [
      {
        names: ['Terminal A', 'Terminal B', 'Terminal C', 'Terminal D', 'Terminal E'],
        how: { text: 'The above-ground Skyway train runs between the terminals inside security. (The underground Subway runs outside security.)', src: 0 },
      },
    ],
    facts: [{ text: 'The above-ground Skyway train runs between the terminals inside security. The underground Subway runs between them outside security.', src: 0 }],
  },
};

/** "Terminal 2" / "T2" / "term. b" / " 2 " → "2" / "B". */
export function normTerminal(t: string | undefined | null): string {
  if (!t) return '';
  return t
    .trim()
    .toUpperCase()
    .replace(/^TERM(INAL)?\.?\s*/, '')
    .replace(/^T(?=\d)/, '')
    .trim();
}

/** Our terminal name for a flight-data terminal at an airport, or '' when we can't tell. */
export function terminalName(code: string, terminal: string | undefined | null): string {
  const t = TERMINAL_TRANSFERS[code];
  const n = normTerminal(terminal);
  if (!t?.terminals || !n) return '';
  const hit = t.terminals.find((x) => x.codes.includes(n) || x.name.toUpperCase() === (terminal ?? '').trim().toUpperCase());
  return hit?.name ?? '';
}

/** Terminals to offer in pickers (the layover tool): those our checked data names. */
export function pickableTerminals(code: string, names: string[]): string[] {
  const known = TERMINAL_TRANSFERS[code]?.terminals?.map((t) => t.name) ?? [];
  return names.filter((n) => known.includes(n));
}

export type ConnectionHelp = {
  code: string;
  /** Our names for the two terminals, when flight data or the person gave them and we know them. */
  from?: string;
  to?: string;
  /** True / false only when the airport's page says the two are (or a fact says they stay) inside security. */
  airside?: boolean;
  lines: string[];
  sources: Source[];
  checked: string;
};

/**
 * What the airport's own site says about getting from terminal `inT` to `outT` (flight-data codes or our names).
 * `fromAbroad`: the first flight arrives from another country at a US airport, so customs comes first and the
 * airside facts don't apply; only the airport's own from-abroad line shows. Null when we have nothing verified.
 */
export function connectionHelp(code: string, inT?: string | null, outT?: string | null, fromAbroad = false): ConnectionHelp | null {
  const t = TERMINAL_TRANSFERS[code];
  if (!t) return null;
  const from = terminalName(code, inT) || undefined;
  const to = terminalName(code, outT) || undefined;
  const picked: Fact[] = [];
  let airside: boolean | undefined;
  if (fromAbroad) {
    if (!t.fromAbroad || (to && t.fromAbroadAt && !t.fromAbroadAt.includes(to))) return null;
    picked.push(t.fromAbroad);
  } else if (from && to) {
    const group = from !== to ? t.airside?.find((g) => g.names.includes(from) && g.names.includes(to)) : undefined;
    const pair = t.pairs?.[`${from}|${to}`] ?? t.pairs?.[`${to}|${from}`];
    if (group) {
      airside = true;
      picked.push(group.how);
    }
    if (pair) picked.push(...pair);
    if (!picked.length && from !== to) picked.push(...t.facts);
  } else {
    picked.push(...t.facts);
  }
  if (!picked.length) return null;
  const used = [...new Set(picked.map((f) => f.src))].sort();
  return { code, from, to, airside, lines: picked.map((f) => f.text), sources: used.map((i) => t.sources[i]), checked: t.checked };
}

/** Plain text for Ask AI: every verified fact at the airport, its sources and date. */
export function connectionFactsText(code: string): string {
  const t = TERMINAL_TRANSFERS[code];
  if (!t) return '';
  const all = [...t.facts, ...(t.airside ?? []).map((g) => g.how), ...Object.values(t.pairs ?? {}).flat(), ...(t.fromAbroad ? [t.fromAbroad] : [])];
  const seen = new Set<string>();
  const lines = all.filter((f) => !seen.has(f.text) && seen.add(f.text)).map((f) => `- ${f.text} [${t.sources[f.src].url}]`);
  return `Changing terminals at ${code} (from the airport's own site, checked ${t.checked}):\n${lines.join('\n')}`;
}

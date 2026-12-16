/**
 * How you get between two terminals when you change planes, for the airports with full guides
 * (airport-details-data.ts). Terminal names must match that file's `terminals[].name` exactly.
 *
 * `airside` lists the groups of terminals joined inside security: within a group you stay airside; between groups you
 * leave security, ride `outside`, and go through security again. Checked 16 December 2026 against the airport's own
 * page where it says so (`source`); the rest follow the terminal notes in our airport guides. No React: Ask AI and
 * the API can import it.
 */

export type TerminalTransfers = {
  /** Terminals joined after security. A terminal in no group stands alone. */
  airside: string[][];
  /** How you move inside security: "the Plane Train". */
  inside?: string;
  /** How you move outside security: "the free AirTrain". */
  outside?: string;
  /** Extra minutes we add for a change inside / outside security (on top of the usual connection). */
  insideMins?: number;
  outsideMins?: number;
  /** Terminals that are check-in halls only, left out of the pickers. */
  landsideOnly?: string[];
  /** A pair-specific line, keyed "A|B" in either order. */
  pairNotes?: Record<string, string>;
  source?: { name: string; url: string };
};

export const TRANSFERS_CHECKED = 'December 2026';

export const TERMINAL_TRANSFERS: Record<string, TerminalTransfers> = {
  SAN: {
    airside: [['Terminal 2 East', 'Terminal 2 West']],
    inside: 'the walkway between Terminal 2 East and West',
    outside: 'the free Inter-Terminal Shuttle (4 a.m.–2 a.m.)',
    insideMins: 10,
    outsideMins: 40,
    source: { name: 'san.org: shuttles', url: 'https://www.san.org/to-from/Shuttles' },
  },
  ATL: {
    airside: [['Concourses T, A, B', 'Concourse C', 'Concourses D, E', 'International Terminal and Concourse F']],
    inside: 'the Plane Train (every 2 minutes) or the Transportation Mall walkway',
    insideMins: 15,
    landsideOnly: ['Domestic Terminal (North and South)'],
  },
  DFW: { airside: [['Terminal A', 'Terminal B', 'Terminal C', 'Terminal D', 'Terminal E']], inside: 'Skylink (every 2 minutes, about 7 minutes end to end)', insideMins: 15 },
  DEN: { airside: [['Concourse A', 'Concourse B', 'Concourse C']], inside: 'the train under the airfield', insideMins: 15 },
  ORD: {
    airside: [['Terminal 1', 'Terminal 2', 'Terminal 3']],
    inside: 'the walkways between Terminals 1, 2 and 3',
    outside: 'the Terminal Transfer Bus for connecting passengers (show your boarding pass) or the free 24-hour ATS train',
    insideMins: 15,
    outsideMins: 45,
    source: { name: 'flychicago.com: connecting travelers', url: 'https://www.flychicago.com/ohare/tofrom/connecting' },
  },
  LAX: {
    airside: [['Terminal 1', 'Terminal 2', 'Terminal 3', 'Terminal 4', 'Terminal 5', 'Terminal 6', 'Terminals 7 and 8', 'Tom Bradley International (B)']],
    inside: 'the walkways that join every terminal after security (Terminal 1 to 8 is about 2 miles on foot)',
    outside: 'the airport’s connection shuttles',
    insideMins: 25,
    source: { name: 'flylax.com: inter-terminal connections', url: 'https://www.flylax.com/inter-terminal-connections' },
  },
  JFK: { airside: [], outside: 'the free AirTrain JFK', outsideMins: 45 },
  LAS: {
    airside: [['Terminal 1 (A, B, C, D gates)', 'Terminal 3 (D and E gates)']],
    inside: 'the trams after security: Blue Line from Terminal 1 to the D gates, Red Line from the D gates to Terminal 3',
    insideMins: 20,
    source: { name: 'harryreidairport.com: D gates', url: 'https://harryreidairport.com/Terminals/DGates' },
  },
  MCO: {
    airside: [],
    outside: 'the Terminal Link train between Terminals A/B and C (or the shuttle bus)',
    outsideMins: 45,
    pairNotes: { 'Terminal A (gates 1–59)|Terminal B (gates 70–129)': 'Terminals A and B share one building, but each gate area has its own security: leave one, walk across, and go through security again.' },
    source: { name: 'flymco.com: domestic connections', url: 'https://flymco.com/connect-transfer/domestic-connections/' },
  },
  CLT: { airside: [['Concourse A', 'Concourses B and C', 'Concourse D', 'Concourse E']], inside: 'the central atrium on foot', insideMins: 10 },
  MIA: { airside: [['North Terminal (Concourse D)', 'Central Terminal (E, F, G)', 'South Terminal (H, J)']], inside: 'the walkways after security (Skytrain along Concourse D)', insideMins: 20 },
  SEA: { airside: [['Concourse A', 'Concourse B', 'Concourses C and D', 'North Satellite', 'South Satellite']], inside: 'the SEA Underground train and walkways', insideMins: 15 },
  SFO: {
    airside: [['Harvey Milk Terminal 1', 'Terminal 2', 'Terminal 3', 'International (A and G)']],
    inside: 'the walkways that join every terminal after security',
    outside: 'the free AirTrain',
    insideMins: 20,
    pairNotes: { 'Harvey Milk Terminal 1|Terminal 3': 'Inside security this means walking through Terminal 2 or the International Terminal; allow 20–30 minutes.' },
  },
  EWR: { airside: [], outside: 'AirTrain Newark', outsideMins: 45 },
  PHX: { airside: [], outside: 'the free PHX Sky Train', outsideMins: 40 },
  IAH: { airside: [['Terminal A', 'Terminal B', 'Terminal C', 'Terminal D', 'Terminal E']], inside: 'the Skyway train (every 2 minutes)', insideMins: 15 },
  BOS: {
    airside: [['Terminal B', 'Terminal C', 'Terminal E']],
    inside: 'the walkways between Terminals B, C and E',
    outside: 'the free Massport terminal shuttle bus',
    insideMins: 15,
    outsideMins: 40,
    pairNotes: { 'Terminal A|Terminal E': 'Delta runs its own shuttle bus between Terminals A and E for Delta connections (from gate E13, 4:30 a.m.–10:30 p.m.).' },
  },
};

export type Transfer = { mins: number; airside: boolean; step: string; note?: string; source?: { name: string; url: string } };

/** Terminals to offer in the pickers for an airport (check-in-only halls left out). */
export function pickableTerminals(code: string, names: string[]): string[] {
  const t = TERMINAL_TRANSFERS[code];
  return t ? names.filter((n) => !t.landsideOnly?.includes(n)) : [];
}

/**
 * What the change from terminal `a` to `b` takes. `afterCustoms`: arriving from abroad at a US airport, where you
 * come out landside after customs and go through security anyway, so only the ride counts.
 */
export function terminalTransfer(code: string, a: string, b: string, afterCustoms = false): Transfer | null {
  const t = TERMINAL_TRANSFERS[code];
  if (!t || !a || !b) return null;
  const note = t.pairNotes?.[`${a}|${b}`] ?? t.pairNotes?.[`${b}|${a}`];
  if (a === b) return { mins: 0, airside: true, step: `Both flights use ${a}: stay inside and walk to your gate.`, source: t.source };
  const joined = t.airside.some((g) => g.includes(a) && g.includes(b));
  if (afterCustoms) {
    const step = joined
      ? `After customs, go through security again, then take ${t.inside ?? 'the walkways'} to ${b}.`
      : `After customs, take ${t.outside ?? 'the airport shuttle'} to ${b} and go through security again there.`;
    return { mins: 15, airside: joined, step, note, source: t.source };
  }
  if (joined && !note?.startsWith('Terminals A and B share')) {
    return { mins: t.insideMins ?? 15, airside: true, step: `${a} to ${b} is inside security: take ${t.inside ?? 'the walkways'}. No second security check.`, note, source: t.source };
  }
  return {
    mins: t.outsideMins ?? 45,
    airside: false,
    step: `${a} and ${b} aren’t joined inside security: leave the secure area, take ${t.outside ?? 'the airport shuttle'}, and go through security again at ${b}.`,
    note,
    source: t.source,
  };
}

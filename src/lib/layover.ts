/**
 * Layover checker rules of thumb (checked December 2026). Airlines and airports set legal minimum connection
 * times; these are the comfortable times we suggest on top, by the kind of connection. No live data: the
 * verdict comes from the connection type, a terminal change, separate tickets and the time between flights.
 */

export type Leg = 'domestic' | 'international';
export type LayoverInput = {
  /** True when the connecting airport is in the United States. */
  inUS: boolean;
  arriving: Leg;
  leaving: Leg;
  minutes: number;
  terminalChange: boolean;
  separateTickets: boolean;
  /** The real change between two picked terminals (terminal-transfers.ts); replaces terminalChange when set. */
  transfer?: { mins: number; step: string };
};

export type Verdict = 'too-short' | 'tight' | 'ok' | 'comfortable';

export const VERDICTS: Record<Verdict, { label: string; dot: string; text: string }> = {
  'too-short': { label: 'Too short', dot: '🔴', text: 'Very likely to miss it. Look for a later flight, or ask the airline before you book.' },
  tight: { label: 'Tight', dot: '🟠', text: 'Doable if everything runs on time. Sit near the front and go straight there.' },
  ok: { label: 'OK', dot: '🟡', text: 'Enough time for most connections, with a little room for a delay.' },
  comfortable: { label: 'Comfortable', dot: '🟢', text: 'Plenty of time, even with a short delay.' },
};

/** [tight from, ok from, comfortable from] in minutes, and what the connection involves. */
export function layoverNeeds(i: LayoverInput): { bands: [number, number, number]; steps: string[] } {
  const steps: string[] = [];
  let bands: [number, number, number];
  if (i.inUS && i.arriving === 'international') {
    bands = [75, 105, 150];
    steps.push('Passport control and customs at your first US airport, even if you’re flying on.', 'Collect checked bags, clear customs, then drop them at the connection belt.', 'Go through security again.');
  } else if (i.arriving === 'international' || i.leaving === 'international') {
    bands = i.inUS ? [45, 70, 110] : [50, 75, 120];
    steps.push(i.inUS ? 'Walk to the international gates; you may need to go through security again if you change terminals.' : 'Transfer security, and passport control if you’re entering or leaving a passport-free zone like Schengen.');
  } else {
    bands = [35, 50, 75];
    steps.push('Walk from your arrival gate to the next one: bags are checked through on one ticket.');
  }
  if (i.transfer) {
    bands = bands.map((b) => b + i.transfer!.mins) as [number, number, number];
    // Arriving from abroad in the US the transfer step already says where security comes, so it replaces that step.
    const again = steps.indexOf('Go through security again.');
    if (again >= 0 && /security again/.test(i.transfer.step)) steps.splice(again, 1);
    steps.push(i.transfer.step);
  } else if (i.terminalChange) {
    bands = bands.map((b) => b + 30) as [number, number, number];
    steps.push('Change terminals by train, bus or walkway, and often security again.');
  }
  if (i.separateTickets) {
    const base = i.arriving === 'international' || i.leaving === 'international' ? 240 : 180;
    bands = [Math.max(bands[0], base - 60), Math.max(bands[1], base), Math.max(bands[2], base + 60)];
    steps.push('Collect your bags, leave the secure area and check in again: bag drop usually closes 45–60 minutes before departure.', 'If the first flight is late and you miss the second, the second airline doesn’t have to help: you may need a new ticket.');
  }
  return { bands, steps };
}

export function layoverVerdict(i: LayoverInput): Verdict {
  const [tight, ok, comfy] = layoverNeeds(i).bands;
  if (i.minutes < tight) return 'too-short';
  if (i.minutes < ok) return 'tight';
  if (i.minutes < comfy) return 'ok';
  return 'comfortable';
}

/**
 * Rough free time in town on a long layover: time between flights, less about an hour to get out, the trip
 * in and back (45 minutes each way unless we know better), and getting back 2 hours (domestic) or 3 hours
 * (international) before the next flight. Null when it isn't worth leaving.
 */
export function timeInTown(i: LayoverInput, travelEachWay = 45): number | null {
  const back = i.leaving === 'international' ? 180 : 120;
  const out = i.inUS && i.arriving === 'international' ? 75 : 45;
  const free = i.minutes - out - 2 * travelEachWay - back;
  return free >= 120 ? free : null;
}

/** Transit and entry notes for US passport holders at the connecting country, by ISO code. */
export const TRANSIT_NOTES: Record<string, string> = {
  US: 'There’s no airside transit in the US: anyone connecting here enters the country, so travellers from other countries need an ESTA or a visa even to change planes.',
  CA: 'Travellers from most other countries need an eTA or a visa even to connect in Canada; US citizens don’t.',
  GB: 'You only need a UK ETA if you go through UK border control, for example to change airports or leave the airport.',
  CN: 'US passport holders can leave the airport for up to 240 hours without a visa when flying on to a third country.',
};

export const SCHENGEN_NOTE = 'Entering the Schengen area at your connection means passport control there, and the EU’s Entry/Exit System registers your fingerprints and photo the first time: allow extra time.';

/**
 * Points tools: what a point is worth, what a redemption gets you, how points move between programs,
 * and how far you are from status. Bundled data only, so the calculators cost nothing to run.
 *
 * The values here are our own estimates (December 2026), not anyone else's published valuations: a
 * cautious figure for what a point usually gets when it's used well on flights or hotels, rounded to
 * the nearest tenth of a cent. A point used for cash back or gift cards is usually worth less, and a
 * great business class award can be worth much more.
 */
import { REWARDS, type RewardsProgram } from './rewards-data';

/** Cents a point, by rewards id. */
export const POINT_VALUES: Record<string, number> = {
  // Airlines
  alaska: 1.4,
  american: 1.4,
  united: 1.2,
  delta: 1.1,
  'flying-blue': 1.3,
  aeroplan: 1.5,
  'british-airways': 1.4,
  'virgin-atlantic': 1.3,
  southwest: 1.3,
  jetblue: 1.3,
  emirates: 1.0,
  qatar: 1.4,
  singapore: 1.3,
  cathay: 1.3,
  lifemiles: 1.5,
  turkish: 1.3,
  ana: 1.4,
  iberia: 1.4,
  // Hotels
  marriott: 0.75,
  hilton: 0.5,
  hyatt: 1.8,
  ihg: 0.55,
  accor: 2,
  wyndham: 0.9,
  choice: 0.6,
  // Card points
  'amex-mr': 1.6,
  'chase-ur': 1.6,
  'capital-one-miles': 1.5,
  'citi-ty': 1.5,
  'bilt-points': 1.6,
};

/** The least a card point should be worth, and how you get it, so nobody redeems below it. */
export const POINT_FLOORS: Record<string, { cents: number; how: string }> = {
  'chase-ur': { cents: 1, how: 'as cash back' },
  'capital-one-miles': { cents: 1, how: 'to wipe travel off your statement' },
  'amex-mr': { cents: 1, how: 'on flights booked through Amex Travel' },
  'citi-ty': { cents: 1, how: 'on travel booked through Citi Travel' },
  accor: { cents: 2, how: 'off a stay: 2,000 points take €40 off the bill' },
};

export const pointValue = (id: string | undefined | null) => (id ? POINT_VALUES[id] : undefined);

/** Programs with a value, in the guide order, for pickers. */
export const valuedPrograms = (): RewardsProgram[] => REWARDS.filter((r) => POINT_VALUES[r.id] !== undefined);

/** "$1,234" for a dollar amount. */
export const dollars = (n: number) => `${n < -0.5 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
/** "1.6¢". */
export const centsLabel = (c: number) => `${c >= 10 ? c.toFixed(0) : Math.abs(c * 10 - Math.round(c * 10)) > 0.01 && c < 1 ? c.toFixed(2) : c.toFixed(1)}¢`;
export const pointsLabel = (n: number) => Math.round(n).toLocaleString('en-US');

/** What a balance is worth at our value. */
export const worth = (id: string, balance: number) => ((POINT_VALUES[id] ?? 0) * balance) / 100;

// ── Redemption value ──────────────────────────────────────────────────────────────────────────────

export type Verdict = 'great' | 'good' | 'fair' | 'poor';

export type Redemption = {
  /** Cents a point you'd get. */
  cents: number;
  verdict: Verdict;
  /** Our value for the program, when we have one. */
  value?: number;
  /** What the same points would be worth at our value. */
  pointsWorth?: number;
};

/**
 * Cents a point for a redemption: the cash price you'd otherwise pay, less the taxes and fees you still
 * pay on the award, over the points it takes. Compared with our value for the program.
 */
export function redemption(cash: number, points: number, fees: number, programId?: string): Redemption | null {
  if (!(cash > 0) || !(points > 0)) return null;
  const cents = (Math.max(0, cash - (fees || 0)) / points) * 100;
  const value = pointValue(programId);
  const ref = value ?? 1.3;
  const verdict: Verdict = cents >= ref * 1.5 ? 'great' : cents >= ref ? 'good' : cents >= ref * 0.7 ? 'fair' : 'poor';
  return { cents, verdict, value, pointsWorth: value ? (points * value) / 100 : undefined };
}

export const VERDICT_TEXT: Record<Verdict, string> = {
  great: 'A great use of points',
  good: 'A good use of points',
  fair: 'About break-even',
  poor: 'Better to pay cash and keep the points',
};

// ── Transfers ─────────────────────────────────────────────────────────────────────────────────────

/** "1:1" → 1, "5:4" → 0.8, "1:2" → 2, "varies" → null. "1:1 (4:3 from Preferred)" reads the first. */
export function ratioOf(ratio: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/.exec(ratio);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a > 0 && b > 0 ? b / a : null;
}

export type TransferRow = { to: string; ratio: string; rate: number | null; get: number | null };

/**
 * What `amount` card points become at each partner, a transfer bonus applied. Partners we value come
 * first, by what the points would be worth there (so 1:2 into a cheap hotel currency doesn't top the
 * list), then the rest by rate.
 */
export function transferTable(from: RewardsProgram, amount: number, bonusPct = 0): TransferRow[] {
  const rows = (from.transfers ?? []).map((t) => {
    const rate = ratioOf(t.ratio);
    return { to: t.to, ratio: t.ratio, rate, get: rate === null ? null : Math.floor(amount * rate * (1 + bonusPct / 100)) };
  });
  const value = (r: TransferRow) => (r.get !== null && POINT_VALUES[r.to] !== undefined ? worth(r.to, r.get) : -1);
  return rows.sort((a, b) => value(b) - value(a) || (b.rate ?? -1) - (a.rate ?? -1));
}

// ── Status ────────────────────────────────────────────────────────────────────────────────────────

/**
 * One number per tier for the status calculator: the main way to qualify in each program, read from
 * the tier rules in rewards-data.ts. Programs where status comes from several mixed measures at once
 * (Flying Blue's XP) are left out.
 */
export const STATUS_GOALS: Record<string, { unit: string; goals: Record<string, number>; note?: string }> = {
  alaska: { unit: 'status points', goals: { Silver: 20000, Gold: 40000, Platinum: 80000, Titanium: 135000 } },
  american: { unit: 'Loyalty Points', goals: { Gold: 40000, Platinum: 75000, 'Platinum Pro': 125000, 'Executive Platinum': 200000 } },
  united: {
    unit: 'PQP',
    goals: { 'Premier Silver': 6000, 'Premier Gold': 12000, 'Premier Platinum': 18000, 'Premier 1K': 28000 },
    note: 'Counts the PQP-only way to each tier in 2026. With enough flights, you need fewer PQP.',
  },
  delta: { unit: 'MQDs', goals: { 'Silver Medallion': 5000, 'Gold Medallion': 10000, 'Platinum Medallion': 15000, 'Diamond Medallion': 28000 } },
  aeroplan: { unit: 'SQC', goals: { '25K': 25000, '35K': 35000, '50K': 50000, '75K': 75000, 'Super Elite': 125000 } },
  'british-airways': { unit: 'Tier Points', goals: { Bronze: 3500, Silver: 7500, Gold: 20000 } },
  'virgin-atlantic': { unit: 'Tier Points', goals: { Silver: 400, Gold: 1000 } },
  southwest: { unit: 'TQPs', goals: { 'A-List': 35000, 'A-List Preferred': 70000 } },
  jetblue: { unit: 'tiles', goals: { 'Mosaic 1': 50, 'Mosaic 2': 100, 'Mosaic 3': 150, 'Mosaic 4': 250 } },
  marriott: { unit: 'nights', goals: { 'Silver Elite': 10, 'Gold Elite': 25, 'Platinum Elite': 50, 'Titanium Elite': 75, 'Ambassador Elite': 100 } },
  hilton: { unit: 'nights', goals: { Silver: 10, Gold: 25, Diamond: 50, 'Diamond Reserve': 80 } },
  hyatt: { unit: 'nights', goals: { Discoverist: 10, Explorist: 30, Globalist: 60 } },
  ihg: { unit: 'nights', goals: { 'Silver Elite': 10, 'Gold Elite': 20, 'Platinum Elite': 40, 'Diamond Elite': 70 } },
  accor: { unit: 'Status Points', goals: { Silver: 2000, Gold: 7000, Platinum: 14000, Diamond: 26000 } },
  'bilt-points': { unit: 'points', goals: { Silver: 50000, Gold: 125000, Platinum: 200000 } },
};

export const statusPrograms = () => REWARDS.filter((r) => STATUS_GOALS[r.id]);

/**
 * Points deals: award fares shown like cash deals (a photo, the route, points + taxes, Save to a trip),
 * plus what makes an award worth acting on: when the seats were found, how many are left, what the same
 * flight costs in cash (so what each point is worth), and how the traveller's own Wallet can book it.
 *
 * SAMPLE DATA for now, so the design can be seen: these are not live seats. The shape is a PointsDeal
 * (a FlightDeal with `points`, `pointsProgram` and `price` = taxes in USD, plus seats, foundAt and cash),
 * so a real award feed (seats.aero or similar, once licensed) can replace `samplePointsDeals()` without
 * touching the cards, filters or alerts.
 */
import { resolvePlace } from './geo';
import { redemption, ratioOf, type Redemption } from './points';
import { REWARDS } from './rewards-data';
import { fullName, rewardsById } from './rewards';
import { BANK_CURRENCIES, type Wallet } from './wallet';
import type { FlightDeal } from './deals';

export type PointsDeal = FlightDeal & {
  points: number;
  pointsProgram: string;
  /** "Feb to Apr": when seats like this have tended to show up. */
  window: string;
  /** Award seats left at this price, as the airline shows them (9 = "9 or more"). */
  seats: number;
  /** When the seats were last seen (ISO time). */
  foundAt: string;
  /** The cash fare for the same flight and cabin, in USD, for the value of a point. */
  cash: number;
};

type Sample = Omit<PointsDeal, 'id' | 'from' | 'fromCity' | 'depart' | 'return' | 'foundAt'> & {
  /** Days from today to the example departure, and the trip length (0 = one way). */
  inDays: number;
  nights: number;
  /** Hours since the seats were seen. */
  hoursAgo: number;
};

const SAMPLES: Sample[] = [
  { to: 'HND', toCity: 'Tokyo', country: 'Japan', airline: 'Japan Airlines', airlineCode: 'JL', stops: 0, cabin: 'Business', price: 40, points: 60000, pointsProgram: 'american', inDays: 62, nights: 0, window: 'Feb to Apr', seats: 2, hoursAgo: 3, cash: 4600 },
  { to: 'LHR', toCity: 'London', country: 'United Kingdom', airline: 'Virgin Atlantic', airlineCode: 'VS', stops: 0, cabin: 'Business', price: 385, points: 50000, pointsProgram: 'virgin-atlantic', inDays: 48, nights: 0, window: 'Jan to Mar', seats: 4, hoursAgo: 1, cash: 3900 },
  { to: 'CDG', toCity: 'Paris', country: 'France', airline: 'Air France', airlineCode: 'AF', stops: 0, cabin: 'Economy', price: 190, points: 30000, pointsProgram: 'flying-blue', inDays: 75, nights: 7, window: 'This month’s Promo Rewards', seats: 9, hoursAgo: 6, cash: 980 },
  { to: 'DOH', toCity: 'Doha', country: 'Qatar', airline: 'Qatar Airways', airlineCode: 'QR', stops: 0, cabin: 'Business', price: 120, points: 70000, pointsProgram: 'british-airways', inDays: 90, nights: 0, window: 'Most months', seats: 1, hoursAgo: 11, cash: 5200 },
  { to: 'HNL', toCity: 'Honolulu', country: 'United States', airline: 'Alaska Airlines', airlineCode: 'AS', stops: 0, cabin: 'Economy', price: 11, points: 25000, pointsProgram: 'alaska', inDays: 40, nights: 6, window: 'Weekdays, most of the year', seats: 7, hoursAgo: 2, cash: 520 },
  { to: 'FRA', toCity: 'Frankfurt', country: 'Germany', airline: 'Lufthansa', airlineCode: 'LH', stops: 1, cabin: 'Business', price: 95, points: 70000, pointsProgram: 'aeroplan', inDays: 33, nights: 0, window: 'Two weeks out', seats: 2, hoursAgo: 20, cash: 3600 },
  { to: 'CUN', toCity: 'Cancún', country: 'Mexico', airline: 'Southwest Airlines', airlineCode: 'WN', stops: 0, cabin: 'Economy', price: 84, points: 18400, pointsProgram: 'southwest', inDays: 26, nights: 5, window: 'Sales most weeks', seats: 9, hoursAgo: 4, cash: 410 },
  { to: 'SYD', toCity: 'Sydney', country: 'Australia', airline: 'Qantas', airlineCode: 'QF', stops: 0, cabin: 'Business', price: 60, points: 80000, pointsProgram: 'american', inDays: 120, nights: 0, window: 'Close to departure', seats: 2, hoursAgo: 30, cash: 6800 },
  { to: 'NRT', toCity: 'Tokyo', country: 'Japan', airline: 'ANA', airlineCode: 'NH', stops: 0, cabin: 'First', price: 210, points: 110000, pointsProgram: 'aeroplan', inDays: 150, nights: 0, window: 'Around 2 weeks out', seats: 1, hoursAgo: 9, cash: 14500 },
  { to: 'AMS', toCity: 'Amsterdam', country: 'Netherlands', airline: 'KLM', airlineCode: 'KL', stops: 1, cabin: 'Premium economy', price: 160, points: 45000, pointsProgram: 'flying-blue', inDays: 95, nights: 0, window: 'Promo Rewards, most months', seats: 5, hoursAgo: 14, cash: 1650 },
  { to: 'LIS', toCity: 'Lisbon', country: 'Portugal', airline: 'United', airlineCode: 'UA', stops: 1, cabin: 'Economy', price: 6, points: 30000, pointsProgram: 'united', inDays: 70, nights: 9, window: 'Saver space, off-season', seats: 6, hoursAgo: 26, cash: 890 },
  { to: 'ATH', toCity: 'Athens', country: 'Greece', airline: 'Delta', airlineCode: 'DL', stops: 1, cabin: 'Business', price: 6, points: 95000, pointsProgram: 'delta', inDays: 160, nights: 0, window: 'Flash sales', seats: 3, hoursAgo: 40, cash: 4200 },
  { to: 'SJD', toCity: 'Los Cabos', country: 'Mexico', airline: 'Alaska Airlines', airlineCode: 'AS', stops: 0, cabin: 'Business', price: 30, points: 15000, pointsProgram: 'alaska', inDays: 21, nights: 4, window: 'Midweek', seats: 3, hoursAgo: 5, cash: 690 },
  { to: 'BOS', toCity: 'Boston', country: 'United States', airline: 'JetBlue', airlineCode: 'B6', stops: 0, cabin: 'Business', price: 6, points: 45000, pointsProgram: 'jetblue', inDays: 55, nights: 0, window: 'Fares tied to cash prices', seats: 4, hoursAgo: 8, cash: 780 },
  { to: 'YVR', toCity: 'Vancouver', country: 'Canada', airline: 'Air Canada', airlineCode: 'AC', stops: 0, cabin: 'Economy', price: 45, points: 12500, pointsProgram: 'aeroplan', inDays: 35, nights: 3, window: 'Most weeks', seats: 9, hoursAgo: 12, cash: 340 },
  { to: 'LHR', toCity: 'London', country: 'United Kingdom', airline: 'British Airways', airlineCode: 'BA', stops: 0, cabin: 'Premium economy', price: 420, points: 39000, pointsProgram: 'british-airways', inDays: 110, nights: 0, window: 'Off-peak dates', seats: 2, hoursAgo: 18, cash: 1900 },
];

const isoIn = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

/** The sample deals, leaving from `home` (an IATA code) when given, else Los Angeles. */
/** Reads places (geo.ts): the page calling it imports '@/lib/geo-now'. */
export function samplePointsDeals(home?: string): PointsDeal[] {
  const from = home && /^[A-Z]{3}$/.test(home) ? home : 'LAX';
  const fromCity = resolvePlace(from)?.name ?? from;
  return SAMPLES.filter((s) => s.to !== from).map(({ inDays, nights, hoursAgo, ...s }, i) => ({
    ...s,
    id: `pts-${from}-${s.to}-${i}`,
    from,
    fromCity,
    depart: isoIn(inDays),
    return: nights ? isoIn(inDays + nights) : '',
    // Round to the hour so the cards don't tick over on every render.
    foundAt: new Date(Math.floor(Date.now() / 36e5) * 36e5 - hoursAgo * 36e5).toISOString(),
  }));
}

/** "60,000 pts". */
export const pointsText = (n: number) => `${n.toLocaleString('en-US')} pts`;
/** "60k" for tight spaces. */
export const pointsShort = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k`.replace('.0k', 'k') : `${n}`);

/** "Found 3h ago", "Found yesterday", "Found 3 days ago". */
export function foundAgo(iso: string, now = Date.now()): string {
  const h = Math.max(0, Math.floor((now - Date.parse(iso)) / 36e5));
  if (h < 1) return 'Found just now';
  if (h < 24) return `Found ${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Found yesterday' : `Found ${d} days ago`;
}

/** "Last seat", "2 seats left", "9+ seats". */
export const seatsText = (n: number) => (n >= 9 ? '9+ seats' : n === 1 ? 'Last seat' : `${n} seats left`);

/** What each point gets on this award, against the cash fare. */
export const dealValue = (d: PointsDeal): Redemption | null => redemption(d.cash, d.points, d.price, d.pointsProgram);

// ── Booking it with your own points ───────────────────────────────────────────────────────────────

/** Short bank names for "Amex → Flying Blue". */
const BANK_SHORT: Record<string, string> = {
  'amex-mr': 'Amex',
  'chase-ur': 'Chase',
  'capital-one-miles': 'Capital One',
  'citi-ty': 'Citi',
  'bilt-points': 'Bilt',
};

export type BookPath = {
  /** "held": you're in the program; "transfer": a bank currency you earn moves in. */
  kind: 'held' | 'transfer';
  /** The program or bank currency id it comes from. */
  from: string;
  /** "You have Flying Blue" / "Amex → Flying Blue" (the ratio shown when it isn't 1:1). */
  label: string;
  /** Your balance, in the deal's program's points (after the transfer ratio), when you've typed it in. */
  have?: number;
};

/**
 * How the traveller could book an award in `programId` from their Wallet: the program itself when
 * they're a member, else each bank currency their cards earn that transfers in. Best first: enough
 * points, then the most points.
 */
export function bookPaths(programId: string, wallet: Wallet | null | undefined): BookPath[] {
  if (!wallet) return [];
  const program = rewardsById(programId);
  if (!program) return [];
  const balance = (id: string) => wallet.points.find((p) => p.id === id)?.balance;
  const out: BookPath[] = [];
  if (wallet.programs.some((p) => p.id === programId) || balance(programId) !== undefined) {
    out.push({ kind: 'held', from: programId, label: `You have ${program.name}`, have: balance(programId) });
  }
  for (const bank of BANK_CURRENCIES) {
    if (!bank.cards.some((c) => wallet.cards.includes(c)) && balance(bank.id) === undefined) continue;
    const t = REWARDS.find((r) => r.id === bank.id)?.transfers?.find((x) => x.to === programId);
    if (!t) continue;
    const rate = ratioOf(t.ratio);
    const b = balance(bank.id);
    out.push({
      kind: 'transfer',
      from: bank.id,
      label: `${BANK_SHORT[bank.id] ?? bank.name} → ${program.name}${t.ratio === '1:1' ? '' : ` (${t.ratio})`}`,
      have: b !== undefined && rate ? Math.floor(b * rate) : undefined,
    });
  }
  return out.sort((a, b) => (b.have ?? -1) - (a.have ?? -1));
}

/** Programs a Wallet can book into, directly or by transfer, among those in `ids`. */
export const bookableWith = (ids: string[], wallet: Wallet | null | undefined) => ids.filter((id) => bookPaths(id, wallet).length > 0);

/** "Japan Airlines" deal booked with "American AAdvantage". */
export const programLabel = (id: string) => {
  const r = rewardsById(id);
  return r ? fullName(r) : id;
};

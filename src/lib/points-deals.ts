/**
 * Points deals: award fares shown like cash deals (a photo, the route, points + taxes, Save to a trip).
 *
 * SAMPLE DATA for now, so the design can be seen: these are not live seats. The shape is a FlightDeal
 * with `points` and `pointsProgram` set and `price` = taxes in USD, so a real award feed (seats.aero or
 * similar, once licensed) can replace `samplePointsDeals()` without touching the cards.
 */
import { resolvePlace } from './geo';
import type { FlightDeal } from './deals';

type Sample = Omit<FlightDeal, 'id' | 'from' | 'fromCity' | 'depart' | 'return'> & {
  /** Days from today to the example departure, and the trip length (0 = one way). */
  inDays: number;
  nights: number;
  /** "Feb to Apr": when seats like this have tended to show up. */
  window: string;
};

const SAMPLES: Sample[] = [
  { to: 'HND', toCity: 'Tokyo', country: 'Japan', airline: 'Japan Airlines', airlineCode: 'JL', stops: 0, cabin: 'Business', price: 40, points: 60000, pointsProgram: 'american', inDays: 62, nights: 0, window: 'Feb to Apr' },
  { to: 'LHR', toCity: 'London', country: 'United Kingdom', airline: 'Virgin Atlantic', airlineCode: 'VS', stops: 0, cabin: 'Business', price: 385, points: 50000, pointsProgram: 'virgin-atlantic', inDays: 48, nights: 0, window: 'Jan to Mar' },
  { to: 'CDG', toCity: 'Paris', country: 'France', airline: 'Air France', airlineCode: 'AF', stops: 0, cabin: 'Economy', price: 190, points: 30000, pointsProgram: 'flying-blue', inDays: 75, nights: 7, window: 'This month’s Promo Rewards' },
  { to: 'DOH', toCity: 'Doha', country: 'Qatar', airline: 'Qatar Airways', airlineCode: 'QR', stops: 0, cabin: 'Business', price: 120, points: 70000, pointsProgram: 'british-airways', inDays: 90, nights: 0, window: 'Most months' },
  { to: 'HNL', toCity: 'Honolulu', country: 'United States', airline: 'Alaska Airlines', airlineCode: 'AS', stops: 0, cabin: 'Economy', price: 11, points: 25000, pointsProgram: 'alaska', inDays: 40, nights: 6, window: 'Weekdays, most of the year' },
  { to: 'FRA', toCity: 'Frankfurt', country: 'Germany', airline: 'Lufthansa', airlineCode: 'LH', stops: 1, cabin: 'Business', price: 95, points: 70000, pointsProgram: 'aeroplan', inDays: 33, nights: 0, window: 'Two weeks out' },
  { to: 'CUN', toCity: 'Cancún', country: 'Mexico', airline: 'Southwest Airlines', airlineCode: 'WN', stops: 0, cabin: 'Economy', price: 84, points: 18400, pointsProgram: 'southwest', inDays: 26, nights: 5, window: 'Sales most weeks' },
  { to: 'SYD', toCity: 'Sydney', country: 'Australia', airline: 'Qantas', airlineCode: 'QF', stops: 0, cabin: 'Business', price: 60, points: 80000, pointsProgram: 'american', inDays: 120, nights: 0, window: 'Close to departure' },
];

const isoIn = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

/** The sample deals, leaving from `home` (an IATA code) when given, else Los Angeles. */
export function samplePointsDeals(home?: string): (FlightDeal & { window: string })[] {
  const from = home && home !== 'LAX' ? home : 'LAX';
  const fromCity = resolvePlace(from)?.name ?? from;
  return SAMPLES.filter((s) => s.to !== from).map(({ inDays, nights, window, ...s }) => ({
    ...s,
    id: `pts-${from}-${s.to}`,
    from,
    fromCity,
    depart: isoIn(inDays),
    return: nights ? isoIn(inDays + nights) : '',
    window,
  }));
}

/** "60,000 pts" / "60k" style. */
export const pointsText = (n: number) => `${n.toLocaleString('en-US')} pts`;

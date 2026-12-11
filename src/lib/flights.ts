import type { ItemDetails } from './types';

export type FlightInfo = Required<Pick<ItemDetails, 'airline' | 'flightNumber' | 'from' | 'to' | 'endDay' | 'endTime'>> & {
  departTime: string; // HH:MM
};

/**
 * Placeholder for a real flight data API (to be chosen later).
 * Returns made-up but stable details for any flight number so the UI can be built out.
 * Swap the body of this function for a real API call; callers will not need to change.
 */
export async function lookupFlight(flightNumber: string, date: string): Promise<FlightInfo> {
  const code = flightNumber.trim().toUpperCase().replace(/\s+/g, '');
  const airlines: Record<string, string> = {
    AA: 'American Airlines',
    BA: 'British Airways',
    DL: 'Delta',
    UA: 'United',
    NH: 'ANA',
    QF: 'Qantas',
    LH: 'Lufthansa',
    AF: 'Air France',
  };
  const airports = ['LAX', 'JFK', 'LHR', 'CDG', 'HND', 'SYD', 'FRA', 'SFO', 'BCN', 'LIS'];
  const seed = [...code].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const departHour = 6 + (seed % 14);
  const arriveHourTotal = departHour + 2 + (seed % 11);
  const arrive = new Date(`${date}T00:00:00Z`);
  arrive.setUTCDate(arrive.getUTCDate() + Math.floor(arriveHourTotal / 24));
  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    airline: airlines[code.slice(0, 2)] ?? 'Demo Air',
    flightNumber: code,
    from: airports[seed % airports.length],
    to: airports[(seed + 3) % airports.length],
    departTime: `${pad(departHour)}:${seed % 2 ? '30' : '05'}`,
    endDay: arrive.toISOString().slice(0, 10),
    endTime: `${pad(arriveHourTotal % 24)}:${seed % 2 ? '45' : '20'}`,
  };
}

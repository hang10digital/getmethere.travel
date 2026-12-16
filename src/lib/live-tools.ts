import { useEffect, useState } from 'react';

/**
 * Small live lookups for the Resources tools, through our cached /api/live-info route: public holidays by country
 * (Nager.Date) and US airport delays (FAA). Each hook loads once per mount and reports loading / ok / error.
 */
export type Holiday = { date: string; name: string; local: string; national: boolean };
export type AirportDelay = { airport: string; kind: string; reason: string; detail: string };

type Load<T> = { status: 'loading' | 'ok' | 'error'; data: T | null; fetched?: string };

function useLive<T>(url: string | null, pick: (body: Record<string, unknown>) => T | undefined): Load<T> {
  const [state, setState] = useState<Load<T> & { url: string | null }>({ status: 'loading', data: null, url });
  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as Record<string, unknown>;
        const data = pick(body);
        if (alive) setState({ status: data ? 'ok' : 'error', data: data ?? null, fetched: String(body.fetched ?? ''), url });
      })
      .catch(() => alive && setState({ status: 'error', data: null, url }));
    return () => {
      alive = false;
    };
    // pick is a stable module-level function in every caller
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  return state.url === url ? state : { status: 'loading', data: null };
}

const pickHolidays = (b: Record<string, unknown>) => b.holidays as Holiday[] | undefined;
const pickDelays = (b: Record<string, unknown>) => b.delays as AirportDelay[] | undefined;

/** Public holidays for a country, this year and next. */
export const useHolidays = (cc: string | null) => useLive(cc ? `/api/live-info?kind=holidays&cc=${cc.toUpperCase()}` : null, pickHolidays);

/** Current FAA ground stops, ground delays and closures at US airports. */
export const useAirportDelays = () => useLive('/api/live-info?kind=delays', pickDelays);

/** Holidays from today on. */
export const upcoming = (list: Holiday[], from = new Date()) => {
  const today = from.toISOString().slice(0, 10);
  return list.filter((h) => h.date >= today);
};

export const holidayDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

export type StayPrices = { count: number; median: number | null; min?: number };
const pickStay = (b: Record<string, unknown>) => (typeof b.count === 'number' ? (b as unknown as StayPrices) : undefined);

/** Typical hotel price per night (US dollars) from real bookings in a city, once enough exist (trip cost estimator). */
export const useStayPrices = (city: { name: string; key: string; cc?: string } | null) =>
  useLive(city ? `/api/live-info?kind=stay-prices&city=${encodeURIComponent(city.name)}&key=${encodeURIComponent(city.key)}&cc=${city.cc ?? ''}` : null, pickStay);

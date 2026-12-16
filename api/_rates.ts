/**
 * Exchange rates for the currency converter (api/rates.ts) and Ask AI (api/ask.ts). Free sources, no key:
 * - Frankfurter: the European Central Bank's daily reference rates (about 30 currencies), used first.
 * - ExchangeRate-API's open endpoint (open.er-api.com): fills in every other currency (160+), updated daily.
 *   Its terms ask for a credit link, which the converter shows.
 * Both are quoted per 1 euro. Kept for 6 hours while the function is warm; the route adds a CDN cache on
 * top, so the sources are called a few times a day in all, never once per visitor.
 */

export type RatesAnswer = {
  /** Rates are per 1 of this (always EUR). */
  base: 'EUR';
  /** The day the rates are for, YYYY-MM-DD. */
  date: string;
  /** Units of each currency per 1 euro. EUR itself is 1. */
  rates: Record<string, number>;
  /** Which currencies came from the ECB (the rest are from ExchangeRate-API). */
  ecb: string[];
  sources: ('ecb' | 'exchangerate-api')[];
};

const ECB_URL = 'https://api.frankfurter.dev/v1/latest?base=EUR';
const OPEN_URL = 'https://open.er-api.com/v6/latest/EUR';
const KEEP_MS = 6 * 3600 * 1000;
const CODE = /^[A-Z]{3}$/;

type Ecb = { date?: string; rates?: Record<string, number> };
type Open = { result?: string; time_last_update_unix?: number; rates?: Record<string, number> };

const getJson = async <T>(url: string): Promise<T | null> => {
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
};

const clean = (raw: Record<string, number> | undefined) =>
  Object.fromEntries(Object.entries(raw ?? {}).filter(([k, v]) => CODE.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0));

/** Merges the two sources: ECB rates win where both have a currency. Null when neither answered. */
export function mergeRates(ecb: Ecb | null, open: Open | null): RatesAnswer | null {
  const e = clean(ecb?.rates);
  const o = open?.result === 'success' ? clean(open.rates) : {};
  if (!Object.keys(e).length && !Object.keys(o).length) return null;
  const openDate = open?.time_last_update_unix ? new Date(open.time_last_update_unix * 1000).toISOString().slice(0, 10) : '';
  const date = (Object.keys(e).length && ecb?.date) || openDate || new Date().toISOString().slice(0, 10);
  const sources: RatesAnswer['sources'] = [];
  if (Object.keys(e).length) sources.push('ecb');
  if (Object.keys(o).length) sources.push('exchangerate-api');
  return { base: 'EUR', date, rates: { ...o, ...e, EUR: 1 }, ecb: Object.keys(e), sources };
}

let kept: { at: number; answer: RatesAnswer } | null = null;
let pending: Promise<RatesAnswer | null> | null = null;

/** Today's rates (per 1 EUR), or null if both sources are down and nothing is kept. */
export async function fetchRates(): Promise<RatesAnswer | null> {
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.answer;
  pending ??= Promise.all([getJson<Ecb>(ECB_URL), getJson<Open>(OPEN_URL)])
    .then(([ecb, open]) => {
      const answer = mergeRates(ecb, open);
      if (answer) kept = { at: Date.now(), answer };
      return answer ?? kept?.answer ?? null;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** `amount` of `from` in `to`, or null if either currency is unknown. */
export function convertWith(r: RatesAnswer, amount: number, from: string, to: string): number | null {
  const a = r.rates[from.toUpperCase()];
  const b = r.rates[to.toUpperCase()];
  return a && b ? (amount / a) * b : null;
}

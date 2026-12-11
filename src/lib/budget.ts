import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Category, ItineraryItem } from './types';
import { getPrefs } from './prefs';
import { supabase } from './supabase';

/**
 * What a trip costs: an optional price on any itinerary item, and the trip's budget settings
 * (currency to total in, how many people are travelling, an optional target).
 *
 * Prices are private to the trip's planners (owner + co-planners), like tickets: viewers of a public
 * trip don't see them and "Copy to my trips" doesn't carry them over. In Supabase mode they live in
 * the item_costs and trip_budgets tables (budget.sql), guarded by can_edit_trip. Demo mode keeps them
 * in memory only.
 */
export type ItemCost = { itemId: string; tripId: string; amount: number; currency: string; perPerson: boolean };
export type TripBudget = { tripId: string; currency: string; travellers: number; target: number | null };

/** Currencies offered first. Any other three-letter code can be typed. */
export const COMMON_CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'MXN', 'CAD', 'AUD', 'CHF'];

const SYMBOLS: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$', MXN: 'MX$', NZD: 'NZ$', INR: '₹', KRW: '₩' };

/** "$1,240", "€45", "¥12,000", "CHF 300" */
export function formatMoney(amount: number, currency: string): string {
  const whole = Math.abs(amount) >= 100 || Number.isInteger(amount);
  const n = amount.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  const sym = SYMBOLS[currency];
  return sym ? `${sym}${n}` : `${currency} ${n}`;
}

/** "€45 pp", "$1,240" */
export const costLabel = (c: Pick<ItemCost, 'amount' | 'currency' | 'perPerson'>) => `${formatMoney(c.amount, c.currency)}${c.perPerson ? ' pp' : ''}`;

// ---------- A small cache per trip ----------

type Entry = { costs: ItemCost[]; budget: TripBudget | null; missingTables?: boolean };
const byTrip = new Map<string, Entry>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { costs: [], budget: null };

function setTrip(tripId: string, patch: Partial<Entry>) {
  byTrip.set(tripId, { ...(byTrip.get(tripId) ?? EMPTY), ...patch });
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

type CostRow = { item_id: string; trip_id: string; amount: number | string; currency: string; per_person: boolean };
type BudgetRow = { trip_id: string; currency: string; travellers: number; target: number | string | null };

async function load(tripId: string) {
  if (!supabase) return;
  const [costs, budget] = await Promise.all([
    supabase.from('item_costs').select('item_id, trip_id, amount, currency, per_person').eq('trip_id', tripId),
    supabase.from('trip_budgets').select('trip_id, currency, travellers, target').eq('trip_id', tripId).maybeSingle(),
  ]);
  // Before budget.sql has been run the tables don't exist: show no prices rather than an error.
  if (costs.error) return setTrip(tripId, { costs: [], budget: null, missingTables: true });
  setTrip(tripId, {
    missingTables: false,
    costs: (costs.data as CostRow[]).map((r) => ({
      itemId: r.item_id,
      tripId: r.trip_id,
      amount: Number(r.amount),
      currency: r.currency,
      perPerson: r.per_person,
    })),
    budget: budget.data
      ? {
          tripId,
          currency: (budget.data as BudgetRow).currency,
          travellers: (budget.data as BudgetRow).travellers,
          target: (budget.data as BudgetRow).target === null ? null : Number((budget.data as BudgetRow).target),
        }
      : null,
  });
}

/**
 * A trip's prices and budget settings, for its planners only: pass enabled = false for everyone else and
 * nothing is fetched. Stays in sync with co-planners while the trip is open.
 */
export function useTripBudget(tripId: string, enabled: boolean): Entry {
  useEffect(() => {
    if (!enabled || !supabase) return;
    const client = supabase;
    void load(tripId);
    const reload = () => void load(tripId);
    const channel = client
      .channel(`budget:${tripId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'item_costs', filter: `trip_id=eq.${tripId}` }, reload)
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'item_costs' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_budgets', filter: `trip_id=eq.${tripId}` }, reload)
      .subscribe();
    return () => void client.removeChannel(channel);
  }, [tripId, enabled]);
  const entry = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? entry : EMPTY;
}

const NEEDS_SQL = 'Prices need a database update first: run budget.sql in the Supabase SQL Editor.';

/** Sets an item's price, or clears it with null. */
export async function setItemCost(tripId: string, itemId: string, cost: Omit<ItemCost, 'itemId' | 'tripId'> | null) {
  const current = byTrip.get(tripId) ?? EMPTY;
  const others = current.costs.filter((c) => c.itemId !== itemId);
  const next = cost ? [...others, { ...cost, itemId, tripId }] : others;
  if (!supabase) return setTrip(tripId, { costs: next });
  if (cost) {
    const { error } = await supabase
      .from('item_costs')
      .upsert({ item_id: itemId, trip_id: tripId, amount: cost.amount, currency: cost.currency, per_person: cost.perPerson });
    if (error) throw new Error(error.code === '42P01' || /item_costs/.test(error.message) ? NEEDS_SQL : error.message);
  } else {
    const { error } = await supabase.from('item_costs').delete().eq('item_id', itemId);
    if (error && error.code !== '42P01') throw new Error(error.message);
  }
  setTrip(tripId, { costs: next });
}

export async function saveTripBudget(budget: TripBudget) {
  if (!supabase) return setTrip(budget.tripId, { budget });
  const { error } = await supabase
    .from('trip_budgets')
    .upsert({ trip_id: budget.tripId, currency: budget.currency, travellers: budget.travellers, target: budget.target });
  if (error) throw new Error(error.code === '42P01' || /trip_budgets/.test(error.message) ? NEEDS_SQL : error.message);
  setTrip(budget.tripId, { budget });
}

// ---------- Exchange rates ----------

type Rates = { base: string; date: string; rates: Record<string, number> };
const rateCache = new Map<string, Rates | 'failed'>();

/**
 * Today's reference rates into `base`, from the European Central Bank via Frankfurter (free, no key).
 * Null while loading or if they can't be fetched; totals then stay in each currency.
 */
export function useRates(base: string, needed: boolean): Rates | null {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!needed || rateCache.has(base)) return;
    let live = true;
    fetch(`https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: Rates) => rateCache.set(base, { base, date: j.date, rates: { ...j.rates, [base]: 1 } }))
      .catch(() => rateCache.set(base, 'failed'))
      .finally(() => live && bump((n) => n + 1));
    return () => {
      live = false;
    };
  }, [base, needed]);
  const r = rateCache.get(base);
  return r && r !== 'failed' ? r : null;
}

// ---------- Totals ----------

export type BudgetSummary = {
  currency: string;
  /** Everything converted into `currency`; null if some prices couldn't be converted. */
  total: number | null;
  /** Totals per original currency, for when they can't all be converted. */
  byCurrency: { currency: string; amount: number }[];
  byCategory: { category: Category; total: number | null; count: number }[];
  priced: number;
  unpriced: number;
  /** True when some amounts were converted at today's rates. */
  converted: boolean;
};

/** What an item costs for the whole group: a per-person price times the travellers. */
export const groupAmount = (c: ItemCost, travellers: number) => c.amount * (c.perPerson ? Math.max(1, travellers) : 1);

export function summarize(items: ItineraryItem[], costs: ItemCost[], currency: string, travellers: number, rates: Rates | null): BudgetSummary {
  const ids = new Set(items.map((i) => i.id));
  const live = costs.filter((c) => ids.has(c.itemId));
  const cat = new Map(items.map((i) => [i.id, i.category]));
  // A per-person price on a plan only part of the group is doing counts just those people.
  const who = new Map(items.map((i) => [i.id, i.details.who?.length || travellers]));
  const people = (c: ItemCost) => who.get(c.itemId) ?? travellers;
  const convert = (c: ItemCost): number | null => {
    const amount = groupAmount(c, people(c));
    if (c.currency === currency) return amount;
    const rate = rates?.rates[c.currency];
    return rate ? amount / rate : null;
  };
  const byCurrency = new Map<string, number>();
  let total: number | null = 0;
  for (const c of live) {
    byCurrency.set(c.currency, (byCurrency.get(c.currency) ?? 0) + groupAmount(c, people(c)));
    const v = convert(c);
    total = v === null || total === null ? null : total + v;
  }
  const categories: Category[] = ['travel', 'stay', 'activity', 'other'];
  return {
    currency,
    total,
    byCurrency: [...byCurrency].map(([cur, amount]) => ({ currency: cur, amount })).sort((a, b) => b.amount - a.amount),
    byCategory: categories.map((category) => {
      const list = live.filter((c) => cat.get(c.itemId) === category);
      let t: number | null = 0;
      for (const c of list) {
        const v = convert(c);
        t = v === null || t === null ? null : t + v;
      }
      return { category, total: t, count: list.length };
    }),
    priced: live.length,
    unpriced: items.filter((i) => !live.some((c) => c.itemId === i.id)).length,
    converted: live.some((c) => c.currency !== currency),
  };
}

/** The currency to total a trip in: its setting, else the one most of its prices use, else US dollars. */
export function tripCurrency(budget: TripBudget | null, costs: ItemCost[]): string {
  if (budget?.currency) return budget.currency;
  const counts = new Map<string, number>();
  for (const c of costs) counts.set(c.currency, (counts.get(c.currency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? getPrefs().currency;
}

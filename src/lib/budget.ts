import { useEffect, useState, useSyncExternalStore } from 'react';

import { familyGuestId, type FamilyMember } from './family';
import { membersOf } from './group';
import { itemTime } from './item-types';
import type { Category, ItineraryItem, Trip } from './types';
import { getPrefs } from './prefs';
import { watchChannel } from './live-channels';
import { liveOr } from './live';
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
export type ItemCost = {
  itemId: string;
  tripId: string;
  amount: number;
  currency: string;
  perPerson: boolean;
  /** Who on the trip paid it, for settling up. Null or missing: nobody yet. The first of `payers` when there are several. */
  paidBy?: string | null;
  /** Everyone who paid it, splitting it evenly (two people paying for a dinner six owe on). Read with payersOf(). */
  payers?: string[] | null;
  /** Custom amounts each person on the plan owes, in the price's currency (a guest's part is in their person's). Null: split evenly. */
  oweSplit?: Record<string, number> | null;
  /** Custom amounts each payer paid, in the price's currency. Null: the payers split it evenly. */
  paidSplit?: Record<string, number> | null;
  /** Which guests are on this plan (guest ids). Null: each guest comes along whenever their person does. */
  guests?: string[] | null;
};

/** Kinds of expense that aren't itinerary plans, each with its own bar under the total. */
export const EXPENSE_KINDS = [
  { key: 'food', label: 'Food & groceries', icon: '🛒' },
  { key: 'gas', label: 'Gas & parking', icon: '⛽' },
  { key: 'transport', label: 'Taxis & transit', icon: '🚕' },
  { key: 'shopping', label: 'Shopping', icon: '🛍️' },
  { key: 'fees', label: 'Fees & tips', icon: '🧾' },
  { key: 'other', label: 'Other spending', icon: '💸' },
] as const;
export type ExpenseKind = (typeof EXPENSE_KINDS)[number]['key'];
export const expenseKind = (key: string | undefined) => EXPENSE_KINDS.find((k) => k.key === key) ?? EXPENSE_KINDS[EXPENSE_KINDS.length - 1];

/**
 * A cost on the Budget tab that isn't an itinerary plan: gas, groceries, an Uber, something paid after the
 * fact. It has the same price fields as a plan's ItemCost (itemId = the expense id) and never shows on the
 * itinerary. Stored in trip_expenses (trip-expenses.sql), private to planners like prices.
 */
export type Expense = Omit<ItemCost, 'itemId'> & {
  id: string;
  title: string;
  kind: ExpenseKind;
  /** YYYY-MM-DD, or null when it isn't tied to a day. */
  day: string | null;
  /** Who it's for (user ids). Null: everyone on the trip. */
  who: string[] | null;
};

/** Expenses' made-up itinerary items have this subtype, so the price list and totals can treat them like plans. */
export const EXPENSE_SUBTYPE = 'expense';
export const isExpense = (item: Pick<ItineraryItem, 'subtype'>) => item.subtype === EXPENSE_SUBTYPE;
/** An expense as an itinerary item (never saved as one): it sorts by day and counts toward the total even without a day. */
export const expenseItem = (e: Expense): ItineraryItem => ({
  id: e.id,
  tripId: e.tripId,
  category: 'other',
  subtype: EXPENSE_SUBTYPE,
  title: e.title,
  day: e.day,
  time: null,
  details: e.who?.length ? { who: e.who } : {},
  createdBy: '',
});
export const expenseCost = (e: Expense): ItemCost => ({
  itemId: e.id,
  tripId: e.tripId,
  amount: e.amount,
  currency: e.currency,
  perPerson: e.perPerson,
  paidBy: e.paidBy ?? null,
  payers: e.payers ?? null,
  oweSplit: e.oweSplit ?? null,
  paidSplit: e.paidSplit ?? null,
  guests: e.guests ?? null,
});

/** A custom split with at least one amount, or null for an even one. */
export const customSplit = (split: Record<string, number> | null | undefined) => (split && Object.keys(split).length ? split : null);

/** Who paid a price: everyone in `payers`, else the one `paidBy`, else nobody. */
export const payersOf = (c: Pick<ItemCost, 'paidBy' | 'payers'> | undefined): string[] => (c?.payers?.length ? c.payers : c?.paidBy ? [c.paidBy] : []);
/** Money one person on the trip gave another to settle up. */
export type TripPayment = { id: string; tripId: string; from: string; to: string; amount: number; currency: string; createdAt: string };
export type TripBudget = {
  tripId: string;
  currency: string;
  travellers: number;
  target: number | null;
  /**
   * Guests not on Getmethere, one entry per guest: the person on the trip they're with, whose share
   * covers theirs. Null on budgets saved before guests had a person: extra travellers then belong to the owner.
   */
  guestHosts?: string[] | null;
  /** A stable id for each guest, in the same order as guestHosts. Null on older budgets ("g1", "g2"...). */
  guestIds?: string[] | null;
  /** Each guest's name, in the same order ("" or missing: "Mark's guest"). */
  guestNames?: string[] | null;
  /** Each guest, in the same order: true if they only join plans they're picked for (a friend met for one dinner). */
  guestPicked?: boolean[] | null;
};

/** Someone on the trip who isn't on Getmethere (a partner, a friend met on the way), always with a person. */
export type Guest = {
  id: string;
  host: string;
  name: string | null;
  /** Only on plans they're picked for, instead of every plan their person is on. */
  picked: boolean;
  /** 1, 2... among their person's guests, and how many guests that person has. */
  number: number;
  ofHost: number;
  /** A family member from their person's profile (family-members.sql), not a budget guest: shown, never edited, in the budget's guest list. */
  family?: Pick<FamilyMember, 'id' | 'kind' | 'birthYear' | 'avatar'>;
};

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

/** "€45 each", "$1,240" */
export const costLabel = (c: Pick<ItemCost, 'amount' | 'currency' | 'perPerson'>) => `${formatMoney(c.amount, c.currency)}${c.perPerson ? ' each' : ''}`;

// ---------- A small cache per trip ----------

type Entry = {
  costs: ItemCost[];
  budget: TripBudget | null;
  payments: TripPayment[];
  /** Costs that aren't plans (gas, groceries...). */
  expenses: Expense[];
  /** trip-expenses.sql hasn't been run yet: no expenses. */
  missingExpenses?: boolean;
  missingTables?: boolean;
  /** settle-up.sql hasn't been run yet: no "Paid by" or payments. */
  missingSettleUp?: boolean;
  /** budget-splits.sql hasn't been run yet: one payer per price and even splits only. */
  missingPayers?: boolean;
  /** budget-guests.sql hasn't been run yet: guests have no names and go wherever their person goes. */
  missingGuests?: boolean;
};
const byTrip = new Map<string, Entry>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { costs: [], budget: null, payments: [], expenses: [] };

function setTrip(tripId: string, patch: Partial<Entry>) {
  byTrip.set(tripId, { ...(byTrip.get(tripId) ?? EMPTY), ...patch });
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

type CostRow = {
  item_id: string;
  trip_id: string;
  amount: number | string;
  currency: string;
  per_person: boolean;
  paid_by?: string | null;
  payers?: string[] | null;
  owe_split?: Record<string, number> | null;
  paid_split?: Record<string, number> | null;
  guests?: string[] | null;
};
type ExpenseRow = Omit<CostRow, 'item_id'> & { id: string; title: string; kind: string; day: string | null; who: string[] | null };
const EXPENSE_COLUMNS = 'id, trip_id, title, kind, day, who, amount, currency, per_person, paid_by, payers, owe_split, paid_split, guests';
const fromExpenseRow = (r: ExpenseRow): Expense => ({
  id: r.id,
  tripId: r.trip_id,
  title: r.title,
  kind: expenseKind(r.kind).key,
  day: r.day,
  who: r.who?.length ? r.who : null,
  amount: Number(r.amount),
  currency: r.currency,
  perPerson: r.per_person,
  paidBy: r.paid_by ?? null,
  payers: r.payers ?? null,
  oweSplit: r.owe_split ?? null,
  paidSplit: r.paid_split ?? null,
  guests: r.guests ?? null,
});
type PaymentRow = { id: string; trip_id: string; from_user: string; to_user: string; amount: number | string; currency: string; created_at: string };
type BudgetRow = {
  trip_id: string;
  currency: string;
  travellers: number;
  target: number | string | null;
  guest_hosts?: string[] | null;
  guest_ids?: string[] | null;
  guest_names?: string[] | null;
  guest_picked?: boolean[] | null;
};

async function load(tripId: string) {
  if (!supabase) return;
  const client = supabase;
  const [withGuests, withNames, payments, expenses] = await Promise.all([
    client.from('item_costs').select('item_id, trip_id, amount, currency, per_person, paid_by, payers, owe_split, paid_split, guests').eq('trip_id', tripId),
    client
      .from('trip_budgets')
      .select('trip_id, currency, travellers, target, guest_hosts, guest_ids, guest_names, guest_picked')
      .eq('trip_id', tripId)
      .maybeSingle(),
    client.from('trip_payments').select('id, trip_id, from_user, to_user, amount, currency, created_at').eq('trip_id', tripId).order('created_at'),
    client.from('trip_expenses').select(EXPENSE_COLUMNS).eq('trip_id', tripId).order('created_at'),
  ]);
  // Each SQL update adds columns; before it's run, load what's there.
  const withPayers = withGuests.error
    ? await client.from('item_costs').select('item_id, trip_id, amount, currency, per_person, paid_by, payers, owe_split, paid_split').eq('trip_id', tripId)
    : withGuests;
  const withHosts = withNames.error
    ? await client.from('trip_budgets').select('trip_id, currency, travellers, target, guest_hosts').eq('trip_id', tripId).maybeSingle()
    : withNames;
  const withPayer = withPayers.error
    ? await client.from('item_costs').select('item_id, trip_id, amount, currency, per_person, paid_by').eq('trip_id', tripId)
    : withPayers;
  const costs = withPayer.error ? await client.from('item_costs').select('item_id, trip_id, amount, currency, per_person').eq('trip_id', tripId) : withPayer;
  // Before guest-hosts.sql has been run there's no guest_hosts column: load the budget without it.
  const budget = withHosts.error
    ? await client.from('trip_budgets').select('trip_id, currency, travellers, target').eq('trip_id', tripId).maybeSingle()
    : withHosts;
  // Before budget.sql has been run the tables don't exist: show no prices rather than an error.
  if (costs.error) return setTrip(tripId, { costs: [], budget: null, payments: [], expenses: [], missingTables: true });
  setTrip(tripId, {
    missingTables: false,
    missingSettleUp: !!withPayer.error || !!payments.error,
    missingPayers: !!withPayers.error,
    missingGuests: !!withGuests.error || !!withNames.error,
    missingExpenses: !!expenses.error,
    expenses: expenses.error ? [] : (expenses.data as ExpenseRow[]).map(fromExpenseRow),
    costs: (costs.data as CostRow[]).map((r) => ({
      itemId: r.item_id,
      tripId: r.trip_id,
      amount: Number(r.amount),
      currency: r.currency,
      perPerson: r.per_person,
      paidBy: r.paid_by ?? null,
      payers: r.payers ?? null,
      oweSplit: r.owe_split ?? null,
      paidSplit: r.paid_split ?? null,
      guests: r.guests ?? null,
    })),
    payments: payments.error
      ? []
      : (payments.data as PaymentRow[]).map((r) => ({
          id: r.id,
          tripId: r.trip_id,
          from: r.from_user,
          to: r.to_user,
          amount: Number(r.amount),
          currency: r.currency,
          createdAt: r.created_at,
        })),
    budget: budget.data
      ? {
          tripId,
          currency: (budget.data as BudgetRow).currency,
          travellers: (budget.data as BudgetRow).travellers,
          target: (budget.data as BudgetRow).target === null ? null : Number((budget.data as BudgetRow).target),
          guestHosts: (budget.data as BudgetRow).guest_hosts ?? null,
          guestIds: (budget.data as BudgetRow).guest_ids ?? null,
          guestNames: (budget.data as BudgetRow).guest_names ?? null,
          guestPicked: (budget.data as BudgetRow).guest_picked ?? null,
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
    void load(tripId);
    const reload = () => void load(tripId);
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    return liveOr(
      `trip-planners:${tripId}`,
      (c) => (c.table === 'item_costs' || c.table === 'trip_budgets' || c.table === 'trip_payments' || c.table === 'trip_expenses') && reload(),
      () =>
        watchChannel(`budget:${tripId}`, (client) =>
          client
            .channel(`budget:${tripId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'item_costs', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'item_costs' }, reload)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_budgets', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_payments', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_payments' }, reload)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_expenses', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_expenses' }, reload)
            .subscribe(),
        ),
    );
  }, [tripId, enabled]);
  const entry = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? entry : EMPTY;
}

const NEEDS_SQL = 'Prices need a database update first: run budget.sql in the Supabase SQL Editor.';

/** The group tools (who paid, payments, other people's guests) need a paid planner on the trip (paid-group-budget.sql). */
export const PAID_GROUP_PREFIX = 'PAID_GROUP: ';
const paidGroup = (message: string) => (message.startsWith(PAID_GROUP_PREFIX) ? message.slice(PAID_GROUP_PREFIX.length) : null);
const NEEDS_GUEST_SQL = 'Guests need a database update first: run guest-hosts.sql in the Supabase SQL Editor.';
const NEEDS_PAYERS_SQL = 'Several payers and custom splits need a database update first: run budget-splits.sql in the Supabase SQL Editor.';
const NEEDS_GUESTS_SQL = 'Guest names and picking guests per plan need a database update first: run budget-guests.sql in the Supabase SQL Editor.';
const NEEDS_EXPENSES_SQL = 'Expenses need a database update first: run trip-expenses.sql in the Supabase SQL Editor.';
const NEEDS_SETTLE_SQL = 'Settling up needs a database update first: run settle-up.sql in the Supabase SQL Editor.';

/**
 * Sets an item's price, or clears it with null. Fields left out (such as who paid) keep their current
 * values, so editing the amount in the item form doesn't forget the payer.
 */
export async function setItemCost(tripId: string, itemId: string, cost: Omit<ItemCost, 'itemId' | 'tripId'> | null) {
  const current = byTrip.get(tripId) ?? EMPTY;
  // An expense keeps its price on its own row: clearing it leaves 0 (Remove deletes the expense).
  if (current.expenses.some((e) => e.id === itemId)) {
    const patch: Partial<Expense> = cost ? { ...cost } : { amount: 0 };
    if (cost?.payers !== undefined) patch.paidBy = cost.payers?.[0] ?? null;
    return updateExpense(tripId, itemId, patch);
  }
  const before = current.costs.find((c) => c.itemId === itemId);
  const others = current.costs.filter((c) => c.itemId !== itemId);
  const merged: ItemCost | null = cost
    ? {
        paidBy: before?.paidBy ?? null,
        payers: before?.payers ?? null,
        oweSplit: before?.oweSplit ?? null,
        paidSplit: before?.paidSplit ?? null,
        guests: before?.guests ?? null,
        ...cost,
        itemId,
        tripId,
      }
    : null;
  // Several payers: the first is also saved as paid_by, so a single payer reads the same everywhere.
  if (merged && cost?.payers !== undefined) merged.paidBy = cost.payers?.[0] ?? null;
  const next = merged ? [...others, merged] : others;
  if (!supabase) return setTrip(tripId, { costs: next });
  if (cost) {
    const row: Record<string, unknown> = { item_id: itemId, trip_id: tripId, amount: cost.amount, currency: cost.currency, per_person: cost.perPerson };
    if (cost.payers !== undefined) {
      row.paid_by = cost.payers?.[0] ?? null;
      // Before budget-splits.sql there's no column for more than one: keep just the first.
      if (!current.missingPayers) row.payers = cost.payers?.length ? cost.payers : null;
    } else if (cost.paidBy !== undefined) row.paid_by = cost.paidBy;
    if (!current.missingPayers) {
      if (cost.oweSplit !== undefined) row.owe_split = customSplit(cost.oweSplit);
      if (cost.paidSplit !== undefined) row.paid_split = customSplit(cost.paidSplit);
    }
    if (!current.missingGuests && cost.guests !== undefined) row.guests = cost.guests;
    const { error } = await supabase.from('item_costs').upsert(row);
    if (error) {
      const paid = paidGroup(error.message);
      if (paid) throw new Error(paid);
      if (/paid_by/.test(error.message)) throw new Error(NEEDS_SETTLE_SQL);
      if (/payers|owe_split|paid_split/.test(error.message)) throw new Error(NEEDS_PAYERS_SQL);
      if (/guests/.test(error.message)) throw new Error(NEEDS_GUESTS_SQL);
      throw new Error(error.code === '42P01' || /item_costs/.test(error.message) ? NEEDS_SQL : error.message);
    }
  } else {
    const { error } = await supabase.from('item_costs').delete().eq('item_id', itemId);
    if (error && error.code !== '42P01') throw new Error(error.message);
  }
  setTrip(tripId, { costs: next });
}

/** Records that one person paid another to settle up. */
export async function addPayment(p: Omit<TripPayment, 'id' | 'createdAt'>): Promise<TripPayment> {
  const current = byTrip.get(p.tripId) ?? EMPTY;
  const local: TripPayment = { ...p, id: `local-${Date.now()}`, createdAt: new Date().toISOString() };
  if (!supabase) {
    setTrip(p.tripId, { payments: [...current.payments, local] });
    return local;
  }
  const { data, error } = await supabase
    .from('trip_payments')
    .insert({ trip_id: p.tripId, from_user: p.from, to_user: p.to, amount: Math.round(p.amount * 100) / 100, currency: p.currency })
    .select('id, created_at')
    .single();
  if (error) throw new Error(paidGroup(error.message) ?? (error.code === '42P01' || /trip_payments/.test(error.message) ? NEEDS_SETTLE_SQL : error.message));
  const saved = { ...local, id: (data as { id: string }).id, createdAt: (data as { created_at: string }).created_at };
  setTrip(p.tripId, { payments: [...(byTrip.get(p.tripId) ?? EMPTY).payments, saved] });
  return saved;
}

export async function removePayment(tripId: string, id: string) {
  const current = byTrip.get(tripId) ?? EMPTY;
  if (supabase && !id.startsWith('local-')) {
    const { error } = await supabase.from('trip_payments').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
  setTrip(tripId, { payments: current.payments.filter((x) => x.id !== id) });
}

const expenseRow = (e: Partial<Expense>) => {
  const row: Record<string, unknown> = {};
  if (e.title !== undefined) row.title = e.title.trim().slice(0, 120);
  if (e.kind !== undefined) row.kind = e.kind;
  if (e.day !== undefined) row.day = e.day;
  if (e.who !== undefined) row.who = e.who?.length ? e.who : null;
  if (e.amount !== undefined) row.amount = Math.round(e.amount * 100) / 100;
  if (e.currency !== undefined) row.currency = e.currency;
  if (e.perPerson !== undefined) row.per_person = e.perPerson;
  if (e.paidBy !== undefined) row.paid_by = e.paidBy;
  if (e.payers !== undefined) row.payers = e.payers?.length ? e.payers : null;
  if (e.oweSplit !== undefined) row.owe_split = customSplit(e.oweSplit);
  if (e.paidSplit !== undefined) row.paid_split = customSplit(e.paidSplit);
  if (e.guests !== undefined) row.guests = e.guests;
  return row;
};
const expenseError = (message: string, code?: string) =>
  new Error(paidGroup(message) ?? (code === '42P01' || /trip_expenses/.test(message) ? NEEDS_EXPENSES_SQL : message));

/** Adds a cost that isn't a plan (gas, groceries, an Uber). */
export async function addExpense(input: Omit<Expense, 'id'>): Promise<Expense> {
  const tripId = input.tripId;
  const local: Expense = { ...input, id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
  if (!supabase) {
    setTrip(tripId, { expenses: [...(byTrip.get(tripId) ?? EMPTY).expenses, local] });
    return local;
  }
  const { data, error } = await supabase
    .from('trip_expenses')
    .insert({ trip_id: tripId, ...expenseRow(input) })
    .select(EXPENSE_COLUMNS)
    .single();
  if (error) throw expenseError(error.message, error.code);
  const saved = fromExpenseRow(data as ExpenseRow);
  setTrip(tripId, { expenses: [...(byTrip.get(tripId) ?? EMPTY).expenses.filter((e) => e.id !== saved.id), saved] });
  return saved;
}

/** Changes an expense's name, kind, day, who it's for or any of its price fields. */
export async function updateExpense(tripId: string, id: string, patch: Partial<Expense>) {
  const current = byTrip.get(tripId) ?? EMPTY;
  const before = current.expenses.find((e) => e.id === id);
  if (!before) return;
  const next = current.expenses.map((e) => (e.id === id ? { ...e, ...patch, id, tripId } : e));
  if (supabase) {
    const { error } = await supabase
      .from('trip_expenses')
      .update({ ...expenseRow(patch), updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw expenseError(error.message, error.code);
  }
  setTrip(tripId, { expenses: next });
}

export async function removeExpense(tripId: string, id: string) {
  const current = byTrip.get(tripId) ?? EMPTY;
  if (supabase && !id.startsWith('local-')) {
    const { error } = await supabase.from('trip_expenses').delete().eq('id', id);
    if (error) throw expenseError(error.message, error.code);
  }
  setTrip(tripId, { expenses: current.expenses.filter((e) => e.id !== id) });
}

/** Puts a removed expense back (Undo), with a new id. */
export async function restoreExpense(e: Expense) {
  const { id: _, ...rest } = e;
  return addExpense(rest);
}

export async function saveTripBudget(budget: TripBudget) {
  if (!supabase) return setTrip(budget.tripId, { budget });
  const row: Record<string, unknown> = { trip_id: budget.tripId, currency: budget.currency, travellers: budget.travellers, target: budget.target };
  if (budget.guestHosts) row.guest_hosts = budget.guestHosts;
  if (!(byTrip.get(budget.tripId) ?? EMPTY).missingGuests && budget.guestIds) {
    row.guest_ids = budget.guestIds;
    row.guest_names = budget.guestNames ?? budget.guestIds.map(() => '');
    row.guest_picked = budget.guestPicked ?? budget.guestIds.map(() => false);
  }
  const { error } = await supabase.from('trip_budgets').upsert(row);
  if (error) {
    const paid = paidGroup(error.message);
    if (paid) throw new Error(paid);
    if (/guest_hosts/.test(error.message)) throw new Error(NEEDS_GUEST_SQL);
    if (/guest_ids|guest_names|guest_picked/.test(error.message)) throw new Error(NEEDS_GUESTS_SQL);
    throw new Error(error.code === '42P01' || /trip_budgets/.test(error.message) ? NEEDS_SQL : error.message);
  }
  setTrip(budget.tripId, { budget });
}

// ---------- Exchange rates ----------

export type Rates = { base: string; date: string; rates: Record<string, number> };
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

// ---------- Totals and shares ----------

/**
 * Who a trip's costs are split between. Named people are the owner and everyone going or maybe (a
 * "maybe" is counted until they say they can't make it). Guests are extra travellers who aren't on
 * Getmethere (a partner, kids), each with someone on the trip whose share covers theirs.
 */
export type BudgetPeople = {
  /** User ids, owner first. */
  named: string[];
  maybes: Set<string>;
  guests: number;
  /** Who each guest is with, one entry per guest (always someone in `named`). */
  guestHosts: string[];
  /** The guests, with their ids and names, in the same order. */
  guestList: Guest[];
  /** Family members on the trip who share costs (kids and grown-ups; pets don't): in guestList, after the budget guests. */
  family: number;
  /** Named people + guests + family. */
  travellers: number;
  /** Everyone on the trip who isn't coming ("Can't make it"): left out of shared plans. */
  out: Set<string>;
};

export function budgetPeople(
  trip: Pick<Trip, 'ownerId' | 'memberIds' | 'members'>,
  budget: Pick<TripBudget, 'travellers' | 'guestHosts' | 'guestIds' | 'guestNames' | 'guestPicked'> | null,
  family: FamilyMember[] = [],
): BudgetPeople {
  const members = membersOf(trip);
  const coming = members.filter((m) => m.rsvp === 'going' || m.rsvp === 'maybe');
  const named = [trip.ownerId, ...coming.map((m) => m.userId).filter((id) => id !== trip.ownerId)];
  // A guest whose person has left the trip or can't make it moves to the owner. Older budgets only
  // had a traveller count: the extra travellers are the owner's guests.
  const guestHosts = budget?.guestHosts
    ? budget.guestHosts.map((h) => (named.includes(h) ? h : trip.ownerId))
    : Array.from({ length: Math.max(0, (budget?.travellers ?? named.length) - named.length) }, () => trip.ownerId);
  const ids = budget?.guestIds?.length === guestHosts.length ? budget.guestIds : guestHosts.map((_, i) => `g${i + 1}`);
  const count = new Map<string, number>();
  const guestList: Guest[] = guestHosts.map((host, i) => {
    count.set(host, (count.get(host) ?? 0) + 1);
    return { id: ids[i], host, name: budget?.guestNames?.[i]?.trim() || null, picked: !!budget?.guestPicked?.[i], number: count.get(host)!, ofHost: 0 };
  });
  for (const g of guestList) g.ofHost = count.get(g.host) ?? 1;
  // Family members ride along with their person like guests (their part rolls up to them). Pets come
  // too but never take a share; family whose person isn't coming (or has left) drop out.
  const kin: Guest[] = family
    .filter((f) => f.kind !== 'pet' && named.includes(f.ownerId))
    .map((f) => ({
      id: familyGuestId(f.id),
      host: f.ownerId,
      name: f.name,
      picked: false,
      number: 1,
      ofHost: 1,
      family: { id: f.id, kind: f.kind, birthYear: f.birthYear, avatar: f.avatar },
    }));
  guestList.push(...kin);
  return {
    named,
    maybes: new Set(coming.filter((m) => m.rsvp === 'maybe').map((m) => m.userId)),
    guests: guestHosts.length,
    guestHosts,
    guestList,
    family: kin.length,
    travellers: named.length + guestHosts.length + kin.length,
    out: new Set(members.filter((m) => m.rsvp === 'no').map((m) => m.userId)),
  };
}

/** How many guests each person brings: [[hostId, count], ...] in the order they appear. */
export function guestsByHost(people: BudgetPeople): [string, number][] {
  const m = new Map<string, number>();
  for (const h of people.guestHosts) m.set(h, (m.get(h) ?? 0) + 1);
  return [...m];
}

/**
 * Who a plan's price is shared by. A plan for "everyone" is everyone travelling, guests included. A plan
 * only some people are doing (details.who) is just them: people since taken off the trip or who can't
 * make it drop out, and invited people still count because someone put them on it.
 */
export function attendeesOf(
  item: ItineraryItem,
  people: BudgetPeople,
  memberIds: Set<string>,
  cost?: Pick<ItemCost, 'guests'>,
): { userIds: string[]; guestIds: string[]; guests: number } {
  const picked = (item.details.who ?? []).filter((id) => memberIds.has(id) && !people.out.has(id));
  const userIds = picked.length ? picked : people.named;
  // Guests picked for this plan, or else every guest whose person is on it (except "only picked plans" guests).
  // Picked on the plan itself (Who's going), or on its price (expenses, and older picks).
  const explicit = item.details.guests ?? cost?.guests;
  const guestIds = explicit
    ? people.guestList.filter((g) => explicit.includes(g.id)).map((g) => g.id)
    : people.guestList.filter((g) => !g.picked && userIds.includes(g.host)).map((g) => g.id);
  return { userIds, guestIds, guests: guestIds.length };
}

/** "Jo", or "Mark's guest", "Your guest 2" when they have no name. */
export function guestName(g: Guest, hostName: string): string {
  if (g.name) return g.name;
  const whose = hostName === 'You' ? 'Your' : `${hostName}’s`;
  return `${whose} guest${g.ofHost > 1 ? ` ${g.number}` : ''}`;
}

/** One plan's price, worked out for the group. Amounts are in the trip's currency, or null if they can't be converted yet. */
export type PricedPlan = {
  item: ItineraryItem;
  cost: ItemCost;
  /** How many people share it. */
  heads: number;
  userIds: string[];
  /** Guests on it (ids from people.guestList). */
  guestIds: string[];
  guests: number;
  /** The whole group's cost, in the item's own currency. */
  groupAmount: number;
  /** The whole group's cost, and each person's share, in the trip's currency. */
  total: number | null;
  each: number | null;
  /** What each person and guest on it owes (by user id or guest id), in the trip's currency: `each`, or a custom amount. */
  partOf: Record<string, number | null>;
  /** The amounts owed were set by hand (Custom), not split evenly. */
  custom: boolean;
  /** Only part of the group is on it. */
  split: boolean;
};

export type PersonShare = {
  /** A user id, or "guest:<guest id>". */
  key: string;
  userId?: string;
  /** For guests: who they are, and the person they're with (who covers their share). */
  guestId?: string;
  guestOf?: string;
  maybe?: boolean;
  amount: number | null;
  plans: { item: ItineraryItem; amount: number | null }[];
};

export type BudgetSummary = {
  currency: string;
  /** Everything on the itinerary converted into `currency`; null if some prices couldn't be converted. */
  total: number | null;
  /** Totals per original currency, for when they can't all be converted. */
  byCurrency: { currency: string; amount: number }[];
  byCategory: { category: Category; total: number | null; count: number }[];
  /** Priced plans on the itinerary, in day order. */
  plans: PricedPlan[];
  /** Priced ideas: not on the itinerary yet, so kept out of the total and the shares. */
  ideas: PricedPlan[];
  ideasTotal: number | null;
  /** What each person's share comes to: named people first, then one row for each guest. */
  shares: PersonShare[];
  /** True when shares differ, because some plans are only for part of the group. */
  uneven: boolean;
  travellers: number;
  /** The guests, each with their person. */
  guestList: Guest[];
  priced: number;
  unpriced: number;
  /** True when some amounts were converted at today's rates. */
  converted: boolean;
};

/** What an item costs for the whole group: a per-person price times the people on it. */
export const groupAmount = (c: ItemCost, heads: number) => c.amount * (c.perPerson ? Math.max(1, heads) : 1);

const add = (a: number | null, b: number | null) => (a === null || b === null ? null : a + b);

export function summarize(
  items: ItineraryItem[],
  costs: ItemCost[],
  currency: string,
  people: BudgetPeople,
  memberIds: string[],
  rates: Rates | null,
): BudgetSummary {
  const costOf = new Map(costs.map((c) => [c.itemId, c]));
  const members = new Set(memberIds);
  const toTrip = (amount: number, from: string): number | null => {
    if (from === currency) return amount;
    const rate = rates?.rates[from];
    return rate ? amount / rate : null;
  };
  const price = (item: ItineraryItem): PricedPlan | null => {
    const cost = costOf.get(item.id);
    if (!cost) return null;
    const { userIds, guestIds, guests } = attendeesOf(item, people, members, cost);
    const heads = Math.max(1, userIds.length + guests);
    const group = groupAmount(cost, heads);
    const total = toTrip(group, cost.currency);
    const each = total === null ? null : total / heads;
    const owe = customSplit(cost.oweSplit);
    const partOf: Record<string, number | null> = {};
    for (const id of [...userIds, ...guestIds]) partOf[id] = owe ? toTrip(owe[id] ?? 0, cost.currency) : each;
    return {
      item,
      cost,
      heads,
      userIds,
      guestIds,
      guests,
      groupAmount: group,
      total,
      each,
      partOf,
      custom: !!owe,
      split: !!item.details.who?.length && userIds.length < people.travellers,
    };
  };
  const ordered = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const plans = ordered
    .filter((i) => i.day || isExpense(i))
    .map(price)
    .filter((p): p is PricedPlan => !!p);
  const ideas = ordered
    .filter((i) => !i.day && !isExpense(i))
    .map(price)
    .filter((p): p is PricedPlan => !!p);

  const byCurrency = new Map<string, number>();
  let total: number | null = 0;
  for (const p of plans) {
    byCurrency.set(p.cost.currency, (byCurrency.get(p.cost.currency) ?? 0) + p.groupAmount);
    total = add(total, p.total);
  }
  const categories: Category[] = ['travel', 'stay', 'activity', 'other'];

  // Each person's share: their part of every plan they're on.
  const shareOf = new Map<string, PersonShare>();
  const row = (key: string, userId?: string) => {
    let s = shareOf.get(key);
    if (!s) {
      s = { key, userId, maybe: userId ? people.maybes.has(userId) : undefined, amount: 0, plans: [] };
      shareOf.set(key, s);
    }
    return s;
  };
  for (const id of people.named) row(id, id);
  for (const g of people.guestList) Object.assign(row(`guest:${g.id}`), { guestId: g.id, guestOf: g.host });
  for (const p of plans) {
    for (const id of p.userIds) {
      const s = row(id, id);
      s.amount = add(s.amount, p.partOf[id]);
      s.plans.push({ item: p.item, amount: p.partOf[id] });
    }
    for (const gid of p.guestIds) {
      const s = row(`guest:${gid}`);
      s.amount = add(s.amount, p.partOf[gid]);
      s.plans.push({ item: p.item, amount: p.partOf[gid] });
    }
  }
  const shares = [...shareOf.values()];
  const amounts = shares.map((s) => s.amount);
  const uneven = amounts.some((a) => a === null || Math.abs(a - (amounts[0] ?? 0)) > 0.005);

  return {
    currency,
    total,
    byCurrency: [...byCurrency].map(([cur, amount]) => ({ currency: cur, amount })).sort((a, b) => b.amount - a.amount),
    byCategory: categories.map((category) => {
      const list = plans.filter((p) => p.item.category === category && !isExpense(p.item));
      return { category, total: list.reduce<number | null>((t, p) => add(t, p.total), 0), count: list.length };
    }),
    plans,
    ideas,
    ideasTotal: ideas.reduce<number | null>((t, p) => add(t, p.total), 0),
    shares,
    uneven,
    travellers: people.travellers,
    guestList: people.guestList,
    priced: plans.length + ideas.length,
    unpriced: items.filter((i) => !costOf.has(i.id)).length,
    converted: [...plans, ...ideas].some((p) => p.cost.currency !== currency),
  };
}

// ---------- Settling up ----------

export type Balance = {
  userId: string;
  /** What they paid for the group, in the trip's currency. */
  paid: number;
  /** Their share of everything someone has paid for, their guests' shares included. */
  owes: number;
  /** How much of `owes` is for their guests. */
  guestPart: number;
  /** Payments they've made (+) and received (−) to settle up. */
  settled: number;
  /** Above zero: the group owes them. Below zero: they owe the group. */
  net: number;
};
export type Transfer = { from: string; to: string; amount: number };

export type SettleUp = {
  balances: Balance[];
  /** The fewest payments that square everyone up. */
  transfers: Transfer[];
  /** Priced plans on the itinerary that nobody has marked as paid yet. */
  unpaid: number;
  /** Some amounts couldn't be converted into the trip's currency yet. */
  incomplete: boolean;
  /** What each guest owes the person they're with (who covers them in the group's sums), for paid plans. */
  guests: { guestId: string; host: string; amount: number }[];
};

/**
 * Who owes whom. Only plans someone has paid count: the payer is owed by everyone on the plan for their
 * share (a guest's share by the person they're with), payments between people square that up, and the result is the smallest set of payments that
 * settles everyone (largest debts first).
 */
export function settleUp(summary: BudgetSummary, payments: TripPayment[], rates: Rates | null): SettleUp {
  const { currency } = summary;
  const toTrip = (amount: number, from: string) => (from === currency ? amount : rates?.rates[from] ? amount / rates.rates[from] : null);
  const bal = new Map<string, Balance>();
  const of = (userId: string) => {
    let b = bal.get(userId);
    if (!b) bal.set(userId, (b = { userId, paid: 0, owes: 0, guestPart: 0, settled: 0, net: 0 }));
    return b;
  };
  for (const s of summary.shares) if (s.userId) of(s.userId);
  let unpaid = 0;
  let incomplete = false;
  const guestOwes = new Map<string, number>();
  for (const p of summary.plans) {
    const paidBy = payersOf(p.cost);
    if (!paidBy.length) {
      unpaid += 1;
      continue;
    }
    if (p.total === null || p.each === null || Object.values(p.partOf).some((v) => v === null)) {
      incomplete = true;
      continue;
    }
    // Several payers split it evenly, unless they set what each paid.
    const paidSplit = customSplit(p.cost.paidSplit);
    for (const id of paidBy) {
      const v = paidSplit ? toTrip(paidSplit[id] ?? 0, p.cost.currency) : p.total / paidBy.length;
      if (v === null) incomplete = true;
      else of(id).paid += v;
    }
    for (const id of p.userIds) of(id).owes += p.partOf[id] ?? 0;
    // Each guest's part is covered by the person they're with.
    for (const gid of p.guestIds) {
      const host = summary.guestList.find((g) => g.id === gid)?.host;
      if (!host) continue;
      of(host).owes += p.partOf[gid] ?? 0;
      of(host).guestPart += p.partOf[gid] ?? 0;
      guestOwes.set(gid, (guestOwes.get(gid) ?? 0) + (p.partOf[gid] ?? 0));
    }
  }
  for (const pay of payments) {
    const v = toTrip(pay.amount, pay.currency);
    if (v === null) {
      incomplete = true;
      continue;
    }
    of(pay.from).settled += v;
    of(pay.to).settled -= v;
  }
  const balances = [...bal.values()].map((b) => ({ ...b, net: b.paid - b.owes + b.settled }));

  // Largest debtor pays largest creditor until everyone is within a cent.
  const debtors = balances.filter((b) => b.net < -0.005).map((b) => ({ id: b.userId, left: -b.net }));
  const creditors = balances.filter((b) => b.net > 0.005).map((b) => ({ id: b.userId, left: b.net }));
  const transfers: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.left - a.left);
    creditors.sort((a, b) => b.left - a.left);
    const d = debtors[0];
    const c = creditors[0];
    const amount = Math.min(d.left, c.left);
    if (amount >= 0.01) transfers.push({ from: d.id, to: c.id, amount: Math.round(amount * 100) / 100 });
    d.left -= amount;
    c.left -= amount;
    if (d.left < 0.005) debtors.shift();
    if (c.left < 0.005) creditors.shift();
  }
  const guests = summary.guestList
    .map((g) => ({ guestId: g.id, host: g.host, amount: Math.round((guestOwes.get(g.id) ?? 0) * 100) / 100 }))
    .filter((g) => g.amount >= 0.01);
  return { balances, transfers, unpaid, incomplete, guests };
}

/** The currency to total a trip in: its setting, else the one most of its prices use, else US dollars. */
export function tripCurrency(budget: TripBudget | null, costs: ItemCost[]): string {
  if (budget?.currency) return budget.currency;
  const counts = new Map<string, number>();
  for (const c of costs) counts.set(c.currency, (counts.get(c.currency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? getPrefs().currency;
}

/**
 * Fare alerts: a saved search we watch for the traveller. Two kinds, set up the same way:
 * - points: award seats (route or region, cabin, programs, max points, nonstop, months, seats needed);
 * - cash: cheap fares (route or region, cabin, max price, nonstop, months).
 *
 * Fare deal (cash) alerts: every plan, DEAL_ALERT_LIMIT each (Free 1, Traveller 5, Explorer 25, Jetsetter+ 100). Points alerts:
 * Jetsetter and Professional. Enforced by the trigger in supabase/fare-alert-plans.sql. Cash fare alerts are checked daily (and right after saving) by api/alerts-check.ts
 * against the live Aviasales fare feed; matches land in the 🔔 (notifications.ts) and by email when `email` is on.
 * Points alerts wait for a live award seat feed; their check note says so.
 *
 * Without Supabase (demo mode) alerts live in memory for the session.
 */
import { useEffect, useSyncExternalStore } from 'react';

import { apiBase } from './affiliate';
import { placeCase } from './alert-match';
import { loadNotifications } from './notifications';
import { MAX_ALERTS } from './plans';
import { supabase } from './supabase';

export type AlertKind = 'points' | 'cash';
export type AlertCabin = 'Economy' | 'Premium economy' | 'Business' | 'First';
export const ALERT_CABINS: AlertCabin[] = ['Economy', 'Premium economy', 'Business', 'First'];

export type FareAlert = {
  id: string;
  kind: AlertKind;
  /** What the traveller typed or picked: an airport code, city, country or region. Empty = anywhere. */
  from: string;
  to: string;
  /** Empty = any cabin. */
  cabins: AlertCabin[];
  /** Points alerts: rewards program ids. Empty = any program. */
  programs: string[];
  /** Points alerts: only programs I can book from my Wallet (held or by transfer). */
  mine: boolean;
  maxPoints: number | null;
  /** USD, cash alerts. */
  maxPrice: number | null;
  nonstop: boolean;
  /** "Jan", "Feb"… Empty = any time. */
  months: string[];
  /** Seats needed together. */
  seats: number;
  /** Email matches as well as the 🔔. */
  email: boolean;
  paused: boolean;
  createdAt: string;
  lastSentAt: string | null;
  lastCheckedAt: string | null;
  /** What the last check found ("3 fares match, from $412.") or why it couldn't check. */
  checkNote: string | null;
  lastMatchCount: number | null;
};

export type NewAlert = Omit<FareAlert, 'id' | 'paused' | 'createdAt' | 'lastSentAt' | 'lastCheckedAt' | 'checkNote' | 'lastMatchCount' | 'email'> & { email?: boolean };

export const EMPTY_ALERT = (kind: AlertKind): NewAlert => ({
  kind,
  from: '',
  to: '',
  cabins: [],
  programs: [],
  mine: false,
  maxPoints: null,
  maxPrice: null,
  nonstop: false,
  months: [],
  seats: 1,
});

type Row = {
  id: string;
  kind: AlertKind;
  from_place: string | null;
  to_place: string | null;
  cabins: string[] | null;
  programs: string[] | null;
  only_mine: boolean | null;
  max_points: number | null;
  max_price: number | null;
  nonstop: boolean | null;
  months: string[] | null;
  seats: number | null;
  paused: boolean | null;
  created_at: string;
  last_sent_at: string | null;
  last_checked_at?: string | null;
  email?: boolean | null;
  check_note?: string | null;
  last_match_count?: number | null;
};

const toAlert = (r: Row): FareAlert => ({
  id: r.id,
  kind: r.kind,
  from: r.from_place ?? '',
  to: r.to_place ?? '',
  cabins: (r.cabins ?? []).filter((c): c is AlertCabin => (ALERT_CABINS as string[]).includes(c)),
  programs: r.programs ?? [],
  mine: !!r.only_mine,
  maxPoints: r.max_points,
  maxPrice: r.max_price,
  nonstop: !!r.nonstop,
  months: r.months ?? [],
  seats: r.seats ?? 1,
  email: r.email !== false,
  paused: !!r.paused,
  createdAt: r.created_at,
  lastSentAt: r.last_sent_at,
  lastCheckedAt: r.last_checked_at ?? null,
  checkNote: r.check_note ?? null,
  lastMatchCount: r.last_match_count ?? null,
});

const toRow = (a: NewAlert) => ({
  kind: a.kind,
  from_place: a.from.trim().slice(0, 80) || null,
  to_place: a.to.trim().slice(0, 80) || null,
  cabins: a.cabins,
  programs: a.kind === 'points' ? a.programs : [],
  only_mine: a.kind === 'points' && a.mine,
  max_points: a.kind === 'points' ? a.maxPoints : null,
  max_price: a.kind === 'cash' ? a.maxPrice : null,
  nonstop: a.nonstop,
  months: a.months,
  seats: Math.min(9, Math.max(1, a.seats)),
  // Only sent once notifications.sql has added the column.
  ...(a.email === undefined ? {} : { email: a.email }),
});

// ── A tiny cache, so the Points tab, Deals tab and Alerts page agree ────────────────────────────────

let alerts: FareAlert[] | null = null;
let loading = false;
let missingTable = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (next: FareAlert[]) => {
  alerts = next;
  emit();
};

/** Turns the database's refusals into something people can read. */
function readable(message: string): string {
  if (/relation|schema cache|does not exist/i.test(message)) return 'Alerts need a database update first: run fare-alerts.sql in the Supabase SQL Editor.';
  return message.replace(/^ALERTS: /, '');
}

export async function loadAlerts(force = false): Promise<FareAlert[]> {
  if (!supabase) {
    if (!alerts) set([]);
    return alerts ?? [];
  }
  if (alerts && !force) return alerts;
  if (loading) return alerts ?? [];
  loading = true;
  try {
    const { data, error } = await supabase.from('fare_alerts').select('*').order('created_at', { ascending: false });
    missingTable = !!error && /relation|schema cache|does not exist/i.test(error.message);
    set(error ? [] : (data as Row[]).map(toAlert));
  } finally {
    loading = false;
  }
  return alerts ?? [];
}

/** The signed-in traveller's alerts, newest first. Null while loading. */
export function useAlerts(enabled = true): { alerts: FareAlert[] | null; missingTable: boolean } {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => alerts,
    () => alerts,
  );
  useEffect(() => {
    if (enabled) void loadAlerts();
  }, [enabled]);
  return { alerts: list, missingTable };
}

/** Forget the cache (sign out / sign in as someone else). */
export function resetAlerts() {
  alerts = null;
  emit();
}

export async function createAlert(a: NewAlert): Promise<FareAlert> {
  const current = await loadAlerts();
  if (current.length >= MAX_ALERTS) throw new Error(`You can keep up to ${MAX_ALERTS} alerts. Delete one to add another.`);
  if (!supabase) {
    const made: FareAlert = { ...a, email: a.email !== false, id: `demo-${Date.now()}`, paused: false, createdAt: new Date().toISOString(), lastSentAt: null, lastCheckedAt: null, checkNote: null, lastMatchCount: null };
    set([made, ...current]);
    return made;
  }
  const { data, error } = await supabase.from('fare_alerts').insert(toRow(a)).select('*').single<Row>();
  if (error) throw new Error(readable(error.message));
  const made = toAlert(data);
  set([made, ...current]);
  // Look for matches straight away, so the first ones arrive now rather than tomorrow morning.
  void checkAlertNow(made.id).catch(() => undefined);
  return made;
}

export async function updateAlert(id: string, patch: Partial<NewAlert> & { paused?: boolean }): Promise<void> {
  const current = alerts ?? [];
  const before = current.find((a) => a.id === id);
  if (!before) return;
  const next = { ...before, ...patch };
  set(current.map((a) => (a.id === id ? next : a)));
  if (!supabase) return;
  const { error } = await supabase
    .from('fare_alerts')
    .update({ ...toRow(next), paused: next.paused, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) {
    set(current);
    throw new Error(readable(error.message));
  }
}

export async function deleteAlert(id: string): Promise<void> {
  const current = alerts ?? [];
  set(current.filter((a) => a.id !== id));
  if (!supabase) return;
  const { error } = await supabase.from('fare_alerts').delete().eq('id', id);
  if (error) {
    set(current);
    throw new Error(readable(error.message));
  }
}

// ── Words ─────────────────────────────────────────────────────────────────────────────────────────

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);

/** "San Diego → Europe" / "From SAN" / "Anywhere". */
export function alertRoute(a: Pick<FareAlert, 'from' | 'to'>): string {
  const from = placeCase(a.from.trim());
  const to = placeCase(a.to.trim());
  if (from && to) return `${from} → ${to}`;
  if (from) return `From ${from}, anywhere`;
  if (to) return `Anywhere → ${to}`;
  return 'Anywhere';
}

/** "Business or First · up to 80k pts · Aeroplan, Flying Blue · nonstop · Mar, Apr · 2 seats". */
export function alertDetails(a: NewAlert, programName: (id: string) => string = (id) => id): string {
  const parts: string[] = [];
  parts.push(a.cabins.length ? a.cabins.join(' or ') : 'Any cabin');
  if (a.kind === 'points' && a.maxPoints) parts.push(`up to ${k(a.maxPoints)} pts`);
  if (a.kind === 'cash' && a.maxPrice) parts.push(`up to $${a.maxPrice.toLocaleString('en-US')}`);
  if (a.kind === 'points' && a.mine) parts.push('programs I can book');
  else if (a.kind === 'points' && a.programs.length) parts.push(a.programs.map(programName).join(', '));
  if (a.nonstop) parts.push('nonstop');
  if (a.months.length) parts.push(a.months.join(', '));
  if (a.seats > 1) parts.push(`${a.seats} seats`);
  return parts.join(' · ');
}

export const alertsMissingTable = () => missingTable;

// ── Checking ──────────────────────────────────────────────────────────────────────────────────────

export type CheckAnswer = { matches: number; sent: number; note: string | null; emailed: boolean; recent?: boolean };

/**
 * Checks one alert now (api/alerts-check.ts), or with `test`, sends a sample notification and email.
 * Refreshes the alert list and the 🔔 afterwards.
 */
export async function checkAlertNow(id: string, test = false): Promise<CheckAnswer & { ok?: boolean }> {
  if (!supabase) throw new Error('Alerts need an account.');
  const session = (await supabase.auth.getSession()).data.session;
  const res = await fetch(`${apiBase()}/api/alerts-check`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
    body: JSON.stringify({ alertId: id, test }),
  }).catch(() => null);
  if (!res) throw new Error('Couldn’t reach the server. Check your connection.');
  const body = (await res.json().catch(() => ({}))) as CheckAnswer & { ok?: boolean; error?: string };
  if (!res.ok) throw new Error(body.error ?? 'Couldn’t check that alert.');
  await loadAlerts(true);
  void loadNotifications(true);
  return body;
}

// ── Results ───────────────────────────────────────────────────────────────────────────────────────

export type AlertFare = {
  key: string;
  from: string;
  to: string;
  toCity: string;
  country: string;
  airline: string;
  airlineCode?: string;
  stops: number;
  price: number;
  usual?: number;
  depart: string;
  return: string;
  dates: string;
  link: string;
};
export type AlertResults = { total: number; fares: AlertFare[]; note: string | null };

/** Every fare that fits one of your alerts right now, cheapest first (api/alerts-check.ts `list`). Sends nothing. */
export async function listAlertFares(id: string): Promise<AlertResults> {
  if (!supabase) throw new Error('Alerts need an account.');
  const session = (await supabase.auth.getSession()).data.session;
  const res = await fetch(`${apiBase()}/api/alerts-check`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
    body: JSON.stringify({ alertId: id, list: true }),
  }).catch(() => null);
  if (!res) throw new Error('Couldn’t reach the server. Check your connection.');
  const body = (await res.json().catch(() => ({}))) as Partial<AlertResults> & { error?: string };
  if (!res.ok) throw new Error(body.error ?? 'Couldn’t load this alert’s fares.');
  return { total: body.total ?? 0, fares: body.fares ?? [], note: body.note ?? null };
}

/**
 * Admin → Reliability (reliability.sql): is email import and flight-day alerting doing its job? Reads the
 * reliability log that api/email-in.ts and api/flight-watch.ts write, and the forwarded emails themselves.
 */
import { supabase } from './supabase';

export type ReliabilityKind = { area: Area; kind: string; total: number; problems: number; avgLag: number | null; worstLag: number | null; last: string };
export type ReliabilitySummary = {
  kinds: ReliabilityKind[];
  lastFlightRun: string | null;
  imports: Record<string, number>;
  stuck: number;
  watching: number;
};
export type Area = 'flight' | 'email' | 'run';
export type ReliabilityEvent = {
  id: string;
  at: string;
  area: Area;
  kind: string;
  ok: boolean;
  ref: string | null;
  lag_min: number | null;
  note: string | null;
  detail: Record<string, unknown>;
  user_id: string | null;
  user_name: string | null;
};
export type AdminImport = {
  id: string;
  created_at: string;
  updated_at: string;
  status: string;
  subject: string;
  summary: string;
  plans: number;
  files: number;
  handled: number;
  credits: number;
  trip_id: string | null;
  user_id: string | null;
  user_name: string | null;
  reported: boolean;
};

const NEEDS_SQL = 'Run reliability.sql in the Supabase SQL Editor first.';
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Not connected.');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(/Could not find the function|schema cache|does not exist/.test(error.message) ? NEEDS_SQL : error.message);
  return data as T;
}

export const loadReliability = (days: number) => rpc<ReliabilitySummary>('admin_reliability', { p_days: days });
export const loadReliabilityEvents = (area: Area | null, problems: boolean) =>
  rpc<ReliabilityEvent[]>('admin_reliability_events', { p_area: area, p_problems: problems, p_limit: 200 }).then((r) => r ?? []);
export const loadRecentImports = () => rpc<AdminImport[]>('admin_recent_imports', { p_limit: 60 }).then((r) => r ?? []);

/** Plain words for each kind the server logs. */
export const KIND_LABEL: Record<string, string> = {
  alert_gate: 'Gate alerts',
  alert_delay: 'Delay alerts',
  alert_ontime: 'Back on time',
  alert_cancel: 'Cancellations',
  alert_divert: 'Diversions',
  alert_dep: 'Took off',
  alert_land: 'Landed',
  checkin: 'Check-in reminders',
  leave: 'Time to leave',
  check_failed: 'Status checks that failed',
  first_check_late: 'First look after take-off',
  not_found: 'Flight number not found',
  calls_capped: 'Runs over the call limit',
  out_of_time: 'Runs out of time',
  checks_failed: 'Runs with failed checks',
  no_flight_key: 'No AeroDataBox key',
  email_cap: 'Alert emails over the daily cap',
  read: 'Emails read',
  maybe_missed: 'Looked like a booking, none found',
  rejected: 'Turned away',
  failed: 'Failed',
  failed_early: 'Failed before reading',
  retried: 'Tried again',
  gave_up: 'Gave up after a retry',
  duplicate: 'Sent twice (ignored)',
  old_address: 'Old or made-up address',
  reported: 'Reported by travellers',
};
export const kindLabel = (k: string) => KIND_LABEL[k] ?? k;

/** How to read lag_min for a kind: minutes late (after it happened) or minutes of warning before take-off. */
export const lagMeaning = (k: string): 'late' | 'lead' | null =>
  k === 'alert_dep' || k === 'alert_land' || k === 'leave' || k === 'first_check_late'
    ? 'late'
    : k.startsWith('alert_') || k === 'checkin'
      ? 'lead'
      : null;

/** 75 → "1h 15m", -5 → "-5 min". */
export function mins(m: number | null | undefined): string {
  if (m === null || m === undefined) return '–';
  const n = Math.abs(m);
  const s = n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`;
  return m < 0 ? `-${s}` : s;
}

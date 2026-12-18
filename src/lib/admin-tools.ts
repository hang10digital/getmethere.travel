/**
 * Admin tools that go through the server (api/admin-users.ts, api/admin-tools.ts) or admin-tools.sql:
 * account changes, free plan until a date, setup status, messages to everyone, Stripe, CSV export.
 */
import { Platform } from 'react-native';

import { supabase } from './supabase';
import type { PlanId } from './types';

async function authHeaders(): Promise<Record<string, string>> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  return session ? { authorization: `Bearer ${session.access_token}` } : {};
}

async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(await authHeaders()), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? 'That didn’t work. Try again.');
  return out as T;
}

const NEEDS_SQL = 'Run admin-tools.sql in the Supabase SQL Editor first.';
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Not connected.');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(/Could not find the function|schema cache|does not exist/.test(error.message) ? NEEDS_SQL : error.message);
  return data as T;
}

// ---------- One account ----------

export type LinkResult = { emailed: boolean; link?: string; notes: string[] };
export const changeUserEmail = (userId: string, email: string) => api<{ ok: true }>('/api/admin-users', { op: 'email', userId, email });
export const changeUserName = (userId: string, name: string) => api<{ ok: true }>('/api/admin-users', { op: 'name', userId, name });
export const confirmUserEmail = (userId: string) => api<{ ok: true }>('/api/admin-users', { op: 'confirm', userId });
export const sendPasswordReset = (userId: string) => api<LinkResult>('/api/admin-users', { op: 'reset', userId });
export const resendInvite = (userId: string) => api<LinkResult>('/api/admin-users', { op: 'invite', userId });

export type PlanGrant = { plan: PlanId; until: string; revert_to: PlanId; note: string | null; created_at: string; granted_by_name: string | null };
export const loadPlanGrant = (userId: string) => rpc<PlanGrant[]>('admin_plan_grant', { target: userId }).then((r) => r?.[0] ?? null);
export const grantPlan = (userId: string, plan: PlanId, until: string, note: string) =>
  rpc<void>('admin_grant_plan', { target: userId, new_plan: plan, p_until: until, p_note: note || null });
export const endPlanGrant = (userId: string) => rpc<void>('admin_end_plan_grant', { target: userId });

// ---------- Setup status ----------

export type StatusCheck = { id: string; group: string; label: string; ok: boolean | null; detail: string; fix?: string; wantOff?: boolean };
export const loadStatus = () => api<{ checks: StatusCheck[]; manual: string[] }>('/api/admin-tools?op=status');

// ---------- Messages to everyone ----------

export type Broadcast = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  to_bell: boolean;
  to_email: boolean;
  test: boolean;
  people: number;
  emailed: number;
  waiting: number;
  created_at: string;
  created_by_name: string | null;
};
export const loadBroadcasts = () => rpc<Broadcast[]>('admin_broadcasts').then((r) => r ?? []);
export const sendBroadcast = (m: { title: string; body: string; href: string; bell: boolean; email: boolean; test: boolean }) =>
  rpc<number>('admin_broadcast', { p_title: m.title, p_body: m.body, p_href: m.href, p_bell: m.bell, p_email: m.email, p_test: m.test });

// ---------- Stripe ----------

export type StripeCharge = {
  id: string;
  amountCents: number;
  refundedCents: number;
  currency: string;
  at: string;
  status: string;
  description: string | null;
  email: string | null;
  name: string | null;
  card: string | null;
  paymentIntent: string | null;
};
export type StripeSub = { id: string; status: string; plan: string; amountCents: number | null; interval: string | null; renews: string | null; cancelling: boolean };
export type StripeRecent = { connected: false } | { connected: true; live: boolean; charges: StripeCharge[] };
export type StripeUser = { connected: false } | { connected: true; email: string; customers: number; charges: StripeCharge[]; subscriptions: StripeSub[] };

export const loadStripeRecent = () => api<StripeRecent>('/api/admin-tools?op=stripe_recent');
export const loadStripeUser = (userId: string) => api<StripeUser>(`/api/admin-tools?op=stripe_user&userId=${encodeURIComponent(userId)}`);
export const refundCharge = (charge: string, cents?: number) => api<{ ok: true; charge: StripeCharge }>('/api/admin-tools', { op: 'refund', charge, cents });
export const cancelSubscription = (subscription: string, now: boolean) => api<{ ok: true }>('/api/admin-tools', { op: 'cancel', subscription, now });

// ---------- CSV ----------

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Quote everything that needs it, and defuse spreadsheet formulas (=, +, -, @ at the start).
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

/** Downloads a CSV file in the browser. */
export function downloadCsv(name: string, csv: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') throw new Error('Downloads work in a browser.');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const today = () => new Date().toISOString().slice(0, 10);

// ---------- All recorded payments (payments table) ----------

export type RecordedPayment = {
  id: string;
  receipt_no: number;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  kind: string;
  description: string;
  amount_cents: number;
  tax_cents: number;
  currency: string;
  status: string;
  refunded_cents: number;
  provider: string;
  provider_ref: string | null;
  plan: string | null;
  credits: number | null;
  created_at: string;
};
export const loadAllPayments = (limit = 500) => rpc<RecordedPayment[]>('admin_all_payments', { p_limit: limit }).then((r) => r ?? []);

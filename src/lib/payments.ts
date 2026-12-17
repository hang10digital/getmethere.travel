/**
 * Billing history, receipts and the Travel credit log (billing-history.sql).
 * Rows in `payments` come from Stripe/Apple/Google webhooks once payments are connected, or from an admin
 * (Admin → Users → a person → Payments) as a manual or test entry. People only ever read their own.
 * Demo mode shows a small made-up history so the pages can be seen.
 */
import { supabase } from './supabase';

export type PaymentKind = 'plan' | 'credits' | 'business';
export type Payment = {
  id: string;
  receipt_no: number;
  user_id: string;
  kind: PaymentKind;
  description: string;
  amount_cents: number;
  tax_cents: number;
  currency: string;
  status: 'paid' | 'refunded' | 'partly_refunded' | 'failed';
  refunded_cents: number;
  provider: 'stripe' | 'apple' | 'google' | 'manual' | 'test';
  provider_ref: string | null;
  plan: string | null;
  period_start: string | null;
  period_end: string | null;
  credits: number | null;
  business_id: string | null;
  card_brand: string | null;
  card_last4: string | null;
  created_at: string;
};

export type CreditEntry = { id: number; delta: number; reason: string; note: string | null; created_at: string };

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

const DEMO_PAYMENTS: Payment[] = [
  {
    id: 'demo-pay-2',
    receipt_no: 1002,
    user_id: '',
    kind: 'credits',
    description: 'Travel credits: 25,000',
    amount_cents: 1000,
    tax_cents: 0,
    currency: 'usd',
    status: 'paid',
    refunded_cents: 0,
    provider: 'test',
    provider_ref: null,
    plan: null,
    period_start: null,
    period_end: null,
    credits: 25000,
    business_id: null,
    card_brand: 'visa',
    card_last4: '4242',
    created_at: daysAgo(12),
  },
  {
    id: 'demo-pay-1',
    receipt_no: 1001,
    user_id: '',
    kind: 'plan',
    description: 'Traveller plan, 1 year',
    amount_cents: 1900,
    tax_cents: 0,
    currency: 'usd',
    status: 'paid',
    refunded_cents: 0,
    provider: 'test',
    provider_ref: null,
    plan: 'traveller',
    period_start: daysAgo(40).slice(0, 10),
    period_end: daysAgo(40 - 365).slice(0, 10),
    credits: null,
    business_id: null,
    card_brand: 'visa',
    card_last4: '4242',
    created_at: daysAgo(40),
  },
];

const DEMO_CREDITS: CreditEntry[] = [
  { id: 6, delta: -40, reason: 'draft', note: 'flight_search', created_at: daysAgo(0.2) },
  { id: 5, delta: -18, reason: 'draft', note: 'Ask AI', created_at: daysAgo(1) },
  { id: 4, delta: -1042, reason: 'draft', note: 'Trip draft: Ten days in Tokyo and Kyoto', created_at: daysAgo(3) },
  { id: 3, delta: -66, reason: 'draft', note: 'Trip assistant: move the tea ceremony to day 4', created_at: daysAgo(3) },
  { id: 2, delta: 25000, reason: 'topup', note: 'Credit pack', created_at: daysAgo(12) },
  { id: 1, delta: 2500, reason: 'trial', note: 'Welcome credits', created_at: daysAgo(60) },
];

/** Your payments, newest first. Null when they can't be read (e.g. billing-history.sql hasn't run). */
export async function myPayments(): Promise<Payment[] | null> {
  if (!supabase) return DEMO_PAYMENTS;
  const { data, error } = await supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return null;
  return data as Payment[];
}

/** One of your payments, for its receipt. */
export async function getPayment(id: string): Promise<Payment | null> {
  if (!supabase) return DEMO_PAYMENTS.find((p) => p.id === id) ?? null;
  const { data, error } = await supabase.from('payments').select('*').eq('id', id).maybeSingle();
  if (error) return null;
  return (data as Payment | null) ?? null;
}

/** Your Travel credit log, newest first; pass the last row's time to page back. Null when it can't be read. */
export async function myCreditHistory(before?: string, limit = 25): Promise<CreditEntry[] | null> {
  if (!supabase) return before ? [] : DEMO_CREDITS;
  const { data, error } = await supabase.rpc('my_credit_history', { p_limit: limit, p_before: before ?? null });
  if (error) return null;
  return data as CreditEntry[];
}

export function formatMoney(cents: number, currency = 'usd') {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

export const PAYMENT_STATUS: Record<Payment['status'], string> = { paid: 'Paid', refunded: 'Refunded', partly_refunded: 'Partly refunded', failed: 'Failed' };

/** "Visa ending 4242", "Apple", "Recorded by hand". */
export function paidWith(p: Payment): string {
  if (p.card_last4) return `${p.card_brand ? p.card_brand[0].toUpperCase() + p.card_brand.slice(1) : 'Card'} ending ${p.card_last4}`;
  return { stripe: 'Card', apple: 'Apple App Store', google: 'Google Play', manual: 'Recorded by hand', test: 'Test payment' }[p.provider];
}

/** A friendly line for a credit log entry. Notes are free text from the server (api/_ai.ts, usage-allowance.sql). */
export function creditLabel(e: CreditEntry): string {
  const note = (e.note ?? '').trim();
  if (e.reason === 'trial') return 'Welcome credits';
  if (e.reason === 'topup') return note && note !== 'topup' ? note : 'Credit pack';
  if (e.reason === 'admin') return note && note !== 'Admin grant' ? `Added by our team: ${note}` : 'Added by our team';
  const known: Record<string, string> = {
    flight_search: 'Live flight search',
    flight_lookup: 'Flight number lookup',
    flight_watch: 'Live flight updates',
    voice: 'Voice to text',
    draft: 'Trip draft',
    change: 'Change to a draft',
    assistant: 'Trip assistant',
    file: 'Ticket read with AI',
    ask: 'Ask AI',
    email: 'Booking email read',
  };
  return known[note] ?? (note || 'AI');
}

async function adminRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Payments need the live database (Supabase).');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    if (error.code === 'PGRST202' || error.message.includes('Could not find the function')) throw new Error('Run billing-history.sql in the Supabase SQL Editor first.');
    throw new Error(error.message);
  }
  return data as T;
}

/** Admins: someone's payments. */
export const adminPayments = (userId: string) => adminRpc<Payment[]>('admin_payments', { target: userId });
/** Admins: record a test (no money moved) or manual payment. Never changes a plan or credits. */
export const adminRecordPayment = (userId: string, p: { kind: PaymentKind; description: string; cents: number; test: boolean; credits?: number; plan?: string }) =>
  adminRpc<string>('admin_record_payment', {
    target: userId,
    p_kind: p.kind,
    p_description: p.description,
    p_amount_cents: p.cents,
    p_test: p.test,
    p_credits: p.credits ?? null,
    p_plan: p.plan ?? null,
  });
export const adminDeleteTestPayment = (id: string) => adminRpc<void>('admin_delete_test_payment', { p_id: id });

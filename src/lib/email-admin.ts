/**
 * Admin → Emails: the admin's edits to email templates (email-templates.sql), send counts, and test sends
 * (api/email.ts). The default words live in src/lib/email-templates.ts.
 */
import { apiBase } from './affiliate';
import { supabase } from './supabase';

export type TemplateEdit = { key: string; enabled: boolean; subject: string | null; body: string | null; updated_at: string };
export type EmailKeyStats = { key: string; today: number; d30: number; failed: number; skipped: number; last_at: string | null };
export type EmailStats = { today: number; month: number; failed_7d: number; last_auth_at: string | null; by_key: EmailKeyStats[] };
export type EmailStatus = { resend: boolean; hook: boolean; supportInbox: boolean; cap: number; hookUrl: string };

const NEEDS_SQL = 'Email templates need a database update first: run email-templates.sql in the Supabase SQL Editor.';

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('This needs the live database (Supabase).');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    if (error.code === 'PGRST202' || /Could not find the function|does not exist/i.test(error.message)) throw new Error(NEEDS_SQL);
    throw new Error(error.message);
  }
  return data as T;
}

/** Demo mode (no database): no edits yet, so the editor still previews the defaults. */
export const loadTemplateEdits = () => (supabase ? rpc<TemplateEdit[]>('admin_email_templates') : Promise.resolve([] as TemplateEdit[]));
export const saveTemplate = (key: string, enabled: boolean, subject: string | null, body: string | null) =>
  rpc<TemplateEdit>('admin_save_email_template', { p_key: key, p_enabled: enabled, p_subject: subject, p_body: body });
export const resetTemplate = (key: string) => rpc<void>('admin_reset_email_template', { p_key: key });
export const loadEmailStats = () => rpc<EmailStats>('admin_email_stats');

async function call<T>(method: 'GET' | 'POST', op: string, body?: unknown): Promise<T> {
  const token = supabase ? ((await supabase.auth.getSession()).data.session?.access_token ?? null) : null;
  const res = await fetch(`${apiBase()}/api/email?op=${op}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const out = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(out.error ?? 'Something went wrong. Try again.');
  return out;
}

export const emailStatus = () => call<EmailStatus>('GET', 'status');
export const sendTestEmail = (key: string, draft?: { subject: string; body: string }) => call<{ sent: boolean; to: string }>('POST', 'test', { key, ...draft });

/** Once, when someone new first opens the app (api/email.ts checks it's new and not sent before). */
let welcomed = false;
export function requestWelcomeEmail() {
  if (welcomed || !supabase) return;
  welcomed = true;
  void call('POST', 'welcome').catch(() => undefined);
}

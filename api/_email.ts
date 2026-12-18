/// <reference types="node" />
/**
 * The one way the server sends email. Every sender calls sendTemplate(key, to, vars): it reads the admin's edits
 * from email_templates (Admin → Emails; the code defaults in src/lib/email-templates.ts when there are none), skips
 * templates an admin switched off, honours the person's Settings → Notifications switches for their category, keeps
 * non-account email under the daily cap (Resend free tier: 100 a day, 3,000 a month), wraps it in the shared layout
 * with an unsubscribe link, sends it through Resend and logs it in email_log.
 *
 * Env: RESEND_API_KEY; EMAIL_REPLY_FROM (one From for everything, optional), EMAIL_IN_DOMAIN (default
 * in.getmethere.travel, the domain verified in Resend), EMAIL_DAILY_CAP (default 90), SUPPORT_INBOX (optional).
 */
import { commWants, DEFAULT_FOOTER, renderEmail, templateDef, categoryLabel, type CommCategory, type CommPrefs, type EmailTemplateDef, type EmailVars, type Rendered } from '../src/lib/email-templates';
import type { Me } from './_ai';

export const SITE = 'https://getmethere.travel';
const DOMAIN = (process.env.EMAIL_IN_DOMAIN || 'in.getmethere.travel').toLowerCase();
const DAILY_CAP = Number(process.env.EMAIL_DAILY_CAP) || 90;

export const emailReady = () => !!process.env.RESEND_API_KEY;

// ── Service-role helpers ────────────────────────────────────────────────────────────────────────────────

export async function sdb<T>(svc: Me, path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: { ...svc.headers, 'content-type': 'application/json', ...(init.prefer ? { prefer: init.prefer } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : ([] as unknown)) as T;
  } catch {
    return null;
  }
}

/** Account email and first name (auth admin API). */
export async function accountOf(svc: Me, userId: string): Promise<{ email: string | null; firstName: string } | null> {
  try {
    const [res, prof] = await Promise.all([
      fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: svc.headers }),
      sdb<{ first_name: string | null; name: string | null }[]>(svc, `profiles?select=first_name,name&id=eq.${encodeURIComponent(userId)}`),
    ]);
    if (!res.ok) return null;
    const u = (await res.json()) as { email?: string };
    const p = prof?.[0];
    return { email: u.email ?? null, firstName: (p?.first_name?.trim() || p?.name?.trim().split(/\s+/)[0] || '').slice(0, 40) };
  } catch {
    return null;
  }
}

// ── Templates (cached a minute per server instance) ─────────────────────────────────────────────────────

type Override = { key: string; enabled: boolean; subject: string | null; body: string | null };
let cache: { at: number; rows: Map<string, Override> } | null = null;

async function overrides(svc: Me): Promise<Map<string, Override>> {
  if (cache && Date.now() - cache.at < 60_000) return cache.rows;
  const rows = (await sdb<Override[]>(svc, 'email_templates?select=key,enabled,subject,body')) ?? [];
  cache = { at: Date.now(), rows: new Map(rows.map((r) => [r.key, r])) };
  return cache.rows;
}

/** The words to use: the admin's edit, else the code default. */
export async function templateFor(svc: Me, key: string): Promise<{ def: EmailTemplateDef; subject: string; body: string; enabled: boolean; footer: string } | null> {
  const def = templateDef(key);
  if (!def) return null;
  const o = await overrides(svc);
  const own = o.get(key);
  const layout = o.get('layout');
  return {
    def,
    subject: own?.subject || def.subject,
    body: own?.body || def.body,
    enabled: def.locked ? true : (own?.enabled ?? true),
    footer: layout?.body?.trim() || DEFAULT_FOOTER,
  };
}

// ── Preferences ─────────────────────────────────────────────────────────────────────────────────────────

type PrefRow = { user_id: string; prefs: CommPrefs; token: string };

export async function prefsFor(svc: Me, userIds: string[]): Promise<Map<string, CommPrefs>> {
  const out = new Map<string, CommPrefs>();
  if (!userIds.length) return out;
  const rows = (await sdb<PrefRow[]>(svc, `notification_prefs?select=user_id,prefs&user_id=in.(${userIds.map(encodeURIComponent).join(',')})`)) ?? [];
  for (const r of rows) out.set(r.user_id, r.prefs ?? {});
  return out;
}

/** The private key for this person's unsubscribe links (made on first use). */
async function unsubToken(svc: Me, userId: string): Promise<string | null> {
  await sdb(svc, 'notification_prefs?on_conflict=user_id', { method: 'POST', body: { user_id: userId }, prefer: 'resolution=ignore-duplicates,return=minimal' });
  const [r] = (await sdb<{ token: string }[]>(svc, `notification_prefs?select=token&user_id=eq.${encodeURIComponent(userId)}`)) ?? [];
  return r?.token ?? null;
}

export const unsubscribeUrl = (token: string, category: CommCategory) => `${SITE}/api/email?op=unsubscribe&t=${token}&c=${category}`;

// ── Sending ─────────────────────────────────────────────────────────────────────────────────────────────

const FROM_LOCAL: Record<EmailTemplateDef['from'], string> = { hello: 'hello', alerts: 'alerts', plans: 'plans', support: 'support' };
export const fromFor = (def: EmailTemplateDef) =>
  (def.group === 'business' && process.env.BUSINESS_EMAIL_FROM) || process.env.EMAIL_REPLY_FROM || `getmethere.travel <${FROM_LOCAL[def.from]}@${DOMAIN}>`;

let sentToday: { day: string; n: number } | null = null;
async function underCap(svc: Me): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  if (!sentToday || sentToday.day !== day) {
    const res = await fetch(`${svc.url}/rest/v1/email_log?select=id&status=eq.sent&created_at=gte.${day}T00:00:00Z`, {
      method: 'HEAD',
      headers: { ...svc.headers, prefer: 'count=exact' },
    }).catch(() => null);
    const n = Number(res?.headers.get('content-range')?.split('/')[1] ?? 0) || 0;
    sentToday = { day, n };
  }
  return sentToday.n < DAILY_CAP;
}

async function log(svc: Me, key: string, userId: string | null | undefined, status: string, error?: string) {
  if (status === 'sent' && sentToday) sentToday.n++;
  await sdb(svc, 'email_log', { method: 'POST', body: { key, user_id: userId ?? null, status, error: error?.slice(0, 300) ?? null }, prefer: 'return=minimal' });
}

export async function resendSend(msg: { from: string; to: string[]; subject: string; html: string; text: string; headers?: Record<string, string>; replyTo?: string }): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: 'RESEND_API_KEY isn’t set' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: msg.from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text, headers: msg.headers, reply_to: msg.replyTo }),
    });
    if (res.ok) return { ok: true };
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    return { ok: false, error: err.message ?? `Resend said ${res.status}` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Sends one rendered email some other way than Resend. */
export type Transport = (msg: { from: string; subject: string; html: string; text: string }) => Promise<{ ok: boolean; error?: string }>;

export type SendResult = { ok: boolean; status: 'sent' | 'failed' | 'off' | 'unsubscribed' | 'cap' | 'test' | 'unknown'; error?: string };

/**
 * Sends one email from a template.
 *   userId    whose preferences apply (and whose unsubscribe link goes in). Leave out for people without an account.
 *   prefs     their switches, when the caller already has them (saves a read).
 *   test      an admin's test or a "Send test" tap: ignores the on/off switch, preferences and cap.
 *   draft     unsaved subject/body from the admin editor.
 */
export async function sendTemplate(
  svc: Me,
  key: string,
  to: string,
  vars: EmailVars,
  opts: {
    userId?: string | null;
    prefs?: CommPrefs;
    test?: boolean;
    draft?: { subject: string; body: string };
    replyTo?: string;
    /** Send through something other than Resend (GoHighLevel for "Message everyone"); skips our daily cap. */
    transport?: Transport;
  } = {},
): Promise<SendResult> {
  const t = await templateFor(svc, key);
  if (!t) return { ok: false, status: 'unknown' };
  const { def } = t;
  if (!opts.test) {
    if (!t.enabled) {
      await log(svc, key, opts.userId, 'off');
      return { ok: false, status: 'off' };
    }
    if (def.category && opts.userId) {
      const prefs = opts.prefs ?? (await prefsFor(svc, [opts.userId])).get(opts.userId);
      if (!commWants(prefs, def.category, 'email')) {
        await log(svc, key, opts.userId, 'unsubscribed');
        return { ok: false, status: 'unsubscribed' };
      }
    }
    // Account emails (sign-in links, codes) always go; the rest stay under the daily cap.
    if (def.category && !opts.transport && !(await underCap(svc))) {
      await log(svc, key, opts.userId, 'cap');
      return { ok: false, status: 'cap' };
    }
  }
  const token = def.category && opts.userId ? await unsubToken(svc, opts.userId) : null;
  const unsub = token && def.category ? unsubscribeUrl(token, def.category) : undefined;
  const rendered: Rendered = renderEmail(opts.draft ?? t, { site: SITE, ...vars }, {
    footer: t.footer,
    test: opts.test,
    reason: def.category ? `You’re getting this because ${categoryLabel(def.category).toLowerCase()} emails are on for your account.` : undefined,
    unsubscribeUrl: unsub,
    categoryLabel: def.category ? categoryLabel(def.category).toLowerCase() : undefined,
    settingsUrl: def.category ? `${SITE}/settings/notifications` : undefined,
  });
  const headers: Record<string, string> = {};
  if (unsub) {
    headers['List-Unsubscribe'] = `<${unsub}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }
  const sent = opts.transport
    ? await opts.transport({ from: fromFor(def), subject: rendered.subject, html: rendered.html, text: rendered.text })
    : await resendSend({ from: fromFor(def), to: [to], subject: rendered.subject, html: rendered.html, text: rendered.text, headers, replyTo: opts.replyTo });
  await log(svc, key, opts.userId, sent.ok ? (opts.test ? 'test' : 'sent') : 'failed', sent.error);
  return sent.ok ? { ok: true, status: opts.test ? 'test' : 'sent' } : { ok: false, status: 'failed', error: sent.error };
}

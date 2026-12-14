/// <reference types="node" />
/**
 * POST /api/sender-email  { email: "me@work.com" }
 *   Authorization: Bearer <the signed-in traveller's Supabase access token>
 *
 * Sends a 6-digit code to an extra address the traveller wants to forward bookings from (Settings → Emails you
 * forward from). They type the code in the app, which confirms it with account_email_verify (sender-emails.sql);
 * after that, email import (api/email-in.ts) reads mail from that address as theirs.
 *
 * Env: RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY, optional EMAIL_REPLY_FROM / EMAIL_IN_DOMAIN.
 */
import { reply, signedInUser } from './_ai';
import { supabaseConfig } from './_profile';

const DOMAIN = (process.env.EMAIL_IN_DOMAIN || 'in.getmethere.travel').toLowerCase();

export async function POST(request: Request): Promise<Response> {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!c || !key || !process.env.RESEND_API_KEY) return reply({ error: 'Email isn’t set up yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in first.' }, 401);

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply({ error: 'That doesn’t look like an email address.' }, 400);

  // Makes the code (and checks the limits) as the service role, for this signed-in traveller only.
  const res = await fetch(`${c.url}/rest/v1/rpc/account_email_start`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_user: user.id, p_email: email }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string; code?: string };
    const missing = err.code === 'PGRST202' || /could not find the function/i.test(err.message ?? '');
    return reply({ error: missing ? 'Extra emails aren’t set up yet: run sender-emails.sql in Supabase.' : (err.message ?? 'Couldn’t add that email.') }, 400);
  }
  const code = (await res.json()) as string;

  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_REPLY_FROM || `getmethere.travel <plans@${DOMAIN}>`,
      to: [email],
      subject: `${code} is your getmethere.travel code`,
      text: `Your code is ${code}\n\nType it in getmethere.travel to forward bookings from this address. It works for 30 minutes.\n\nIf you didn't ask for this, you can ignore this email.`,
    }),
  });
  if (!sent.ok) return reply({ error: 'Couldn’t send the code. Try again in a minute.' }, 502);
  return reply({ ok: true });
}

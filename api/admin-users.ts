/// <reference types="node" />
/**
 * POST /api/admin-users   Authorization: Bearer <an admin's Supabase access token>
 *
 * Account tools for Admin → Users. Only the server holds SUPABASE_SERVICE_ROLE_KEY, which these need.
 *
 *   { op: 'create', email, name?, plan?, password? }   make an account (Admin → Users → Create user)
 *       - with a password: made with that password and its email already confirmed. No email goes out.
 *       - without: they get the "Invited to join" email (auth_invite in Admin → Emails), whose link signs them
 *         in on /reset-password to choose their own password.
 *       Either way the plan is set through admin_set_plan and the account is trusted (admin_trust_accounts),
 *       both as the admin so admin_log records who did it.
 *   { op: 'email', userId, email }      change their sign-in email (counts as confirmed)
 *   { op: 'name', userId, name }        change the name on their profile
 *   { op: 'reset', userId }             email them a "Reset your password" link (auth_recovery)
 *   { op: 'invite', userId }            email the "Invited to join" link again (a fresh one-time link)
 *   { op: 'confirm', userId }           mark their email confirmed
 *
 * Emails go through sendTemplate (Resend). When email isn't switched on, or it fails, the link comes back to
 * the admin to pass on by hand. Every change writes a row in admin_log.
 */
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { emailReady, sdb, sendTemplate, SITE } from './_email';

const PLANS = ['free', 'traveller', 'explorer', 'jetsetter', 'planner'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const UUID = /^[0-9a-f-]{36}$/i;

type GoTrueUser = {
  id?: string;
  email?: string;
  action_link?: string;
  email_otp?: string;
  msg?: string;
  message?: string;
  error_description?: string;
  error_code?: string;
};
type Body = { op?: string; userId?: string; email?: string; name?: string; plan?: string; password?: string };

/** Supabase's own words, made readable. Trigger errors come back as "Database error…", so ask why. */
async function whyRefused(svc: Me, email: string, body: GoTrueUser): Promise<string> {
  const said = body.msg || body.message || body.error_description || '';
  if (body.error_code === 'email_exists' || /already (been )?registered|already exists/i.test(said)) return 'There’s already an account with that email.';
  if (/password/i.test(said)) return said;
  try {
    const res = await fetch(`${svc.url}/rest/v1/rpc/email_in_use`, {
      method: 'POST',
      headers: { ...svc.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ p_email: email }),
    });
    if (res.ok && (await res.json()) === true) return 'Another account already uses that inbox (the same address with a +tag or dots counts).';
  } catch {
    // Fall through to Supabase's words.
  }
  if (/database error/i.test(said)) return 'Supabase refused that address. It may be on the blocked throwaway-domain list.';
  return said || 'Supabase didn’t do it. Try again.';
}

const json = (svc: Me) => ({ ...svc.headers, 'content-type': 'application/json' });
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

async function log(svc: Me, admin: Me, action: string, target: string | null, detail: string) {
  await sdb(svc, 'admin_log', { method: 'POST', body: { admin_id: admin.id, action, target_user: target, detail: detail.slice(0, 200) }, prefer: 'return=minimal' });
}

async function getUser(svc: Me, id: string): Promise<GoTrueUser | null> {
  const res = await fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: svc.headers }).catch(() => null);
  return res?.ok ? ((await res.json()) as GoTrueUser) : null;
}

/** A one-time link that signs them in on /reset-password. */
async function recoveryLink(svc: Me, email: string): Promise<{ link: string; code: string } | null> {
  const res = await fetch(`${svc.url}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: json(svc),
    body: JSON.stringify({ type: 'recovery', email, redirect_to: `${SITE}/reset-password` }),
  }).catch(() => null);
  if (!res?.ok) return null;
  const b = (await res.json()) as GoTrueUser & { properties?: { action_link?: string; email_otp?: string } };
  const link = b.action_link ?? b.properties?.action_link;
  return link ? { link, code: b.email_otp ?? b.properties?.email_otp ?? '' } : null;
}

/** Sends a template, or says why not so the admin can pass the link on. */
async function mail(svc: Me, key: string, to: string, userId: string, vars: Record<string, string>): Promise<{ emailed: boolean; note?: string }> {
  if (!emailReady()) return { emailed: false, note: 'Email isn’t switched on, so nothing went out. Send them the link below.' };
  const r = await sendTemplate(svc, key, to, vars, { userId });
  return r.ok ? { emailed: true } : { emailed: false, note: `The email didn’t send (${r.error ?? r.status}). Send them the link below instead.` };
}

async function create(svc: Me, me: Me, body: Body): Promise<Response> {
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
  const name = String(body.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const plan = PLANS.includes(String(body.plan)) ? String(body.plan) : 'free';
  const password = body.password == null || body.password === '' ? null : String(body.password);
  if (!EMAIL.test(email)) return reply({ error: 'Type a full email address.' }, 422);
  if (password !== null && (password.length < 8 || password.length > 72)) return reply({ error: 'Passwords need 8 to 72 characters.' }, 422);
  const meta = name ? { name, full_name: name } : {};

  let id: string | undefined;
  let link: string | undefined;
  if (password !== null) {
    const res = await fetch(`${svc.url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: json(svc),
      body: JSON.stringify({ email, password, email_confirm: true, user_metadata: meta }),
    });
    const made = (await res.json().catch(() => ({}))) as GoTrueUser;
    if (!res.ok || !made.id) return reply({ error: await whyRefused(svc, email, made) }, 422);
    id = made.id;
  } else {
    // generate_link makes the account and hands back the invite link without Supabase emailing it,
    // so the email goes out in our own layout (and the admin gets the link when email is off).
    const res = await fetch(`${svc.url}/auth/v1/admin/generate_link`, {
      method: 'POST',
      headers: json(svc),
      body: JSON.stringify({ type: 'invite', email, data: meta, redirect_to: `${SITE}/reset-password` }),
    });
    const made = (await res.json().catch(() => ({}))) as GoTrueUser & { user?: GoTrueUser; properties?: { action_link?: string } };
    id = made.id ?? made.user?.id;
    link = made.action_link ?? made.properties?.action_link;
    if (!res.ok || !id || !link) return reply({ error: await whyRefused(svc, email, made) }, 422);
  }

  // Plan, trust and the log, as the admin (these functions check is_admin and log who did it).
  const notes: string[] = [];
  if (plan !== 'free') {
    const res = await fetch(`${me.url}/rest/v1/rpc/admin_set_plan`, {
      method: 'POST',
      headers: { ...me.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ target: id, new_plan: plan }),
    }).catch(() => null);
    if (!res?.ok) notes.push('The plan didn’t save. Set it on their page.');
  }
  await rpc<void>(me, 'admin_trust_accounts', { p_users: [id], p_trusted: true });
  await log(svc, me, 'create_user', id, password !== null ? 'with a password' : 'invite email');

  let emailed = false;
  if (link) {
    const sent = await mail(svc, 'auth_invite', email, id, { first_name: firstName(name) || 'there', email, confirm_url: link });
    emailed = sent.emailed;
    if (sent.note) notes.push(sent.note);
  }
  return reply({ id, emailed, link: emailed ? undefined : link, notes });
}

export async function POST(request: Request): Promise<Response> {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const me = await signedInUser(token);
  if (!me || (await rpc<boolean>(me, 'is_admin', {})) !== true) return reply({ error: 'Admins only.' }, 403);

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const svc = serviceMe();
  if (!svc) return reply({ error: 'This needs SUPABASE_SERVICE_ROLE_KEY in Vercel.' }, 503);
  const op = body.op ?? 'create';
  if (op === 'create') return create(svc, me, body);

  const userId = String(body.userId ?? '');
  if (!UUID.test(userId)) return reply({ error: 'Bad request.' }, 400);
  const user = await getUser(svc, userId);
  if (!user?.email) return reply({ error: 'User not found.' }, 404);

  if (op === 'email') {
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    if (!EMAIL.test(email)) return reply({ error: 'Type a full email address.' }, 422);
    if (email === user.email.toLowerCase()) return reply({ ok: true });
    const res = await fetch(`${svc.url}/auth/v1/admin/users/${userId}`, { method: 'PUT', headers: json(svc), body: JSON.stringify({ email, email_confirm: true }) });
    if (!res.ok) return reply({ error: await whyRefused(svc, email, (await res.json().catch(() => ({}))) as GoTrueUser) }, 422);
    await log(svc, me, 'change_email', userId, `${user.email} → ${email}`);
    return reply({ ok: true });
  }

  if (op === 'name') {
    const name = String(body.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!name) return reply({ error: 'Type a name.' }, 422);
    const [first, ...rest] = name.split(' ');
    const saved = await fetch(`${svc.url}/rest/v1/profiles?id=eq.${userId}`, {
      method: 'PATCH',
      headers: { ...json(svc), prefer: 'return=minimal' },
      body: JSON.stringify({ name, first_name: first.slice(0, 40), last_name: rest.join(' ').slice(0, 40) || null }),
    });
    if (!saved.ok) return reply({ error: 'The name didn’t save.' }, 500);
    await log(svc, me, 'change_name', userId, name);
    return reply({ ok: true });
  }

  if (op === 'confirm') {
    const res = await fetch(`${svc.url}/auth/v1/admin/users/${userId}`, { method: 'PUT', headers: json(svc), body: JSON.stringify({ email_confirm: true }) });
    if (!res.ok) return reply({ error: 'Supabase didn’t confirm it. Try again.' }, 500);
    await log(svc, me, 'confirm_email', userId, user.email);
    return reply({ ok: true });
  }

  if (op === 'reset' || op === 'invite') {
    const got = await recoveryLink(svc, user.email);
    if (!got) return reply({ error: 'Supabase didn’t make a link. Try again.' }, 500);
    const [prof] = (await sdb<{ first_name: string | null; name: string | null }[]>(svc, `profiles?select=first_name,name&id=eq.${userId}`)) ?? [];
    const first = (prof?.first_name || firstName(prof?.name ?? '') || 'there').slice(0, 40);
    const sent =
      op === 'reset'
        ? await mail(svc, 'auth_recovery', user.email, userId, { first_name: first, email: user.email, confirm_url: got.link, code: got.code })
        : await mail(svc, 'auth_invite', user.email, userId, { first_name: first, email: user.email, confirm_url: got.link });
    await log(svc, me, op === 'reset' ? 'send_password_reset' : 'resend_invite', userId, sent.emailed ? 'emailed' : 'link shown to admin');
    return reply({ emailed: sent.emailed, link: sent.emailed ? undefined : got.link, notes: sent.note ? [sent.note] : [] });
  }

  return reply({ error: 'Unknown request.' }, 400);
}

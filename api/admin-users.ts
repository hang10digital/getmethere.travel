/// <reference types="node" />
/**
 * POST /api/admin-users  { email, name?, plan?, password? }
 *   Authorization: Bearer <an admin's Supabase access token>
 *
 * Lets an admin make an account from Admin → Users.
 * - With a password: the account is made with that password and its email already confirmed. No email goes out.
 * - Without one: the account is made and they get the "Invited to join" email (auth_invite in Admin → Emails),
 *   whose link signs them in on /reset-password to choose their own password. When email isn't switched on,
 *   the link comes back to the admin to pass on by hand.
 * Either way the plan is set through admin_set_plan and the account is trusted (admin_trust_accounts), both
 * as the admin so admin_log records who did it, plus a 'create_user' row of its own.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY (only the server can make accounts). RESEND_API_KEY for the invite email.
 */
import { reply, rpc, serviceMe, signedInUser } from './_ai';
import { emailReady, sdb, sendTemplate, SITE } from './_email';

const PLANS = ['free', 'traveller', 'explorer', 'jetsetter', 'planner'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

type GoTrueUser = { id?: string; action_link?: string; msg?: string; message?: string; error_description?: string; error_code?: string; code?: number };

/** Supabase's own words, made readable. Trigger errors come back as "Database error…", so ask why. */
async function whyRefused(svc: NonNullable<ReturnType<typeof serviceMe>>, email: string, body: GoTrueUser): Promise<string> {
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
  return said || 'Supabase didn’t make the account. Try again.';
}

export async function POST(request: Request): Promise<Response> {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const me = await signedInUser(token);
  if (!me || (await rpc<boolean>(me, 'is_admin', {})) !== true) return reply({ error: 'Admins only.' }, 403);

  let body: { email?: string; name?: string; plan?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
  const name = String(body.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const plan = PLANS.includes(String(body.plan)) ? String(body.plan) : 'free';
  const password = body.password == null || body.password === '' ? null : String(body.password);
  if (!EMAIL.test(email)) return reply({ error: 'Type a full email address.' }, 422);
  if (password !== null && (password.length < 8 || password.length > 72)) return reply({ error: 'Passwords need 8 to 72 characters.' }, 422);

  const svc = serviceMe();
  if (!svc) return reply({ error: 'Making accounts needs SUPABASE_SERVICE_ROLE_KEY in Vercel.' }, 503);
  const headers = { ...svc.headers, 'content-type': 'application/json' };
  const meta = name ? { name, full_name: name } : {};

  // Make the account.
  let id: string | undefined;
  let link: string | undefined;
  if (password !== null) {
    const res = await fetch(`${svc.url}/auth/v1/admin/users`, {
      method: 'POST',
      headers,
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
      headers,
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
  await sdb(svc, 'admin_log', {
    method: 'POST',
    body: { admin_id: me.id, action: 'create_user', target_user: id, detail: password !== null ? 'with a password' : 'invite email' },
    prefer: 'return=minimal',
  });

  // The invite email.
  let emailed = false;
  if (link) {
    if (emailReady()) {
      const first = name.split(' ')[0] ?? '';
      const sent = await sendTemplate(svc, 'auth_invite', email, { first_name: first || 'there', email, confirm_url: link }, { userId: id });
      emailed = sent.ok;
      if (!sent.ok) notes.push(`The invite email didn’t send (${sent.error ?? sent.status}). Send them the link below instead.`);
    } else {
      notes.push('Email isn’t switched on, so no invite went out. Send them the link below.');
    }
  }

  return reply({ id, emailed, link: emailed ? undefined : link, notes });
}

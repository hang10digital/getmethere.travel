/// <reference types="node" />
/**
 * Email jobs, all in one function (fewer functions on the Hobby plan):
 *
 *   POST /api/email?op=auth           Supabase Auth "Send Email Hook": sign-up confirm, password reset, sign-in link,
 *                                     invite, email change, reauthentication and security notices, rendered from our
 *                                     templates and sent through Resend. Signed with SEND_EMAIL_HOOK_SECRET.
 *   GET  /api/email?op=run            Every 10 minutes (pg_cron in email-templates.sql, x-watch-key; or CRON_SECRET):
 *                                     push + email for trip/friend notifications, price drops and visa reminders, by
 *                                     each person's Settings → Notifications switches; support ticket emails.
 *   POST /api/email?op=welcome        The signed-in traveller, on first open: the welcome email (once ever).
 *   POST /api/email?op=test           Admins: send a template (or an unsaved draft) to yourself with sample data.
 *   GET  /api/email?op=status         Admins: what's set up (Resend key, hook secret, support inbox).
 *   GET  /api/email?op=unsubscribe    The unsubscribe page from an email's footer (t = token, c = category);
 *   POST /api/email?op=unsubscribe    its button, and one-click unsubscribe from mail apps (List-Unsubscribe-Post).
 *
 * Env: RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SEND_EMAIL_HOOK_SECRET (from Supabase → Auth → Hooks),
 * optional SUPPORT_INBOX, EMAIL_REPLY_FROM, EMAIL_IN_DOMAIN, EMAIL_DAILY_CAP, CRON_SECRET.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

import { categoryLabel, COMM_CATEGORIES, commWants, escapeHtml, KIND_CATEGORY, sampleVars, templateDef, type CommCategory, type CommPrefs } from '../src/lib/email-templates';
import { ghlContactId, ghlReady, ghlSendEmail, syncContacts } from './_ghl';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { accountOf, emailReady, prefsFor, sdb, sendTemplate, SITE, type Transport } from './_email';
import { pushTo } from './_push';

const MIN = 60_000;

// ── Supabase Send Email Hook ───────────────────────────────────────────────────────────────────────────

/** Standard Webhooks signature (the same scheme Supabase hooks and Resend use). */
function verify(secret: string, id: string, timestamp: string, signatures: string, body: string): boolean {
  if (!secret || !id || !timestamp || !signatures) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 5 * 60) return false;
  const key = Buffer.from(secret.replace(/^v1,/, '').replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest();
  return signatures.split(' ').some((part) => {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) return false;
    const given = Buffer.from(sig, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

type HookUser = { id: string; email?: string; new_email?: string; user_metadata?: Record<string, unknown> };
type HookData = { token?: string; token_hash?: string; redirect_to?: string; email_action_type: string; site_url?: string; token_new?: string; token_hash_new?: string };

const NOTICES: Record<string, [string, string]> = {
  password_changed_notification: ['Password changed', 'your password was just changed.'],
  email_changed_notification: ['Email address changed', 'the email address on your account was just changed.'],
  phone_changed_notification: ['Phone number changed', 'the phone number on your account was just changed.'],
  identity_linked_notification: ['New sign-in method added', 'a new way to sign in was added to your account.'],
  identity_unlinked_notification: ['Sign-in method removed', 'a way to sign in was removed from your account.'],
  mfa_factor_enrolled_notification: ['Two-step sign-in added', 'two-step sign-in was turned on for your account.'],
  mfa_factor_unenrolled_notification: ['Two-step sign-in removed', 'two-step sign-in was removed from your account.'],
};
const ACTION_KEY: Record<string, string> = {
  signup: 'auth_signup',
  recovery: 'auth_recovery',
  magiclink: 'auth_magiclink',
  email: 'auth_magiclink',
  invite: 'auth_invite',
  email_change: 'auth_email_change',
  reauthentication: 'auth_reauth',
};

const hookError = (message: string, status = 500) => reply({ error: { http_code: status, message } }, status);

async function authHook(request: Request): Promise<Response> {
  const body = await request.text();
  const h = request.headers;
  if (!verify(process.env.SEND_EMAIL_HOOK_SECRET ?? '', h.get('webhook-id') ?? '', h.get('webhook-timestamp') ?? '', h.get('webhook-signature') ?? '', body)) {
    return hookError('Bad signature', 401);
  }
  const svc = serviceMe();
  if (!svc || !emailReady()) return hookError('Email isn’t set up on the server.');
  let payload: { user: HookUser; email_data: HookData };
  try {
    payload = JSON.parse(body);
  } catch {
    return hookError('Bad request', 400);
  }
  const { user, email_data: d } = payload;
  const meta = user.user_metadata ?? {};
  const first = String(meta.first_name ?? meta.name ?? meta.full_name ?? '').trim().split(/\s+/)[0]?.slice(0, 40) ?? '';
  const supabaseUrl = svc.url;
  const verifyUrl = (hash: string | undefined) =>
    hash ? `${supabaseUrl}/auth/v1/verify?${new URLSearchParams({ token: hash, type: d.email_action_type, redirect_to: d.redirect_to || d.site_url || SITE })}` : '';

  const sends: { key: string; to: string; vars: Record<string, string> }[] = [];
  const base = { first_name: first, email: user.email ?? '', new_email: user.new_email ?? '' };
  const notice = NOTICES[d.email_action_type];
  if (notice) {
    if (user.email) sends.push({ key: 'auth_notice', to: user.email, vars: { ...base, what: notice[0], what_detail: notice[1] } });
  } else if (d.email_action_type === 'email_change') {
    // Supabase's field names are swapped on purpose: current address gets token + token_hash_new,
    // the new address gets token_new + token_hash. Without Secure email change only the new address gets one.
    if (d.token_hash_new && user.email) sends.push({ key: 'auth_email_change', to: user.email, vars: { ...base, code: d.token ?? '', confirm_url: verifyUrl(d.token_hash_new) } });
    if (user.new_email && d.token_hash) sends.push({ key: 'auth_email_change', to: user.new_email, vars: { ...base, code: d.token_new || d.token || '', confirm_url: verifyUrl(d.token_hash) } });
  } else {
    const key = ACTION_KEY[d.email_action_type];
    if (!key) return reply({}); // A type we don't know yet: nothing to send.
    if (user.email) sends.push({ key, to: user.email, vars: { ...base, code: d.token ?? '', confirm_url: verifyUrl(d.token_hash) } });
  }
  for (const s of sends) {
    const r = await sendTemplate(svc, s.key, s.to, s.vars, { userId: user.id });
    if (!r.ok) return hookError(`Couldn’t send the email (${r.error ?? r.status}).`);
  }
  return reply({});
}

// ── The 10-minute run ─────────────────────────────────────────────────────────────────────────────────

/** Notification kinds this run delivers (fare alerts and flight day deliver themselves). */
const RUN_KINDS = ['trip_invite', 'comment_reply', 'todo', 'friend_request', 'friend_accepted', 'message', 'flight_share', 'price_drop', 'entry', 'trip_check', 'points_watch'];
/** Wait this long and skip the email if they've already seen it in the app. */
const EMAIL_WAIT: Record<string, number> = { comment_reply: 15 * MIN, todo: 15 * MIN, message: 15 * MIN };
const MAX_EMAILS_RUN = 40;

type NoteRow = {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  data: { tripId?: string } | null;
  actor_id: string | null;
  read_at: string | null;
  emailed_at: string | null;
  pushed_at: string | null;
  created_at: string;
};
type Prof = { id: string; first_name: string | null; last_name: string | null; name: string | null };

const shortName = (p: Prof | undefined) => {
  if (!p) return 'Someone';
  const first = p.first_name?.trim() || p.name?.trim().split(/\s+/)[0] || '';
  const last = p.last_name?.trim() || p.name?.trim().split(/\s+/).slice(1).join(' ') || '';
  return first ? `${first}${last ? ` ${last[0]}.` : ''}` : 'Someone';
};

async function allowedRun(svc: Me, request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') === `Bearer ${secret}`) return true;
  const given = request.headers.get('x-watch-key') ?? '';
  if (given.length < 32) return false;
  const [row] = (await sdb<{ key: string }[]>(svc, 'flight_watch_key?select=key&id=eq.1')) ?? [];
  return !!row && row.key === given;
}

async function deliverNotifications(svc: Me) {
  const since = new Date(Date.now() - 6 * 60 * MIN).toISOString();
  const rows =
    (await sdb<NoteRow[]>(
      svc,
      `notifications?select=id,user_id,kind,title,body,href,data,actor_id,read_at,emailed_at,pushed_at,created_at&kind=in.(${RUN_KINDS.join(',')})&created_at=gte.${since}&or=(emailed_at.is.null,pushed_at.is.null)&order=created_at.asc&limit=300`,
    )) ?? [];
  if (!rows.length) return { pushed: 0, emailed: 0 };
  const users = [...new Set(rows.map((r) => r.user_id))];
  const prefs = await prefsFor(svc, users);
  const actors = [...new Set(rows.map((r) => r.actor_id).filter((x): x is string => !!x))];
  const trips = [...new Set(rows.map((r) => r.data?.tripId).filter((x): x is string => !!x))];
  const [profs, tripRows] = await Promise.all([
    actors.length ? sdb<Prof[]>(svc, `profiles?select=id,first_name,last_name,name&id=in.(${actors.join(',')})`) : Promise.resolve([] as Prof[]),
    trips.length ? sdb<{ id: string; title: string | null }[]>(svc, `trips?select=id,title&id=in.(${trips.join(',')})`) : Promise.resolve([]),
  ]);
  const profBy = new Map((profs ?? []).map((p) => [p.id, p]));
  const tripBy = new Map((tripRows ?? []).map((t) => [t.id, t.title ?? 'your trip']));
  const accounts = new Map<string, Awaited<ReturnType<typeof accountOf>>>();
  let pushed = 0;
  let emailed = 0;

  for (const n of rows) {
    const cat = KIND_CATEGORY[n.kind] as CommCategory;
    const p: CommPrefs | undefined = prefs.get(n.user_id);
    const patch: Record<string, string> = {};
    const url = n.href ?? '/notifications';
    if (!n.pushed_at) {
      if (commWants(p, cat, 'push')) pushed += await pushTo(svc, [n.user_id], { title: n.title, body: n.body ?? '', url, tag: `${n.kind}-${n.id}` });
      patch.pushed_at = new Date().toISOString();
    }
    const age = Date.now() - Date.parse(n.created_at);
    if (!n.emailed_at && age >= (EMAIL_WAIT[n.kind] ?? 0)) {
      // Marked handled whether or not an email went (seen already, switched off, over the cap), so it isn't retried.
      patch.emailed_at = new Date().toISOString();
      if (!n.read_at && commWants(p, cat, 'email') && emailed < MAX_EMAILS_RUN && templateDef(n.kind)) {
        if (!accounts.has(n.user_id)) accounts.set(n.user_id, await accountOf(svc, n.user_id));
        const acct = accounts.get(n.user_id);
        if (acct?.email && !/@(.+\.)?getmethere\.travel$/i.test(acct.email)) {
          const r = await sendTemplate(
            svc,
            n.kind,
            acct.email,
            {
              first_name: acct.firstName,
              who: shortName(n.actor_id ? profBy.get(n.actor_id) : undefined),
              trip: (n.data?.tripId && tripBy.get(n.data.tripId)) || 'your trip',
              detail: n.body ?? '',
              headline: n.title,
              link: `${SITE}${url}`,
            },
            { userId: n.user_id, prefs: p },
          );
          if (r.ok) emailed++;
        }
      }
    }
    if (Object.keys(patch).length) await sdb(svc, `notifications?id=eq.${n.id}`, { method: 'PATCH', body: patch, prefer: 'return=minimal' });
  }
  return { pushed, emailed };
}

/**
 * POST /api/email?op=ghl_unsub  (header x-ghl-secret: GHL_WEBHOOK_SECRET, body with the contact's email)
 * A GoHighLevel workflow ("Contact DND changed" or "Unsubscribed" → Webhook) calls this so their
 * News and tips emails stop here too.
 */
async function ghlUnsubscribe(request: Request, svc: Me): Promise<Response> {
  const secret = process.env.GHL_WEBHOOK_SECRET?.trim();
  if (!secret || request.headers.get('x-ghl-secret') !== secret) return reply({ error: 'Not allowed.' }, 401);
  const body = (await request.json().catch(() => ({}))) as { email?: string; contact?: { email?: string } };
  const email = String(body.email ?? body.contact?.email ?? '').trim();
  if (!email) return reply({ error: 'No email.' }, 400);
  const done = await rpc<boolean>(svc, 'news_email_off', { p_email: email });
  return reply({ ok: done === true });
}

// ── Message everyone (admin_broadcast in admin-tools.sql) ───────────────────────────────────────────────

type BroadcastRow = { id: string; user_id: string; title: string; body: string | null; href: string | null; data: Record<string, unknown> };

/**
 * Emails "Message everyone" to the people who opted in to News and tips by email. Rows wait (emailed_at null)
 * until handled; when the daily cap is reached the rest wait for tomorrow's runs (up to 7 days).
 */
async function deliverBroadcasts(svc: Me) {
  const since = new Date(Date.now() - 7 * 24 * 60 * MIN).toISOString();
  const rows =
    (await sdb<BroadcastRow[]>(
      svc,
      `notifications?select=id,user_id,title,body,href,data&kind=eq.news&emailed_at=is.null&data->>email=eq.true&created_at=gte.${since}&order=created_at.asc&limit=60`,
    )) ?? [];
  if (!rows.length) return { emailed: 0 };
  const prefs = await prefsFor(svc, [...new Set(rows.map((r) => r.user_id))]);
  let emailed = 0;
  for (const n of rows) {
    const test = n.data.test === true;
    const p = prefs.get(n.user_id);
    let sent = false;
    if (test || commWants(p, 'news', 'email')) {
      const acct = await accountOf(svc, n.user_id);
      if (acct?.email && (test || !/@(.+\.)?getmethere\.travel$/i.test(acct.email))) {
        // Through GoHighLevel when it's connected (once their contact has synced), else Resend.
        let transport: Transport | undefined;
        if (ghlReady()) {
          const contact = await ghlContactId(svc, n.user_id);
          if (!contact) continue; // not synced yet: try again next run
          transport = (m) => ghlSendEmail(contact, m);
        }
        const r = await sendTemplate(
          svc,
          'news',
          acct.email,
          { first_name: acct.firstName || 'there', headline: n.title, detail: n.body ?? '', link: n.href?.startsWith('https://') ? n.href : `${SITE}${n.href ?? '/'}` },
          { userId: n.user_id, prefs: p, test, transport },
        );
        if (r.status === 'cap') break; // the rest wait for tomorrow
        sent = r.ok;
      }
    }
    if (sent) emailed++;
    await sdb(svc, `notifications?id=eq.${n.id}`, {
      method: 'PATCH',
      body: { emailed_at: new Date().toISOString(), data: sent ? { ...n.data, emailed: true } : n.data },
      prefer: 'return=minimal',
    });
  }
  return { emailed };
}

type OutboxRow = { message_id: string; ticket_id: string; number: number; subject: string; topic: string | null; send_to: 'requester' | 'support'; name: string | null; email: string; access_key: string; body: string };

async function supportInbox(svc: Me): Promise<string[]> {
  const set = (process.env.SUPPORT_INBOX ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (set.length) return set;
  const admins = (await sdb<{ user_id: string }[]>(svc, 'admins?select=user_id')) ?? [];
  const out: string[] = [];
  for (const a of admins.slice(0, 5)) {
    const acct = await accountOf(svc, a.user_id);
    if (acct?.email) out.push(acct.email);
  }
  return out;
}

async function deliverSupport(svc: Me) {
  const rows = (await sdb<OutboxRow[]>(svc, 'support_outbox?select=*&order=created_at.asc&limit=20')) ?? [];
  let sent = 0;
  let inbox: string[] | null = null;
  for (const m of rows) {
    let ok = false;
    if (m.send_to === 'requester') {
      const r = await sendTemplate(svc, 'support_reply', m.email, {
        subject: m.subject,
        number: String(m.number),
        message: m.body,
        link: `${SITE}/support/${m.ticket_id}?key=${m.access_key}`,
      });
      ok = r.ok;
    } else {
      inbox ??= await supportInbox(svc);
      for (const to of inbox) {
        const r = await sendTemplate(
          svc,
          'support_new',
          to,
          { subject: m.subject, number: String(m.number), name: m.name ?? 'Someone', email: m.email, topic: m.topic ?? 'something else', message: m.body, link: `${SITE}/admin/support/${m.ticket_id}` },
          { replyTo: m.email },
        );
        ok = ok || r.ok;
      }
    }
    if (ok) sent++;
    await sdb(svc, `support_messages?id=eq.${m.message_id}`, { method: 'PATCH', body: { email_status: ok ? 'sent' : 'failed' }, prefer: 'return=minimal' });
  }
  return sent;
}

async function run(svc: Me) {
  const notes = await deliverNotifications(svc);
  const support = emailReady() ? await deliverSupport(svc) : 0;
  // GoHighLevel contacts first, so new accounts can get "Message everyone" emails through it.
  const ghl = ghlReady() ? await syncContacts(svc, 60) : { synced: 0 };
  // Without email switched on, broadcast emails keep waiting (for up to 7 days) rather than being dropped.
  const broadcast = emailReady() || ghlReady() ? await deliverBroadcasts(svc) : { emailed: 0 };
  if (new Date().getUTCHours() === 3 && new Date().getUTCMinutes() < 10) await rpc(svc, 'prune_email_log', {});
  return { ...notes, support, broadcastEmails: broadcast.emailed, ghlSynced: ghl.synced, ghlError: 'error' in ghl ? ghl.error : undefined };
}

// ── Welcome ────────────────────────────────────────────────────────────────────────────────────────────

async function welcome(svc: Me, me: Me) {
  const res = await fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(me.id)}`, { headers: svc.headers }).catch(() => null);
  if (!res?.ok) return reply({ sent: false });
  const u = (await res.json()) as { email?: string; created_at?: string };
  if (!u.email || !u.created_at || Date.now() - Date.parse(u.created_at) > 7 * 24 * 60 * MIN) return reply({ sent: false, reason: 'not new' });
  if (/@(.+\.)?getmethere\.travel$/i.test(u.email)) return reply({ sent: false });
  const before = (await sdb<{ id: number }[]>(svc, `email_log?select=id&key=eq.welcome&status=eq.sent&user_id=eq.${me.id}&limit=1`)) ?? [];
  if (before.length) return reply({ sent: false, reason: 'already' });
  const acct = await accountOf(svc, me.id);
  const r = await sendTemplate(svc, 'welcome', u.email, { first_name: acct?.firstName ?? '' }, { userId: me.id });
  return reply({ sent: r.ok });
}

// ── Unsubscribe ────────────────────────────────────────────────────────────────────────────────────────

const page = (title: string, inner: string) =>
  new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · getmethere.travel</title>
<style>body{margin:0;background:#F4F5F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111}main{max-width:460px;margin:48px auto;padding:0 16px}.card{background:#fff;border:1px solid #E7E7E7;border-radius:16px;padding:26px}h1{font-size:22px;margin:0 0 10px}p{font-size:15px;line-height:1.5;color:#444;margin:0 0 14px}button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:11px 20px;background:#0E9F8B;color:#fff;cursor:pointer}a{color:#0E9F8B}.brand{font-weight:800;font-size:17px;margin:0 0 14px;display:block;color:#111;text-decoration:none}.brand span{color:#0E9F8B}</style></head>
<body><main><a class="brand" href="${SITE}">getmethere<span>.travel</span></a><div class="card">${inner}</div></main></body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );

async function setEmailPref(svc: Me, token: string, category: CommCategory, on: boolean): Promise<boolean> {
  const [row] = (await sdb<{ user_id: string; prefs: CommPrefs }[]>(svc, `notification_prefs?select=user_id,prefs&token=eq.${token}`)) ?? [];
  if (!row) return false;
  const prefs = { ...(row.prefs ?? {}), [category]: { ...(row.prefs?.[category] ?? {}), email: on } };
  const done = await sdb(svc, `notification_prefs?user_id=eq.${row.user_id}`, { method: 'PATCH', body: { prefs, updated_at: new Date().toISOString() }, prefer: 'return=minimal' });
  return done !== null;
}

async function unsubscribe(request: Request, svc: Me): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const token = params.get('t') ?? '';
  const category = params.get('c') as CommCategory;
  const known = COMM_CATEGORIES.some((c) => c.id === category);
  if (!/^[0-9a-f-]{36}$/i.test(token) || !known) return page('Link doesn’t work', '<h1>This link doesn’t work</h1><p>Change your emails in <a href="' + SITE + '/settings/notifications">your settings</a>.</p>');
  const label = categoryLabel(category).toLowerCase();
  const action = `${SITE}/api/email?op=unsubscribe&t=${token}&c=${category}`;
  if (request.method === 'GET') {
    return page(
      'Unsubscribe',
      `<h1>Stop ${escapeHtml(label)} emails?</h1><p>You’ll still see them in the app unless you turn those off too.</p><form method="post" action="${action}"><button type="submit">Unsubscribe</button></form>`,
    );
  }
  const form = await request.text().catch(() => '');
  const undo = /(^|&)undo=1/.test(form);
  const ok = await setEmailPref(svc, token, category, undo);
  // One-click from a mail app: it only needs a 200.
  if (/List-Unsubscribe=One-Click/i.test(form)) return new Response(ok ? 'Unsubscribed' : 'Not found', { status: ok ? 200 : 404 });
  if (!ok) return page('Link doesn’t work', '<h1>This link doesn’t work</h1><p>Change your emails in <a href="' + SITE + '/settings/notifications">your settings</a>.</p>');
  return undo
    ? page('Subscribed', `<h1>You’re back on</h1><p>We’ll email you about ${escapeHtml(label)} again.</p><p><a href="${SITE}/settings/notifications">All email settings</a></p>`)
    : page(
        'Unsubscribed',
        `<h1>Done</h1><p>You won’t get ${escapeHtml(label)} emails any more.</p><form method="post" action="${action}"><input type="hidden" name="undo" value="1"/><button type="submit">Undo</button></form><p style="margin-top:16px"><a href="${SITE}/settings/notifications">All email settings</a></p>`,
      );
}

// ── Admin ──────────────────────────────────────────────────────────────────────────────────────────────

async function asAdmin(request: Request): Promise<Me | null> {
  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  return user && (await rpc<boolean>(user, 'is_admin', {})) === true ? user : null;
}

async function testSend(request: Request, svc: Me): Promise<Response> {
  const admin = await asAdmin(request);
  if (!admin) return reply({ error: 'Admins only.' }, 403);
  if (!emailReady()) return reply({ error: 'RESEND_API_KEY isn’t set in Vercel, so nothing can send.' }, 503);
  let body: { key?: string; subject?: string; body?: string };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const def = templateDef(String(body.key ?? ''));
  if (!def) return reply({ error: 'No such email.' }, 404);
  const acct = await accountOf(svc, admin.id);
  if (!acct?.email) return reply({ error: 'Couldn’t find your email address.' }, 400);
  const draft = typeof body.subject === 'string' && typeof body.body === 'string' ? { subject: body.subject.slice(0, 200), body: body.body.slice(0, 6000) } : undefined;
  const vars = { ...sampleVars(def), first_name: acct.firstName || 'there', email: acct.email };
  const r = await sendTemplate(svc, def.key, acct.email, vars, { test: true, draft, userId: def.category ? admin.id : null });
  return r.ok ? reply({ sent: true, to: acct.email }) : reply({ error: `Resend didn’t take it: ${r.error ?? r.status}` }, 502);
}

// ── Handlers ───────────────────────────────────────────────────────────────────────────────────────────

export async function GET(request: Request): Promise<Response> {
  const svc = serviceMe();
  const op = new URL(request.url).searchParams.get('op');
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  if (op === 'unsubscribe') return unsubscribe(request, svc);
  if (op === 'status') {
    if (!(await asAdmin(request))) return reply({ error: 'Admins only.' }, 403);
    return reply({
      resend: emailReady(),
      hook: !!process.env.SEND_EMAIL_HOOK_SECRET,
      supportInbox: !!process.env.SUPPORT_INBOX,
      cap: Number(process.env.EMAIL_DAILY_CAP) || 90,
      hookUrl: `${new URL(request.url).origin}/api/email?op=auth`,
    });
  }
  if (op === 'run') {
    if (!(await allowedRun(svc, request))) return reply({ error: 'Not allowed.' }, 401);
    return reply(await run(svc));
  }
  return reply({ error: 'Unknown request.' }, 400);
}

export async function POST(request: Request): Promise<Response> {
  const op = new URL(request.url).searchParams.get('op');
  if (op === 'auth') return authHook(request);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  if (op === 'unsubscribe') return unsubscribe(request, svc);
  if (op === 'ghl_unsub') return ghlUnsubscribe(request, svc);
  if (op === 'test') return testSend(request, svc);
  if (op === 'welcome') {
    const me = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
    if (!me) return reply({ error: 'Sign in first.' }, 401);
    if (!emailReady()) return reply({ sent: false });
    return welcome(svc, me);
  }
  return reply({ error: 'Unknown request.' }, 400);
}

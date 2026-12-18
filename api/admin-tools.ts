/// <reference types="node" />
/**
 * Admin tools that need server secrets. Authorization: Bearer <an admin's Supabase access token>.
 *
 * GET  /api/admin-tools?op=status
 *   Which keys and settings are switched on, for Admin → Status. Only says whether each key is set, never
 *   its value. Supabase's own settings come from /auth/v1/settings (Confirm email = mailer_autoconfirm off).
 *
 * Stripe (all answer { connected: false } until STRIPE_SECRET_KEY is set in Vercel, so the screens can say so):
 * GET  /api/admin-tools?op=stripe_recent                  the last 100 charges, newest first
 * GET  /api/admin-tools?op=stripe_user&userId=…           one person's charges and subscriptions (by email)
 * POST /api/admin-tools  { op: 'refund', charge, cents? }  refund a charge in full, or part of it
 * POST /api/admin-tools  { op: 'cancel', subscription, now? }  cancel at the end of the period (or now)
 * Refunds also update the matching row in payments (billing-history.sql) so Billing history shows it at once;
 * the Stripe webhook, when it's built, records the same thing again harmlessly.
 */
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { sdb } from './_email';
import { supabaseConfig } from './_profile';

type Check = { id: string; group: string; label: string; ok: boolean | null; detail: string; fix?: string; wantOff?: boolean };

const set = (name: string) => !!process.env[name]?.trim();

/** Keys we only check are present. wantOff: should NOT be set when live. */
const KEYS: { id: string; group: string; label: string; env: string[]; detail: string; fix: string; wantOff?: boolean; any?: boolean }[] = [
  { id: 'service', group: 'Core', label: 'Server database key', env: ['SUPABASE_SERVICE_ROLE_KEY'], detail: 'Admin tools, emails, crons and most server features.', fix: 'Vercel → Settings → Environment Variables: SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API → service_role).' },
  { id: 'cron', group: 'Core', label: 'Cron secret', env: ['CRON_SECRET'], detail: 'Lets Vercel’s scheduled jobs run (domain list refresh and others).', fix: 'Vercel env CRON_SECRET: any long random string.' },
  { id: 'resend', group: 'Email', label: 'Email sending (Resend)', env: ['RESEND_API_KEY'], detail: 'Every email: invites, resets, alerts, support replies, messages to everyone.', fix: 'Vercel env RESEND_API_KEY from resend.com → API Keys, with getmethere.travel verified there.' },
  { id: 'from', group: 'Email', label: 'From address', env: ['EMAIL_REPLY_FROM'], detail: 'The sender people see. Without it emails come from hello@getmethere.travel.', fix: 'Vercel env EMAIL_REPLY_FROM, e.g. getmethere.travel <hello@getmethere.travel>.' },
  { id: 'hook', group: 'Email', label: 'Supabase email hook', env: ['SEND_EMAIL_HOOK_SECRET'], detail: 'Sign-up, reset and sign-in emails in our own layout (Admin → Emails).', fix: 'Supabase → Authentication → Hooks → Send Email → https://getmethere.travel/api/email?op=auth, then put its secret in Vercel env SEND_EMAIL_HOOK_SECRET.' },
  { id: 'support', group: 'Email', label: 'Support inbox', env: ['SUPPORT_INBOX'], detail: 'Where new support tickets are emailed. Without it they go to the admins.', fix: 'Vercel env SUPPORT_INBOX, e.g. support@getmethere.travel.' },
  { id: 'testas', group: 'Email', label: 'Email import test bypass', env: ['EMAIL_IN_TEST_AS'], detail: 'Lets anyone’s forwarded email land in your account while testing. Must be gone before launch.', fix: 'Vercel → Environment Variables → delete EMAIL_IN_TEST_AS, then redeploy.', wantOff: true },
  { id: 'ghl', group: 'Email', label: 'GoHighLevel (marketing email)', env: ['GHL_API_KEY', 'GHL_LOCATION_ID'], detail: 'Keeps every account as a GoHighLevel contact (tags: getmethere, plan-…, news-email-on/off) and sends “Message everyone” emails through it. Off: those go through Resend.', fix: 'GoHighLevel → Settings → Private Integrations → new token with contacts and conversations (read + write) → Vercel env GHL_API_KEY, plus GHL_LOCATION_ID (Settings → Business Profile → Location ID). Optional GHL_EMAIL_FROM.' },
  { id: 'ghl_unsub', group: 'Email', label: 'GoHighLevel unsubscribes come back', env: ['GHL_WEBHOOK_SECRET'], detail: 'When someone unsubscribes in GoHighLevel, their News and tips emails stop here too.', fix: 'Vercel env GHL_WEBHOOK_SECRET (any long random string). In GoHighLevel: Workflow → trigger “Contact DND” (email on) → Webhook POST https://getmethere.travel/api/email?op=ghl_unsub with header x-ghl-secret.' },
  { id: 'turnstile', group: 'Sign-up', label: 'Cloudflare Turnstile (site key)', env: ['EXPO_PUBLIC_TURNSTILE_SITE_KEY'], detail: 'The “are you human” check on sign-up. Add this and deploy first, then switch captcha on in Supabase.', fix: 'Cloudflare → Turnstile → add site → Vercel env EXPO_PUBLIC_TURNSTILE_SITE_KEY → deploy → Supabase → Authentication → Bot and Abuse Protection → Turnstile with the secret key.' },
  { id: 'stripe', group: 'Payments', label: 'Stripe secret key', env: ['STRIPE_SECRET_KEY'], detail: 'Payments, refunds and cancelling in admin. Everything Stripe stays off until this is set.', fix: 'Stripe → Developers → API keys → Vercel env STRIPE_SECRET_KEY (sk_live_…, or sk_test_… to try it).' },
  { id: 'stripe_hook', group: 'Payments', label: 'Stripe webhook secret', env: ['STRIPE_WEBHOOK_SECRET'], detail: 'Records payments and turns plans on after checkout (comes with the checkout build).', fix: 'Stripe → Developers → Webhooks → add endpoint → Vercel env STRIPE_WEBHOOK_SECRET.' },
  { id: 'anthropic', group: 'AI', label: 'Claude (AI planner, Ask AI)', env: ['ANTHROPIC_API_KEY'], detail: 'Trip drafts, the assistant, Ask AI, email and file reading.', fix: 'Vercel env ANTHROPIC_API_KEY from console.anthropic.com. Set a monthly spend limit there too.' },
  { id: 'voice', group: 'AI', label: 'Voice to text', env: ['OPENAI_API_KEY', 'GROQ_API_KEY'], any: true, detail: 'The microphone on AI boxes. Without it browsers use their own dictation.', fix: 'Vercel env OPENAI_API_KEY (or GROQ_API_KEY).' },
  { id: 'flights', group: 'Travel data', label: 'Flight number lookup (AeroDataBox)', env: ['AERODATABOX_KEY', 'AERODATABOX_RAPIDAPI_KEY'], any: true, detail: 'Add flight by number, terminals, flight-day status.', fix: 'Vercel env AERODATABOX_KEY.' },
  { id: 'ignav', group: 'Travel data', label: 'Live flight search (Ignav)', env: ['IGNAV_API_KEY'], detail: 'Flights → Search fares.', fix: 'Vercel env IGNAV_API_KEY.' },
  { id: 'stay22', group: 'Travel data', label: 'Hotel prices (Stay22)', env: ['STAY22_API_KEY'], detail: 'Live hotel prices on Hotels → Search.', fix: 'Vercel env STAY22_API_KEY.' },
  { id: 'google', group: 'Travel data', label: 'Google Places (server)', env: ['GOOGLE_PLACES_SERVER_KEY'], detail: 'Place lookups when our catalog doesn’t have a place.', fix: 'Vercel env GOOGLE_PLACES_SERVER_KEY.' },
  { id: 'push', group: 'Alerts', label: 'Web push (VAPID keys)', env: ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'], detail: 'Phone and browser push for flight day, invites and alerts.', fix: 'Vercel env VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (npx web-push generate-vapid-keys).' },
];

/** Things only a person can check (no API tells us). Ticked by hand in Admin → Status. */
const MANUAL: Omit<Check, 'ok'>[] = [
  { id: 'google_key_limits', group: 'Security', label: 'Google browser key restricted', detail: 'Referrer limited to getmethere.travel and the Vercel previews, only the APIs used, daily caps.', fix: 'Google Cloud → APIs & Services → Credentials → the browser key.' },
  { id: 'supabase_captcha', group: 'Sign-up', label: 'Supabase captcha on', detail: 'Turn on only after the Turnstile site key is live, or sign-in breaks.', fix: 'Supabase → Authentication → Bot and Abuse Protection.' },
  { id: 'vercel_bots', group: 'Security', label: 'Vercel Firewall AI bot rule', detail: 'Blocks AI training crawlers; search assistants stay allowed.', fix: 'Vercel → Firewall → Bot management.' },
  { id: 'claude_limit', group: 'AI', label: 'Claude monthly spend limit', detail: 'A hard cap in the Claude Console on top of our own daily budget.', fix: 'console.anthropic.com → Settings → Limits.' },
  { id: 'anon_reads', group: 'Security', label: 'Signed-out reads behind cached routes', detail: 'Bigger job: move public reads behind Vercel routes with rate limits, then cut direct table access.', fix: 'Ask Claude to do it (see the launch checklist).' },
];

async function status(): Promise<Response> {
  const checks: Check[] = KEYS.map((k) => {
    const on = k.any ? k.env.some(set) : k.env.every(set);
    const ok = k.wantOff ? !on : on;
    return { id: k.id, group: k.group, label: k.label, ok, detail: k.wantOff ? (on ? `Still set. ${k.detail}` : 'Removed.') : k.detail, fix: ok ? undefined : k.fix, wantOff: k.wantOff };
  });
  // Supabase's public auth settings.
  const c = supabaseConfig();
  let auth: { mailer_autoconfirm?: boolean; disable_signup?: boolean; external?: Record<string, boolean> } | null = null;
  if (c) {
    try {
      const res = await fetch(`${c.url}/auth/v1/settings`, { headers: { apikey: c.key } });
      if (res.ok) auth = await res.json();
    } catch {
      // Shown as unknown.
    }
  }
  checks.push({
    id: 'confirm_email',
    group: 'Sign-up',
    label: 'Supabase “Confirm email” on',
    ok: auth ? auth.mailer_autoconfirm === false : null,
    detail: auth ? (auth.mailer_autoconfirm === false ? 'New accounts must confirm their email before saving, voting or using welcome credits.' : 'Off: every sign-up counts as confirmed, so the free-credit and voting guards don’t bite yet.') : 'Couldn’t read Supabase’s settings.',
    fix: auth?.mailer_autoconfirm === false ? undefined : 'Supabase → Authentication → Sign In / Providers → Email → Confirm email.',
  });
  if (auth?.external) {
    const on = Object.entries(auth.external).filter(([k, v]) => v && k !== 'email' && k !== 'phone').map(([k]) => k);
    checks.push({ id: 'social', group: 'Sign-up', label: 'Google / Apple sign-in', ok: on.length ? true : null, detail: on.length ? `On: ${on.join(', ')}.` : 'Not set up yet (planned with the phone apps).' });
  }
  for (const m of MANUAL) checks.push({ ...m, ok: null });
  return reply({ checks, manual: MANUAL.map((m) => m.id) });
}

// ── Stripe ───────────────────────────────────────────────────────────────────────────────────────────────

const stripeKey = () => process.env.STRIPE_SECRET_KEY?.trim() || null;

async function stripe<T>(path: string, init: { method?: string; form?: Record<string, string> } = {}): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: { authorization: `Bearer ${stripeKey()}`, ...(init.form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
    body: init.form ? new URLSearchParams(init.form).toString() : undefined,
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(body.error?.message ?? `Stripe said ${res.status}`);
  return body;
}

type StripeCharge = {
  id: string;
  amount: number;
  amount_refunded: number;
  currency: string;
  created: number;
  status: string;
  refunded: boolean;
  description: string | null;
  receipt_email: string | null;
  billing_details?: { email?: string | null; name?: string | null };
  payment_intent: string | null;
  customer: string | null;
  payment_method_details?: { card?: { brand?: string; last4?: string } };
};
type StripeSub = {
  id: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end?: number;
  items?: { data: { current_period_end?: number; price?: { nickname?: string | null; unit_amount?: number | null; recurring?: { interval?: string } | null; product?: string } }[] };
};

const chargeRow = (c: StripeCharge) => ({
  id: c.id,
  amountCents: c.amount,
  refundedCents: c.amount_refunded,
  currency: c.currency,
  at: new Date(c.created * 1000).toISOString(),
  status: c.refunded ? 'refunded' : c.amount_refunded ? 'partly_refunded' : c.status,
  description: c.description,
  email: c.billing_details?.email ?? c.receipt_email ?? null,
  name: c.billing_details?.name ?? null,
  card: c.payment_method_details?.card ? `${c.payment_method_details.card.brand ?? 'card'} •${c.payment_method_details.card.last4 ?? ''}` : null,
  paymentIntent: c.payment_intent,
});

async function stripeUser(svc: Me, userId: string): Promise<Response> {
  const res = await fetch(`${svc.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: svc.headers }).catch(() => null);
  const u = res?.ok ? ((await res.json()) as { email?: string }) : null;
  if (!u?.email) return reply({ error: 'User not found.' }, 404);
  const customers = await stripe<{ data: { id: string }[] }>(`customers?email=${encodeURIComponent(u.email)}&limit=5`);
  const charges: ReturnType<typeof chargeRow>[] = [];
  const subs: { id: string; status: string; plan: string; amountCents: number | null; interval: string | null; renews: string | null; cancelling: boolean }[] = [];
  for (const cu of customers.data) {
    const [ch, su] = await Promise.all([
      stripe<{ data: StripeCharge[] }>(`charges?customer=${cu.id}&limit=50`),
      stripe<{ data: StripeSub[] }>(`subscriptions?customer=${cu.id}&status=all&limit=20`),
    ]);
    charges.push(...ch.data.map(chargeRow));
    for (const s of su.data) {
      const item = s.items?.data[0];
      const end = s.current_period_end ?? item?.current_period_end;
      subs.push({
        id: s.id,
        status: s.status,
        plan: item?.price?.nickname ?? item?.price?.product ?? 'Subscription',
        amountCents: item?.price?.unit_amount ?? null,
        interval: item?.price?.recurring?.interval ?? null,
        renews: end ? new Date(end * 1000).toISOString() : null,
        cancelling: s.cancel_at_period_end,
      });
    }
  }
  charges.sort((a, b) => b.at.localeCompare(a.at));
  return reply({ connected: true, email: u.email, customers: customers.data.length, charges, subscriptions: subs });
}

async function refund(svc: Me, me: Me, charge: string, cents?: number): Promise<Response> {
  if (!/^(ch|py)_[A-Za-z0-9]+$/.test(charge)) return reply({ error: 'Bad charge id.' }, 400);
  const form: Record<string, string> = { charge, reason: 'requested_by_customer' };
  if (cents != null) {
    if (!Number.isInteger(cents) || cents <= 0) return reply({ error: 'Enter an amount above zero.' }, 422);
    form.amount = String(cents);
  }
  await stripe('refunds', { method: 'POST', form });
  const c = await stripe<StripeCharge>(`charges/${charge}`);
  // Keep Billing history in step (the payment's provider_ref is the charge or its payment intent).
  const refs = [c.id, c.payment_intent].filter((x): x is string => !!x);
  for (const ref of refs) {
    await sdb(svc, `payments?provider=eq.stripe&provider_ref=eq.${encodeURIComponent(ref)}`, {
      method: 'PATCH',
      body: { refunded_cents: c.amount_refunded, status: c.refunded ? 'refunded' : 'partly_refunded' },
      prefer: 'return=minimal',
    });
  }
  await sdb(svc, 'admin_log', {
    method: 'POST',
    body: { admin_id: me.id, action: 'refund', detail: `${charge}: ${(c.amount_refunded / 100).toFixed(2)} ${c.currency.toUpperCase()} refunded in all` },
    prefer: 'return=minimal',
  });
  return reply({ ok: true, charge: chargeRow(c) });
}

async function cancel(svc: Me, me: Me, sub: string, now: boolean): Promise<Response> {
  if (!/^sub_[A-Za-z0-9]+$/.test(sub)) return reply({ error: 'Bad subscription id.' }, 400);
  if (now) await stripe(`subscriptions/${sub}`, { method: 'DELETE' });
  else await stripe(`subscriptions/${sub}`, { method: 'POST', form: { cancel_at_period_end: 'true' } });
  await sdb(svc, 'admin_log', { method: 'POST', body: { admin_id: me.id, action: 'cancel_subscription', detail: `${sub}${now ? ' now' : ' at period end'}` }, prefer: 'return=minimal' });
  return reply({ ok: true });
}

// ── Entry points ─────────────────────────────────────────────────────────────────────────────────────────

async function admin(request: Request): Promise<Me | null> {
  const me = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  return me && (await rpc<boolean>(me, 'is_admin', {})) === true ? me : null;
}

export async function GET(request: Request): Promise<Response> {
  if (!(await admin(request))) return reply({ error: 'Admins only.' }, 403);
  const url = new URL(request.url);
  const op = url.searchParams.get('op');
  if (op === 'status') return status();
  if (op === 'stripe_recent' || op === 'stripe_user') {
    if (!stripeKey()) return reply({ connected: false });
    try {
      if (op === 'stripe_recent') {
        const ch = await stripe<{ data: StripeCharge[] }>('charges?limit=100');
        return reply({ connected: true, live: stripeKey()!.startsWith('sk_live'), charges: ch.data.map(chargeRow) });
      }
      const svc = serviceMe();
      if (!svc) return reply({ error: 'This needs SUPABASE_SERVICE_ROLE_KEY in Vercel.' }, 503);
      return await stripeUser(svc, String(url.searchParams.get('userId') ?? ''));
    } catch (e) {
      return reply({ error: (e as Error).message }, 502);
    }
  }
  return reply({ error: 'Unknown request.' }, 400);
}

export async function POST(request: Request): Promise<Response> {
  const me = await admin(request);
  if (!me) return reply({ error: 'Admins only.' }, 403);
  let body: { op?: string; charge?: string; cents?: number; subscription?: string; now?: boolean };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  if (!stripeKey()) return reply({ error: 'Stripe isn’t connected yet. Add STRIPE_SECRET_KEY in Vercel.', connected: false }, 503);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'This needs SUPABASE_SERVICE_ROLE_KEY in Vercel.' }, 503);
  try {
    if (body.op === 'refund') return await refund(svc, me, String(body.charge ?? ''), body.cents == null ? undefined : Number(body.cents));
    if (body.op === 'cancel') return await cancel(svc, me, String(body.subscription ?? ''), body.now === true);
  } catch (e) {
    return reply({ error: (e as Error).message }, 502);
  }
  return reply({ error: 'Unknown request.' }, 400);
}

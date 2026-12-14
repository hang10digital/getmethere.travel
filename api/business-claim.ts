/// <reference types="node" />
/**
 * POST /api/business-claim  { claimId, email }
 *   Authorization: Bearer <the signed-in claimant's Supabase access token>
 *
 * Sends a 6-digit code to the claimant's work email. The claimant types it in the app (confirm_claim_code
 * in business-accounts.sql). Only the code's SHA-256 hash is stored.
 *
 * - When we have the place's website on file (places.info.osm.website, from OpenStreetMap), the address must
 *   be on that domain (or a subdomain), and the right code approves the claim on its own.
 * - Without a website on file, any address on a business's own domain (not Gmail, Outlook…) can be checked.
 *   The right code marks the email as verified, and an admin still confirms the domain is the place's.
 *
 * Rules: the claim must be the caller's and still waiting; at most 5 codes per claim, one a minute.
 *
 * Env: RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY, and BUSINESS_EMAIL_FROM (or EMAIL_REPLY_FROM), e.g.
 * "getmethere <hello@getmethere.travel>". Without them it answers that codes aren't switched on, and the
 * claim waits for an admin instead.
 */
import { createHash, randomInt } from 'node:crypto';

import { reply, signedInUser } from './_ai';
import { supabaseConfig } from './_profile';

/** A website on a free mail provider's domain (a Google Site, say) can't vouch for anyone's address. */
const FREE_MAIL = /^(gmail|googlemail|google|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|yandex|zoho|qq|163|126)\.[a-z]{2,}(\.[a-z]{2})?$/;

/** "https://www.hoteldel.com/stay" -> "hoteldel.com" */
export function siteDomain(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const host = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase();
    return host.replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}

const emailDomain = (email: string) => email.trim().toLowerCase().match(/^[^@\s]+@([a-z0-9.-]+\.[a-z]{2,})$/)?.[1] ?? null;

/** True when the address is on the website's domain: olive@hoteldel.com or olive@mail.hoteldel.com for hoteldel.com. */
export function emailFitsSite(email: string, site: string | null): boolean {
  const domain = emailDomain(email);
  if (!domain || !site || FREE_MAIL.test(site)) return false;
  return domain === site || domain.endsWith(`.${site}`);
}

/** An address on a business's own domain, not a free mail provider's. */
export const ownDomainEmail = (email: string) => {
  const domain = emailDomain(email);
  return !!domain && !FREE_MAIL.test(domain.split('.').slice(-3).join('.')) && !FREE_MAIL.test(domain.split('.').slice(-2).join('.'));
};

function service() {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!c || !key) return null;
  return { url: c.url, headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' } };
}

type Claim = {
  id: string;
  user_id: string;
  status: string;
  city_key: string;
  slug: string;
  place_name: string;
  code_sends: number;
  code_sent_at: string | null;
};

export async function POST(request: Request): Promise<Response> {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const me = await signedInUser(token);
  if (!me) return reply({ error: 'Sign in first.' }, 401);
  let body: { claimId?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const claimId = String(body.claimId ?? '');
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
  if (!/^[0-9a-f-]{36}$/.test(claimId)) return reply({ error: 'Bad request.' }, 400);

  const db = service();
  const from = process.env.BUSINESS_EMAIL_FROM || process.env.EMAIL_REPLY_FROM;
  if (!db || !process.env.RESEND_API_KEY || !from) {
    return reply({ error: 'Email codes aren’t switched on yet. Your claim is with our team, who’ll check it by hand.', manual: true }, 503);
  }

  const claimRes = await fetch(
    `${db.url}/rest/v1/business_claims?id=eq.${claimId}&select=id,user_id,status,city_key,slug,place_name,code_sends,code_sent_at`,
    { headers: db.headers },
  );
  const [claim] = claimRes.ok ? ((await claimRes.json()) as Claim[]) : [];
  if (!claim || claim.user_id !== me.id) return reply({ error: 'Claim not found.' }, 404);
  if (claim.status !== 'pending') return reply({ error: 'That claim isn’t waiting any more.' }, 409);
  if (claim.code_sends >= 5) return reply({ error: 'That’s 5 codes already. Our team will check your claim by hand instead.', manual: true }, 429);
  if (claim.code_sent_at && Date.now() - new Date(claim.code_sent_at).getTime() < 60_000) {
    return reply({ error: 'A code is on its way. Give it a minute before asking for another.' }, 429);
  }

  const placeRes = await fetch(
    `${db.url}/rest/v1/places?city_key=eq.${encodeURIComponent(claim.city_key)}&slug=eq.${encodeURIComponent(claim.slug)}&select=info`,
    { headers: db.headers },
  );
  const [place] = placeRes.ok ? ((await placeRes.json()) as { info: { osm?: { website?: string } } | null }[]) : [];
  const site = siteDomain(place?.info?.osm?.website);
  if (site && !emailFitsSite(email, site)) return reply({ error: `Use an email address ending in @${site}.`, domain: site }, 422);
  if (!site && !ownDomainEmail(email)) return reply({ error: 'Use an address on your business’s own domain, not Gmail, Outlook or similar.' }, 422);

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const hash = createHash('sha256').update(code).digest('hex');
  const saved = await fetch(`${db.url}/rest/v1/rpc/set_claim_code`, {
    method: 'POST',
    headers: db.headers,
    body: JSON.stringify({ p_claim: claim.id, p_email: email, p_hash: hash, p_for_site: !!site }),
  });
  if (!saved.ok) return reply({ error: 'Couldn’t start the check. Please try again.' }, 500);

  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `${code} is your code for ${claim.place_name}`.slice(0, 200),
      text: [
        `Your getmethere code is ${code}.`,
        '',
        `Type it on the claim page to verify that you run ${claim.place_name}. It works for 30 minutes.`,
        '',
        'If you didn’t ask for this, you can ignore this email: nothing changes without the code.',
      ].join('\n'),
    }),
  }).catch(() => null);
  if (!sent?.ok) return reply({ error: 'The email didn’t send. Check the address and try again.' }, 502);
  return reply({ sent: true, to: email, approves: !!site });
}

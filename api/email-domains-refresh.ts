/// <reference types="node" />
/**
 * Monthly throwaway-email refresh (Vercel Cron, the 1st of each month; vercel.json "crons", CRON_SECRET).
 * New disposable email services appear every week. This fetches the community blocklist
 * (github.com/disposable-email-domains/disposable-email-domains, public domain, the same list
 * blocked-email-domains.sql started from) and adds any new domains with add_blocked_email_domains()
 * (free-credit-guard.sql). It only ever adds, and never blocks an email relay service (relay_email_domains).
 * No AI, no paid calls. Needs SUPABASE_SERVICE_ROLE_KEY.
 */
import { reply, rpc, serviceMe } from './_ai';

const LIST_URL = 'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf';
const CHUNK = 5000;

function isCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'The server’s Supabase service key isn’t set up.' }, 503);
  const res = await fetch(LIST_URL, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!res?.ok) return reply({ error: 'Couldn’t fetch the blocklist.' }, 502);
  const domains = (await res.text())
    .split('\n')
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l && !l.startsWith('#'));
  // A list that suddenly shrinks or explodes is probably broken: skip this month rather than add junk.
  if (domains.length < 1000 || domains.length > 50_000) return reply({ error: `Blocklist looks wrong (${domains.length} lines).` }, 502);
  let added = 0;
  for (let i = 0; i < domains.length; i += CHUNK) {
    const n = await rpc<number>(svc, 'add_blocked_email_domains', { p_domains: domains.slice(i, i + CHUNK) });
    if (n === null) return reply({ error: 'add_blocked_email_domains failed (has free-credit-guard.sql run?).', added }, 500);
    added += n;
  }
  return reply({ checked: domains.length, added });
}

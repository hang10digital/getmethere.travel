/// <reference types="node" />
/**
 * GoHighLevel (GHL) for marketing email. Off until GHL_API_KEY (a Private Integration token with contacts
 * and conversations scopes) and GHL_LOCATION_ID (the sub-account) are set in Vercel.
 *
 * - syncContacts: keeps every real account as a GHL contact (ghl_pending / ghl_contacts in admin-tools.sql),
 *   tagged getmethere, plan-<plan> and news-email-on / news-email-off. Upsert never sends tags (GHL replaces
 *   all tags on update), so tags you add in GHL yourself are kept; ours are added and removed one by one.
 * - ghlSendEmail: sends one email to a contact through the Conversations API, so it shows in their GHL history.
 *   Used for "Message everyone" (api/email.ts). Account and alert emails stay on Resend.
 * Docs (checked 2026-12-18): marketplace.gohighlevel.com/docs/ghl/contacts/upsert-contact and
 * /conversations/send-a-new-message. Version header from GHL_API_VERSION (default v3).
 */
import type { Me } from './_ai';
import { sdb } from './_email';

const BASE = 'https://services.leadconnectorhq.com';
export const ghlReady = () => !!(process.env.GHL_API_KEY?.trim() && process.env.GHL_LOCATION_ID?.trim());

async function ghl<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GHL_API_KEY!.trim()}`,
      version: process.env.GHL_API_VERSION?.trim() || 'v3',
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const out = (await res.json().catch(() => ({}))) as T & { message?: string | string[] };
  if (!res.ok) throw new Error(`GoHighLevel ${res.status}: ${Array.isArray(out.message) ? out.message.join(', ') : (out.message ?? 'error')}`);
  return out;
}

type Pending = {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  name: string | null;
  plan: string;
  news_email: boolean;
  home_city: string | null;
  created_at: string;
  contact_id: string | null;
  old_plan: string | null;
};

/** Brings up to `limit` changed accounts into GoHighLevel. Returns how many synced (and the first error). */
export async function syncContacts(svc: Me, limit = 50): Promise<{ synced: number; error?: string }> {
  if (!ghlReady()) return { synced: 0 };
  const res = await fetch(`${svc.url}/rest/v1/rpc/ghl_pending`, {
    method: 'POST',
    headers: { ...svc.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ p_limit: limit }),
  }).catch(() => null);
  if (!res?.ok) return { synced: 0, error: 'ghl_pending failed (run admin-tools.sql)' };
  const rows = (await res.json()) as Pending[];
  let synced = 0;
  for (const r of rows) {
    try {
      const [first, ...rest] = (r.name ?? '').trim().split(/\s+/);
      const up = await ghl<{ contact?: { id?: string } }>('/contacts/upsert', 'POST', {
        locationId: process.env.GHL_LOCATION_ID!.trim(),
        email: r.email,
        firstName: r.first_name || first || undefined,
        lastName: r.last_name || rest.join(' ') || undefined,
        source: 'getmethere.travel',
        city: r.home_city ?? undefined,
      });
      const id = up.contact?.id;
      if (!id) throw new Error('GoHighLevel didn’t return a contact id');
      await ghl(`/contacts/${id}/tags`, 'POST', { tags: ['getmethere', `plan-${r.plan}`, r.news_email ? 'news-email-on' : 'news-email-off'] });
      const drop = [r.news_email ? 'news-email-off' : 'news-email-on', ...(r.old_plan && r.old_plan !== r.plan ? [`plan-${r.old_plan}`] : [])];
      await ghl(`/contacts/${id}/tags`, 'DELETE', { tags: drop }).catch(() => null);
      await sdb(svc, 'ghl_contacts?on_conflict=user_id', {
        method: 'POST',
        body: { user_id: r.user_id, contact_id: id, email: r.email, plan: r.plan, news_email: r.news_email, synced_at: new Date().toISOString() },
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
      synced++;
    } catch (e) {
      return { synced, error: (e as Error).message };
    }
  }
  return { synced };
}

export async function ghlContactId(svc: Me, userId: string): Promise<string | null> {
  const [row] = (await sdb<{ contact_id: string }[]>(svc, `ghl_contacts?select=contact_id&user_id=eq.${userId}`)) ?? [];
  return row?.contact_id ?? null;
}

/** One email to one contact. */
export async function ghlSendEmail(contactId: string, msg: { subject: string; html: string; text: string; from?: string }): Promise<{ ok: boolean; error?: string }> {
  try {
    await ghl('/conversations/messages', 'POST', { type: 'Email', contactId, subject: msg.subject, html: msg.html, message: msg.text, emailFrom: process.env.GHL_EMAIL_FROM?.trim() || msg.from });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

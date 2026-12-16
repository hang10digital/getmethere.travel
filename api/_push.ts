/// <reference types="node" />
/**
 * Web push: a notification on someone's phone or computer even when the site is closed, through the browser's own
 * push service (free). Browsers that said yes are in push_subscriptions (flight-alerts.sql); public/sw.js shows them.
 *
 * Vercel env: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (one pair for the site; make it once with
 * `npx web-push generate-vapid-keys`). Without them nothing is pushed and the app hides the switch.
 * iPhones get web push only once the site is added to the Home Screen (iOS 16.4+); the iOS app will use Apple's.
 */
import webpush from 'web-push';

import type { Me } from './_ai';

export const pushPublicKey = () => process.env.VAPID_PUBLIC_KEY ?? '';
export const pushReady = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

let configured = false;
function setup() {
  if (configured || !pushReady()) return pushReady();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://getmethere.travel', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  configured = true;
  return true;
}

export type PushMessage = { title: string; body?: string; url?: string; tag?: string };
type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

/** Sends to every browser these people turned on. Gone subscriptions (404/410) are deleted. Returns how many got it. */
export async function pushTo(svc: Me, userIds: string[], msg: PushMessage): Promise<number> {
  if (!userIds.length || !setup()) return 0;
  const list = userIds.map(encodeURIComponent).join(',');
  let subs: Sub[] = [];
  try {
    const res = await fetch(`${svc.url}/rest/v1/push_subscriptions?select=id,endpoint,p256dh,auth&user_id=in.(${list})`, { headers: svc.headers });
    if (res.ok) subs = (await res.json()) as Sub[];
  } catch {
    return 0;
  }
  const payload = JSON.stringify({ title: msg.title.slice(0, 120), body: (msg.body ?? '').slice(0, 300), url: msg.url ?? '/notifications', tag: msg.tag });
  let ok = 0;
  const gone: string[] = [];
  const worked: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, urgency: 'high' });
        ok++;
        worked.push(s.id);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.id);
      }
    }),
  );
  const patch = async (ids: string[], init: RequestInit) => {
    if (!ids.length) return;
    try {
      await fetch(`${svc.url}/rest/v1/push_subscriptions?id=in.(${ids.join(',')})`, { ...init, headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'return=minimal' } });
    } catch {
      // Tried again next time.
    }
  };
  await patch(gone, { method: 'DELETE' });
  await patch(worked, { method: 'PATCH', body: JSON.stringify({ last_ok_at: new Date().toISOString() }) });
  return ok;
}

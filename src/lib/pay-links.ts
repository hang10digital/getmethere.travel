import { useCallback, useEffect, useState } from 'react';

import { supabase } from './supabase';

/** Usernames only, never account numbers (the database checks the same shapes: group-trip-tools.sql). */
export type PayHandles = { venmo?: string; paypal?: string; wise?: string };
export type PayApp = keyof PayHandles;

export const PAY_APPS: { key: PayApp; label: string; placeholder: string; hint: string }[] = [
  { key: 'venmo', label: 'Venmo', placeholder: 'your-venmo-username', hint: 'Your Venmo username, without the @. US dollars only.' },
  { key: 'paypal', label: 'PayPal', placeholder: 'your-paypal.me-name', hint: 'The name in your PayPal.Me link (paypal.me/yourname).' },
  { key: 'wise', label: 'Wise', placeholder: 'your-wise-tag', hint: 'The name in your Wise pay link (wise.com/pay/me/yourname).' },
];

const SHAPE: Record<PayApp, RegExp> = { venmo: /^[A-Za-z0-9_-]{2,40}$/, paypal: /^[A-Za-z0-9._-]{2,40}$/, wise: /^[A-Za-z0-9._-]{2,60}$/ };

/** Tidies what someone typed or pasted ("@sam", "paypal.me/sam", a full link) into just the username. Null if it isn't usable. */
export function cleanHandle(app: PayApp, input: string): string | null {
  let s = input.trim().replace(/^@/, '');
  if (!s) return null;
  s = s.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[?#]/)[0].replace(/\/+$/, '');
  if (s.includes('/')) s = s.split('/').pop() ?? '';
  s = s.replace(/^@/, '');
  return SHAPE[app].test(s) ? s : null;
}

const e = encodeURIComponent;
const money = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

/** A link that opens that app ready to pay `amount`, or null when the app can't take this currency. */
export function payLink(app: PayApp, handle: string, amount: number, currency: string, note: string): string | null {
  if (app === 'venmo') return currency === 'USD' ? `https://venmo.com/${e(handle)}?txn=pay&amount=${money(amount)}&note=${e(note)}` : null;
  if (app === 'paypal') return `https://paypal.me/${e(handle)}/${money(amount)}${e(currency)}`;
  return `https://wise.com/pay/me/${e(handle)}`;
}

const NEEDS_SQL = 'Payment links need a database update first: run group-trip-tools.sql.';

/** Payment usernames of people you travel with (and yours). */
export function usePayHandles(userIds: string[], enabled: boolean) {
  const [handles, setHandles] = useState<Record<string, PayHandles>>({});
  const [missing, setMissing] = useState(false);
  const key = [...userIds].sort().join(',');

  useEffect(() => {
    if (!supabase || !enabled || !key) return;
    let live = true;
    void supabase
      .from('pay_handles')
      .select('user_id, venmo, paypal, wise')
      .in('user_id', key.split(','))
      .then(({ data, error }) => {
        if (!live) return;
        if (error) return setMissing(true);
        setHandles(
          Object.fromEntries(
            (data ?? []).map((r) => [r.user_id as string, { venmo: r.venmo ?? undefined, paypal: r.paypal ?? undefined, wise: r.wise ?? undefined } as PayHandles]),
          ),
        );
      });
    return () => {
      live = false;
    };
  }, [key, enabled]);

  const save = useCallback(
    async (me: string, next: PayHandles) => {
      if (!supabase) return setHandles((h) => ({ ...h, [me]: next }));
      const { error } = await supabase.from('pay_handles').upsert({ user_id: me, venmo: next.venmo ?? null, paypal: next.paypal ?? null, wise: next.wise ?? null, updated_at: new Date().toISOString() });
      if (error) throw new Error(/pay_handles|schema cache/.test(error.message) ? NEEDS_SQL : error.message);
      setHandles((h) => ({ ...h, [me]: next }));
    },
    [],
  );
  return { handles, missing, save };
}

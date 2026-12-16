/**
 * What each person wants to hear from us (Settings → Notifications): per category, email / push / 🔔.
 * Stored in notification_prefs (email-templates.sql). Missing = on, except news and tips by email.
 * The server honours these for every email and push (api/_email.ts, api/email.ts, alerts, flight day);
 * the 🔔 switch is applied as notifications are saved (notifications_follow_prefs trigger).
 */
import { useEffect, useState } from 'react';

import { type CommCategory, type CommChannel, type CommPrefs } from './email-templates';
import { supabase } from './supabase';

const NEEDS_SQL = 'This needs a database update first: run email-templates.sql in the Supabase SQL Editor.';
const missing = (m?: string) => !!m && /relation|schema cache|does not exist/i.test(m);
const LOCAL = 'gmt.comm-prefs';

export function useCommPrefs(userId: string | null | undefined) {
  const [prefs, setPrefs] = useState<CommPrefs | null>(null);
  const [missingTable, setMissing] = useState(false);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    if (!supabase) {
      // Demo mode: kept in this browser.
      Promise.resolve().then(() => {
        try {
          setPrefs(JSON.parse(globalThis.localStorage?.getItem(LOCAL) ?? '{}') as CommPrefs);
        } catch {
          setPrefs({});
        }
      });
      return;
    }
    supabase
      .from('notification_prefs')
      .select('prefs')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        setMissing(missing(error?.message));
        setPrefs(((data as { prefs?: CommPrefs } | null)?.prefs ?? {}) as CommPrefs);
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const set = async (category: CommCategory, channel: CommChannel, on: boolean) => {
    if (!prefs || !userId) return;
    const next: CommPrefs = { ...prefs, [category]: { ...(prefs[category] ?? {}), [channel]: on } };
    const before = prefs;
    setPrefs(next);
    if (!supabase) {
      globalThis.localStorage?.setItem(LOCAL, JSON.stringify(next));
      return;
    }
    const { error } = await supabase.from('notification_prefs').upsert({ user_id: userId, prefs: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) {
      setPrefs(before);
      throw new Error(missing(error.message) ? NEEDS_SQL : error.message);
    }
  };

  return { prefs, set, missingTable };
}

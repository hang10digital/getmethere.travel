import { useCallback, useEffect, useState } from 'react';

import { siteUrl } from './share';
import { supabase } from './supabase';

/** The address calendar apps subscribe to (an https link; webcal:// is the same address for Apple/Outlook). */
export const feedUrl = (token: string) => siteUrl(`/cal/${token}.ics`);
export const webcalUrl = (token: string) => feedUrl(token).replace(/^https?:/, 'webcal:');
/** Opens Google Calendar's "add by URL" with the feed filled in. */
export const googleSubscribeUrl = (token: string) => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(token))}`;

/** Your private calendar link for a trip (people on the trip only). Made on first use; reset swaps it for a new one. */
export function useCalendarFeed(tripId: string, me: string | undefined, enabled: boolean) {
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !supabase || !me) return;
    let live = true;
    supabase
      .from('trip_calendar_tokens')
      .select('token')
      .eq('trip_id', tripId)
      .eq('user_id', me)
      .maybeSingle()
      .then(({ data, error: e }) => {
        if (!live) return;
        if (e) return setError(/trip_calendar_tokens|schema cache/.test(e.message) ? 'The calendar link needs a database update first: run group-trip-tools.sql.' : e.message);
        setToken((data as { token: string } | null)?.token ?? null);
      });
    return () => {
      live = false;
    };
  }, [tripId, me, enabled]);

  /** Makes the link if there isn't one; with `fresh`, replaces the old one (the old link stops working). */
  const make = useCallback(
    async (fresh = false) => {
      if (!supabase || !me) return;
      setBusy(true);
      setError(null);
      try {
        if (fresh) {
          const del = await supabase.from('trip_calendar_tokens').delete().eq('trip_id', tripId).eq('user_id', me);
          if (del.error) throw new Error(del.error.message);
        }
        const { data, error: e } = await supabase.from('trip_calendar_tokens').insert({ trip_id: tripId, user_id: me }).select('token').single();
        if (e) throw new Error(/trip_calendar_tokens|schema cache/.test(e.message) ? 'The calendar link needs a database update first: run group-trip-tools.sql.' : e.message);
        setToken((data as { token: string }).token);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [tripId, me],
  );

  return { token, busy, error, make };
}

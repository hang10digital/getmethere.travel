import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import type { ItemCost } from '@/lib/budget';
import { localToday } from '@/lib/ai-trip';
import { checkPriceNow, setWatchOff, useTripPriceWatches, type PriceWatch } from '@/lib/price-watch';
import { FREE_WATCH_LIMIT, WATCH_ALL_PLANS, watchMoney, watchStatus } from '@/lib/price-watch-rules';
import { selectCurrentUser, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import type { ItineraryItem } from '@/lib/types';

import { useNarrow } from './plan-inline-edit';
import { ThemedText } from './themed-text';

const ago = (iso: string) => {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};

/** Demo mode (no database): a made-up check so the row shows what it does. */
function demoWatch(item: ItineraryItem, cost: ItemCost): PriceWatch {
  const flight = item.subtype === 'flight';
  const paid = flight && !cost.perPerson ? cost.amount / Math.max(1, item.details.who?.length || 1) : cost.amount;
  const now = Math.round(paid * (flight ? 0.88 : 0.9));
  return {
    itemId: item.id,
    off: false,
    checkedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
    now,
    currency: cost.currency,
    link: flight ? 'https://www.aviasales.com/' : null,
    note: `${watchMoney(paid - now, cost.currency)}${flight ? ' a person' : ''} cheaper now: ${watchMoney(now, cost.currency)} vs ${watchMoney(paid, cost.currency)} you paid.`,
    lowest: now,
  };
}

/**
 * "Price watch" on an opened booked flight or stay, for planners: what the daily check last found, a lower
 * price when there is one (tap to see it), Check now, and Stop watching. Stays need a free cancellation date
 * first. Nothing shows for plans we'd never watch (activities, ideas, past plans).
 */
export function PriceWatchRow({ item, cost }: { item: ItineraryItem; cost?: ItemCost }) {
  const theme = useTheme();
  const narrow = useNarrow();
  const me = useStore(selectCurrentUser);
  const today = localToday();
  const status = watchStatus(item, !!cost, today);
  const watches = useTripPriceWatches(item.tripId, !!status && status.kind !== null);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  if (!status) return null;
  // Not booked yet (the To book tag says so), or the empty Price / Cancellation line right above already asks.
  if (status.kind === null && (status.hint === 'booked' || status.hint === 'price' || status.hint === 'cancel')) return null;

  const w = !supabase && cost && status.kind ? demoWatch(item, cost) : watches.byItem.get(item.id);
  const off = !!w?.off;
  const allPlans = !!me && WATCH_ALL_PLANS.includes(me.plan);
  // Free has no price watch (FREE_WATCH_LIMIT 0): say what Traveller would do, with a way to see plans.
  const locked = !allPlans && FREE_WATCH_LIMIT === 0 && !!status.kind && !!supabase;
  const flight = status.kind === 'flight';
  const dropped = !!w && !off && w.now != null && !!w.note && /cheaper now/.test(w.note);

  const toggle = async () => {
    setBusy(true);
    setLine(null);
    try {
      await setWatchOff(item.tripId, item.id, !off);
    } catch (e) {
      setLine((e as Error).message);
    }
    setBusy(false);
  };
  const check = async () => {
    setBusy(true);
    setLine(null);
    try {
      setLine(await checkPriceNow(item.tripId, item.id));
    } catch (e) {
      setLine((e as Error).message);
    }
    setBusy(false);
  };

  let value: string;
  if (status.kind === null) value = status.why;
  else if (locked) value = `Traveller and up check this ${status.kind === 'flight' ? 'fare' : 'rate'} every day and tell you if it drops.`;
  else if (watches.missingTable) value = 'Needs a database update (price-watch.sql).';
  else if (off) value = 'Off for this plan.';
  else if (!w?.checkedAt) value = `Watching. First check within a day, then every day until ${flight ? 'you fly' : 'free cancellation ends'}.`;
  else value = `${w.note ?? 'Checked.'}${/^Checked/.test(w.note ?? '') ? '' : ` Checked ${ago(w.checkedAt)}.`}`;

  return (
    <View style={[styles.row, narrow && { flexDirection: 'column', gap: 0 }]}>
      <ThemedText type="small" themeColor="textSecondary" style={narrow ? { fontSize: 12, lineHeight: 16 } : styles.label}>
        Price watch
      </ThemedText>
      <View style={{ flex: 1, gap: 4 }}>
        {dropped ? (
          // "↓ $114 a person cheaper now" stands out; the numbers behind it stay quiet.
          <ThemedText type="small">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              {`↓ ${value.split(': ')[0]}`}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {value.includes(': ') ? ` · ${value.split(': ').slice(1).join(': ')}` : ''}
            </ThemedText>
          </ThemedText>
        ) : (
          <ThemedText type="small" style={status.kind === null || off || locked ? { color: theme.textSecondary } : undefined}>
            {value}
          </ThemedText>
        )}
        {locked ? (
          <Pressable onPress={() => router.push('/pricing')} hitSlop={6} accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              See plans →
            </ThemedText>
          </Pressable>
        ) : null}
        {status.kind && !locked && !off && !allPlans && !w?.checkedAt ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {`Free watches your next ${FREE_WATCH_LIMIT === 1 ? 'booking' : `${FREE_WATCH_LIMIT} bookings`}. Traveller and up watch every booking.`}
          </ThemedText>
        ) : null}
        {dropped && flight ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Many airlines give the difference back as credit if you change to the cheaper fare. Check your fare rules.
          </ThemedText>
        ) : null}
        {line ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {line}
          </ThemedText>
        ) : null}
        {status.kind && !locked ? (
          <View style={styles.actions}>
            {dropped && w?.link ? (
              <Pressable onPress={() => openPartner(w.link!, flight ? 'flights' : 'hotels')} hitSlop={6} accessibilityRole="link">
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                  See the lower price →
                </ThemedText>
              </Pressable>
            ) : null}
            {!off && supabase ? (
              <Pressable onPress={busy ? undefined : check} hitSlop={6} accessibilityRole="button">
                <ThemedText type="small" style={{ color: busy ? theme.textSecondary : Accent }}>
                  {busy ? 'Checking…' : 'Check now'}
                </ThemedText>
              </Pressable>
            ) : null}
            <Pressable onPress={busy ? undefined : toggle} hitSlop={6} accessibilityRole="button">
              <ThemedText type="small" themeColor="textSecondary">
                {off ? 'Watch this price' : 'Stop watching'}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, paddingVertical: 3 },
  label: { width: 112 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, alignItems: 'center' },
});

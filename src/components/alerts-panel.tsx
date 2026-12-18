import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlertRow, AlertSheet } from '@/components/fare-alerts';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Row } from '@/components/ui';
import { AlertsUpsell } from '@/components/upgrade-card';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { myMonthUsage } from '@/lib/billing';
import { EMPTY_ALERT, type AlertKind, type FareAlert } from '@/lib/fare-alerts';
import { useHomeCode } from '@/lib/flight-home';
import { MAX_ALERTS, MONTHLY_ALLOWANCE, planById } from '@/lib/plans';
import { useAlertsAccess, useDealAlertLimit } from '@/lib/plan-gates';
import { loadMyPriceWatches, setMyWatchOff, type MyPriceWatch } from '@/lib/price-watch';
import { FREE_WATCH_LIMIT, WATCH_ALL_PLANS } from '@/lib/price-watch-rules';
import type { PlanId, User } from '@/lib/types';

/**
 * The Alerts page (/alerts): things a traveller asked us to watch for them, kept apart from Settings →
 * Notifications (which only says how we reach you). Each kind shows how much of it your plan includes, with
 * an upgrade hint where a plan adds more. Cash fare alerts every plan (DEAL_ALERT_LIMIT), points seat alerts
 * Jetsetter and Professional, live flight-day updates a monthly allowance then Travel credits, price watch
 * next booking on Free and every booking from Traveller.
 */

/** "Your plan" strip at the top: one tile per kind of alert, what you're using against what the plan includes. */
export function AlertsPlanStrip({ user, alerts }: { user: User; alerts: FareAlert[] | null }) {
  const theme = useTheme();
  const plan = (user.plan ?? 'free') as PlanId;
  const dealLimit = useDealAlertLimit();
  const pointsAccess = useAlertsAccess('points');
  const [used, setUsed] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    myMonthUsage()
      .then((u) => live && setUsed(u?.flight_watch ?? null))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const cash = (alerts ?? []).filter((a) => a.kind === 'cash').length;
  const points = (alerts ?? []).filter((a) => a.kind === 'points').length;
  const flightCap = MONTHLY_ALLOWANCE.flight_watch[plan] ?? MONTHLY_ALLOWANCE.flight_watch.free;
  const watchAll = WATCH_ALL_PLANS.includes(plan);
  const top = plan === 'jetsetter' || plan === 'planner';

  const tiles: { icon: string; label: string; value: string; hint: string; full?: boolean; href: string }[] = [
    { icon: '🏷️', label: 'Fare deals', value: alerts ? `${cash} of ${dealLimit}` : '…', hint: 'routes watched', full: !!alerts && cash >= dealLimit && dealLimit < MAX_ALERTS, href: '#deals' },
    pointsAccess
      ? { icon: '💳', label: 'Points seats', value: alerts ? `${points} of ${MAX_ALERTS}` : '…', hint: 'routes watched', href: '#points' }
      : { icon: '💳', label: 'Points seats', value: 'Jetsetter', hint: 'not on your plan', href: '#points' },
    flightCap === 0
      ? { icon: '🛫', label: 'Live flights', value: 'Explorer', hint: 'reminders only on your plan', href: '#flight-day' }
      : { icon: '🛫', label: 'Live flights', value: used == null ? `${flightCap} a month` : `${Math.min(used, flightCap)} of ${flightCap}`, hint: used == null ? 'free on your plan' : 'free this month', href: '#flight-day' },
    { icon: '📉', label: 'Price watch', value: watchAll ? 'All bookings' : FREE_WATCH_LIMIT === 0 ? 'Explorer' : FREE_WATCH_LIMIT === 1 ? 'Next booking' : `Next ${FREE_WATCH_LIMIT}`, hint: watchAll || FREE_WATCH_LIMIT ? 'checked daily' : 'not on your plan', href: '#price-watch' },
  ];

  return (
    <View style={[styles.strip, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.stripHead}>
        <ThemedText type="smallBold">{`On your ${planById(plan).name} plan`}</ThemedText>
        {!top ? (
          <Pressable onPress={() => router.push('/pricing')} hitSlop={8} accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent }}>
              Compare plans →
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <Pressable
            key={t.label}
            onPress={() => jump(t.href)}
            accessibilityRole="link"
            accessibilityLabel={`${t.label}: ${t.value}`}
            style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, lineHeight: 18 }}>
              {`${t.icon}  ${t.label}`}
            </ThemedText>
            <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 23, color: t.full ? Accent : undefined }}>
              {t.value}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
              {t.full ? 'all in use' : t.hint}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Scrolls to a section on the web (the tiles link to each one). */
function jump(hash: string) {
  if (typeof document === 'undefined') return;
  document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** A titled block on the Alerts page. `id` is the anchor the plan tiles jump to. */
export function AlertsSection({ id, icon, title, aside, text, children }: { id: string; icon: string; title: string; aside?: ReactNode; text?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View nativeID={id} style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.cardHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17, flexShrink: 1 }}>
          {`${icon}  ${title}`}
        </ThemedText>
        {aside}
      </View>
      {text ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
          {text}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

/** Cash fare alerts: the list, New fare alert, and the upgrade hint once the plan's alerts are all used. */
export function DealAlertsSection({ alerts, missingTable }: { alerts: FareAlert[] | null; missingTable: boolean }) {
  const dealLimit = useDealAlertLimit();
  const cash = (alerts ?? []).filter((a) => a.kind === 'cash');
  const full = cash.length >= dealLimit || (alerts?.length ?? 0) >= MAX_ALERTS;
  const [adding, setAdding] = useState(false);
  return (
    <AlertsSection
      id="deals"
      icon="🏷️"
      title="Fare deals"
      aside={
        <ThemedText type="small" themeColor="textSecondary">
          {alerts ? `${cash.length} of ${dealLimit}` : ''}
        </ThemedText>
      }
      text="Cash fares on routes you pick, with your own price cap. Checked every morning; matches land in your 🔔 and by email.">
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Alerts need a database update first: run fare-alerts.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}
      {cash.length ? (
        <View style={{ gap: Spacing.two }}>
          {cash.map((a) => (
            <AlertRow key={a.id} alert={a} />
          ))}
        </View>
      ) : alerts ? (
        <ThemedText type="small" themeColor="textSecondary">
          No fare alerts yet. Make one here, or from Flights → Deals.
        </ThemedText>
      ) : null}
      {full && dealLimit < MAX_ALERTS ? (
        <AlertsUpsell used={cash.length} />
      ) : (
        <Row>
          <Button label="New fare alert" icon="🏷️" onPress={() => setAdding(true)} disabled={!alerts || full} />
        </Row>
      )}
      {adding ? <NewAlert kind="cash" onClose={() => setAdding(false)} /> : null}
    </AlertsSection>
  );
}

/** Points seat alerts: Jetsetter and Professional. Others see what the plan adds, and can still pause or delete old ones. */
export function PointsAlertsSection({ alerts }: { alerts: FareAlert[] | null }) {
  const access = useAlertsAccess('points');
  const points = (alerts ?? []).filter((a) => a.kind === 'points');
  const full = (alerts?.length ?? 0) >= MAX_ALERTS;
  const [adding, setAdding] = useState(false);
  return (
    <AlertsSection
      id="points"
      icon="💳"
      title="Points seats"
      aside={
        access ? (
          <ThemedText type="small" themeColor="textSecondary">
            {alerts ? `${points.length} of ${MAX_ALERTS}` : ''}
          </ThemedText>
        ) : undefined
      }
      text="Award seats you can book with points, by route, cabin and program. These start sending once live award seat data is switched on.">
      {points.length ? (
        <View style={{ gap: Spacing.two }}>
          {points.map((a) => (
            <AlertRow key={a.id} alert={a} />
          ))}
        </View>
      ) : access ? (
        <ThemedText type="small" themeColor="textSecondary">
          No points alerts yet. Make one here, or from Flights → Points.
        </ThemedText>
      ) : null}
      {access ? (
        <Row>
          <Button label="New points alert" icon="💳" variant="secondary" onPress={() => setAdding(true)} disabled={!alerts || full} />
        </Row>
      ) : access === false ? (
        <AlertsUpsell kind="points" />
      ) : null}
      {adding ? <NewAlert kind="points" onClose={() => setAdding(false)} /> : null}
    </AlertsSection>
  );
}

function NewAlert({ kind, onClose }: { kind: AlertKind; onClose: () => void }) {
  const home = useHomeCode() ?? '';
  return <AlertSheet start={{ ...EMPTY_ALERT(kind), from: home }} onClose={onClose} />;
}

const ago = (iso: string) => {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};
const shortDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/**
 * Price watch on every trip you plan: each booked flight and free-cancellation stay we check daily, what the last
 * check found, Stop or Watch again, and a link to the plan on its trip. Free watches the next booking only.
 */
export function PriceWatchSection({ user }: { user: User }) {
  const theme = useTheme();
  const watchAll = WATCH_ALL_PLANS.includes((user.plan ?? 'free') as PlanId);
  const [state, setState] = useState<{ list: MyPriceWatch[]; missingTable: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    loadMyPriceWatches()
      .then(setState)
      .catch(() => setState({ list: [], missingTable: false }));
  }, []);
  useEffect(reload, [reload]);
  const flip = async (w: MyPriceWatch) => {
    setError(null);
    setState((s) => (s ? { ...s, list: s.list.map((x) => (x.itemId === w.itemId ? { ...x, off: !w.off } : x)) } : s));
    try {
      await setMyWatchOff(w.tripId, w.itemId, !w.off);
    } catch (e) {
      setError((e as Error).message);
      reload();
    }
  };
  const list = state?.list ?? [];
  const watching = list.filter((w) => !w.off).length;
  return (
    <AlertsSection
      id="price-watch"
      icon="📉"
      title="Price watch"
      aside={
        <ThemedText type="small" themeColor="textSecondary">
          {state && list.length ? `${watching} watching` : ''}
        </ThemedText>
      }
      text="Booked flights, and stays you can still cancel for free, are checked every day. If the price drops you hear in your 🔔. Turns on by itself when a booking has a price and a confirmation number.">
      {!watchAll ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.one }}>
          {FREE_WATCH_LIMIT === 0 ? 'Your plan doesn’t watch prices. ' : `Your plan watches your next ${FREE_WATCH_LIMIT === 1 ? 'booking' : `${FREE_WATCH_LIMIT} bookings`}. `}
          <ThemedText type="small" style={{ color: Accent }} onPress={() => router.push('/pricing')}>
            Explorer and up watch every booking.
          </ThemedText>
        </ThemedText>
      ) : null}
      {state?.missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Price watch needs a database update first: run price-watch.sql.
        </ThemedText>
      ) : null}
      <ErrorText message={error} />
      {!state ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : list.length ? (
        <View style={{ gap: Spacing.two }}>
          {list.map((w) => {
            const dropped = !w.off && !!w.note && /cheaper now/.test(w.note);
            const status = w.off ? 'Stopped' : !w.checkedAt ? 'Watching. First check within a day.' : `${w.note ?? 'Checked.'}${/^Checked/.test(w.note ?? '') ? '' : ` Checked ${ago(w.checkedAt)}.`}`;
            return (
              <View key={w.itemId} style={[styles.row, { borderColor: theme.backgroundSelected, opacity: w.off ? 0.65 : 1 }]}>
                <ThemedText style={{ fontSize: 22 }}>{w.flight ? '✈️' : '🏨'}</ThemedText>
                <View style={{ flex: 1, gap: 2, minWidth: 200 }}>
                  <ThemedText type="smallBold">{w.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {`${w.tripTitle}${w.day ? ` · ${shortDay(w.day)}` : ''}`}
                  </ThemedText>
                  <ThemedText type="small" style={{ fontSize: 12, color: dropped ? Accent : undefined, fontWeight: dropped ? '700' : undefined }} themeColor={dropped ? undefined : 'textSecondary'}>
                    {dropped ? `↓ ${status}` : status}
                  </ThemedText>
                </View>
                <Row>
                  <Button label="Open" variant="tertiary" size="sm" onPress={() => router.push(`/trips/${w.tripId}?item=${w.itemId}` as never)} />
                  <Button label={w.off ? 'Watch again' : 'Stop'} variant="secondary" size="sm" onPress={() => void flip(w)} />
                </Row>
              </View>
            );
          })}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing watched yet. Add the price and confirmation number to a booked flight or a free-cancellation stay on one of your trips, and it shows up here after its first check.
        </ThemedText>
      )}
    </AlertsSection>
  );
}

const styles = StyleSheet.create({
  strip: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, paddingHorizontal: Spacing.three, gap: Spacing.two },
  stripHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: Spacing.two },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { flexGrow: 1, flexShrink: 1, flexBasis: '47%', minWidth: 130, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, gap: 2 },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});

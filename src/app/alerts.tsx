import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlertRow, AlertSheet } from '@/components/fare-alerts';
import { FlightDaySection, ShareFlightsSection } from '@/components/flight-alert-settings';
import { ThemedText } from '@/components/themed-text';
import { Button, Row, Screen } from '@/components/ui';
import { AlertsUpsell } from '@/components/upgrade-card';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EMPTY_ALERT, useAlerts, type AlertKind } from '@/lib/fare-alerts';
import { useHomeCode } from '@/lib/flight-home';
import { MAX_ALERTS } from '@/lib/plans';
import { useAlertsAccess, useDealAlertLimit } from '@/lib/plan-gates';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * Settings → Alerts: every fare alert the traveller saved, points seats and cash fares, with Pause, Change
 * and Delete, and buttons to add one. Deal alerts Explorer and up, points alerts Jetsetter and Professional; others see what the plan adds (and can
 * still pause or delete alerts they made on it). Cash alerts are checked daily (api/alerts-check.ts); matches go to the 🔔
 * and by email. Each alert has Check now and Send test.
 */
export default function AlertsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const access = useAlertsAccess();
  const pointsAccess = useAlertsAccess('points');
  const dealLimit = useDealAlertLimit();
  const { alerts, missingTable } = useAlerts(!!user);
  const home = useHomeCode() ?? '';
  const theme = useTheme();
  const [adding, setAdding] = useState<AlertKind | null>(null);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const points = (alerts ?? []).filter((a) => a.kind === 'points');
  const cash = (alerts ?? []).filter((a) => a.kind === 'cash');
  const full = (alerts?.length ?? 0) >= MAX_ALERTS;
  const dealsFull = cash.length >= dealLimit;

  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ gap: 2 }}>
          <ThemedText type="subtitle">Alerts</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {!alerts ? 'Loading…' : dealLimit < MAX_ALERTS ? `${cash.length} of ${dealLimit} fare alert${dealLimit > 1 ? 's' : ''} on your plan` : `${alerts.length} of ${MAX_ALERTS} alerts`}
          </ThemedText>
        </View>
        <Link href="/settings" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Back to settings
            </ThemedText>
          </Pressable>
        </Link>
      </View>

      {access === false ? <AlertsUpsell /> : dealsFull && dealLimit < MAX_ALERTS ? <AlertsUpsell used={cash.length} /> : null}
      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Alerts need a database update first: run fare-alerts.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      {access ? (
        <Row>
          <Button label="New fare alert" icon="🏷️" onPress={() => setAdding('cash')} disabled={full} />
          {pointsAccess ? <Button label="New points alert" icon="💳" variant="secondary" onPress={() => setAdding('points')} disabled={full} /> : null}
        </Row>
      ) : null}

      <Group title="Cash fares" empty="No fare alerts yet. Make one from Flights → Deals, or here.">
        {cash.map((a) => (
          <AlertRow key={a.id} alert={a} />
        ))}
      </Group>
      {pointsAccess || points.length ? (
        <Group title="Points seats" empty="No points alerts yet. Make one from Flights → Points, or here.">
          {points.map((a) => (
            <AlertRow key={a.id} alert={a} />
          ))}
        </Group>
      ) : pointsAccess === false ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Points seats
          </ThemedText>
          <AlertsUpsell kind="points" />
        </View>
      ) : null}

      <FlightDaySection user={user} />
      <ShareFlightsSection user={user} />

      <View style={[styles.how, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">How alerts reach you</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {`Cash fare alerts are checked every morning against fares travellers found in the last few days. New matches show up in your 🔔 and, if the alert says so, by email to ${user.email ?? 'your account email'} (at most once a day per alert). Points alerts start sending once live award seat data is switched on. Flight day alerts arrive in your 🔔, by email for the important ones, and as notifications on devices where you turned them on.`}
        </ThemedText>
      </View>

      {adding ? <AlertSheet start={{ ...EMPTY_ALERT(adding), from: home }} onClose={() => setAdding(null)} /> : null}
    </Screen>
  );
}

function Group({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {title}
      </ThemedText>
      {children.length ? (
        children
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: Spacing.two },
  how: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
});

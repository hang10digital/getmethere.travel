import { Link, Redirect } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlertsPlanStrip, AlertsSection, DealAlertsSection, PointsAlertsSection, PriceWatchSection } from '@/components/alerts-panel';
import { FlightDaySection, ShareFlightsSection } from '@/components/flight-alert-settings';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useAlerts } from '@/lib/fare-alerts';
import { usePhone } from '@/components/explore-ui';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

/**
 * Your alerts: everything you asked us to watch (fare deals, points seats, flight day, price watch, who gets your
 * flight updates). Its own page, apart from Settings → Notifications, which only says how we reach you (email,
 * push, 🔔). Old links to /settings/notifications#alerts still land on Notifications, which points here.
 */
export default function AlertsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  usePageMeta({ title: 'Your alerts' });
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Alerts user={user} />;
}

function Alerts({ user }: { user: User }) {
  const { alerts, missingTable } = useAlerts(true);
  const phone = usePhone();
  // /alerts#flight-day, #price-watch...: open at that section once it has drawn.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const t = setTimeout(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'start' }), 400);
    return () => clearTimeout(t);
  }, []);
  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="subtitle">Your alerts</ThemedText>
          {phone ? null : <ThemedText themeColor="textSecondary">Fares, award seats, flights and prices you’ve asked us to watch.</ThemedText>}
        </View>
        <View style={styles.links}>
          <Link href="/notifications" asChild>
            <Pressable hitSlop={8}>
              <ThemedText type="small" style={{ color: Accent }}>
                What’s arrived 🔔
              </ThemedText>
            </Pressable>
          </Link>
          <Link href="/settings/notifications" asChild>
            <Pressable hitSlop={8}>
              <ThemedText type="small" style={{ color: Accent }}>
                How they reach you →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </View>

      <AlertsPlanStrip user={user} alerts={alerts} />
      <DealAlertsSection alerts={alerts} missingTable={missingTable} />
      <PointsAlertsSection alerts={alerts} />
      <AlertsSection id="flight-day" icon="🛫" title="Flight day">
        <FlightDaySection user={user} titled={false} />
      </AlertsSection>
      <PriceWatchSection user={user} />
      <AlertsSection id="share" icon="👨‍👩‍👧" title="Share my flights">
        <ShareFlightsSection user={user} titled={false} />
      </AlertsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: Spacing.two },
  links: { flexDirection: 'row', gap: Spacing.four, flexWrap: 'wrap' },
});

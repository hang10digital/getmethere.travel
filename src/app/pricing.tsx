import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { PLANS } from '@/lib/plans';
import { canSwitchPlanInApp, setPlan } from '@/lib/api';
import { selectCurrentUser, useStore } from '@/lib/store';

export default function PricingScreen() {
  const user = useStore(selectCurrentUser);
  return (
    <Screen>
      <ThemedText type="subtitle">Plans</ThemedText>
      <ThemedText themeColor="textSecondary">
        Start free with up to 50 trips. Paid plans are billed yearly.{' '}
        {canSwitchPlanInApp
          ? 'Payments are not connected yet, so choosing a plan here just switches it in the demo.'
          : 'Paid plans open soon.'}
      </ThemedText>
      <View style={styles.grid}>
        {PLANS.map((p) => {
          const current = user?.plan === p.id;
          return (
            <Card key={p.id} style={styles.card}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {p.name}
              </ThemedText>
              <ThemedText type="subtitle">{p.pricePerYear === 0 ? 'Free' : `$${p.pricePerYear}`}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.pricePerYear === 0 ? 'forever' : 'per year'} · {p.audience}
              </ThemedText>
              {p.features.map((f) => (
                <ThemedText key={f} type="small">
                  • {f}
                </ThemedText>
              ))}
              <Button
                label={current ? 'Current plan' : canSwitchPlanInApp ? 'Choose' : 'Coming soon'}
                variant={current ? 'secondary' : 'primary'}
                disabled={current || (!!user && !canSwitchPlanInApp)}
                onPress={() => {
                  if (!user) return router.push('/sign-in');
                  setPlan(p.id);
                  router.push('/trips');
                }}
              />
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { flexGrow: 1, flexBasis: 170 },
});

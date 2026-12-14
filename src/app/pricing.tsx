import { Link, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { formatCredits } from '@/lib/ai-trip';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { PLANS } from '@/lib/plans';
import { canSwitchPlanInApp, setPlan } from '@/lib/api';
import { selectCurrentUser, useStore } from '@/lib/store';

export default function PricingScreen() {
  const user = useStore(selectCurrentUser);
  const ai = useAiSettings();
  const perDraft = draftCredits(ai);
  const drafts = (n: number) => Math.floor(n / perDraft);
  // The AI line on each plan comes from the admin's AI settings.
  const aiLine = (id: keyof typeof ai.monthly) =>
    id === 'free'
      ? `${formatCredits(ai.trial)} AI credits to try the AI planner`
      : `${formatCredits(ai.monthly[id])} AI credits a month${drafts(ai.monthly[id]) ? ` (about ${drafts(ai.monthly[id])} trip draft${drafts(ai.monthly[id]) === 1 ? '' : 's'})` : ''}`;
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
              {[...p.features.filter((f) => !/AI credits/.test(f)), aiLine(p.id)].map((f) => (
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

      <View style={{ gap: Spacing.two, marginTop: Spacing.four }}>
        <ThemedText type="subtitle" style={{ fontSize: 24 }}>
          ✨ AI credits
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          The AI trip planner runs on credits. A full trip draft uses about {formatCredits(perDraft)}. Paid plans come with
          credits every month, and anyone can add a pack. Unused plan credits roll over for one month. Your plan credits are
          always used first, so pack credits last longer, and they never expire.
        </ThemedText>
        <View style={styles.grid}>
          {ai.packs.map((t) => (
            <Card key={t.price} style={styles.card}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {formatCredits(t.credits)} credits
              </ThemedText>
              <ThemedText type="subtitle">${t.price}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                about {drafts(t.credits)} trip drafts
              </ThemedText>
              <Button label="Coming soon" disabled onPress={() => undefined} />
            </Card>
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Or choose your own amount on the website: {formatCredits(ai.custom.creditsPerDollar)} credits for every $1, from $
          {ai.custom.minDollars}.
        </ThemedText>
      </View>

      <ThemedText themeColor="textSecondary" style={{ marginTop: Spacing.four }}>
        Run a hotel, restaurant or place to visit?{' '}
        <Link href="/business">
          <ThemedText style={{ color: Accent, fontWeight: '600' }}>Claim its page for free →</ThemedText>
        </Link>
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { flexGrow: 1, flexBasis: 170 },
});

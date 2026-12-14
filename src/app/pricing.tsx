import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCredits } from '@/lib/ai-trip';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { COMPARE, PLANS, type CompareValue } from '@/lib/plans';
import type { PlanId } from '@/lib/types';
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
        Planning, sharing, search and points tools are free. Paid plans add more trips, monthly AI credits and booking
        emails that file themselves. Billed yearly.{' '}
        {canSwitchPlanInApp
          ? 'Payments are not connected yet, so choosing a plan here just switches it in the demo.'
          : 'Paid plans open soon.'}
      </ThemedText>
      <View style={styles.grid}>
        {PLANS.map((p) => {
          const current = user?.plan === p.id;
          return (
            <Card key={p.id} style={[styles.card, current && { borderWidth: 2, borderColor: Accent }]}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {p.name}
              </ThemedText>
              <ThemedText type="subtitle">{p.pricePerYear === 0 ? '$0' : `$${p.pricePerYear}`}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.pricePerYear === 0 ? 'forever' : 'per year'} · {p.audience}
              </ThemedText>
              <View style={{ gap: Spacing.one, flexGrow: 1 }}>
                {[...p.features.filter((f) => !f.startsWith('Soon:')), aiLine(p.id), ...p.features.filter((f) => f.startsWith('Soon:'))].map((f) => (
                  <ThemedText key={f} type="small" themeColor={f.startsWith('Soon:') ? 'textSecondary' : undefined}>
                    • {f}
                  </ThemedText>
                ))}
              </View>
              <Button
                label={current ? 'Current plan' : !user && p.id === 'free' ? 'Start free' : canSwitchPlanInApp ? 'Choose' : 'Coming soon'}
                variant={current ? 'secondary' : 'primary'}
                disabled={current || (!!user && !canSwitchPlanInApp) || (!user && p.id !== 'free' && !canSwitchPlanInApp)}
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

      <CompareTable aiCell={(id) => (id === 'free' ? `${formatCredits(ai.trial)} to try` : `${formatCredits(ai.monthly[id])} a month`)} />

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
    </Screen>
  );
}

/**
 * Every feature by plan. Wide screens show all four plans; on a phone it's Free beside one paid plan,
 * picked with chips, so the columns stay readable.
 */
function CompareTable({ aiCell }: { aiCell: (id: PlanId) => string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 720;
  const [paidPick, setPaidPick] = useState<PlanId>('traveller');
  const shown = narrow ? PLANS.filter((p) => p.id === 'free' || p.id === paidPick) : PLANS;
  const cell = (v: CompareValue, label: string, id: PlanId) => {
    if (label === 'AI credits') return <ThemedText type="small">{aiCell(id)}</ThemedText>;
    if (v === true) return <ThemedText type="smallBold" style={{ color: Accent }} accessibilityLabel="Included">✓</ThemedText>;
    if (v === false) return <ThemedText type="small" themeColor="textSecondary" accessibilityLabel="Not included">–</ThemedText>;
    return <ThemedText type="small" themeColor={v === 'Soon' ? 'textSecondary' : undefined}>{v}</ThemedText>;
  };
  return (
    <View style={{ gap: Spacing.three, marginTop: Spacing.four }}>
      <ThemedText type="subtitle" style={{ fontSize: 24 }}>
        Compare plans
      </ThemedText>
      {narrow && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {PLANS.filter((p) => p.id !== 'free').map((p) => (
            <Chip key={p.id} label={`Free vs ${p.name}`} selected={paidPick === p.id} onPress={() => setPaidPick(p.id)} />
          ))}
        </View>
      )}
      <View style={[styles.row, styles.headRow, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.label} />
        {shown.map((p) => (
          <View key={p.id} style={styles.col}>
            <ThemedText type="smallBold">{p.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {p.pricePerYear === 0 ? '$0' : `$${p.pricePerYear}/yr`}
            </ThemedText>
          </View>
        ))}
      </View>
      {COMPARE.map((section) => (
        <View key={section.title}>
          <ThemedText type="smallBold" style={{ paddingVertical: Spacing.two }}>
            {section.title}
          </ThemedText>
          {section.rows.map((row) => (
            <View key={row.label} style={[styles.row, { borderColor: theme.backgroundElement }]}>
              <View style={styles.label}>
                <ThemedText type="small">{row.label}</ThemedText>
                {row.hint ? (
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                    {row.hint}
                  </ThemedText>
                ) : null}
              </View>
              {shown.map((p) => (
                <View key={p.id} style={styles.col}>
                  {cell(row.values[p.id], row.label, p.id)}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: 1 },
  headRow: { borderBottomWidth: 2 },
  label: { flex: 2.4, gap: 2 },
  col: { flex: 1, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { flexGrow: 1, flexBasis: 200, gap: Spacing.two },
});

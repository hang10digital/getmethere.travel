import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * A friendly "this comes with a paid plan" card: what it is, what you get, and the way to plans.
 * `secondary` is an optional free alternative, e.g. the points guides.
 */
export function UpgradeCard({
  icon,
  title,
  text,
  perks = [],
  plans,
  secondary,
  compact,
}: {
  icon: string;
  title: string;
  text: string;
  perks?: string[];
  /** e.g. "Explorer and Jetsetter plans" */
  plans: string;
  secondary?: { label: string; href: string };
  compact?: boolean;
}) {
  return (
    <View style={[styles.card, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}40` }, compact && styles.compact]}>
      <View style={[styles.icon, { backgroundColor: `${Accent}1F` }]}>
        <ThemedText style={{ fontSize: compact ? 20 : 26, lineHeight: compact ? 26 : 32 }}>{icon}</ThemedText>
      </View>
      <View style={{ gap: Spacing.one, alignItems: compact ? 'flex-start' : 'center', flex: compact ? 1 : undefined }}>
        <View style={[styles.tag, { backgroundColor: `${Accent}1F` }]}>
          <ThemedText type="smallBold" style={{ color: Accent, fontSize: 12, lineHeight: 16 }}>
            {plans}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ fontSize: compact ? 16 : 20, lineHeight: compact ? 22 : 28, textAlign: compact ? 'left' : 'center' }}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: compact ? 'left' : 'center', maxWidth: 520 }}>
          {text}
        </ThemedText>
        {perks.length ? (
          <View style={{ gap: 4, marginTop: Spacing.one }}>
            {perks.map((p) => (
              <ThemedText key={p} type="small">
                <ThemedText type="small" style={{ color: Accent, fontWeight: '800' }}>
                  ✓{'  '}
                </ThemedText>
                {p}
              </ThemedText>
            ))}
          </View>
        ) : null}
        <View style={[styles.actions, { justifyContent: compact ? 'flex-start' : 'center' }]}>
          <Button label="See plans" onPress={() => router.push('/pricing')} />
          {secondary ? <Button label={secondary.label} variant="secondary" onPress={() => router.push(secondary.href as never)} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three, alignItems: 'center' },
  compact: { flexDirection: 'row', alignItems: 'flex-start', padding: Spacing.three },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
});

/** The points tools upsell: Explorer and Jetsetter. */
export function PointsUpsell() {
  return (
    <UpgradeCard
      icon="💳"
      plans="Explorer and Jetsetter plans"
      title="Points tools come with Explorer"
      text="Find where your points go furthest, track your cards and status, and check what a redemption is really worth."
      perks={['Points deals for flights and hotels', 'Wallet balances that update from statement emails', 'Points value and transfer calculators']}
      secondary={{ label: 'Free points guides', href: '/rewards' }}
    />
  );
}

/** The alerts upsell: deal (cash fare) alerts from Explorer, points seat alerts on Jetsetter (and Professional). */
export function AlertsUpsell({ kind = 'cash', used }: { kind?: 'points' | 'cash'; used?: number }) {
  const points = kind === 'points';
  return (
    <UpgradeCard
      icon="🔔"
      plans={points ? 'Jetsetter plan' : 'Explorer plan'}
      title={points ? 'Points seat alerts come with Jetsetter' : used ? `You’re using your ${used === 1 ? 'free fare alert' : `${used} fare alerts`}` : 'Fare deal alerts come with Explorer'}
      text={points ? 'Watch the routes you care about and hear when award seats open up.' : used ? `Explorer watches up to 25 routes for cheap fares. Or change or delete ${used === 1 ? 'the one' : 'the ones'} you have.` : 'Watch the routes you care about and hear when cash fares drop.'}
      perks={
        points
          ? ['Points seat alerts by route, region, cabin and program', 'Fare deal alerts too', 'Up to 25 alerts, pause any time']
          : ['Cash fare alerts with your own price cap', 'Matches in your 🔔 and by email', 'Up to 25 alerts, pause any time']
      }
      secondary={{ label: 'Compare plans', href: '/pricing' }}
      compact
    />
  );
}

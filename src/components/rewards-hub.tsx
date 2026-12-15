import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RewardsTile } from '@/components/award-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Grid, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES } from '@/lib/card-guides';
import { POINTS_TOOLS, pointsToolHref } from '@/lib/points-tools';
import { rewardsPrograms, type RewardsKind } from '@/lib/rewards';
import { LEARN } from '@/lib/rewards-learn';

export type RewardsScope = 'flights' | 'hotels';

const LABELS: Record<RewardsKind, string> = { airline: 'Airline', hotel: 'Hotel', card: 'Card' };
/** The switch order; the first is picked to start. */
const ORDER: Record<RewardsScope, RewardsKind[]> = { flights: ['airline', 'card', 'hotel'], hotels: ['hotel', 'card', 'airline'] };
const HOW_TOS: Record<RewardsScope, string[]> = {
  flights: ['basics', 'award-seats', 'status', 'worth', 'transfers', 'hotel-points'],
  hotels: ['hotel-points', 'status', 'worth', 'transfers', 'basics', 'award-seats'],
};
/**
 * The Rewards tab on Explore → Flights and Hotels: the rewards programs as cards with a small
 * Airline / Card / Hotel switch beside the heading (Flights starts on Airline, Hotels on Hotel), the
 * points tools in one visible row, then the how-tos and card guides.
 */
export function RewardsHub({ scope }: { scope: RewardsScope }) {
  const [kind, setKind] = useState<RewardsKind>(ORDER[scope][0]);
  const programs = rewardsPrograms(kind);
  const howTos = HOW_TOS[scope].map((id) => LEARN.find((g) => g.id === id)).filter((g): g is (typeof LEARN)[number] => !!g).slice(0, 6);

  return (
    <>
      <View style={{ gap: Spacing.three, marginTop: Spacing.two }}>
        <View style={styles.head}>
          <ThemedText type="subtitle" style={{ flexShrink: 1 }}>
            {LABELS[kind]} programs
          </ThemedText>
          <Segmented small accessibilityLabel="Kind of program" value={kind} onChange={setKind} options={ORDER[scope].map((k) => ({ value: k, label: LABELS[k] }))} />
        </View>
        <ThemedText themeColor="textSecondary">Tap one for how it earns, what status brings and the good ways to spend it.</ThemedText>
        <Grid minWidth={240} max={3}>
          {programs.map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </View>

      <CitySection title="Tools" note="Quick answers before you book with points or move them." more={{ href: '/rewards/tools', label: 'All points tools' }}>
        <Grid minWidth={200} max={5} rowGap={Spacing.three}>
          {POINTS_TOOLS.map((t) => (
            <ToolCard key={t.slug} title={t.title} note={t.note} icon={t.icon} href={pointsToolHref(t.slug) as Href} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="How-tos" note="Short, visual guides to getting more from your points." more={{ href: '/rewards', label: 'All how-tos' }}>
        <LearnTiles guides={howTos} />
      </CitySection>

      <CitySection title="Card guides" note="The big travel cards: what they earn, the fee against the credits, and who they suit.">
        <CardGuideTiles guides={CARD_GUIDES} />
      </CitySection>
    </>
  );
}

function ToolCard({ title, note, icon, href }: { title: string; note: string; icon: React.ComponentProps<typeof LineIcon>['name']; href: Href }) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable style={StyleSheet.flatten([styles.tool, { backgroundColor: theme.backgroundElement }])}>
        <View style={[styles.disc, { backgroundColor: theme.background }]}>
          <LineIcon name={icon} color={Accent} size={20} />
        </View>
        <ThemedText type="smallBold" numberOfLines={2}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
          {note}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A quiet pointer from the Points tabs to the Rewards tab, where the programs, tools and how-tos now live. */
export function RewardsPointer({ scope }: { scope: RewardsScope }) {
  return (
    <Link href={scope === 'flights' ? '/flights/rewards' : '/hotels/rewards'}>
      <ThemedText type="small" style={{ color: Accent }}>
        Programs, calculators and how-tos are on the Rewards tab →
      </ThemedText>
    </Link>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  tool: { borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  disc: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
});

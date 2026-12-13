import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { RewardsTile } from '@/components/award-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LEARN } from '@/lib/rewards-learn';
import { KIND_TITLES, rewardsPrograms, type RewardsKind } from '@/lib/rewards';

const KINDS: { kind: RewardsKind; note: string }[] = [
  { kind: 'airline', note: 'How you earn, what status brings, and the good uses.' },
  { kind: 'hotel', note: 'Status tiers by nights, and how far points go.' },
  { kind: 'card', note: 'The bank points that move to airlines and hotels.' },
];

/** All rewards program guides, in three quiet groups: airlines, hotels and card points. */
export default function RewardsScreen() {
  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Rewards programs</ThemedText>
        <ThemedText themeColor="textSecondary">Guides to the big airline, hotel and credit card points programs, the trips where points go furthest, and tools to check a redemption. Checked December 2026.</ThemedText>
      </View>
      <Grid minWidth={260} max={2} rowGap={Spacing.three}>
        <HubTile href="/flights/points" title="Points deals" note="Award trips where points go furthest, and tools that find the seats." />
        <HubTile href="/rewards/tools" title="Points tools" note="Is this award worth it, transfer and status calculators, and what your points are worth." />
      </Grid>
      <CitySection title="Start here" note="Short guides for getting more from your points.">
        <Grid minWidth={240} max={3} rowGap={Spacing.two}>
          {LEARN.map((g) => (
            <Link key={g.id} href={`/rewards/learn/${g.id}`}>
              <ThemedText>
                <ThemedText style={{ color: Accent }}>{g.title} →</ThemedText>
                {'\n'}
                <ThemedText type="small" themeColor="textSecondary">
                  {g.blurb}
                </ThemedText>
              </ThemedText>
            </Link>
          ))}
        </Grid>
      </CitySection>
      {KINDS.map(({ kind, note }) => (
        <CitySection key={kind} title={KIND_TITLES[kind]} note={note}>
          <Grid minWidth={240} max={3}>
            {rewardsPrograms(kind).map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ))}
    </Screen>
  );
}

function HubTile({ href, title, note }: { href: '/flights/points' | '/rewards/tools'; title: string; note: string }) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable style={StyleSheet.flatten([styles.hub, { backgroundColor: theme.backgroundElement }])}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {title} →
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  hub: { borderRadius: 16, padding: Spacing.four, gap: 6, height: '100%' },
});

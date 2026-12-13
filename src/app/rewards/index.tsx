import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LEARN } from '@/lib/rewards-learn';
import { KIND_TITLES, rewardsHref, rewardsMark, rewardsPrograms, type RewardsKind, type RewardsProgram } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf, statusIn } from '@/lib/wallet';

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
        <HubTile href="/rewards/awards" title="Points deals" note="Award trips where points go furthest, and tools that find the seats." />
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

function HubTile({ href, title, note }: { href: '/rewards/awards' | '/rewards/tools'; title: string; note: string }) {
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

function RewardsTile({ r }: { r: RewardsProgram }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const status = wallet ? statusIn(wallet, r.id) : undefined;
  const holds = r.kind === 'card' ? !!wallet && currenciesOf(wallet).some((c) => c.id === r.id) : !!status;
  return (
    <Link href={rewardsHref(r.id)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <MarkLogo mark={rewardsMark(r)} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
            {r.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {holds ? (status && status !== 'member' ? `Yours · ${status}` : 'Yours') : r.by}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  hub: { borderRadius: 16, padding: Spacing.four, gap: 6, height: '100%' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
});

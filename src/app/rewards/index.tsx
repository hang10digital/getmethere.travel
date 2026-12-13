import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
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
        <ThemedText themeColor="textSecondary">Light guides to the big airline, hotel and credit card points programs, checked December 2026.</ThemedText>
      </View>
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
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
});

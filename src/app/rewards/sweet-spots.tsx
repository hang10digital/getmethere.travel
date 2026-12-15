import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Rich } from '@/components/article-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { fullName, rewardsById, rewardsHref, rewardsMark } from '@/lib/rewards';
import { BANK_SHORT, banksInto } from '@/lib/rewards-overviews';
import { REGION_LABELS, SWEET_SPOTS, SWEET_SPOTS_CHECKED, type Region, type SweetSpot } from '@/lib/sweet-spots';

type Kind = 'all' | 'flight' | 'hotel';
const REGIONS: Region[] = ['europe', 'asia', 'middle-east', 'hawaii', 'us', 'latin-america', 'africa'];

/**
 * Explore → Rewards → Sweet spots: awards where points go much further than usual, filterable by
 * flights or hotels and by region, each with the program, the price, the catch and which bank points
 * reach it.
 */
export default function SweetSpotsScreen() {
  usePageMeta({
    title: 'Points sweet spots',
    description: 'Award sweet spots where points and miles go furthest: business class to Japan and Europe, cheap domestic flights, Hawaii and hotel free nights, with prices and which points get you there.',
  });
  const [kind, setKind] = useState<Kind>('all');
  const [region, setRegion] = useState<Region | null>(null);
  const shown = useMemo(() => SWEET_SPOTS.filter((s) => (kind === 'all' || s.kind === kind) && (!region || s.regions.includes(region) || s.regions.includes('anywhere'))), [kind, region]);

  return (
    <Screen>
      <RewardsTabs active="sweet-spots" intro={`${SWEET_SPOTS.length} awards where points go much further than usual. Prices from each program’s chart, checked ${SWEET_SPOTS_CHECKED}. Seats come and go, so treat them as ideas to search for.`} />
      <View style={{ gap: Spacing.two }}>
        <FilterRow>
          <Pill label="All" selected={kind === 'all'} onPress={() => setKind('all')} />
          <Pill label="Flights" selected={kind === 'flight'} onPress={() => setKind('flight')} />
          <Pill label="Hotels" selected={kind === 'hotel'} onPress={() => setKind('hotel')} />
        </FilterRow>
        <FilterRow>
          <Pill label="Any region" selected={!region} onPress={() => setRegion(null)} />
          {REGIONS.map((r) => (
            <Pill key={r} label={REGION_LABELS[r]} selected={region === r} onPress={() => setRegion(region === r ? null : r)} />
          ))}
        </FilterRow>
      </View>
      <Grid minWidth={320} max={2} rowGap={Spacing.three}>
        {shown.map((s) => (
          <SpotCard key={s.id} s={s} />
        ))}
      </Grid>
      {shown.length === 0 ? <ThemedText themeColor="textSecondary">Nothing here for that region yet.</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        To find the seats, use an award search tool or the program’s own calendar. Our{' '}
        <Link href="/flights/points">
          <ThemedText type="small" style={{ color: Accent }}>points deals</ThemedText>
        </Link>{' '}
        page links to the best ones.
      </ThemedText>
    </Screen>
  );
}

function SpotCard({ s }: { s: SweetSpot }) {
  const theme = useTheme();
  const r = rewardsById(s.program);
  const banks = banksInto(s.program);
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.head}>
        {r ? <MarkLogo mark={rewardsMark(r)} size={30} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {s.regions.map((x) => REGION_LABELS[x]).join(' · ')} · {s.cabin}
          </ThemedText>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            {s.title}
          </ThemedText>
        </View>
      </View>
      <ThemedText type="smallBold" style={{ color: Accent, fontSize: 16 }}>
        {s.price}
      </ThemedText>
      <Rich text={s.why} small />
      {s.tip ? <Rich text={`**Tip:** ${s.tip}`} small /> : null}
      {s.watch ? <Rich text={`**Watch for:** ${s.watch}`} small /> : null}
      <View style={[styles.foot, { borderTopColor: theme.backgroundSelected }]}>
        {r ? (
          <Link href={rewardsHref(r.id)}>
            <ThemedText type="small" style={{ color: Accent }}>
              {fullName(r)} guide →
            </ThemedText>
          </Link>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {banks.length ? `From ${banks.map((b) => `${BANK_SHORT[b.bank]} ${b.ratio}`).join(', ')}` : 'No bank transfers in'}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  foot: { borderTopWidth: 1, paddingTop: Spacing.two, gap: 2, marginTop: 'auto' },
});

import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { IdeaCard, RewardsTile, ToolTile } from '@/components/award-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportInfo } from '@/lib/airport-guide';
import { AWARD_TOOLS, FLIGHT_IDEAS } from '@/lib/award-ideas';
import { useHomeCode } from '@/lib/flight-home';
import { LEARN } from '@/lib/rewards-learn';
import { rewardsForAirline, rewardsPrograms, type RewardsProgram } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf } from '@/lib/wallet';

/**
 * Explore → Flights → Points: flying on points rather than cash. The programs of the airlines at the
 * traveller's home airport first, then the award trips where points go furthest, the tools that find the
 * seats, our calculators and how-tos, and every airline and card program. Hotel points stay on /rewards.
 */
export default function FlightPointsScreen() {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const mine = new Set(wallet ? currenciesOf(wallet).map((c) => c.id) : []);
  const home = useHomeCode();
  const airport = home ? airportInfo(home) : undefined;
  const homePrograms = [
    ...new Map(
      (airport?.airlines ?? [])
        .map((c) => rewardsForAirline(c))
        .filter((r): r is RewardsProgram => !!r)
        .map((r) => [r.id, r]),
    ).values(),
  ].slice(0, 6);

  return (
    <Screen>
      <FlightTabs active="points" intro="Fly on points instead of cash: the trips where points go furthest, the tools that find the seats, and the programs behind them. Checked December 2026." />

      {homePrograms.length ? (
        <CitySection title={`Flying from ${airport!.code}`} note={`The programs of the airlines based at ${airport!.city}'s airport.`}>
          <Grid minWidth={240} max={3}>
            {homePrograms.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}

      <CitySection title="Where points go furthest" note="Award seats come and go, so search for your dates before you move any points.">
        <Grid minWidth={320} max={3} rowGap={Spacing.three}>
          {FLIGHT_IDEAS.map((i) => (
            <IdeaCard key={i.id} idea={i} mine={mine} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Find award seats" note={`These search many programs at once for real seats on your dates${airport ? `, from ${airport.code} or anywhere` : ''}.`}>
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          {AWARD_TOOLS.map((t) => (
            <ToolTile key={t.id} name={t.name} note={t.note} url={t.url} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Tools and how-tos">
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          <Link href="/rewards/tools" asChild>
            <Pressable style={StyleSheet.flatten([styles.hub, { backgroundColor: theme.backgroundElement }])}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Points calculators →
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Is this award worth it, transfers, status, and what your points are worth.
              </ThemedText>
            </Pressable>
          </Link>
          {LEARN.map((g) => (
            <Link key={g.id} href={`/rewards/learn/${g.id}`} asChild>
              <Pressable style={StyleSheet.flatten([styles.hub, { borderColor: theme.backgroundSelected, borderWidth: 1 }])}>
                <ThemedText type="smallBold" style={{ fontSize: 16, color: Accent }}>
                  {g.title} →
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {g.blurb}
                </ThemedText>
              </Pressable>
            </Link>
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Airline programs" more={{ href: '/rewards', label: 'Hotel programs too' }}>
        <Grid minWidth={240} max={3}>
          {rewardsPrograms('airline').map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Credit card points" note="The bank points that move to airlines.">
        <Grid minWidth={240} max={3}>
          {rewardsPrograms('card').map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hub: { borderRadius: 14, padding: Spacing.three, gap: 4, height: '100%' },
});

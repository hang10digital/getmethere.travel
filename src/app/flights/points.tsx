import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { IdeaTile, RewardsTile, ToolTile } from '@/components/award-ui';
import { CitySection } from '@/components/city-ui';
import { SampleNote } from '@/components/deal-card';
import { FlightTabs } from '@/components/flight-tabs';
import { CardGrid } from '@/components/place-card';
import { PointsDealCard } from '@/components/points-deal-card';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportInfo } from '@/lib/airport-guide';
import { AWARD_TOOLS, FLIGHT_IDEAS } from '@/lib/award-ideas';
import { useHomeCode } from '@/lib/flight-home';
import { samplePointsDeals } from '@/lib/points-deals';
import { LEARN } from '@/lib/rewards-learn';
import { rewardsForAirline, rewardsPrograms, type RewardsProgram } from '@/lib/rewards';
import { PointsUpsell } from '@/components/upgrade-card';
import { usePointsAccess } from '@/lib/plan-gates';

/**
 * Explore → Flights → Points: flying on points rather than cash. Points deals lead, as cards like the
 * cash deals (samples until we have an award feed), from the traveller's home airport. Then the tools
 * that find real seats, the trips where points go furthest (compact, each opening its program's guide),
 * the programs at the home airport, how-tos, and every airline and card program. Hotel points stay on /rewards.
 */
function FlightPointsScreenBody() {
  const home = useHomeCode();
  const airport = home ? airportInfo(home) : undefined;
  const deals = samplePointsDeals(home);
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
      <FlightTabs active="points" intro="Fly on points instead of cash: award deals, the tools that find seats, and the programs behind them." />

      <SampleNote>Sample points deals, to show how this will look. Award seats come and go, so check before you move points.</SampleNote>
      <CardGrid>
        {deals.map((d) => (
          <PointsDealCard key={d.id} deal={d} sample />
        ))}
      </CardGrid>

      <CitySection title="Find award seats" note="These search many programs at once for real seats on your dates.">
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          {AWARD_TOOLS.map((t) => (
            <ToolTile key={t.id} name={t.name} note={t.note} url={t.url} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Where points go furthest">
        <Grid minWidth={300} max={3} rowGap={Spacing.three}>
          {FLIGHT_IDEAS.map((i) => (
            <IdeaTile key={i.id} idea={i} />
          ))}
        </Grid>
      </CitySection>

      {homePrograms.length ? (
        <CitySection title={`Programs at ${airport!.code}`}>
          <Grid minWidth={240} max={3}>
            {homePrograms.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}

      <CitySection title="How-tos" more={{ href: '/rewards/tools', label: 'Points calculators' }}>
        <View style={styles.links}>
          {LEARN.map((g) => (
            <Link key={g.id} href={`/rewards/learn/${g.id}`}>
              <ThemedText type="small" style={{ color: Accent }}>
                {g.title} →
              </ThemedText>
            </Link>
          ))}
        </View>
      </CitySection>

      <CitySection title="Airline programs" more={{ href: '/rewards', label: 'Hotel and card programs' }}>
        <Grid minWidth={240} max={3}>
          {rewardsPrograms('airline').map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.two },
});

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function FlightPointsScreen() {
  const access = usePointsAccess();
  if (access) return <FlightPointsScreenBody />;
  return (
    <Screen>
      <FlightTabs active="points" intro="Fly on points instead of cash: award deals, the tools that find seats, and the programs behind them." />
      {access === false ? <PointsUpsell /> : null}
    </Screen>
  );
}

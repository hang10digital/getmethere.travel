import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { AirlineTile, AirportTile } from '@/components/guide-tiles';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airlineGuideCodes, airlineInfo, hasAirlinePage, type AirlineInfo } from '@/lib/airline-guide';
import { airportInfo, guideCodes, type AirportInfo } from '@/lib/airport-guide';
import { useHomeCode } from '@/lib/flight-home';
import { loungesAt } from '@/lib/lounges';
import { usePageMeta } from '@/lib/page-meta';

const HOW_TOS: { href: '/rewards/learn/basics' | '/rewards/learn/award-seats' | '/rewards/learn/status' | '/flights/lounges'; title: string; note: string }[] = [
  { href: '/rewards/learn/basics', title: 'Points and miles, the basics', note: 'How earning and spending works, in five minutes.' },
  { href: '/rewards/learn/award-seats', title: 'Finding award seats', note: 'Where to look, and when seats open up.' },
  { href: '/rewards/learn/status', title: 'Status, and whether to chase it', note: 'What elite status brings, and what it costs.' },
  { href: '/flights/lounges', title: 'Airport lounges', note: 'Which lounges you can get into, from your cards and status.' },
];

/**
 * Explore → Flights → Guides: airports, airlines and how-tos. Starts at the traveller's home airport
 * (its page, its lounges, the airlines based there); otherwise the busiest airports and biggest airlines.
 * The full lists stay at /airports and /airlines.
 */
export default function FlightGuidesScreen() {
  usePageMeta({ title: 'Flight guides', description: 'Guides to airlines, airports, lounges and flying on points.' });
  const home = useHomeCode();
  const homeAirport = home ? airportInfo(home) : undefined;
  const airports = [homeAirport, ...guideCodes().filter((c) => c !== home).map((c) => airportInfo(c))].filter((a): a is AirportInfo => !!a).slice(0, 8);
  const based = (homeAirport?.airlines ?? []).filter(hasAirlinePage);
  const airlines = [...new Set([...based, ...airlineGuideCodes()])]
    .map((c) => airlineInfo(c))
    .filter((a): a is AirlineInfo => !!a)
    .slice(0, 8);
  const lounges = home ? loungesAt(home).length : 0;

  return (
    <Screen>
      <FlightTabs active="guides" intro="Airports, airlines and lounges, and short how-tos for flying better." />

      <CitySection
        title="Airports"
        note={homeAirport ? `${homeAirport.city} first: getting into town, airlines, lounges and cheap flights out.` : 'Getting into town, airlines based there, lounges and cheap flights out.'}
        more={{ href: '/airports', label: 'All airports' }}>
        <Grid minWidth={240} max={4}>
          {airports.map((a) => (
            <AirportTile key={a.code} a={a} />
          ))}
        </Grid>
        {lounges ? (
          <Link href={{ pathname: '/flights/lounges', params: { airport: home } }}>
            <ThemedText type="small" style={{ color: Accent }}>
              {`${lounges} ${lounges === 1 ? 'lounge' : 'lounges'} at ${home} →`}
            </ThemedText>
          </Link>
        ) : null}
      </CitySection>

      <CitySection
        title="Airlines"
        note={based.length ? `The airlines based at ${home} first: hubs, loyalty programs, lounges and fares.` : 'Hubs, loyalty programs, lounges and fares.'}
        more={{ href: '/airlines', label: 'All airlines' }}>
        <Grid minWidth={240} max={4}>
          {airlines.map((a) => (
            <AirlineTile key={a.code} a={a} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="How-tos">
        <Grid minWidth={240} max={4} rowGap={Spacing.three}>
          {HOW_TOS.map((g) => (
            <Link key={g.href} href={g.href}>
              <ThemedText>
                <ThemedText style={{ color: Accent }}>{g.title} →</ThemedText>
                {'\n'}
                <ThemedText type="small" themeColor="textSecondary">
                  {g.note}
                </ThemedText>
              </ThemedText>
            </Link>
          ))}
        </Grid>
      </CitySection>
      <View style={styles.end} />
    </Screen>
  );
}

const styles = StyleSheet.create({ end: { height: Spacing.two } });

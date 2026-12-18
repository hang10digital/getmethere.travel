import { useState } from 'react';
import { View } from 'react-native';

import { Callout } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Row, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { findAirport , formatDuration } from '@/lib/flight-times';
import { airportCity, distance, flightCo2, type Cabin } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';

const CABINS: { value: Cabin; label: string }[] = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium', label: 'Premium' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
];

/** Resources → Tools → Flight distance: miles and km between two airports, a rough flying time and CO₂ per person. */
export default function FlightDistanceTool() {
  usePageMeta({ title: 'Flight distance, time and CO₂ calculator', description: 'How far it is between two airports in miles and kilometres, roughly how long the flight takes, and the CO₂ per passenger by cabin.' });
  const [from, setFrom] = useState('LAX');
  const [to, setTo] = useState('NRT');
  const [cabin, setCabin] = useState<Cabin>('economy');
  const a = findAirport(from);
  const b = findAirport(to);
  const d = a && b ? distance(a.code, b.code) : null;
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Flight distance and CO₂"
        intro="How far, how long and how much carbon, between any two airports."
        notes={
          <Callout kind="note" title="Rough figures" text="Distance is the great-circle (shortest) path. Real routes are a little longer, and time depends on winds: eastbound across the Atlantic or Pacific is often an hour faster. CO₂ uses about 0.15 kg per passenger-km in economy, including non-CO₂ effects like contrails, more in bigger seats." />
        }>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="From" value={from} onChange={setFrom} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
          <AirportField label="To" value={to} onChange={setTo} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
        </Row>
        <Segmented options={CABINS} value={cabin} onChange={setCabin} small />
        {d && a && b ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">
              {airportCity(a.code)} → {airportCity(b.code)}
            </ThemedText>
            <Row style={{ gap: Spacing.four }}>
              <Stat big={`${d.mi.toLocaleString('en-US')} mi`} label={`${d.km.toLocaleString('en-US')} km`} />
              <Stat big={formatDuration(d.minutes)} label="Rough flying time" />
              <Stat big={`${flightCo2(d.km, cabin).toLocaleString('en-US')} kg`} label={`CO₂e per person, one way (${cabin})`} />
            </Row>
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">Pick two airports to see the distance.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}

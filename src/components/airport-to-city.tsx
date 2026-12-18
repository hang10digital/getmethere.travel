import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CITY_AIRPORTS, REGION_LABELS, type CityAirport, type CityRegion, type WayMode } from '@/lib/airport-to-city';

import { airportInfo } from '@/lib/airport-guide';

import { AirportRides } from './partner-links-ui';
import { CheckBox } from './tool-frame';
import { LineIcon, type LineIconName } from './line-icon';

const ICON: Record<WayMode, LineIconName> = { train: 'train', bus: 'bus', car: 'car', shuttle: 'bus' };
const REGIONS = Object.keys(REGION_LABELS) as CityRegion[];

/**
 * "How do I get into town?": pick an airport, see every way in with time and cost. Data: airport-to-city.ts
 * (US airports from our airport guides, the rest read from operators' pages).
 */
export function AirportToCity({ start = 'JFK' }: { start?: string }) {
  const theme = useTheme();
  const first = CITY_AIRPORTS.find((a) => a.code === start) ?? CITY_AIRPORTS[0];
  const [region, setRegion] = useState<CityRegion>(first.region);
  const [code, setCode] = useState(first.code);
  const list = CITY_AIRPORTS.filter((a) => a.region === region).sort((a, b) => a.name.localeCompare(b.name));
  const a = list.find((x) => x.code === code) ?? list[0];
  const pickRegion = (r: CityRegion) => {
    setRegion(r);
    const firstIn = CITY_AIRPORTS.filter((x) => x.region === r).sort((x, y) => x.name.localeCompare(y.name))[0];
    if (firstIn) setCode(firstIn.code);
  };
  return (
    <CheckBox title="How do I get from the airport into town?">
      <Segmented options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))} value={region} onChange={pickRegion} accessibilityLabel="Region" />
      <ChipRow>
        {list.map((x) => (
          <Chip key={x.code} label={`${x.name} (${x.code})`} selected={a.code === x.code} onPress={() => setCode(x.code)} />
        ))}
      </ChipRow>
      <View style={{ gap: 2 }}>
        <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
          {a.name} to {a.city}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Best bet: {a.best}
        </ThemedText>
      </View>
      {a.ways.map((w) => (
        <View key={w.name} style={styles.line}>
          <LineIcon name={ICON[w.mode]} color={Accent} size={18} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="smallBold">
              {w.name}
              {w.time || w.cost ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {' · '}
                  {[w.time, w.cost].filter(Boolean).join(' · ')}
                </ThemedText>
              ) : null}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {w.text}
            </ThemedText>
          </View>
        </View>
      ))}
      {a.news ? (
        <View style={styles.line}>
          <LineIcon name="info" color={theme.textSecondary} size={16} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 0 }}>
            {a.news}
          </ThemedText>
        </View>
      ) : null}
      <AirportRides city={a.city} country={airportInfo(a.code)?.country} source="guide" />
      <Link href={`/airports/${a.code}`}>
        <ThemedText type="linkPrimary">Full {a.name} airport guide</ThemedText>
      </Link>
    </CheckBox>
  );
}

/** One airport's ways into town, with their sources: the "Getting into town" section of a short airport guide. */
export function AirportWays({ a }: { a: CityAirport }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText>
        <ThemedText style={{ fontWeight: '700' }}>Best bet: </ThemedText>
        {a.best}
      </ThemedText>
      {a.ways.map((w) => (
        <View key={w.name} style={styles.line}>
          <LineIcon name={ICON[w.mode]} color={Accent} size={18} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="smallBold">
              {w.name}
              {w.time || w.cost ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {' · '}
                  {[w.time, w.cost].filter(Boolean).join(' · ')}
                </ThemedText>
              ) : null}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {w.text}
            </ThemedText>
          </View>
        </View>
      ))}
      {a.news ? (
        <View style={styles.line}>
          <LineIcon name="info" color={theme.textSecondary} size={16} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 0 }}>
            {a.news}
          </ThemedText>
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {'Read on '}
        {a.sources.map((s, i) => (
          <ThemedText key={s.url} type="small">
            {i ? ', ' : ''}
            <Link href={s.url as Href} target="_blank">
              <ThemedText type="small" style={{ color: Accent }}>
                {s.label}
              </ThemedText>
            </Link>
          </ThemedText>
        ))}
        {'. Compare every airport in the '}
        <Link href="/resources/tools/airport-to-city">
          <ThemedText type="small" style={{ color: Accent }}>
            airport to city tool
          </ThemedText>
        </Link>
        .
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});

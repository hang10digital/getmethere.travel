import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CITY_AIRPORTS, REGION_LABELS, type CityRegion, type WayMode } from '@/lib/airport-to-city';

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
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">How do I get from the airport into town?</ThemedText>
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
      <Link href={`/airports/${a.code}`}>
        <ThemedText type="linkPrimary">Full {a.name} airport guide</ThemedText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});

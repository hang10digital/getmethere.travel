import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daylightHours, toUnit, type CityClimate } from '@/lib/climate-data';
import { usePrefs } from '@/lib/prefs';

import { ThemedText } from './themed-text';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** °F for people who use miles (the US), °C for everyone else, until they switch it here. */
export function useCelsius(): [boolean, (c: boolean) => void] {
  const prefs = usePrefs();
  const [chosen, setChosen] = useState<boolean | null>(null);
  return [chosen ?? prefs.distance !== 'mi', setChosen];
}

/** "Sep–Oct", or "Sep, Nov" when the months aren't next to each other. */
export function monthsLabel(months: number[]): string {
  if (!months.length) return '';
  const sorted = [...months].sort((a, b) => a - b);
  const run = sorted.every((m, i) => i === 0 || m === sorted[i - 1] + 1);
  return run && sorted.length > 1 ? `${MONTHS[sorted[0] - 1]}–${MONTHS[sorted[sorted.length - 1] - 1]}` : sorted.map((m) => MONTHS[m - 1]).join(', ');
}

/**
 * Weather by month: a bar from the average low to the average high for each month, the best months
 * picked out, and how many days it rains. Long-term averages, with their source underneath.
 */
export function WeatherChart({ climate, cityName, trips }: { climate: CityClimate; cityName: string; trips?: number[] }) {
  const theme = useTheme();
  const [celsius, setCelsius] = useCelsius();
  const highs = climate.highF.map((f) => toUnit(f, celsius));
  const lows = climate.lowF.map((f) => toUnit(f, celsius));
  const top = Math.max(...highs);
  const bottom = Math.min(...lows);
  const range = Math.max(1, top - bottom);
  const H = 150;
  const y = (t: number) => ((top - t) / range) * H;
  const wettest = Math.max(...climate.rainDays, 1);
  const unit = celsius ? '°C' : '°F';
  const best = new Set(climate.best);

  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">{cityName} month by month</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Average daily low to high, in {unit}.
          </ThemedText>
        </View>
        <View style={[styles.toggle, { borderColor: theme.backgroundSelected }]}>
          {[false, true].map((c) => (
            <Pressable
              key={String(c)}
              onPress={() => setCelsius(c)}
              accessibilityRole="button"
              accessibilityState={{ selected: celsius === c }}
              style={[styles.toggleItem, celsius === c && { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" style={{ fontWeight: celsius === c ? '700' : '400' }}>
                {c ? '°C' : '°F'}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* The temperature bars: label above (high) and below (low) each bar. */}
      <View style={[styles.chart, { height: H + 44 }]}>
        {highs.map((hi, i) => {
          const on = best.has(i + 1);
          const color = on ? Accent : theme.textSecondary;
          return (
            <View key={i} style={styles.col} accessibilityLabel={`${MONTHS[i]}: ${lows[i]} to ${hi}${unit}`}>
              <View
                style={{
                  position: 'absolute',
                  top: y(hi),
                  left: 0,
                  right: 0,
                  alignItems: 'center',
                }}>
                <ThemedText style={[styles.temp, on && { color: Accent, fontWeight: '700' }]}>{hi}°</ThemedText>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(6, y(lows[i]) - y(hi)),
                      backgroundColor: on ? Accent : theme.backgroundSelected,
                    },
                  ]}
                />
                <ThemedText style={[styles.temp, { color }]}>{lows[i]}°</ThemedText>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.row}>
        {MONTHS.map((m, i) => (
          <ThemedText key={i} type="small" style={[styles.month, best.has(i + 1) ? { color: Accent, fontWeight: '700' } : null]}>
            {m}
          </ThemedText>
        ))}
      </View>

      {/* Rainy days, as small bars under the months. */}
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          Rainy days a month
        </ThemedText>
        <View style={[styles.row, { alignItems: 'flex-end', height: 34 }]}>
          {climate.rainDays.map((d, i) => (
            <View key={i} style={styles.col} accessibilityLabel={`${MONTHS[i]}: about ${Math.round(d)} rainy days`}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: 34,
                }}>
                <ThemedText style={styles.rainNum}>{Math.round(d)}</ThemedText>
                <View style={[styles.rain, { height: Math.max(2, (d / wettest) * 18) }]} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <MonthBars
        title="Hours of daylight"
        values={daylightHours(climate.lat)}
        label={(h) => `${Math.floor(h)}${h % 1 >= 0.5 ? '½' : ''}h`}
        color="#F2B544"
        describe={(h, m) => `${m}: about ${Math.round(h * 10) / 10} hours of daylight`}
        floor={0.5}
      />
      {trips && trips.reduce((a, b) => a + b, 0) >= 12 ? (
        <MonthBars
          title={`When travellers go (${trips.reduce((a, b) => a + b, 0)} trips)`}
          values={trips}
          label={(n) => String(n)}
          color={theme.textSecondary}
          describe={(n, m) => `${m}: ${n} trips`}
        />
      ) : null}

      <View style={styles.legend}>
        <View style={[styles.swatch, { backgroundColor: Accent }]} />
        <ThemedText type="small" themeColor="textSecondary">
          Best months: {monthsLabel(climate.best)}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        Source: {climate.source}. Long-term averages, not a forecast.
      </ThemedText>
    </View>
  );
}

/**
 * One row of small bars, one a month, with its number above each. `floor` (0 to 1) starts the scale
 * part way up so small differences still show (daylight runs 10 to 14 hours, never 0).
 */
function MonthBars({
  title,
  values,
  label,
  color,
  describe,
  floor = 0,
}: {
  title: string;
  values: number[];
  label: (v: number) => string;
  color: string;
  describe: (v: number, month: string) => string;
  floor?: number;
}) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values) * floor;
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary">
        {title}
      </ThemedText>
      <View style={[styles.row, { alignItems: 'flex-end', height: 40 }]}>
        {values.map((v, i) => (
          <View key={i} style={styles.col} accessibilityLabel={describe(v, MONTHS[i])}>
            <View style={{ alignItems: 'center', justifyContent: 'flex-end', height: 40 }}>
              <ThemedText style={styles.rainNum}>{label(v)}</ThemedText>
              <View style={[styles.rain, { backgroundColor: color, opacity: 0.85, height: Math.max(2, ((v - min) / Math.max(1, max - min)) * 22) }]} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * The year in twelve tiny bars (average highs) with the best months picked out, for the At a glance
 * box. Tapping it scrolls to the full chart.
 */
export function WeatherSpark({ climate, onPress }: { climate: CityClimate; onPress?: () => void }) {
  const theme = useTheme();
  const [celsius] = useCelsius();
  const highs = climate.highF.map((f) => toUnit(f, celsius));
  const top = Math.max(...highs);
  const bottom = Math.min(...climate.lowF.map((f) => toUnit(f, celsius)));
  const best = new Set(climate.best);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`Highs from ${Math.min(...highs)} to ${top} degrees. See weather by month`}
      style={styles.spark}>
      {highs.map((h, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 4 + ((h - bottom) / Math.max(1, top - bottom)) * 18,
            borderRadius: 2,
            backgroundColor: best.has(i + 1) ? Accent : theme.backgroundSelected,
          }}
        />
      ))}
    </Pressable>
  );
}

/** "66–77°F": the range of average highs, in the person's unit. */
export function useHighsLabel(climate: CityClimate): string {
  const [celsius] = useCelsius();
  const highs = climate.highF.map((f) => toUnit(f, celsius));
  return `Highs ${Math.min(...highs)}–${Math.max(...highs)}°${celsius ? 'C' : 'F'}`;
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.four,
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  toggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 999,
    padding: 2,
  },
  toggleItem: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  chart: { flexDirection: 'row', marginTop: Spacing.one },
  col: { flex: 1, minWidth: 0 },
  bar: { width: '55%', maxWidth: 26, borderRadius: 999, marginVertical: 3 },
  temp: { fontSize: 12, lineHeight: 15 },
  row: { flexDirection: 'row' },
  month: { flex: 1, textAlign: 'center', fontSize: 12 },
  rain: {
    width: '40%',
    maxWidth: 16,
    borderRadius: 3,
    backgroundColor: '#5B8DEF',
  },
  rainNum: { fontSize: 11, lineHeight: 14, opacity: 0.7 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  spark: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 22,
    width: 96,
  },
});

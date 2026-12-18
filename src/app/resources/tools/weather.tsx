import { useState } from 'react';
import { View } from 'react-native';

import { InfoTable, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Chip, Row, Screen } from '@/components/ui';
import { monthsLabel, useCelsius, WeatherChart } from '@/components/weather-chart';
import { Spacing } from '@/constants/theme';
import { CLIMATE, CLIMATE_KEYS, climateName, toUnit } from '@/lib/climate-data';
import { usePageMeta } from '@/lib/page-meta';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Resources → Tools → Weather by month: official long-term averages (highs, lows, rainy days) for the cities we
 * have normals for, with the best months picked out. More cities are added in batches in the weekly slot.
 */
export default function WeatherTool() {
  usePageMeta({ title: 'Weather by month: when to go', description: 'Average highs, lows and rainy days month by month, from official climate normals, with the best months to go.' });
  const [key, setKey] = useState(CLIMATE_KEYS[0]);
  const [celsius] = useCelsius();
  const c = CLIMATE[key];
  const name = climateName(key);
  const u = celsius ? '°C' : '°F';
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Weather by month"
        intro="Average highs, lows and rainy days, from official climate records."
        notes={
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Long-term averages (1991–2020), not forecasts. We add more cities every week.
            </ThemedText>
            <PointList icon="link" items={['[Where to go by month](/resources/where-to-go)', '[Sunrise and sunset](/resources/tools/sunrise)', '[Public holidays](/resources/tools/holidays)']} />
          </>
        }>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {CLIMATE_KEYS.map((k) => (
            <Chip key={k} label={climateName(k)} selected={k === key} onPress={() => setKey(k)} />
          ))}
        </Row>
        <ThemedText>
          <ThemedText type="smallBold">Best months for {name}: </ThemedText>
          {monthsLabel(c.best)}
        </ThemedText>
        <WeatherChart climate={c} cityName={name} />
        <View>
          <InfoTable
            head={['Month', `High ${u}`, `Low ${u}`, 'Rainy days']}
            rows={MONTHS.map((m, i) => [c.best.includes(i + 1) ? `${m} ★` : m, String(toUnit(c.highF[i], celsius)), String(toUnit(c.lowF[i], celsius)), String(Math.round(c.rainDays[i]))])}
            note={`${c.source}. ★ = our pick of the best months.`}
          />
        </View>
      </ToolPage>
    </Screen>
  );
}

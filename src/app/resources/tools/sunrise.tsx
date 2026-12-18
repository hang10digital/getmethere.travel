import { useState } from 'react';
import { View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { findAirport } from '@/lib/flight-times';
import { sunTimes, timeIn } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(new Date(Date.parse(`${s}T12:00:00Z`) + n * 86_400_000));
const hm = (mins: number) => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;

/** Resources → Tools → Sunrise and sunset: for any city with an airport, on any date, plus the week after. */
export default function SunriseTool() {
  usePageMeta({ title: 'Sunrise and sunset times by city', description: 'Sunrise, sunset and hours of daylight for any city on any date: plan sunrise hikes, golden hour photos and long summer evenings.' });
  const [place, setPlace] = useState('HNL');
  const [date, setDate] = useState(() => iso(new Date()));
  const a = findAirport(place);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const sun = a && ok ? sunTimes(a.code, date) : null;
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage title="Sunrise and sunset" intro="For sunrise hikes, golden hour photos and long summer evenings.">
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="Place" value={place} onChange={setPlace} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
          <View style={{ width: 180 }}>
            <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={(t) => setDate(t.slice(0, 10))} />
          </View>
        </Row>
        {a && sun ? (
          <View style={{ gap: Spacing.three }}>
            <Row style={{ gap: Spacing.four }}>
              <Stat big={timeIn(a.tz, new Date(sun.sunrise))} label={`Sunrise in ${a.city}`} />
              <Stat big={timeIn(a.tz, new Date(sun.sunset))} label="Sunset" />
              <Stat big={hm(sun.dayMinutes)} label="Daylight" />
              <Stat big={timeIn(a.tz, new Date(sun.sunset - 60 * 60000))} label="Golden hour starts (about)" />
            </Row>
            <InfoTable
              head={['Date', 'Sunrise', 'Sunset', 'Daylight']}
              rows={[1, 2, 3, 4, 5, 6].map((n) => {
                const d = addDays(date, n);
                const s = sunTimes(a.code, d);
                return [new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), s ? timeIn(a.tz, new Date(s.sunrise)) : '–', s ? timeIn(a.tz, new Date(s.sunset)) : '–', s ? hm(s.dayMinutes) : '–'];
              })}
              note="Local time at the airport’s location. Within a minute or two; hills and buildings change what you see."
            />
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">{a && ok ? 'The sun doesn’t rise or set there that day (polar day or night).' : 'Pick a place and a date.'}</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}

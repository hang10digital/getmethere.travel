import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Callout, InfoTable, PointList } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Chip, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportByCode } from '@/lib/flight-times';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';
import { convertTime, dayShiftLabel, placeAirport, todayIn } from '@/lib/time-tools';

const START = ['JFK', 'LHR', 'NRT', 'SYD'];
const TIMES = ['08:00', '12:00', '17:00', '20:00'];

/**
 * Resources → Tools → Time zone converter: a time on a date in one place, shown in up to 8 others (daylight saving
 * worked out for that date). The world clock is for now; this is for a call, a booking or a live stream later.
 */
export default function TimeZonesTool() {
  usePageMeta({ title: 'Time zone converter', description: 'Convert a time on any date from one city to others, with daylight saving and the date line worked out. Plan calls, check-ins and live events across time zones.' });
  const hour12 = usePrefs().timeFormat !== '24h';
  const [from, setFrom] = useState('LAX');
  const [day, setDay] = useState(() => todayIn('America/Los_Angeles'));
  const [time, setTime] = useState('09:00');
  const [codes, setCodes] = useState(START);
  const [adding, setAdding] = useState('');
  const base = placeAirport(from);
  const others = codes.map((c) => airportByCode(c)).filter((a): a is NonNullable<typeof a> => !!a && a.code !== base?.code);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(day) && /^\d{1,2}:\d{2}$/.test(time);
  const rows = base && ok ? convertTime(base, day, time.padStart(5, '0'), others, hour12) : null;
  const self = base && ok ? convertTime(base, day, time.padStart(5, '0'), [base], hour12)?.[0] : null;
  const add = (v: string) => {
    setAdding(v);
    const a = /^[A-Za-z]{3}$/.test(v.trim()) ? airportByCode(v.trim()) : null;
    if (a && !codes.includes(a.code)) {
      setCodes([...codes, a.code].slice(-8));
      setAdding('');
    }
  };
  return (
    <Screen>
      <ResourcesTabs active="tools" />
      <ToolPage
        title="Time zone converter"
        intro="A time in one place, in all the others. Daylight saving is worked out for the date you pick."
        notes={
          <>
            <Callout kind="note" title="Why the date matters" text="Clocks change on different dates around the world, and many places never change. The gap between two cities can be an hour different in March or November than the rest of the year." />
            <PointList icon="link" items={['[World clock](/resources/tools/world-clock)', '[Landing time](/resources/tools/landing-time)', '[Jet lag planner](/resources/tools/jet-lag)']} />
          </>
        }>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="When it’s… in" value={from} onChange={setFrom} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
          <View style={{ width: 160 }}>
            <Field label="Date" value={day} onChangeText={setDay} placeholder="2026-12-20" maxLength={10} />
          </View>
          <View style={{ width: 120 }}>
            <Field label="Time (24-hour)" value={time} onChangeText={setTime} placeholder="09:00" maxLength={5} />
          </View>
        </Row>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {TIMES.map((t) => (
            <Chip key={t} label={t} selected={time.padStart(5, '0') === t} onPress={() => setTime(t)} />
          ))}
        </Row>
        {rows && base ? (
          <InfoTable
            head={['Place', 'Time there', 'Difference']}
            rows={[
              [`**${base.city}**`, self ? `${self.time} · ${self.day}` : time, 'Starting place'],
              ...rows.map((r) => [`**${r.airport.city}**`, `${r.time} · ${r.day}${r.dayShift ? ` (${dayShiftLabel(r.dayShift)})` : ''}`, r.diff]),
            ]}
          />
        ) : (
          <ThemedText themeColor="textSecondary">Pick a place, a date (YYYY-MM-DD) and a time.</ThemedText>
        )}
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {others.map((a) => (
            <Pressable key={a.code} onPress={() => setCodes(codes.filter((c) => c !== a.code))} accessibilityRole="button" accessibilityLabel={`Remove ${a.city}`}>
              <ThemedText type="small" style={{ color: Accent }}>
                ✕ {a.city}
              </ThemedText>
            </Pressable>
          ))}
        </Row>
        <AirportField label="Add a place" value={adding} onChange={add} placeholder="City or airport, e.g. Rome" style={{ flexGrow: 0, flexBasis: 'auto', maxWidth: 420 }} />
      </ToolPage>
    </Screen>
  );
}

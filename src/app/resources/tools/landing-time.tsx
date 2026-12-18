import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDuration } from '@/lib/duration';
import { airportCity } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';
import { useTheme } from '@/hooks/use-theme';
import { dayShiftLabel, landingTime, placeAirport, todayIn } from '@/lib/time-tools';

const num = (s: string) => Math.max(0, Math.round(Number(s.replace(/[^\d]/g, '')) || 0));

/**
 * Resources → Tools → Landing time: departure airport, local take-off time and flight length (or our rough estimate
 * from the distance) → the local time and date you land, and how far the clocks move. For pick-ups and hotel check-in.
 */
export default function LandingTimeTool() {
  usePageMeta({ title: 'What time will I land? Arrival time calculator', description: 'Put in where you leave from, when you take off and how long the flight is, and see the local time and date you land, across time zones and the date line.' });
  const hour12 = usePrefs().timeFormat !== '24h';
  const theme = useTheme();
  const box = { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16, textAlign: 'center' as const, color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background };
  const [from, setFrom] = useState('LAX');
  const [to, setTo] = useState('NRT');
  const a = placeAirport(from);
  const b = placeAirport(to);
  const [day, setDay] = useState(() => todayIn('America/Los_Angeles'));
  const [time, setTime] = useState('11:30');
  const [hrs, setHrs] = useState('');
  const [mins, setMins] = useState('');
  const typed = num(hrs) * 60 + num(mins);
  const okDay = /^\d{4}-\d{2}-\d{2}$/.test(day);
  const okTime = /^\d{1,2}:\d{2}$/.test(time);
  const land = a && b && okDay && okTime ? landingTime(a, b, day, time.padStart(5, '0'), typed || null, hour12) : null;
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Landing time"
        intro="What time and day you land, in local time, wherever you fly."
        notes={
          <>
            <Callout kind="tip" title="Use the time on your booking" text="Airlines print take-off and landing in each airport’s local time. Put in the scheduled flight length from your booking for the exact answer; leave it empty for our rough estimate from the distance." />
            <PointList icon="link" items={['[Jet lag planner](/resources/tools/jet-lag)', '[Layover checker](/resources/tools/layover)', '[Time zone converter](/resources/tools/time-zones)', '[Flight distance and CO₂](/resources/tools/flight-distance)']} />
          </>
        }>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="From" value={from} onChange={setFrom} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
          <AirportField label="To" value={to} onChange={setTo} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
        </Row>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="Take-off date" width={150} value={day} onChangeText={setDay} placeholder="2026-12-20" maxLength={10} />
          <Field label="Take-off time" width={120} value={time} onChangeText={setTime} placeholder="11:30" maxLength={5} />
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">
              Flight length <ThemedText type="small" themeColor="textSecondary">(optional)</ThemedText>
            </ThemedText>
            <Row style={{ gap: Spacing.two, alignItems: 'center' }}>
              <TextInput value={hrs} onChangeText={setHrs} placeholder="11" keyboardType="number-pad" maxLength={2} accessibilityLabel="Flight length, hours" placeholderTextColor={theme.textSecondary} style={[box, { width: 64 }]} />
              <ThemedText themeColor="textSecondary">h</ThemedText>
              <TextInput value={mins} onChangeText={setMins} placeholder="30" keyboardType="number-pad" maxLength={2} accessibilityLabel="Flight length, minutes" placeholderTextColor={theme.textSecondary} style={[box, { width: 64 }]} />
              <ThemedText themeColor="textSecondary">m</ThemedText>
            </Row>
          </View>
        </Row>
        <ThemedText type="small" themeColor="textSecondary">
          Take-off time is local to where you leave from, as 24-hour (18:45). Add the flight length from your booking for an exact answer; leave it empty for our estimate.
        </ThemedText>
        {land && a && b ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">
              {airportCity(a.code)} → {airportCity(b.code)}
            </ThemedText>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={land.landTime} label={`${land.landDay}${land.dayShift ? ` (${dayShiftLabel(land.dayShift)})` : ''}, ${airportCity(b.code)} time`} />
              <Stat big={formatDuration(land.minutes)} label={land.estimated ? 'Rough flying time (our estimate)' : 'Flight length'} />
              <Stat big={land.clock === 'Same time' ? 'No change' : land.clock.replace(/ (ahead|behind)$/, '')} label={land.clock === 'Same time' ? 'Clocks stay the same' : `Clocks go ${land.clock.endsWith('ahead') ? 'forward' : 'back'}`} />
            </Row>
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">Pick two airports and a take-off date and time.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}

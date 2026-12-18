import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportByCode, findAirport } from '@/lib/flight-times';
import { dayIn, hoursLabel, timeIn, tzOffset } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';

const START = ['LAX', 'JFK', 'LHR', 'CDG', 'NRT', 'SYD'];
const HOURS = [7, 9, 12, 15, 18, 21];

/**
 * Resources → Tools → World clock: the time now in up to 8 places, how far each is ahead or behind the first,
 * and a small planner of what time it is everywhere at a few times of day in the first place.
 */
export default function WorldClockTool() {
  usePageMeta({ title: 'World clock and time zone planner', description: 'The time now in cities around the world, how many hours ahead or behind they are, and a planner for calls across time zones.' });
  const [codes, setCodes] = useState(START);
  const [adding, setAdding] = useState('');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  const places = codes.map((c) => airportByCode(c)).filter((a): a is NonNullable<typeof a> => !!a);
  const base = places[0];
  const add = (v: string) => {
    setAdding(v);
    const a = /^[A-Za-z]{3}$/.test(v.trim()) ? airportByCode(v.trim()) : null;
    if (a && !codes.includes(a.code)) {
      setCodes([...codes, a.code].slice(-8));
      setAdding('');
    }
  };
  const baseDay = base ? new Date(now) : null;
  const atHour = (h: number) => {
    if (!base || !baseDay) return now;
    const off = tzOffset(base.tz, now);
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: base.tz }).format(now);
    return new Date(Date.parse(`${ymd}T${String(h).padStart(2, '0')}:00:00Z`) - off * 60000);
  };
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage wide title="World clock" intro="The time now around the world, and the best times to call home.">
        <InfoTable
          head={['Place', 'Now', 'Difference']}
          rows={places.map((a, i) => [`**${a.city}**`, `${timeIn(a.tz, now)} · ${dayIn(a.tz, now)}`, i === 0 ? 'First place' : hoursLabel(tzOffset(a.tz, now) - tzOffset(places[0].tz, now))])}
        />
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {places.map((a) => (
            <Pressable key={a.code} onPress={() => setCodes(codes.filter((c) => c !== a.code))} accessibilityRole="button" accessibilityLabel={`Remove ${a.city}`}>
              <ThemedText type="small" style={{ color: Accent }}>
                ✕ {a.city}
              </ThemedText>
            </Pressable>
          ))}
          {places.length > 1 ? (
            <Pressable onPress={() => setCodes([...codes.slice(1), codes[0]])} accessibilityRole="button">
              <ThemedText type="small" style={{ color: Accent }}>
                ↻ Change the first place
              </ThemedText>
            </Pressable>
          ) : null}
        </Row>
        <AirportField label="Add a place" value={adding} onChange={add} placeholder="City or airport, e.g. Rome" style={{ flexGrow: 0, flexBasis: "auto", maxWidth: 420 }} />
        {findAirport(adding) && adding.length > 2 ? <ThemedText type="small" themeColor="textSecondary">Pick it from the list to add it.</ThemedText> : null}
        {base && places.length > 1 ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">When it’s… in {base.city}</ThemedText>
            <InfoTable head={[base.city, ...places.slice(1).map((a) => a.city)]} rows={HOURS.map((h) => { const at = atHour(h); return [timeIn(base.tz, at), ...places.slice(1).map((a) => `${timeIn(a.tz, at)}${dayIn(a.tz, at) !== dayIn(base.tz, at) ? ` (${dayIn(a.tz, at).split(',')[0]})` : ''}`)]; })} />
          </View>
        ) : null}
      </ToolPage>
    </Screen>
  );
}

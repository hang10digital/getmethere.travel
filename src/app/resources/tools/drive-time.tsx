import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Button, Chip, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { directionsUrl } from '@/lib/directions';
import { formatDuration } from '@/lib/duration';
import { geocode, metresBetween } from '@/lib/geocode';
import { KM_TO_MI } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';
import { roadTable } from '@/lib/roads';

const PAIRS: [string, string][] = [
  ['San Diego', 'Los Angeles'],
  ['Las Vegas', 'Grand Canyon Village'],
  ['Lisbon', 'Porto'],
  ['Rome', 'Florence'],
];

type Result = { status: 'idle' | 'loading' | 'ok' | 'nofind' | 'noroad'; seconds?: number; metres?: number; straight?: number; from?: string; to?: string };

/**
 * Resources → Tools → Drive time: road time and distance between two places, from OpenStreetMap roads through
 * our cached /api/route (never Google). Place names go through the free Open-Meteo geocoder (src/lib/geocode.ts).
 * Times are without traffic or stops; a button opens live directions in Apple or Google Maps.
 */
export default function DriveTimeTool() {
  usePageMeta({ title: 'Drive time and distance calculator', description: 'How long it takes to drive between two cities or towns, and how far it is by road, from OpenStreetMap. For road trips and getting between stops.' });
  const km = usePrefs().distance === 'km';
  const [from, setFrom] = useState('San Diego');
  const [to, setTo] = useState('Los Angeles');
  const [res, setRes] = useState<Result>({ status: 'loading' });
  /** Looks both places up and asks for the road; state is only set once answers are back. */
  const compute = async (a: string, b: string) => {
    const [p, q] = await Promise.all([geocode(a), geocode(b)]);
    if (!p || !q) return setRes({ status: 'nofind', from: !p ? a : undefined, to: !q ? b : undefined });
    const straight = metresBetween(p, q);
    const t = await roadTable([p, q]);
    const seconds = t?.seconds[0]?.[1];
    const metres = t?.metres[0]?.[1];
    if (seconds == null || metres == null) return setRes({ status: 'noroad', straight, from: a, to: b });
    setRes({ status: 'ok', seconds, metres, straight, from: a, to: b });
  };
  const run = (a = from, b = to) => {
    if (!a.trim() || !b.trim()) return;
    setRes({ status: 'loading' });
    void compute(a, b);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async: state is only set after the lookups answer
    void compute(from, to);
    // first load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const dist = (m: number) => (km ? `${Math.round(m / 1000).toLocaleString('en-US')} km` : `${Math.round((m / 1000) * KM_TO_MI).toLocaleString('en-US')} mi`);
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Drive time"
        intro="How long the drive is between two places, and how far by road."
        notes={
          <>
            <Callout kind="note" title="Without traffic or stops" text="Times are for the fastest road route at normal speeds, from OpenStreetMap. Rush hour, border crossings, ferries and stops add to it, so check live directions on the day." />
            <PointList icon="link" items={['[Driving abroad and international driving permits](/how-to/driving-abroad)', '[Rental car companies compared](/how-to/rental-car-companies)', '[Trip cost estimator](/resources/tools/trip-cost)']} />
          </>
        }>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, minWidth: 220 }}>
            <Field label="From" value={from} onChangeText={setFrom} placeholder="City or town" maxLength={80} />
          </View>
          <View style={{ flex: 1, minWidth: 220 }}>
            <Field label="To" value={to} onChangeText={setTo} placeholder="City or town" maxLength={80} />
          </View>
          <Button label={res.status === 'loading' ? 'Working it out…' : 'Get drive time'} onPress={() => run()} disabled={res.status === 'loading'} />
        </Row>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {PAIRS.map(([a, b]) => (
            <Chip
              key={a + b}
              label={`${a} → ${b}`}
              selected={from === a && to === b}
              onPress={() => {
                setFrom(a);
                setTo(b);
                run(a, b);
              }}
            />
          ))}
        </Row>
        {res.status === 'ok' && res.seconds != null && res.metres != null ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">
              {res.from} → {res.to}
            </ThemedText>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={formatDuration(Math.round(res.seconds / 60))} label="Driving, without traffic or stops" />
              <Stat big={dist(res.metres)} label="By road" />
              {res.straight ? <Stat big={dist(res.straight)} label="As the crow flies" /> : null}
            </Row>
            <Pressable onPress={() => void Linking.openURL(directionsUrl(res.to!, res.from))} accessibilityRole="link">
              <ThemedText type="small" style={{ color: Accent }}>
                Live directions with traffic →
              </ThemedText>
            </Pressable>
          </View>
        ) : res.status === 'nofind' ? (
          <ThemedText themeColor="textSecondary">We couldn’t find {res.from ?? res.to}. Try a nearby city or town name.</ThemedText>
        ) : res.status === 'noroad' ? (
          <ThemedText themeColor="textSecondary">No road route between those two (an island or a sea in the way?), or roads didn’t load just now.{res.straight ? ` They’re ${dist(res.straight)} apart as the crow flies.` : ''}</ThemedText>
        ) : res.status === 'loading' ? (
          <ThemedText themeColor="textSecondary">Working it out…</ThemedText>
        ) : null}
      </ToolPage>
    </Screen>
  );
}

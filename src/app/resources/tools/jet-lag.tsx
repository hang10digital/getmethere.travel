import { useState } from 'react';
import { View } from 'react-native';

import { Callout, Steps } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { findAirport } from '@/lib/flight-times';
import { hoursLabel, tzOffset } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Resources → Tools → Jet lag planner: the time difference between home and where you're going, how many days
 * the body clock usually needs (about a day per hour going east, a bit less going west), and a simple plan.
 */
export default function JetLagTool() {
  usePageMeta({ title: 'Jet lag planner', description: 'Work out how many hours you’re crossing, how long jet lag usually lasts, and a simple sleep and light plan to get over it faster.' });
  const [from, setFrom] = useState('SFO');
  const [to, setTo] = useState('LHR');
  const a = findAirport(from);
  const b = findAirport(to);
  const diff = a && b ? tzOffset(b.tz) - tzOffset(a.tz) : null;
  const hours = diff !== null ? Math.abs(diff) / 60 : 0;
  // Going "east" means the clock jumps forward; more than 12 hours ahead is quicker to treat as going west.
  const east = diff !== null && ((diff > 0 && diff <= 720) || diff < -720);
  const shift = hours > 12 ? 24 - hours : hours;
  const days = Math.max(0, Math.round(east ? shift : shift / 1.5));
  const steps = east
    ? [
        { title: '3 days before', text: 'Go to bed and get up an hour earlier each day.' },
        { title: 'On the plane', text: 'Set your watch to arrival time. Sleep if it’s night there; stay awake if it’s day.' },
        { title: 'First mornings there', text: 'Get bright light in the morning and avoid it late in the day. Morning light pulls your clock earlier.' },
        { title: 'Small help', text: 'Short naps only (under 30 minutes), caffeine before noon. Ask a doctor about melatonin.' },
      ]
    : [
        { title: '3 days before', text: 'Go to bed and get up an hour later each day.' },
        { title: 'On the plane', text: 'Set your watch to arrival time and stay awake if it’s still day there.' },
        { title: 'First evenings there', text: 'Get light in the late afternoon and evening; keep busy until a normal bedtime.' },
        { title: 'Small help', text: 'Going west is easier: most people adjust in a few days.' },
      ];
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Jet lag planner"
        intro="How long it should last, and a plan to beat it."
        notes={<Callout kind="note" title="Everyone’s different" text="These are typical figures. Age, sleep before the trip and how long you’re staying all matter. Under 3 hours’ difference, many people don’t bother adjusting for a short trip." />}>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="Home" value={from} onChange={setFrom} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
          <AirportField label="Going to" value={to} onChange={setTo} placeholder="City or airport" style={{ flex: 1, minWidth: 220 }} />
        </Row>
        {diff !== null && a && b ? (
          <View style={{ gap: Spacing.three }}>
            <Row style={{ gap: Spacing.four }}>
              <Stat big={hoursLabel(diff)} label={`${b.city} vs ${a.city}`} />
              <Stat big={diff === 0 ? 'None' : east ? 'East' : 'West'} label="Direction for your body clock" />
              <Stat big={days ? `~${days} day${days === 1 ? '' : 's'}` : 'Little or none'} label="To feel normal" />
            </Row>
            {diff !== 0 ? <Steps items={steps} /> : <ThemedText>No time change: no jet lag, just travel tiredness.</ThemedText>}
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">Pick two places to see your plan.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}

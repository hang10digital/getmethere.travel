import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportByCode } from '@/lib/flight-times';
import { type AirportDelay, useAirportDelays } from '@/lib/live-tools';
import { usePageMeta } from '@/lib/page-meta';
import { usePrefs } from '@/lib/prefs';

const FAA = 'https://nasstatus.faa.gov/';

/** Worst first: stops and closures, then ground delay programs, then general delays. */
const ORDER: Record<string, number> = { 'Ground stop': 0, Closed: 1, 'Ground delay': 2, Delays: 3 };

/** "Just now", "4 min ago", "2 hr ago". */
function agoText(iso: string, now: number): string {
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)} hr ago`;
}

/** Resources → Tools → Airport delays: live FAA ground stops, ground delay programs and closures at US airports. */
export default function AirportDelaysTool() {
  usePageMeta({ title: 'US airport delays right now', description: 'Live FAA ground stops, ground delays and closures at US airports, refreshed every few minutes.' });
  const hour12 = usePrefs().timeFormat !== '24h';
  const live = useAirportDelays();
  // Ticks so "4 min ago" stays true while the page is open (the list itself reloads every 5 minutes).
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const clock = (iso: string) => {
    const d = new Date(iso);
    const sameDay = new Date(now).toDateString() === d.toDateString();
    return d.toLocaleString('en-US', { ...(sameDay ? {} : { weekday: 'short' }), hour: 'numeric', minute: '2-digit', hour12 });
  };
  const detail = (d: AirportDelay) =>
    [d.since && `Closed since ${clock(d.since)} (${agoText(d.since, now)})`, d.until && `reopens ${clock(d.until)}`, d.detail].filter(Boolean).join(', ') || '–';
  const list = [...(live.data ?? [])].sort((x, y) => (ORDER[x.kind] ?? 9) - (ORDER[y.kind] ?? 9));
  const rows = list.map((d) => {
    const a = airportByCode(d.airport);
    return [a ? `[${a.city} (${d.airport})](/airports/${d.airport})` : `**${d.airport}**`, d.kind.replace(/ Programs?$/, ''), d.reason || '–', detail(d)];
  });
  const stamp = live.updated ?? live.fetched;
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="US airport delays now"
        intro="Ground stops, delay programs and closures the FAA has in place right now."
        notes={
          <ThemedText type="small" themeColor="textSecondary" style={{ maxWidth: 860 }}>
            From the FAA’s National Airspace System status, which it updates every few minutes; this page checks again every 5 minutes while it’s open. The FAA gives a start time only for closures, so delays show how fresh the whole list is rather than when each began. It shows airport-wide programs (weather, busy airspace, runway work), not single flights: check your airline for your own flight.
          </ThemedText>
        }>
        {live.status === 'loading' ? <ThemedText themeColor="textSecondary">Checking the FAA…</ThemedText> : null}
        {live.status === 'error' ? (
          <Pressable onPress={() => Linking.openURL(FAA)} accessibilityRole="link">
            <ThemedText>
              The FAA feed didn’t answer just now. <ThemedText style={{ color: Accent }}>See it on nasstatus.faa.gov →</ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
        {live.status === 'ok' && stamp ? (
          <ThemedText type="small" themeColor="textSecondary">
            <ThemedText type="smallBold">{live.updated ? 'FAA updated' : 'Checked'} {agoText(stamp, now)}</ThemedText> · {clock(stamp)} your time
            {rows.length ? ` · ${rows.length} ${rows.length === 1 ? 'program' : 'programs'} in place` : ''}
          </ThemedText>
        ) : null}
        {live.status === 'ok' && !rows.length ? <ThemedText>✅ No FAA delay programs at US airports right now.</ThemedText> : null}
        {rows.length ? (
          <View style={{ gap: Spacing.two }}>
            <InfoTable head={['Airport', 'What', 'Why', 'Details']} rows={rows} flex={[1.3, 0.9, 1.7, 2.6]} />
          </View>
        ) : null}
      </ToolPage>
    </Screen>
  );
}

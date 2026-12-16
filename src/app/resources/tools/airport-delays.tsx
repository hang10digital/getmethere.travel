import { Linking, Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportByCode } from '@/lib/flight-times';
import { useAirportDelays } from '@/lib/live-tools';
import { usePageMeta } from '@/lib/page-meta';

const FAA = 'https://nasstatus.faa.gov/';

/** Resources → Tools → Airport delays: live FAA ground stops, ground delay programs and closures at US airports. */
export default function AirportDelaysTool() {
  usePageMeta({ title: 'US airport delays right now', description: 'Live FAA ground stops, ground delays and closures at US airports, refreshed every few minutes.' });
  const live = useAirportDelays();
  const rows = (live.data ?? []).map((d) => {
    const a = airportByCode(d.airport);
    return [a ? `[${a.city} (${d.airport})](/airports/${d.airport})` : `**${d.airport}**`, d.kind.replace(/ Programs?$/, ''), d.reason || '–', d.detail || '–'];
  });
  return (
    <Screen>
      <ResourcesTabs active="tools" />
      <ToolPage
        title="US airport delays now"
        intro="Ground stops, delay programs and closures the FAA has in place right now."
        notes={
          <ThemedText type="small" themeColor="textSecondary">
            From the FAA’s National Airspace System status, refreshed every few minutes. It shows airport-wide programs (weather, volume, runway work), not single flights: check your airline for your own flight.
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
        {live.status === 'ok' && !rows.length ? <ThemedText>✅ No FAA delay programs at US airports right now.</ThemedText> : null}
        {rows.length ? (
          <View style={{ gap: Spacing.two }}>
            <InfoTable head={['Airport', 'What', 'Why', 'Details']} rows={rows} />
          </View>
        ) : null}
      </ToolPage>
    </Screen>
  );
}

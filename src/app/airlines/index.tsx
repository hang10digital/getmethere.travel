import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AirlineTile } from '@/components/guide-tiles';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airlineGuideCodes, airlineInfo } from '@/lib/airline-guide';
import { norm } from '@/lib/geo';
import { ALLIANCE_NAMES, type Alliance } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

const GROUPS: { value: Alliance | 'none'; label: string }[] = [
  { value: 'star', label: ALLIANCE_NAMES.star },
  { value: 'oneworld', label: ALLIANCE_NAMES.oneworld },
  { value: 'skyteam', label: ALLIANCE_NAMES.skyteam },
  { value: 'none', label: 'No alliance' },
];

/** All airlines in the guide, searchable by name, code, country or hub. */
export default function AirlinesScreen() {
  usePageMeta({ title: 'Airline guides', description: 'Airline guides: hubs, cabins, bags, lounges, loyalty programs and how to fly them on points.' });
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Alliance | 'none' | null>(null);
  const all = useMemo(() => airlineGuideCodes().map((c) => airlineInfo(c)!), []);
  const q = norm(query);
  let shown = all.filter(
    (a) =>
      (!group || (a.alliance ?? 'none') === group) &&
      (!q || a.code.toLowerCase() === q || [a.name, a.country ?? '', a.loyalty ?? '', ...a.hubs].some((s) => norm(s).includes(q))),
  );
  // A code that isn't in the guide still has a page when we know the airline.
  const typed = /^[a-z0-9]{2}$/.test(q) ? airlineInfo(q) : null;
  if (typed && !shown.some((a) => a.code === typed.code)) shown = [typed, ...shown];

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Airlines</ThemedText>
        <ThemedText themeColor="textSecondary">The airlines travellers fly most: their hubs, loyalty programs, lounges and cheap fares.</ThemedText>
        <Link href="/rewards">
          <ThemedText type="small" style={{ color: Accent }}>
            How airline rewards programs work →
          </ThemedText>
        </Link>
      </View>
      <SearchBox value={query} onChange={setQuery} placeholder="Airline, code, country or hub, e.g. Qantas, UA, LHR" />
      <FilterRow>
        <Pill label="All" selected={!group} onPress={() => setGroup(null)} />
        {GROUPS.map((g) => (
          <Pill key={g.value} label={g.label} selected={group === g.value} onPress={() => setGroup(group === g.value ? null : g.value)} />
        ))}
      </FilterRow>
      {shown.length ? (
        <Grid minWidth={240} max={4}>
          {shown.map((a) => (
            <AirlineTile key={a.code} a={a} />
          ))}
        </Grid>
      ) : (
        <ThemedText themeColor="textSecondary">No airlines match. Try a two-letter code.</ThemedText>
      )}
    </Screen>
  );
}

import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineGuideCodes, airlineHref, airlineInfo, allianceLabel, type AirlineInfo } from '@/lib/airline-guide';
import { airlineLogoUrl } from '@/lib/airlines';
import { norm } from '@/lib/geo';
import { ALLIANCE_NAMES, type Alliance } from '@/lib/wallet';

const GROUPS: { value: Alliance | 'none'; label: string }[] = [
  { value: 'star', label: ALLIANCE_NAMES.star },
  { value: 'oneworld', label: ALLIANCE_NAMES.oneworld },
  { value: 'skyteam', label: ALLIANCE_NAMES.skyteam },
  { value: 'none', label: 'No alliance' },
];

/** All airlines in the guide, searchable by name, code, country or hub. */
export default function AirlinesScreen() {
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

function AirlineTile({ a }: { a: AirlineInfo }) {
  const theme = useTheme();
  return (
    <Link href={airlineHref(a.code)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.logoBox}>
          <Image source={{ uri: airlineLogoUrl(a.code) }} style={styles.logo} contentFit="contain" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
            {a.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[a.country, a.inGuide ? allianceLabel(a.alliance) : ''].filter(Boolean).join(' · ')}
          </ThemedText>
          {a.hubs.length ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {a.hubs.slice(0, 4).join(' · ')}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
  logoBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 32, height: 32 },
});

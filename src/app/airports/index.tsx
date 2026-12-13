import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineLabel, airportHref, airportInfo, guideCodes, type AirportInfo } from '@/lib/airport-guide';
import { norm } from '@/lib/geo';
import { loungesAt } from '@/lib/lounges';

const CONTINENTS = ['North America', 'Europe', 'Asia', 'Oceania', 'South America', 'Africa'] as const;

/** All airports: the guide's busiest ~110, searchable by code, city, name, country or airline. */
export default function AirportsScreen() {
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<string | null>(null);
  const all = useMemo(() => guideCodes().map((c) => airportInfo(c)).filter((a): a is AirportInfo => !!a), []);

  const q = norm(query);
  let shown = all.filter(
    (a) =>
      (!continent || a.continent === continent) &&
      (!q ||
        a.code.toLowerCase() === q ||
        [a.city, a.name, a.country ?? '', a.region ?? '', ...a.airlines.map(airlineLabel)].some((s) => norm(s).includes(q))),
  );
  // A code that isn't in the guide still has a page.
  const typed = /^[a-z]{3}$/.test(q) ? airportInfo(q) : null;
  if (typed && !shown.some((a) => a.code === typed.code)) shown = [typed, ...shown];

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Airports</ThemedText>
        <ThemedText themeColor="textSecondary">
          The world&apos;s busiest airports: getting into town, airlines based there, lounges and cheap flights out.
        </ThemedText>
      </View>
      <SearchBox value={query} onChange={setQuery} placeholder="Code, city or airline, e.g. SAN, Tokyo, Delta" />
      <FilterRow>
        <Pill label="All" selected={!continent} onPress={() => setContinent(null)} />
        {CONTINENTS.map((c) => (
          <Pill key={c} label={c} selected={continent === c} onPress={() => setContinent(continent === c ? null : c)} />
        ))}
      </FilterRow>
      {shown.length ? (
        <Grid minWidth={240} max={4}>
          {shown.map((a) => (
            <AirportTile key={a.code} a={a} />
          ))}
        </Grid>
      ) : (
        <ThemedText themeColor="textSecondary">No airports match. Try a three-letter code.</ThemedText>
      )}
    </Screen>
  );
}

function AirportTile({ a }: { a: AirportInfo }) {
  const theme = useTheme();
  const lounges = loungesAt(a.code).length;
  return (
    <Link href={airportHref(a.code)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.head}>
          <ThemedText style={[styles.code, { color: Accent }]}>{a.code}</ThemedText>
          <ThemedText type="smallBold" style={{ fontSize: 16, flexShrink: 1 }} numberOfLines={1}>
            {a.city}
          </ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {a.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[a.country, lounges ? `${lounges} ${lounges === 1 ? 'lounge' : 'lounges'}` : ''].filter(Boolean).join(' · ')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, gap: 2, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  code: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: 1 },
});

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AirportField } from '@/components/airport-field';
import { BackLink } from '@/components/hero-top';
import { CityCard } from '@/components/place-card';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { findCities } from '@/lib/api';
import type { CitySummary } from '@/lib/explore-index';
import { originCode } from '@/lib/fares';
import { findAirport } from '@/lib/flight-times';
import { distance } from '@/lib/geo-tools';
import { usePageMeta } from '@/lib/page-meta';
import { selectCurrentUser, useStore } from '@/lib/store';

const LIMITS = [
  { label: 'Up to 2 hours', minutes: 120 },
  { label: 'Up to 3 hours', minutes: 180 },
  { label: 'Up to 4 hours', minutes: 240 },
];

const hm = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;

/**
 * Resources → Where to go → Long weekends: our cities within a short flight of your home airport (from your
 * profile, or one you pick), nearest first, with the rough flying time from great-circle distance.
 */
export default function LongWeekends() {
  usePageMeta({ title: 'Long weekend ideas from your airport', description: 'Cities a short flight from your home airport, nearest first, for a long weekend away.' });
  const user = useStore(selectCurrentUser);
  const [from, setFrom] = useState(originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? 'LAX');
  const [limit, setLimit] = useState(180);
  const [all, setAll] = useState<CitySummary[] | null>(null);
  useEffect(() => {
    findCities({ minThings: 3 }, 0, 400)
      .then((r) => setAll(r.cities))
      .catch(() => setAll([]));
  }, []);
  const home = findAirport(from);
  const near = useMemo(() => {
    if (!all || !home) return [];
    return all
      .filter((c) => c.country)
      .map((c) => {
        const a = findAirport(c.name);
        const d = a ? distance(home.code, a.code) : null;
        return d && a ? { city: c, minutes: d.minutes, code: a.code, km: d.km } : null;
      })
      .filter((x): x is NonNullable<typeof x> => !!x && x.km > 300 && x.minutes <= limit)
      .sort((a, b) => a.minutes - b.minutes);
  }, [all, home, limit]);
  return (
    <Screen>
      <ResourcesTabs active="where" />
      <View style={{ gap: Spacing.four }}>
        <BackLink parent={{ label: 'Where to go', href: '/resources/where-to-go' }} title="Long weekends" />
        <View style={{ gap: Spacing.one, maxWidth: 820 }}>
          <ThemedText style={{ fontSize: 34, lineHeight: 40, fontWeight: '800' }}>Long weekends from your airport</ThemedText>
          <ThemedText themeColor="textSecondary">Cities a short flight away (not a drive), nearest first. Flying times are rough, worked out from the distance.</ThemedText>
        </View>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <AirportField label="Flying from" value={from} onChange={setFrom} placeholder="City or airport" style={{ flexGrow: 0, flexBasis: 'auto', width: 320 }} />
          {/* Level with the input box (under the field's label), not with the airport name below it. */}
          <Row style={{ gap: Spacing.two, flexWrap: 'wrap', marginTop: 24, minHeight: 38, alignItems: 'center' }}>
            {LIMITS.map((l) => (
              <Chip key={l.minutes} label={l.label} selected={limit === l.minutes} onPress={() => setLimit(l.minutes)} />
            ))}
          </Row>
        </Row>
        {!all ? (
          <ActivityIndicator />
        ) : !home ? (
          <ThemedText themeColor="textSecondary">Pick an airport to see what’s near.</ThemedText>
        ) : near.length === 0 ? (
          <ThemedText themeColor="textSecondary">Nothing that close yet. Try a longer flight.</ThemedText>
        ) : (
          <Grid minWidth={260} max={3}>
            {near.map((n) => (
              <CityCard key={n.city.key} city={n.city} note={`About ${hm(n.minutes)} from ${home.code} to ${n.code}`} />
            ))}
          </Grid>
        )}
      </View>
    </Screen>
  );
}

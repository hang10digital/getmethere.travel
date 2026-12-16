import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { CityCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Grid } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { findCities } from '@/lib/api';
import type { CitySummary } from '@/lib/explore-index';
import type { WherePick } from '@/lib/where-to-go';

/** Our cities for a list of picks, in the list's order, each card with the reason it's on the list. */
export function WhereCards({ picks }: { picks: WherePick[] }) {
  const [cities, setCities] = useState<CitySummary[] | null>(null);
  const keys = picks.map((p) => p.key).join('|');
  useEffect(() => {
    let live = true;
    findCities({ keys: keys.split('|') }, 0, 40)
      .then((r) => live && setCities(r.cities))
      .catch(() => live && setCities([]));
    return () => {
      live = false;
    };
  }, [keys]);
  if (!cities) return <ActivityIndicator />;
  const byKey = new Map(cities.map((c) => [c.key, c]));
  const missing = picks.filter((p) => !byKey.has(p.key));
  return (
    <View style={{ gap: Spacing.four }}>
      {cities.length ? (
        <Grid minWidth={260} max={3}>
          {picks.map((p) => {
            const c = byKey.get(p.key);
            return c ? <CityCard key={p.key} city={c} note={p.why} noteLines={3} /> : null;
          })}
        </Grid>
      ) : null}
      {missing.length ? (
        <View style={{ gap: Spacing.two }}>
          {missing.map((p) => (
            <ThemedText key={p.key}>
              <ThemedText style={{ fontWeight: '700', textTransform: 'capitalize' }}>{p.key}</ThemedText>
              {` · ${p.why}`}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

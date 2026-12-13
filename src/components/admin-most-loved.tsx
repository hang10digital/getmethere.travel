import { useState } from 'react';
import { View } from 'react-native';

import { BarList } from './admin-ui';
import { ThemedText } from './themed-text';
import { Card, Chip, ErrorText } from './ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadPopular, type PopularKind, type PopularThing } from '@/lib/api';

const KINDS: { value: PopularKind; label: string }[] = [
  { value: 'place', label: 'Places' },
  { value: 'city', label: 'Cities' },
  { value: 'area', label: 'Neighbourhoods' },
  { value: 'list', label: 'Lists' },
  { value: 'day', label: 'Days' },
  { value: 'trip', label: 'Trips' },
  { value: 'lounge', label: 'Lounges' },
];

/** What a row's score is made of: "12 saved · 8 trips · ▲ 5 ▼ 1 · 2 copies", leaving out what's zero. */
const parts = (r: PopularThing) =>
  [
    r.hearts ? `${r.hearts} saved` : '',
    r.trips ? `${r.trips} ${r.trips === 1 ? 'trip' : 'trips'}` : '',
    r.ups || r.downs ? `▲ ${r.ups} ▼ ${r.downs}` : '',
    r.copies ? `${r.copies} ${r.copies === 1 ? 'copy' : 'copies'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * Admin: the site's popularity signal. Hearts, trips, votes and copies rolled into one score per thing
 * (popular_things() in hearts-everywhere.sql), top 10 of the kind picked.
 */
export function MostLoved() {
  const [kind, setKind] = useState<PopularKind>('place');
  const [rows, setRows] = useState<PopularThing[] | null>(null);
  const { error } = useLoad(() => loadPopular(kind, 10).then(setRows), kind);
  return (
    <Card>
      <ThemedText type="smallBold">Most loved</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {"Score = 3 per heart (or list save) + 4 per trip it's in + 4 per copy + 2 per 👍 − 2 per 👎."}
      </ThemedText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {KINDS.map((k) => (
          <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
        ))}
      </View>
      <ErrorText message={error} />
      {rows && !rows.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing loved yet.
        </ThemedText>
      ) : null}
      {rows?.length ? <BarList rows={rows.map((r, n) => ({ label: `${n + 1}. ${r.name}`, note: parts(r), value: r.score }))} /> : null}
    </Card>
  );
}

import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SearchBox } from '@/components/explore-ui';
import { BrandTile } from '@/components/hotel-brand-tile';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { norm } from '@/lib/geo';
import { hotelBrands } from '@/lib/hotel-brands';
import { usePageMeta } from '@/lib/page-meta';

/** All hotel groups in the guide, searchable by group, brand or program ("Ritz-Carlton" finds Marriott). */
export default function HotelBrandsScreen() {
  usePageMeta({ title: 'Hotel brands', description: 'Hotel groups and their brands, loyalty programs, what points are worth and where to find their hotels.' });
  const [query, setQuery] = useState('');
  const q = norm(query);
  const shown = hotelBrands()
    .filter((b) => !q || [b.name, b.loyalty ?? '', ...b.brands].some((s) => norm(s).includes(q)))
    // The big points programs first, as most travellers look for those.
    .sort((x, y) => Number(!!y.program) - Number(!!x.program));
  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Hotel brands</ThemedText>
        <ThemedText themeColor="textSecondary">The big hotel groups: their brands, loyalty programs and the hotels travellers stayed at.</ThemedText>
        <Link href="/rewards">
          <ThemedText type="small" style={{ color: Accent }}>
            How hotel rewards programs work →
          </ThemedText>
        </Link>
      </View>
      <SearchBox value={query} onChange={setQuery} placeholder="Group, brand or program, e.g. Ritz-Carlton, Bonvoy" />
      {shown.length ? (
        <Grid minWidth={240} max={4}>
          {shown.map((b) => (
            <BrandTile key={b.id} b={b} />
          ))}
        </Grid>
      ) : (
        <ThemedText themeColor="textSecondary">No hotel brands match.</ThemedText>
      )}
    </Screen>
  );
}

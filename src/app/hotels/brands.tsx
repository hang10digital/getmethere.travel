import { useState } from 'react';
import { View } from 'react-native';

import { HotelTabs } from '@/components/hotel-tabs';
import { SearchBox, SearchDrop } from '@/components/explore-ui';
import { BrandTile } from '@/components/hotel-brand-tile';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { norm } from '@/lib/geo';
import { hotelBrands } from '@/lib/hotel-brands';
import { usePageMeta } from '@/lib/page-meta';

/** Explore → Hotels → Brands: all hotel groups in the guide, searchable by group, brand or program ("Ritz-Carlton" finds Marriott). */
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
      <HotelTabs active="brands" intro="The big hotel groups: their brands, loyalty programs and the hotels travellers stayed at." />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
          {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Group, brand or program, e.g. Ritz-Carlton, Bonvoy" onSubmit={close} />}
        </SearchDrop>
        <ThemedText type="small" themeColor="textSecondary">
          {shown.length} {shown.length === 1 ? 'group' : 'groups'}
        </ThemedText>
      </View>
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

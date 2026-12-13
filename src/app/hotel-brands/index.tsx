import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandLogo } from '@/components/brand-ui';
import { SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { norm } from '@/lib/geo';
import { groupLogo, hotelBrandHref, hotelBrands, type HotelBrand } from '@/lib/hotel-brands';
import { selectMyWallet, useStore } from '@/lib/store';
import { statusIn } from '@/lib/wallet';

/** All hotel groups in the guide, searchable by group, brand or program ("Ritz-Carlton" finds Marriott). */
export default function HotelBrandsScreen() {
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

function BrandTile({ b }: { b: HotelBrand }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const mine = b.programInfo && wallet ? statusIn(wallet, b.programInfo.id) : undefined;
  return (
    <Link href={hotelBrandHref(b.id)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <BrandLogo {...groupLogo(b)} name={b.name} width={88} height={56} />
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }} numberOfLines={1}>
          {b.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {b.loyalty ?? 'No points program'}
          {mine ? <ThemedText type="small" style={{ color: Accent }}>{` · ${mine === 'member' ? 'Member' : mine}`}</ThemedText> : null}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {b.brands.slice(0, 4).join(' · ')}
        </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
});

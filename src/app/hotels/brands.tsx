import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandLogo } from '@/components/brand-ui';
import { CitySection } from '@/components/city-ui';
import { HotelTabs } from '@/components/hotel-tabs';
import { BrandTile } from '@/components/hotel-brand-tile';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { KIND_TIERS } from '@/lib/hotel-group-guide';
import { hotelBrands, subBrandHref, subBrandLogo, subBrandsOf, type SubBrand } from '@/lib/hotel-brands';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Hotels → Brands: the hotel groups (points programs first), then every brand inside them by kind
 * (Luxury, Lifestyle, Upscale…), each opening its own brand page.
 */
export default function HotelBrandsScreen() {
  usePageMeta({ title: 'Hotel brands', description: 'Hotel groups and their brands, loyalty programs, what points are worth and where to find their hotels.' });
  // The big points programs first, as most travellers look for those.
  const groups = [...hotelBrands()].sort((x, y) => Number(!!y.program) - Number(!!x.program));
  const brands = groups.flatMap((g) => subBrandsOf(g));
  const kinds = KIND_TIERS.map((k) => ({ ...k, list: brands.filter((b) => b.kind === k.kind).sort((a, b) => a.name.localeCompare(b.name)) })).filter(
    (k) => k.list.length,
  );
  return (
    <Screen>
      <HotelTabs active="brands" intro="" />
      <CitySection title="Hotel groups" note={`${groups.length} groups, with their brands and loyalty programs.`}>
        <Grid minWidth={240} max={4}>
          {groups.map((b) => (
            <BrandTile key={b.id} b={b} />
          ))}
        </Grid>
      </CitySection>
      <CitySection title="Every brand" note={`${brands.length} brands inside those groups, from luxury to longer stays.`}>
        <View style={{ gap: Spacing.four }}>
          {kinds.map((k) => (
            <View key={k.kind} style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.kind}>
                {k.name} · {k.list.length}
              </ThemedText>
              <Grid minWidth={210} max={5} gap={Spacing.two} rowGap={Spacing.two}>
                {k.list.map((b) => (
                  <BrandRow key={`${b.group.id}-${b.slug}`} b={b} />
                ))}
              </Grid>
            </View>
          ))}
        </View>
      </CitySection>
    </Screen>
  );
}

/** One brand: its logo, name and the group it belongs to. Opens the brand's page. */
function BrandRow({ b }: { b: SubBrand }) {
  const theme = useTheme();
  return (
    <Link href={subBrandHref(b)} asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.brand, { borderColor: theme.backgroundSelected }])}>
        <BrandLogo {...subBrandLogo(b)} name={b.name} width={56} height={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {b.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 13 }}>
            {b.group.name}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  kind: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.two },
});

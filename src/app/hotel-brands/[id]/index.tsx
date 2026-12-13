import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandHotels, BrandLoyalty } from '@/components/brand-hotels';
import { BrandLogo, brandStyles } from '@/components/brand-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { brandLogo, groupLogo, hotelBrandById, hotelBrandOf, searchWords, subBrandHref, subBrandLogo, subBrandsOf, type HotelBrand } from '@/lib/hotel-brands';

/**
 * A hotel group's page (Marriott, Hilton, Hyatt…), kept light: what it is, its brands, its loyalty
 * program with the reader's status, its hotels our travellers stayed at (and our picks) by city, each
 * with See prices, and the trips that stayed with it. Bundled data and our own trips only.
 */
export default function HotelBrandScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const b = hotelBrandById(id);
  if (!b) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a page for that hotel brand.</ThemedText>
        <Link href="/hotel-brands">
          <ThemedText style={{ color: Accent }}>See all hotel brands →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <BrandPage key={b.id} b={b} />;
}

function BrandPage({ b }: { b: HotelBrand }) {
  const theme = useTheme();
  const subs = subBrandsOf(b);
  const isOurs = (name: string) => hotelBrandOf(name)?.id === b.id;

  return (
    <Screen>
      <Link href="/hotel-brands">
        <ThemedText type="small" themeColor="textSecondary">
          ← All hotel brands
        </ThemedText>
      </Link>

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <BrandLogo {...groupLogo(b)} name={b.name} width={132} height={84} />
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="title" style={brandStyles.name}>
            {b.name}
          </ThemedText>
          {b.loyalty ? <ThemedText themeColor="textSecondary">{b.loyalty}</ThemedText> : null}
        </View>
      </View>

      <ThemedText style={brandStyles.summary}>{b.summary}</ThemedText>

      {b.brands.length > 1 ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Its brands
          </ThemedText>
          <View style={styles.brands}>
            {b.brands.map((n) => {
              const sub = subs.find((x) => x.name === n);
              const tile = (
                <>
                  <BrandLogo {...(sub ? subBrandLogo(sub) : brandLogo(b, n))} name={n} width={120} height={64} />
                  <ThemedText type="small" themeColor={sub ? 'text' : 'textSecondary'} numberOfLines={1} style={{ textAlign: 'center' }}>
                    {n}
                  </ThemedText>
                </>
              );
              return sub ? (
                <Link key={n} href={subBrandHref(sub)} asChild>
                  <Pressable accessibilityLabel={`About ${n}`} style={StyleSheet.flatten(styles.brand)}>
                    {tile}
                  </Pressable>
                </Link>
              ) : (
                <View key={n} style={styles.brand}>
                  {tile}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <BrandLoyalty b={b} />

      <BrandHotels name={b.name} words={searchWords(b)} isOurs={isOurs} />

      <ThemedText type="small" themeColor="textSecondary">
        A light guide to {b.name}, last reviewed December 2026. Hotels are matched by name, so a few may be missed or belong elsewhere.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brands: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  brand: { width: 120, gap: 6 },
});

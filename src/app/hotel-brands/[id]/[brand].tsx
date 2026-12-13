import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandHotels, BrandLoyalty } from '@/components/brand-hotels';
import { BrandLogo, brandStyles, LinkPill, PillRow } from '@/components/brand-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  groupLogo,
  hotelBrandById,
  hotelBrandHref,
  subBrandBySlug,
  subBrandHref,
  subBrandLogo,
  subBrandOf,
  subBrandsOf,
  subBrandWords,
  type SubBrand,
} from '@/lib/hotel-brands';

/**
 * One brand inside a hotel group (W Hotels in Marriott, Hampton in Hilton…): what kind of hotel it
 * is, which group and points program it belongs to, its hotels our travellers stayed at (and our
 * picks) by city with See prices, and the trips that stayed there. Bundled data and our own trips only.
 */
export default function HotelSubBrandScreen() {
  const { id, brand } = useLocalSearchParams<{ id: string; brand: string }>();
  const group = hotelBrandById(id);
  const b = subBrandBySlug(group, brand);
  if (!b) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a page for that hotel brand.</ThemedText>
        <Link href={group ? hotelBrandHref(group.id) : '/hotel-brands'}>
          <ThemedText style={{ color: Accent }}>{group ? `See ${group.name} →` : 'See all hotel brands →'}</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <SubBrandPage key={`${b.group.id}/${b.slug}`} b={b} />;
}

function SubBrandPage({ b }: { b: SubBrand }) {
  const theme = useTheme();
  const g = b.group;
  const isOurs = (name: string) => {
    const s = subBrandOf(name);
    return s?.name === b.name && s.group.id === g.id;
  };
  const siblings = subBrandsOf(g).filter((s) => s.name !== b.name);
  const sameKind = siblings.filter((s) => s.kind === b.kind);
  const others = [...sameKind, ...siblings.filter((s) => s.kind !== b.kind)];

  return (
    <Screen>
      <Link href={hotelBrandHref(g.id)} asChild>
        <Pressable style={StyleSheet.flatten(styles.back)}>
          <ThemedText type="small" themeColor="textSecondary">
            ← {g.name}
          </ThemedText>
        </Pressable>
      </Link>

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <BrandLogo {...subBrandLogo(b)} name={b.name} width={132} height={84} />
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="title" style={brandStyles.name}>
            {b.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            {b.kind} · part of {g.name}
          </ThemedText>
        </View>
      </View>

      <ThemedText style={brandStyles.summary}>{b.summary}</ThemedText>

      <Link href={hotelBrandHref(g.id)} asChild>
        <Pressable style={StyleSheet.flatten([styles.group, { borderColor: theme.backgroundSelected }])}>
          <BrandLogo {...groupLogo(g)} name={g.name} width={64} height={40} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <ThemedText type="smallBold">{g.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {g.brands.length} brands{g.loyalty ? ` · ${g.loyalty}` : ''}
            </ThemedText>
          </View>
          <ThemedText type="small" style={{ color: Accent }}>
            See all →
          </ThemedText>
        </Pressable>
      </Link>

      <BrandLoyalty b={g} brand={b.name} />

      <BrandHotels name={b.name} words={subBrandWords(b)} isOurs={isOurs} />

      {others.length ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            More from {g.name}
          </ThemedText>
          <PillRow>
            {others.map((s) => (
              <LinkPill key={s.slug} href={subBrandHref(s)} label={s.name} />
            ))}
          </PillRow>
        </View>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        A light guide to {b.name}, last reviewed December 2026. Hotels are matched by name, so a few may be missed or belong elsewhere.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  group: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.two, paddingRight: Spacing.three, maxWidth: 520 },
});

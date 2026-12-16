import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BrandLogo, brandStyles } from '@/components/brand-ui';
import { PhotoCredit } from '@/components/photo-credit';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { heroCredit, heroLink, heroUrl, type GroupHero } from '@/lib/hotel-group-guide';

/**
 * A hotel group's or brand's photo hero: one of its hotels, with the logo, the name and a line over it,
 * and the photo's credit. `line` is shown on wide screens, `phoneLine` (or nothing) on phones.
 */
export function HotelPhotoHero({ hero, logo, name, line, phoneLine }: { hero: GroupHero; logo: { uri?: string; color?: string }; name: string; line?: string; phoneLine?: string }) {
  const { width } = useWindowDimensions();
  const phone = width < 700;
  const sub = phone ? phoneLine : line;
  return (
    <View style={[styles.hero, { height: phone ? 240 : 340 }]}>
      <Image source={{ uri: heroUrl(hero) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel={hero.caption} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.7)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.heroText} pointerEvents="box-none">
        <BrandLogo {...logo} name={name} width={phone ? 88 : 112} height={phone ? 56 : 70} />
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="title" style={[brandStyles.name, styles.white, phone && { fontSize: 28, lineHeight: 34 }]} numberOfLines={1}>
            {name}
          </ThemedText>
          {sub ? (
            <ThemedText style={styles.white} numberOfLines={1}>
              {sub}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <PhotoCredit credit={heroCredit(hero)} link={heroLink(hero)} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#2B2F36' },
  heroText: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.four, paddingBottom: Spacing.four + 10 },
  white: { color: '#FFFFFF' },
});

import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { groupLogo, hotelBrandHref, type HotelBrand } from '@/lib/hotel-brands';
import { rewardsById, rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { statusIn } from '@/lib/wallet';

import { BrandLogo } from './brand-ui';
import { ThemedText } from './themed-text';

/** A hotel group's tile: logo, name, its program (and your status in it), and a few of its brands. */
export function BrandTile({ b }: { b: HotelBrand }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const mine = b.programInfo && wallet ? statusIn(wallet, b.programInfo.id) : undefined;
  const program = rewardsById(b.program);
  return (
    <View style={StyleSheet.flatten([styles.box, { borderColor: theme.backgroundSelected }])}>
      <Link href={hotelBrandHref(b.id)} asChild>
        <Pressable style={styles.tile}>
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
      {program ? (
        <Link href={rewardsHref(program.id)} asChild>
          <Pressable style={styles.program}>
            <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
              {program.name} →
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 14, height: '100%', overflow: 'hidden' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, flexGrow: 1 },
  program: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two + 2 },
});

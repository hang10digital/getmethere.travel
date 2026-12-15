import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, allianceLabel, type AirlineInfo } from '@/lib/airline-guide';
import { airlineLogoUrl } from '@/lib/airlines';
import { airportHref, type AirportInfo } from '@/lib/airport-guide';
import { passengersShort } from '@/lib/airport-rank';
import { loungesAt } from '@/lib/lounges';

/** Airport and airline tiles for the guide lists (/airports, /airlines, Flights → Guides). */

export function AirportTile({ a }: { a: AirportInfo }) {
  const theme = useTheme();
  const lounges = loungesAt(a.code).length;
  return (
    <Link href={airportHref(a.code)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.head}>
          <ThemedText style={[styles.code, { color: Accent }]}>{a.code}</ThemedText>
          <ThemedText type="smallBold" style={{ fontSize: 16, flexShrink: 1 }} numberOfLines={1}>
            {a.city}
          </ThemedText>
          {a.fullGuide ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>Full guide</ThemedText>
            </View>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {a.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[a.country, a.passengers ? `${passengersShort(a.passengers)} a year` : '', lounges ? `${lounges} ${lounges === 1 ? 'lounge' : 'lounges'}` : '']
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

export function AirlineTile({ a }: { a: AirlineInfo }) {
  const theme = useTheme();
  return (
    <Link href={airlineHref(a.code)} asChild>
      <Pressable style={StyleSheet.flatten([styles.airlineTile, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.logoBox}>
          <Image source={{ uri: airlineLogoUrl(a.code) }} style={styles.logo} contentFit="contain" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
            {a.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[a.country, a.inGuide ? allianceLabel(a.alliance) : ''].filter(Boolean).join(' · ')}
          </ThemedText>
          {a.hubs.length ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {a.hubs.slice(0, 4).join(' · ')}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, gap: 2, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  code: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: 1 },
  badge: { marginLeft: 'auto', alignSelf: 'center', backgroundColor: AccentTint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: Accent, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  airlineTile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
  logoBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 32, height: 32 },
});

import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, allianceLabel, type AirlineInfo } from '@/lib/airline-guide';
import { airlineWideLogoUrl } from '@/lib/airlines';
import type { AirportInfo } from '@/lib/airport-guide';
import { airportHref } from '@/lib/page-links';
import { passengersShort } from '@/lib/airport-rank';
import { loungesAt } from '@/lib/lounges';
import { rewardsForAirline, rewardsHref } from '@/lib/rewards';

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
          {[a.country, a.passengers ? `${passengersShort(a.passengers)}/yr` : '', lounges ? `${lounges} ${lounges === 1 ? 'lounge' : 'lounges'}` : '']
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

export function AirlineTile({ a }: { a: AirlineInfo }) {
  const theme = useTheme();
  const program = rewardsForAirline(a.code);
  return (
    <View style={StyleSheet.flatten([styles.airlineBox, { borderColor: theme.backgroundSelected }])}>
      <Link href={airlineHref(a.code)} asChild>
        <Pressable style={styles.airlineTile}>
          <View style={styles.logoBox}>
            <Image source={{ uri: airlineWideLogoUrl(a.code) }} alt={`${a.name} logo`} style={styles.logo} contentFit="contain" contentPosition="left" />
          </View>
          <View style={{ gap: 2 }}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
              {a.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[a.country, a.listed ? allianceLabel(a.alliance) : ''].filter(Boolean).join(' · ')}
            </ThemedText>
            {a.hubs.length ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {a.hubs.slice(0, 4).join(' · ')}
              </ThemedText>
            ) : null}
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
  tile: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, gap: 2, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  code: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: 1 },
  badge: { marginLeft: 'auto', alignSelf: 'center', backgroundColor: AccentTint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: Accent, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  airlineBox: { borderWidth: 1, borderRadius: 14, height: '100%', overflow: 'hidden' },
  airlineTile: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two + 4, flexGrow: 1 },
  program: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two + 2, paddingTop: 0 },
  logoBox: { height: 40, alignSelf: 'flex-start', borderRadius: 10, backgroundColor: '#fff', paddingHorizontal: 8, paddingVertical: 4, justifyContent: 'center' },
  logo: { width: 120, height: 32 },
});

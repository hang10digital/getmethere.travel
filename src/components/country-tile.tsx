import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Image } from '@/components/image';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { flag } from '@/lib/countries';
import { attributesFor, budgetSigns, flightLabel } from '@/lib/country-attributes';
import { countryCover } from '@/lib/country-cover';
import { factsFor, monthsLabel } from '@/lib/country-facts';
import { countryGuideKey, countryHref, type CountryEntry } from '@/lib/country-pages';
import { guideFor } from '@/lib/guides';

/**
 * A country as a tile: its own cover photo when it has one (never a city's), else its flag; the best time
 * to go, and how many cities and trips travellers have there. A Guide badge when we've written one.
 */
export function CountryTile({ country: c, flight, home, note }: { country: CountryEntry; /** Rough flying hours from home. */ flight?: number; home?: string; /** ✨ why the AI picked it. */ note?: string }) {
  const theme = useTheme();
  const cover = countryCover(c.code);
  const attrs = attributesFor(c.code);
  const best = factsFor(c.code)?.best ?? attrs?.best ?? [];
  const guide = !!guideFor(countryGuideKey(c.code), c.name);
  const line = [c.cities.length ? `${c.cities.length} ${c.cities.length === 1 ? 'city' : 'cities'}` : '', c.trips ? `${c.trips} ${c.trips === 1 ? 'trip' : 'trips'}` : '', flight != null && home ? flightLabel(flight) : ''].filter(Boolean).join(' · ');
  return (
    <Link href={countryHref(c.code)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { backgroundColor: theme.backgroundElement }])}>
        <View style={styles.photo}>
          {cover ? <Image source={{ uri: cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <ThemedText style={styles.flag}>{flag(c.code)}</ThemedText>}
          {guide ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>Guide</ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.text}>
          <ThemedText style={{ fontWeight: '700' }} numberOfLines={1}>
            {cover ? `${flag(c.code)} ` : ''}
            {c.name}
          </ThemedText>
          {best.length || attrs ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[best.length ? `Best ${monthsLabel(best)}` : '', attrs ? budgetSigns(attrs.budget) : ''].filter(Boolean).join(' · ')}
            </ThemedText>
          ) : null}
          {note ? (
            <ThemedText type="small" style={{ color: Accent }} numberOfLines={2}>
              {note}
            </ThemedText>
          ) : null}
          {line ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {line}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: 14, overflow: 'hidden' },
  photo: { height: 120, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  flag: { fontSize: 56, lineHeight: 66 },
  text: { padding: Spacing.three, gap: 2 },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});

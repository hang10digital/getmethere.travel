import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardStats } from '@/components/card-stats';
import { useThingStats } from '@/components/heart-button';
import { Photo } from '@/components/place-card';
import { AddToTripButton } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { flag } from '@/lib/countries';
import { attributesFor, budgetSigns, flightLabel } from '@/lib/country-attributes';
import { countryCover } from '@/lib/country-cover';
import { factsFor, monthsLabel } from '@/lib/country-facts';
import { countryGuideKey, countryHref, type CountryEntry } from '@/lib/country-pages';
import { guideFor } from '@/lib/guides';

/**
 * A country as a big photo card, like a city card (Mark, 2026-12-16): its own landmark photo with the
 * continent and name over it, a Guide badge when we've written one, + to save it to a trip, then the icon row (votes, saves,
 * trips, cities with guides) and a quiet line with the best months, budget and flight time from home.
 */
export function CountryTile({ country: c, flight, home, note }: { country: CountryEntry; /** Rough flying hours from home. */ flight?: number; home?: string; /** ✨ why the AI picked it. */ note?: string }) {
  const cover = countryCover(c.code);
  const attrs = attributesFor(c.code);
  const best = factsFor(c.code)?.best ?? attrs?.best ?? [];
  const guide = !!guideFor(countryGuideKey(c.code), c.name);
  const stats = useThingStats('country', c.code);
  const thing = { kind: 'country' as const, key: c.code, name: c.name, location: c.continent, photoUrl: cover?.url };
  const line = [best.length ? `Best ${monthsLabel(best)}` : '', attrs ? budgetSigns(attrs.budget) : '', flight != null && home ? flightLabel(flight) : ''].filter(Boolean).join(' · ');
  return (
    <Link href={countryHref(c.code)} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={`country:${c.code}`} url={cover?.url} icon={flag(c.code)} height={220} alt={c.name} />
          {guide ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>Guide</ThemedText>
            </View>
          ) : null}
          <View style={styles.overlay}>
            <ThemedText style={styles.kicker} numberOfLines={1}>
              {c.continent}
            </ThemedText>
            <ThemedText style={styles.title} numberOfLines={1}>
              {flag(c.code)} {c.name}
            </ThemedText>
          </View>
          <AddToTripButton thing={thing} />
        </View>
        <CardStats
          save={thing}
          stats={{ ups: stats?.ups, downs: stats?.downs, hearts: stats?.hearts, trips: Math.max(c.trips, stats?.trips ?? 0) }}
          cities={c.cities.length}
        />
        {note ? (
          <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
            {note}
          </ThemedText>
        ) : null}
        {line ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {line}
          </ThemedText>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  title: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
  badge: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});

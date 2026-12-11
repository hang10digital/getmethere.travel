import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { airportByCode, loungeDetails, ratingSummary, type Lounge } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import type { LoungeReview } from '@/lib/types';

import { Photo } from './place-card';
import { ThemedText } from './themed-text';

/** A photo of the lounge if Wikipedia has one, otherwise its airport. */
export function useLoungePhoto(lounge: Lounge) {
  const airport = airportByCode(lounge.airport);
  const own = usePlacePhoto(`${lounge.name} ${airport?.city ?? ''}`);
  const fallback = usePlacePhoto(airport?.name ?? '');
  return own ?? fallback;
}

/** A lounge as a photo card: name over the photo, airport and terminal, rating and a short note. */
export function LoungeCard({ lounge, reviews, note, width }: { lounge: Lounge; reviews: LoungeReview[]; note?: string; width?: number }) {
  const photo = useLoungePhoto(lounge);
  const rating = ratingSummary(reviews);
  return (
    <Link href={`/lounges/${lounge.id}`} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, width ? { width } : null])}>
        <View>
          <Photo id={lounge.id} url={photo?.url} icon="🛋️" height={190} />
          {note ? (
            <View style={styles.badge}>
              <ThemedText type="small" style={styles.badgeText}>
                {note}
              </ThemedText>
            </View>
          ) : null}
          <View style={styles.overlay}>
            <ThemedText style={styles.kicker}>
              {lounge.airport} · {lounge.terminal}
            </ThemedText>
            <ThemedText style={styles.title} numberOfLines={2}>
              {lounge.name}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[rating ? `★ ${rating.average.toFixed(1)} (${rating.count})` : null, loungeDetails(lounge).kindLabel].filter(Boolean).join(' · ')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A titled, sideways-scrolling row of lounge cards. Hidden when empty. */
export function LoungeShelf({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode[] }) {
  if (!children.length) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          {title}
        </ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  row: { gap: Spacing.three, paddingBottom: Spacing.one },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 12, fontWeight: '600', opacity: 0.92 },
  title: { color: '#ffffff', fontSize: 19, lineHeight: 24, fontWeight: '800' },
  badge: { position: 'absolute', top: Spacing.three, left: Spacing.three, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3 },
  badgeText: { color: '#111', fontSize: 12, fontWeight: '700' },
});

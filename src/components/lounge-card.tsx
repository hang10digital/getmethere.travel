import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportByCode, loungeDetails, ratingSummary, type Lounge } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import type { LoungeReview } from '@/lib/types';

import { HeartButton, useThingStats } from './heart-button';
import { Photo } from './place-card';
import { ThemedText } from './themed-text';

/** The lounge's photo: one an admin set, else Wikipedia's, else its airport's. */
export function useLoungePhoto(lounge: Lounge) {
  const airport = airportByCode(lounge.airport);
  const own = usePlacePhoto(`${lounge.name} ${airport?.city ?? ''}`);
  const fallback = usePlacePhoto(airport?.name ?? '');
  return lounge.photo ?? own ?? fallback;
}

/** A lounge as a photo card: name over the photo, airport and terminal, rating and a short note. */
export function LoungeCard({ lounge, reviews, note, width }: { lounge: Lounge; reviews: LoungeReview[]; note?: string; width?: number }) {
  const photo = useLoungePhoto(lounge);
  const rating = ratingSummary(reviews);
  const stats = useThingStats('lounge', lounge.id);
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
          <HeartButton thing={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: photo?.url }} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[
            rating ? `★ ${rating.average.toFixed(1)} (${rating.count})` : null,
            stats?.hearts ? `♥ ${stats.hearts}` : null,
            stats?.trips ? `In ${stats.trips} ${stats.trips === 1 ? 'trip' : 'trips'}` : null,
            loungeDetails(lounge).kindLabel,
          ]
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/**
 * A titled, sideways-scrolling row of lounge cards. Hidden when empty. Cards are sized so whole cards fit
 * the page (four across on desktop, down to one with the next peeking in on phones), and ‹ › buttons
 * page through the rest, since a mouse can't swipe.
 */
export function LoungeShelf({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode[] }) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  if (!children.length) return null;
  const gap = Spacing.three;
  const across = width >= 900 ? 4 : width >= 640 ? 3 : width >= 440 ? 2 : 0;
  const cardWidth = across ? (width - gap * (across - 1)) / across : width * 0.8;
  const step = (cardWidth + gap) * Math.max(1, across || 1);
  const total = children.length * (cardWidth + gap) - gap;
  const canBack = x > 4;
  const canNext = x + width < total - 4;
  const page = (dir: 1 | -1) => scroller.current?.scrollTo({ x: Math.max(0, x + dir * step), animated: true });
  return (
    <View style={{ gap: Spacing.two }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.head}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            {title}
          </ThemedText>
          {hint ? (
            <ThemedText type="small" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
        </View>
        {across > 0 && total > width + 4 ? (
          <View style={styles.arrows}>
            {([-1, 1] as const).map((dir) => {
              const on = dir < 0 ? canBack : canNext;
              return (
                <Pressable
                  key={dir}
                  onPress={() => page(dir)}
                  disabled={!on}
                  accessibilityRole="button"
                  accessibilityLabel={dir < 0 ? `Previous ${title}` : `More ${title}`}
                  style={[styles.arrow, { borderColor: theme.backgroundSelected, opacity: on ? 1 : 0.35 }]}>
                  <ThemedText style={{ fontSize: 18, lineHeight: 20 }}>{dir < 0 ? '‹' : '›'}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        snapToInterval={cardWidth + gap}
        decelerationRate="fast">
        {width > 0 &&
          children.map((child, i) => (
            <View key={i} style={{ width: cardWidth }}>
              {child}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  row: { gap: Spacing.three, paddingBottom: Spacing.one },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  arrows: { flexDirection: 'row', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 12, fontWeight: '600', opacity: 0.92 },
  title: { color: '#ffffff', fontSize: 19, lineHeight: 24, fontWeight: '800' },
  badge: { position: 'absolute', top: Spacing.three, left: Spacing.three, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3 },
  badgeText: { color: '#111', fontSize: 12, fontWeight: '700' },
});

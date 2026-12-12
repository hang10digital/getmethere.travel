import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportByCode, type Lounge } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';

import { HeartButton, useThingStats } from './heart-button';
import { CardStats } from './card-stats';
import { ThemedText } from './themed-text';

/** Wikipedia often has a plane, a logo or a terminal map under a lounge's name. Those aren't the lounge. */
const NOT_A_LOUNGE = /map|plan|diagram|terminal|concourse|logo|\.svg|airbus|boeing|a3[0-9]{2}|7[0-9]7|aircraft|airplane|livery|tail|apron|runway|airlines?_/i;

/**
 * The lounge's free photo: one an admin set, else Wikipedia's when it really shows a lounge. Cards make
 * no Google calls (each would be billed); the lounge's own page adds Google's photo when there's none.
 * No airport fallback, so the page never shows the same airfield photo on several cards; LoungePhoto
 * draws a calm placeholder instead.
 */
export function useLoungePhoto(lounge: Lounge): { url: string; credit?: string; link?: string } | null {
  const airport = airportByCode(lounge.airport);
  const own = usePlacePhoto(`${lounge.name} ${airport?.city ?? ''}`);
  const free = lounge.photo ?? (own && !NOT_A_LOUNGE.test(decodeURIComponent(own.url)) ? own : null);
  return free;
}

/** The photo, or a quiet tinted panel with a small lounge chair when there's none. */
export function LoungePhoto({ lounge, url, height }: { lounge: Lounge; url?: string; height: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.photo, { height, backgroundColor: theme.backgroundElement }]}>
      {url ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel={lounge.name} />
      ) : (
        <ThemedText style={styles.chair}>🛋️</ThemedText>
      )}
    </View>
  );
}

/**
 * A lounge card, kept quiet: the photo with only a heart on it, then the name and one short line
 * (airport and terminal). `note` adds a small grey word to that line, such as "Home".
 */
export function LoungeCard({ lounge, note }: { lounge: Lounge; note?: string }) {
  const photo = useLoungePhoto(lounge);
  const stats = useThingStats('lounge', lounge.id);
  return (
    <Link href={`/lounges/${lounge.id}`} asChild>
      <Pressable style={styles.card}>
        <View>
          <LoungePhoto lounge={lounge} url={photo?.url} height={170} />
          <HeartButton thing={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: photo?.url }} />
        </View>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {lounge.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[`${lounge.airport} · ${lounge.terminal}`, note].filter(Boolean).join(' · ')}
          </ThemedText>
          <CardStats stats={stats} />
        </View>
      </Pressable>
    </Link>
  );
}

/**
 * A titled, sideways-scrolling row of lounge cards. Hidden when empty. Cards are sized so whole cards fit
 * the page (three across on desktop, down to one with the next peeking in on phones), and ‹ › buttons
 * page through the rest, since a mouse can't swipe.
 */
export function LoungeShelf({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode[] }) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  if (!children.length) return null;
  const gap = Spacing.three;
  const across = width >= 640 ? 3 : width >= 440 ? 2 : 0;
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
          <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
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
  photo: { borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  chair: { fontSize: 28, lineHeight: 34, opacity: 0.45 },
  row: { gap: Spacing.three, paddingBottom: Spacing.one },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  arrows: { flexDirection: 'row', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

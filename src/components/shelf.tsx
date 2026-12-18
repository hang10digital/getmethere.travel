import { Link, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useDragScroll } from '@/hooks/use-drag-scroll';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/**
 * A titled, sideways-scrolling row of cards: the one pattern for every card row in the app. Hidden when
 * empty. Cards are sized so whole cards fit the page (three across on desktop, two on tablets, one with
 * the next peeking in on phones), or give `itemWidth` for small fixed-size items like avatars.
 *
 * The header holds the title (and an optional `hint` under it) on the left, and on the right the row's
 * link (`more` to another page, or `onViewAll` for a quiet "View all N") followed by ‹ › buttons. The
 * buttons never sit on top of the photos. Scrolling, by button, swipe or trackpad, always stops with a
 * card's left edge on the page's left edge, so nothing is cut off at odd places.
 */
export function Shelf({
  title,
  hint,
  more,
  onViewAll,
  itemWidth,
  children,
}: {
  title: string;
  hint?: string;
  more?: { href: Href; label: string };
  onViewAll?: () => void;
  itemWidth?: number;
  children: React.ReactNode[];
}) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  const items = children.filter(Boolean);
  useDragScroll(scroller, items.length > 0);
  if (!items.length) return null;
  const gap = Spacing.three;
  const across = width >= 760 ? 3 : width >= 520 ? 2 : 0;
  const cardWidth = itemWidth ?? (across ? (width - gap * (across - 1)) / across : width * 0.82);
  const unit = cardWidth + gap;
  const total = items.length * unit - gap;
  const maxX = Math.max(0, total - width);
  const overflows = width > 0 && total > width + 4;
  // Phones swipe; the buttons are for mice, so they show from tablet width up.
  const arrows = overflows && width >= 520;
  const canBack = x > 4;
  const canNext = x < maxX - 4;
  // Move by as many whole cards as fit, from the card nearest the current spot, so every stop lines up.
  const page = (dir: 1 | -1) => {
    const perPage = Math.max(1, Math.floor((width + gap) / unit));
    const at = Math.round(x / unit);
    const to = Math.min(maxX, Math.max(0, (at + dir * perPage) * unit));
    scroller.current?.scrollTo({ x: to, animated: true });
  };
  const link = more ? (
    <Link href={more.href} accessibilityRole="link">
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        {more.label}
      </ThemedText>
    </Link>
  ) : onViewAll && overflows ? (
    <Pressable onPress={onViewAll} hitSlop={8} accessibilityRole="link" accessibilityLabel={`View all ${title}`}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        View all {items.length}
      </ThemedText>
    </Pressable>
  ) : null;
  return (
    <View style={{ gap: Spacing.two }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {title || link || arrows ? (
        <View style={styles.head}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            {title ? (
              <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
                {title}
              </ThemedText>
            ) : null}
            {hint ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {hint}
              </ThemedText>
            ) : null}
          </View>
          {link || arrows ? (
            <View style={styles.end}>
              {link}
              {arrows ? (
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
          ) : null}
        </View>
      ) : null}
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        // On the web, CSS scroll snapping stops at each card's start (and the last card's end, so the row
        // can still reach its end); native apps snap by the card width.
        style={Platform.OS === 'web' ? (webSnap.row as object) : undefined}
        {...(Platform.OS === 'web' ? {} : { snapToInterval: unit, decelerationRate: 'fast' as const })}>
        {width > 0 &&
          items.map((child, i) => (
            <View
              key={i}
              style={[{ width: cardWidth }, Platform.OS === 'web' && ((i === items.length - 1 ? webSnap.last : webSnap.card) as object)]}>
              {child}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.three, paddingBottom: Spacing.one },
  // The title side shrinks (its hint cuts off with …) so the link and arrows always stay on the page.
  head: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 0 },
  arrows: { flexDirection: 'row', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

// CSS-only snap styles for the web (react-native-web passes them through).
const webSnap = {
  row: { scrollSnapType: 'x mandatory' },
  card: { scrollSnapAlign: 'start' },
  last: { scrollSnapAlign: 'end' },
};

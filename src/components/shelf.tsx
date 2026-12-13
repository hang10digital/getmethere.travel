import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/**
 * A titled, sideways-scrolling row of cards. Hidden when empty. Cards are sized so whole cards fit the
 * page (three across on desktop, two on tablets, one with the next peeking in on phones), and ‹ › buttons
 * page through the rest, since a mouse can't swipe. `onViewAll` adds a quiet "View all N" link when there
 * are more cards than fit.
 */
export function Shelf({
  title,
  hint,
  onViewAll,
  children,
}: {
  title: string;
  hint?: string;
  onViewAll?: () => void;
  children: React.ReactNode[];
}) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  const items = children.filter(Boolean);
  if (!items.length) return null;
  const gap = Spacing.three;
  const across = width >= 640 ? 3 : width >= 440 ? 2 : 0;
  const cardWidth = across ? (width - gap * (across - 1)) / across : width * 0.8;
  const step = (cardWidth + gap) * Math.max(1, across || 1);
  const total = items.length * (cardWidth + gap) - gap;
  const overflows = total > width + 4;
  const canBack = x > 4;
  const canNext = x + width < total - 4;
  const page = (dir: 1 | -1) => scroller.current?.scrollTo({ x: Math.max(0, x + dir * step), animated: true });
  return (
    <View style={{ gap: Spacing.two }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {title || (onViewAll && overflows) || (across > 0 && overflows) ? (
        <View style={styles.head}>
          <View style={{ flexShrink: 1, gap: 2 }}>
            {title ? (
              <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
                {title}
              </ThemedText>
            ) : null}
            {hint ? (
              <ThemedText type="small" themeColor="textSecondary">
                {hint}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.end}>
            {onViewAll && overflows ? (
              <Pressable onPress={onViewAll} hitSlop={8} accessibilityRole="link" accessibilityLabel={`View all ${title}`}>
                <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                  View all {items.length}
                </ThemedText>
              </Pressable>
            ) : null}
            {across > 0 && overflows ? (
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
        </View>
      ) : null}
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
          items.map((child, i) => (
            <View key={i} style={{ width: cardWidth }}>
              {child}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.three, paddingBottom: Spacing.one },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: Spacing.three },
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  arrows: { flexDirection: 'row', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

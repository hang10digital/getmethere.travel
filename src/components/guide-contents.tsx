/**
 * "In this guide" links and the scroll helper they use, in their own small file so pages that only need these
 * (articles, trip calendar and map) don't load all of guide-ui.tsx and its city data.
 */
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { GuideSection } from '@/lib/guides';

import { ThemedText } from './themed-text';

/** Scrolls the page to the element with this id (web only). */
export const jumpTo = (id: string) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) return;
  // The page scrolls inside the app's own scroller, not the window. Scroll that box ourselves (some
  // browsers, Safari above all, don't reliably move a nested scroller with scrollIntoView), and stop
  // the heading a little short of the top so it isn't tucked under anything.
  let box: HTMLElement | null = el.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  const gap = 24;
  if (!box) {
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - gap });
    return;
  }
  const scroller = box;
  const from = scroller.scrollTop;
  const to = Math.max(0, el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + from - gap);
  // Our own short glide: the browser's smooth scroll on this box gets cancelled part-way (it did in Chrome
  // and Safari, so the links seemed to do nothing). Setting scrollTop each frame always arrives.
  const start = performance.now();
  const ms = 320;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const ease = 1 - Math.pow(1 - t, 3);
    scroller.scrollTop = from + (to - from) * ease;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

/** The section being read: the last heading that has scrolled past the top 40% of the screen. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join('|');
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !key) return;
    // The page scrolls inside the app's own scroller, not the window, so listen to every scroll (capture)
    // and read where each heading is now. Cheap: a dozen rects, at most once a frame.
    let frame = 0;
    const pick = () => {
      frame = 0;
      const els = key
        .split('|')
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => !!el);
      if (!els.length) return;
      let current = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.35) current = el.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(pick);
    };
    pick();
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);
  return active;
}

/**
 * "In this guide", each heading jumping to its section on the web. A line of links over the article on
 * small screens; a list in the side column on wide ones, with the section being read marked.
 */
export function Contents({ sections, vertical }: { sections: Pick<GuideSection, 'id' | 'heading'>[]; vertical?: boolean }) {
  const theme = useTheme();
  const active = useActiveSection(vertical ? sections.map((s) => s.id) : []);
  const jump = jumpTo;
  if (vertical) {
    return (
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.boxTitle}>
          In this guide
        </ThemedText>
        <View>
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <Pressable
                key={s.id}
                onPress={() => jump(s.id)}
                accessibilityRole="link"
                style={[styles.tocItem, { borderColor: on ? Accent : theme.backgroundSelected }]}>
                <ThemedText type="small" themeColor={on ? undefined : 'textSecondary'} style={on ? { fontWeight: '600' } : undefined}>
                  {s.heading}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.contents, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        In this guide
      </ThemedText>
      <View style={styles.contentsRow}>
        {sections.map((s) => (
          <Pressable key={s.id} onPress={() => jump(s.id)} accessibilityRole="link" hitSlop={4}>
            <ThemedText type="small" style={{ color: Accent }}>
              {s.heading}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  boxTitle: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  tocItem: {
    borderLeftWidth: 2,
    paddingLeft: Spacing.three,
    paddingVertical: 6,
  },
  contents: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  contentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
  },
});

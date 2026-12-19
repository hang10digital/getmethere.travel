import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/components/main-nav';
import { useAskBubbleBarHeight } from '@/lib/ask-bubble';
import { SheetGrab, useSwipeDown } from '@/components/swipe-sheet';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * "Jump to" menu for long content pages on phones (Mark, 2026-12-17): a small round button above the Ask AI
 * bubble opens a bottom sheet listing the page's sections; tapping one scrolls straight to it. Drop
 * `<JumpMenu />` on a content page (city, area, guide, airport...), not on browse feeds. It lists every
 * CitySection on the page (they carry a `data-jump` attribute) in page order, and hides itself when there
 * are fewer than four. Web only: the phone apps don't need it yet.
 */
const MIN_SECTIONS = 4;
const SEL = '[data-jump]';

function readSections(): { title: string }[] {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return [];
  return Array.from(document.querySelectorAll<HTMLElement>(SEL))
    .filter((el) => el.offsetParent !== null)
    .map((el) => ({ title: el.getAttribute('data-jump') || '' }))
    .filter((s) => s.title);
}

function jumpTo(index: number) {
  const els = Array.from(document.querySelectorAll<HTMLElement>(SEL)).filter((el) => el.offsetParent !== null);
  const el = els[index];
  if (!el) return;
  el.style.scrollMarginTop = '64px';
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Pages say "I'm a content page" with <JumpMenu />; the button itself is drawn once at the root (<JumpButton />,
// next to the Ask AI bubble), because a fixed button inside a page sat in the page's own (scrolling,
// animated) box and rode up the screen with the content instead of staying put.
let enabled = 0;
const subs = new Set<() => void>();
const bump = (d: number) => {
  enabled += d;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function JumpMenu() {
  useEffect(() => {
    bump(1);
    return () => bump(-1);
  }, []);
  return null;
}

export function JumpButton() {
  const on = useSyncExternalStore(subscribe, () => enabled > 0, () => false);
  return on ? <JumpButtonInner /> : null;
}

function JumpButtonInner() {
  const phone = useWindowDimensions().width < 640;
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const barH = useAskBubbleBarHeight();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ title: string }[]>([]);
  const swipe = useSwipeDown(() => setOpen(false), phone);

  // Sections arrive as the page loads, so count them now and then (cheap).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const tick = () => setCount(readSections().length);
    tick();
    const t = setInterval(tick, 1500);
    return () => clearInterval(t);
  }, []);

  if (Platform.OS !== 'web' || !phone || count < MIN_SECTIONS) return null;
  const bottom = (tabSpace ? 16 + tabSpace : 16 + insets.bottom) + 64 + barH;

  return (
    <>
      <Pressable
        onPress={() => {
          setItems(readSections());
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Jump to a section"
        style={[styles.fab, { bottom, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
        <View style={{ gap: 4 }}>
          {[16, 12, 16].map((w, i) => (
            <View key={i} style={{ width: w, height: 2, borderRadius: 1, backgroundColor: theme.text }} />
          ))}
        </View>
      </Pressable>
      {open ? (
        <View style={styles.cover}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <View ref={swipe as never} style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: Spacing.three + insets.bottom }]}>
            <SheetGrab onClose={() => setOpen(false)} />
            <ThemedText type="smallBold" style={styles.title}>
              Jump to
            </ThemedText>
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: Spacing.two }}>
              {items.map((s, i) => (
                <Pressable
                  key={`${i}-${s.title}`}
                  onPress={() => {
                    setOpen(false);
                    setTimeout(() => jumpTo(i), 60);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.row, { borderBottomColor: theme.backgroundSelected, opacity: pressed ? 0.6 : 1 }]}>
                  <ThemedText style={{ fontSize: 16, flexShrink: 1 }} numberOfLines={2}>
                    {s.title}
                  </ThemedText>
                  <ThemedText themeColor="textSecondary">↓</ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      ) : null}
    </>
  );
}

const fixed = 'fixed' as 'absolute';
const styles = StyleSheet.create({
  fab: {
    position: fixed,
    right: 20,
    zIndex: 39,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  cover: { position: fixed, top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '75%', paddingTop: 4 },
  title: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.one, fontSize: 17 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 48, paddingHorizontal: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
});

import { Link, usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { FLIGHT_TABS } from './flight-tabs';
import { HOTEL_TABS } from './hotel-tabs';
import { RESOURCES_TABS } from './resources-tabs';
import { REWARDS_TABS } from './rewards-tabs';
import { TRAVEL_TABS } from './section-subtabs';
import { ThemedText } from './themed-text';
import { WORLD_TABS } from './world-tabs';

type Tab = { value: string; label: string; href: Href };

/** Each header word's second row of tabs, by the word's key (site-header.tsx). */
const TABS_OF: Record<string, readonly Tab[]> = {
  trips: TRAVEL_TABS,
  world: WORLD_TABS,
  flights: FLIGHT_TABS,
  hotels: HOTEL_TABS,
  rewards: REWARDS_TABS,
  resources: RESOURCES_TABS,
};

// A short wait before opening, so sweeping the mouse along the bar doesn't flash every menu,
// and before closing, so the pointer can cross the gap from the word into the menu.
const OPEN_AFTER = 110;
const CLOSE_AFTER = 160;

/**
 * Desktop header (Mark, 2026-12-18): resting the mouse on a section word (Explore, Flights...) drops down that
 * section's tabs, so you can jump straight to Flights → Lounges without opening Flights first. Clicking the word
 * still goes to the section. Mouse only: a touch on a tablet or touch laptop just follows the link, as before.
 * The menu is drawn on the page (a portal) so the sub-tab row and the page below can't cover it.
 */
export function NavHoverMenu({ sectionKey, children }: { sectionKey: string; children: React.ReactNode }) {
  const tabs = TABS_OF[sectionKey];
  const pathname = usePathname();
  const theme = useTheme();
  const ref = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Where the menu hangs (the word's box) and the page it was opened on: a new page (picked from the menu, or
  // anywhere else) closes it.
  const [open, setOpen] = useState<{ box: DOMRect; at: string } | null>(null);
  const box = open && open.at === pathname ? open.box : null;
  const setBox = (b: DOMRect | null) => setOpen(b ? { box: b, at: pathname } : null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const later = (fn: () => void, ms: number) => {
    clear();
    timer.current = setTimeout(fn, ms);
  };
  const isMouse = (e: unknown) =>
    (e as { nativeEvent?: { pointerType?: string }; pointerType?: string })?.nativeEvent?.pointerType === 'mouse' ||
    (e as { pointerType?: string })?.pointerType === 'mouse';
  const enter = (e: unknown) => {
    if (!isMouse(e)) return;
    if (box) return clear();
    later(() => {
      const el = ref.current;
      if (el?.getBoundingClientRect) setBox(el.getBoundingClientRect());
    }, OPEN_AFTER);
  };
  const leave = () => later(() => setBox(null), CLOSE_AFTER);

  useEffect(() => clear, []);
  // Escape closes it; so does resizing (the word moves).
  useEffect(() => {
    if (!box) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const hide = () => setOpen(null);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', hide);
    };
  }, [box]);

  if (Platform.OS !== 'web' || !tabs) return <>{children}</>;

  // The tab for this page: the longest tab address the page sits under (/flights is Home, /flights/deals Deals).
  const current = tabs
    .filter((t) => {
      const h = String(t.href);
      return pathname === h || pathname.startsWith(h + '/');
    })
    .sort((a, b) => String(b.href).length - String(a.href).length)[0]?.value;

  const width = typeof window !== 'undefined' ? window.innerWidth : 0;
  const MENU_W = 200;
  return (
    <View ref={ref as never} style={styles.wrap} {...({ onPointerEnter: enter, onPointerLeave: leave } as object)}>
      {children}
      {box && typeof document !== 'undefined'
        ? createPortal(
            <View
              {...({ onPointerEnter: clear, onPointerLeave: leave } as object)}
              accessibilityRole="menu"
              style={[
                styles.menu,
                {
                  // Just under the header's bottom line, lined up with the word (kept inside the window).
                  top: box.bottom + 1,
                  left: Math.max(8, Math.min(box.left - 14, width - MENU_W - 8)),
                  width: MENU_W,
                  backgroundColor: theme.background,
                  borderColor: theme.backgroundSelected,
                },
              ]}>
              {tabs.map((t) => (
                <MenuItem key={t.value} tab={t} on={t.value === current} onPick={() => setOpen(null)} />
              ))}
            </View>,
            document.body,
          )
        : null}
    </View>
  );
}

function MenuItem({ tab, on, onPick }: { tab: Tab; on: boolean; onPick: () => void }) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  // The look sits on an inner view: Link asChild dropped a style set on the Pressable here.
  return (
    <Link href={tab.href} asChild>
      <Pressable
        accessibilityRole="menuitem"
        onPress={onPick}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}>
        <View style={[styles.item, hover && { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.dot, on && { backgroundColor: Accent }]} />
          <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on || hover ? 'text' : 'textSecondary'}>
            {tab.label}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'stretch' },
  menu: {
    position: 'fixed' as never,
    zIndex: 9000,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    boxShadow: '0 10px 28px rgba(0,0,0,0.14)',
  } as never,
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginHorizontal: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});

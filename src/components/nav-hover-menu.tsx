import { usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Platform, StyleSheet, View } from 'react-native';

import { Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { FLIGHT_TABS } from './flight-tabs';
import { HOTEL_TABS } from './hotel-tabs';
import { RESOURCES_TABS } from './resources-tabs';
import { REWARDS_TABS } from './rewards-tabs';
import { SubTabRow, TRAVEL_TABS } from './section-subtabs';
import { WORLD_TABS } from './world-tabs';

type Tab = { value: string; label: string; href: Href };

/** Each header word's second row of tabs, by the word's key (site-header.tsx). */
const TABS_OF: Record<string, Tab[]> = {
  trips: TRAVEL_TABS,
  world: WORLD_TABS,
  flights: FLIGHT_TABS,
  hotels: HOTEL_TABS,
  rewards: REWARDS_TABS,
  resources: RESOURCES_TABS,
};

// A short wait before showing a row, so sweeping the mouse across the page past the header doesn't flash it,
// and before putting the page's own row back, so the pointer can move down from the word into the row.
const OPEN_AFTER = 110;
const CLOSE_AFTER = 200;

const isMouse = (e: unknown) => (e as { nativeEvent?: { pointerType?: string } })?.nativeEvent?.pointerType === 'mouse';

/**
 * Desktop header (Mark, 2026-12-18): resting the mouse on a section word (Explore, Flights...) shows that section's
 * own row of tabs (the same bar the section's pages have) just under the header, in place of this page's row, so
 * you can jump straight to Flights → Lounges without opening Flights first. Moving to another word swaps the row;
 * moving away puts the page's own row back. Clicking a word still goes to the section. Mouse only: a touch on a
 * tablet or touch laptop just follows the link. Lives in SiteHeader: `bar` goes on the header, `word(key)` on each word.
 */
export function useHoverSubBar() {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The section whose row is showing, where the header ends, and the page it was opened on: a new page closes it.
  const [open, setOpen] = useState<{ key: string; top: number; pad: number; at: string } | null>(null);
  const shown = open && open.at === pathname ? open : null;

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const later = (fn: () => void, ms: number) => {
    clear();
    timer.current = setTimeout(fn, ms);
  };
  const show = (key: string) => {
    const r = headerRef.current?.getBoundingClientRect?.();
    if (!r) return;
    // Sit exactly over the page's own row where it has one (tab pages draw theirs a few pixels lower than detail pages).
    const own = Array.from(document.querySelectorAll('[role=tablist]'))
      .map((el) => el.getBoundingClientRect().top - r.bottom)
      .find((gap) => gap >= 0 && gap < 40);
    setOpen({ key, top: r.bottom, pad: own ?? Spacing.two, at: pathname });
  };
  const leave = () => later(() => setOpen(null), CLOSE_AFTER);

  useEffect(() => clear, []);
  // Escape puts the page's row back; so does resizing (the header may change).
  useEffect(() => {
    if (!shown) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const hide = () => setOpen(null);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', hide);
    };
  }, [shown]);

  const web = Platform.OS === 'web';
  return {
    /** The section whose row is showing: the header underlines that word meanwhile, so the row and the line agree. */
    key: shown?.key ?? null,
    /** Spread on the header bar: its bottom edge is where the row hangs, and leaving it starts the close. */
    bar: web ? ({ ref: headerRef, onPointerLeave: leave } as object) : {},
    /** Spread on each section word. */
    word: (key: string) =>
      web && TABS_OF[key]
        ? ({
            onPointerEnter: (e: unknown) => {
              if (!isMouse(e)) return;
              // Already showing a row: swap at once. Otherwise wait a moment.
              if (shown) {
                clear();
                show(key);
              } else later(() => show(key), OPEN_AFTER);
            },
          } as object)
        : {},
    /** Spread on the rest of the header (logo, AI, search...): moving there puts the page's row back. */
    other: web ? ({ onPointerEnter: leave } as object) : {},
    row: shown ? <HoverRow sectionKey={shown.key} top={shown.top} pad={shown.pad} keep={clear} leave={leave} /> : null,
  };
}

/** The hovered section's row, drawn over the page just under the header, in the same look as SectionSubTabs. */
function HoverRow({ sectionKey, top, pad, keep, leave }: { sectionKey: string; top: number; pad: number; keep: () => void; leave: () => void }) {
  const theme = useTheme();
  const pathname = usePathname();
  const tabs = TABS_OF[sectionKey];
  if (!tabs || typeof document === 'undefined') return null;
  // The tab for this page, if the page is in this section: the longest tab address it sits under.
  const current =
    tabs
      .filter((t) => {
        const h = String(t.href);
        return pathname === h || pathname.startsWith(h + '/');
      })
      .sort((a, b) => String(b.href).length - String(a.href).length)[0]?.value ?? '';
  return createPortal(
    <View {...({ onPointerEnter: keep, onPointerLeave: leave } as object)} style={[styles.band, { top, backgroundColor: theme.background }]}>
      <View style={[styles.inner, { paddingTop: pad }]}>
        <SubTabRow tabs={tabs} active={current} />
      </View>
    </View>,
    document.body,
  );
}

const styles = StyleSheet.create({
  // Full width like the page's own row, with a little room below so it reads as one bar over the page.
  band: { position: 'fixed' as never, left: 0, right: 0, zIndex: 9000, alignItems: 'center', paddingBottom: Spacing.two },
  inner: { width: '100%', maxWidth: WideContentWidth, paddingHorizontal: Spacing.four },
});

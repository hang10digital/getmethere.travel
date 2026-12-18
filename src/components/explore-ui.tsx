import { Children, type ComponentRef, createContext, Fragment, isValidElement, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { popularCountryRank } from '@/lib/popular-countries';

import { BarTightContext, useBarTight, type BarTight } from '@/components/bar-tight';
import { LineIcon } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';
import { HScroll } from '@/components/hscroll';
import { PageH1 } from './page-h1';

export type ExploreTab = 'trips' | 'world' | 'flights' | 'hotels' | 'rewards' | 'resources';
export const EXPLORE_TABS: { value: ExploreTab; label: string; href: '/discover' | '/world' | '/flights' | '/hotels' | '/rewards' | '/resources' }[] = [
  { value: 'trips', label: 'Trips', href: '/discover' },
  { value: 'world', label: 'Explore', href: '/world' },
  { value: 'flights', label: 'Flights', href: '/flights' },
  { value: 'hotels', label: 'Hotels', href: '/hotels' },
  { value: 'rewards', label: 'Rewards', href: '/rewards' },
  { value: 'resources', label: 'Resources', href: '/resources' },
];
export const EXPLORE_PATHS = [...EXPLORE_TABS.map((t) => t.href).filter((h) => h !== '/discover'), '/how-to', '/news'];

/** Phones: narrower than 640, where Discover pages fold their filters into a sheet and drop intro lines. */
export const PHONE_WIDTH = 640;
export function usePhone() {
  return useWindowDimensions().width < PHONE_WIDTH;
}

/**
 * True inside the phone Filters sheet: MultiSelect, SingleSelect and MoreFilters then draw themselves as a
 * titled row of chips instead of a dropdown, so the sheet reads as one list of choices.
 */
const InSheet = createContext(false);

/** True inside the phone Filters sheet: custom filters draw as chip rows there, never as dropdowns. */
export const useInSheet = () => useContext(InSheet);

/** One titled group of chips in the Filters sheet. */
export function SheetSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.sheetSection}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.pillWrap}>{children}</View>
    </View>
  );
}

/** The Trips / World / Flights / Hotels / Rewards / Resources switch at the top of Explore. Each is its own page. */
export function ExploreTabs({ intro, sub, titled }: { active: ExploreTab; /** A line under the tabs; left out when empty. */ intro?: string; sub?: React.ReactNode; /** The page shows its own h1, so no hidden one here. */ titled?: boolean }) {
  // The six sections themselves live in the main navigation (site header, or the bottom tabs on phones), which stays
  // put on every Discover page, detail pages included. Here: the section's own tabs and its intro line.
  // Pulled up into the page's top padding, so the tabs sit just under the section band.
  // No intro line under the tabs (Mark, Dec 2026): the page's own content starts right under them, on every
  // screen, with half the usual page gap below the tabs. `intro` is still passed by pages as a description of the tab but isn't drawn.
  void intro;
  return (
    <View style={{ gap: Spacing.one, marginTop: sub ? -Spacing.three : 0, marginBottom: sub ? -14 : 0 }}>
      {/* The page's h1 (its title, visually hidden): these pages have no title on screen. */}
      {titled ? null : <PageH1 />}
      {sub}
    </View>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  compact,
  roomRight,
  autoFocus,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  /** Enter / the keyboard's Search key. */
  onSubmit?: () => void;
  /** A slimmer box for page headers. */
  compact?: boolean;
  /** Space kept on the right for a button inside the box (the ✨ AI switch). */
  roomRight?: number;
}) {
  const theme = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      autoFocus={autoFocus}
      onSubmitEditing={onSubmit}
      returnKeyType={onSubmit ? 'search' : undefined}
      style={[styles.search, compact && styles.searchCompact, roomRight ? { paddingRight: roomRight } : null, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}
    />
  );
}

export function FilterRow({ children }: { children: React.ReactNode }) {
  return (
    <HScroll contentContainerStyle={styles.row}>
      {children}
    </HScroll>
  );
}

/** A filter pill: the same look as Chip (dark when picked), never green like a primary button. */
export function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.pill, { borderColor: selected ? theme.text : theme.backgroundSelected, backgroundColor: selected ? theme.text : 'transparent' }]}>
      <ThemedText type="small" style={{ color: selected ? theme.background : theme.text, fontWeight: selected ? '600' : '400' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/**
 * Inside the desktop filter line, which scrolls sideways, a dropdown can't hang below its button (the
 * scrolling box would clip it). There this is a counter that goes up whenever the line scrolls; outside
 * it's null and dropdowns hang below their button as usual.
 */
const BarScroll = createContext<number | null>(null);

type FloatPos = { top: number; left: number; right: number; room: number };

/**
 * Where a dropdown goes when it has to escape the scrolling filter line: `anchor` is drawn as a 0-high
 * strip along the bottom of the button's wrapper, and while `open` we measure it and place the menu with
 * position: fixed. On the web a fixed box inside a transformed ancestor (React Native Web's page
 * ScrollView) is placed against that ancestor and scrolls with it, so the numbers are worked out against
 * it. It's measured again whenever the filter line scrolls sideways, so an open menu follows its button.
 */
function useFloat(open: boolean) {
  const tick = useContext(BarScroll);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [pos, setPos] = useState<FloatPos | null>(null);
  const floats = tick !== null && Platform.OS === 'web';
  useLayoutEffect(() => {
    if (!open || !floats) return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let cb = el.parentElement;
    while (cb && getComputedStyle(cb).transform === 'none') cb = cb.parentElement;
    const c = cb ? cb.getBoundingClientRect() : { top: 0, left: 0 };
    const sx = cb?.scrollLeft ?? 0;
    const sy = cb?.scrollTop ?? 0;
    const width = cb ? cb.clientWidth : window.innerWidth;
    const left = r.left - c.left + sx;
    setPos({ top: r.bottom - c.top + sy, left, right: width - (r.right - c.left + sx), room: width - left });
  }, [open, floats, tick]);
  const anchor = <View ref={ref} pointerEvents="none" style={styles.anchor} />;
  /** The menu's position: fixed under the button when floating, else null (use the usual absolute place). */
  const place = (align: 'left' | 'right', width = 260): object | null => {
    // A position measured for an earlier opening is never reused: the line may have scrolled since.
    if (!pos || !open || !floats) return null;
    const side = align === 'right' ? { right: pos.right } : { left: pos.left - Math.max(0, width + 16 - pos.room) };
    return { position: 'fixed', top: pos.top, ...side };
  };
  return { anchor, place, floats };
}

/** A floating menu under a button; a tap anywhere else closes it. */
export function Menu({ open, onClose, children, align = 'left' }: { open: boolean; onClose: () => void; children: React.ReactNode; align?: 'left' | 'right' }) {
  const theme = useTheme();
  const { anchor, place, floats } = useFloat(open);
  const fixed = place(align);
  return (
    <>
      {anchor}
      {open && (!floats || fixed) ? (
        <>
          <Pressable onPress={onClose} style={styles.backdrop} accessibilityLabel="Close menu" />
          <View style={[styles.menu, fixed ?? (align === 'right' ? { right: 0 } : { left: 0 }), { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ScrollView style={{ maxHeight: 340 }}>{children}</ScrollView>
          </View>
        </>
      ) : null}
    </>
  );
}

/**
 * A search as one more filter chip: "🔍 Where", or "Where: Lisbon" once something is typed. A tap opens a
 * small box under it to type in (`children`, given `close`), so the search, ✨ Ask AI, the filters, the count
 * and Sort all share one line instead of a full-width search bar on its own row.
 */
export function SearchDrop({ label, value, onClear, align = 'left', children }: { label: string; value: string; onClear: () => void; /** 'right' opens the box ending at the chip's right edge, for a chip at the right end of a line. */ align?: 'left' | 'right'; children: (close: () => void) => React.ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [x, setX] = useState(0);
  const close = () => setOpen(false);
  const { anchor, place, floats } = useFloat(open);
  const v = value.trim();
  const active = !!v;
  // Up to 380 wide; on phones the screen's width, moved left so it never runs off the edge.
  const room = Math.min(380, width - 48);
  const shift = Math.max(0, x + room - (width - 48));
  // On a crowded phone filter line: narrower, then no icon and long text cut short.
  const tight = useBarTight();
  // On the web a tap outside closes the box AND still lands where it was aimed (a result under the box, a
  // tab), instead of a see-through cover eating that first tap. Native keeps the cover.
  const wrap = useRef<ComponentRef<typeof View>>(null);
  const web = Platform.OS === 'web';
  useEffect(() => {
    if (!open || !web) return;
    const outside = (e: PointerEvent) => {
      const el = wrap.current as unknown as HTMLElement | null;
      if (el && !el.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open, web]);
  return (
    <View ref={wrap} style={[{ zIndex: open ? 50 : 2 }, tight === 2 && { flexShrink: 1, minWidth: 44 }]} onLayout={(e) => setX(e.nativeEvent.layout.x)}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={v ? `${label}: ${v}. Change search` : `Search ${label}`}
        accessibilityState={{ expanded: open }}
        style={[
          styles.drop,
          tight ? styles.dropTight : null,
          {
            borderColor: active ? Accent : open ? theme.textSecondary : theme.backgroundSelected,
            backgroundColor: active ? AccentTint : theme.background,
          },
        ]}>
        {tight === 2 ? null : <LineIcon name="search" color={active ? Accent : theme.textSecondary} size={14} />}
        <ThemedText type="small" numberOfLines={1} style={[{ flexShrink: 1 }, active ? { color: Accent, fontWeight: '600' } : undefined]}>
          {v ? `${label}: ${v}` : label}
        </ThemedText>
      </Pressable>
      {anchor}
      {open && (!floats || place(align, room)) ? (
        <>
          {web ? null : <Pressable onPress={close} style={styles.backdrop} accessibilityLabel="Close search" />}
          <View style={[styles.menu, styles.searchMenu, place(align, room) ?? (align === 'right' ? { right: 0 } : { left: -shift }), { width: room, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            {children(close)}
            {v ? (
              <Pressable onPress={onClear} style={[styles.menuFoot, { borderTopColor: theme.backgroundSelected }]}>
                <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                  Clear
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** The dropdown button: "Month ▾", or "Month: March" / "Month · 3" once something is picked. */
export function DropButton({ text, active, open, onPress, label }: { text: string; active: boolean; open: boolean; onPress: () => void; label: string }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: open }}
      style={[
        styles.drop,
        {
          borderColor: active ? Accent : open ? theme.textSecondary : theme.backgroundSelected,
          backgroundColor: active ? AccentTint : theme.background,
        },
      ]}>
      <ThemedText type="small" numberOfLines={1} style={[{ flexShrink: 1 }, active ? { color: Accent, fontWeight: '600' } : undefined]}>
        {text}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 10 }}>
        {open ? '▲' : '▼'}
      </ThemedText>
    </Pressable>
  );
}

/**
 * Pick-any chips inside the phone filter sheet. Long lists (countries, cities) start short: what's picked, then
 * the first few, with a Show more chip and a find box, so the sheet doesn't scroll forever.
 */
const SHEET_FIRST = 12;
/** Dropdowns with this many options get a Find box and popular-first order. */
const MENU_FIND_FROM = 12;
const SHEET_STEP = 24;
/**
 * A long chip list in the order people are likeliest to pick: for countries, the most visited first; for
 * anything with a count hint ("12"), the biggest first. Ties keep the list's own (usually A to Z) order.
 */
function byPopularity<V extends string | number>(label: string, options: { value: V; label: string; hint?: string }[]) {
  const country = /countr/i.test(label);
  const count = (o: { hint?: string }) => (o.hint && /^\d+$/.test(o.hint) ? Number(o.hint) : 0);
  const score = (o: { value: V; label: string; hint?: string }) => {
    const r = country ? (popularCountryRank(String(o.value)) ?? popularCountryRank(o.label)) : undefined;
    return [r ?? 1e6, -count(o)];
  };
  const scored = options.map((o, i) => ({ o, i, s: score(o) }));
  scored.sort((a, b) => a.s[0] - b.s[0] || a.s[1] - b.s[1] || a.i - b.i);
  return scored.map((x) => x.o);
}

function SheetPills<V extends string | number>({ label, values, options, onChange }: { label: string; values: V[]; options: { value: V; label: string; hint?: string }[]; onChange: (v: V[]) => void }) {
  const theme = useTheme();
  const [shown, setShown] = useState(SHEET_FIRST);
  const [find, setFind] = useState('');
  const long = options.length > SHEET_FIRST + 4;
  const toggle = (v: V) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  const q = find.trim().toLowerCase();
  // Long lists start with the likeliest picks (Mark, 2026-12-16): popular countries first, else by count.
  const ordered = long ? byPopularity(label, options) : options;
  // Picked ones stay in place when the list is short; in a long list they come first so they're never hidden.
  const list = !long ? options : q ? ordered.filter((o) => o.label.toLowerCase().includes(q)) : [...ordered.filter((o) => values.includes(o.value)), ...ordered.filter((o) => !values.includes(o.value))];
  const cut = long && !q ? Math.max(shown, options.filter((o) => values.includes(o.value)).length) : list.length;
  const left = list.length - cut;
  return (
    <>
      {long ? (
        <View style={[styles.sheetFind, { borderColor: theme.backgroundSelected }]}>
          <LineIcon name="search" size={14} color={theme.textSecondary} />
          <TextInput
            value={find}
            onChangeText={setFind}
            placeholder={`Find a ${label.toLowerCase()}`}
            placeholderTextColor={theme.textSecondary}
            autoCorrect={false}
            style={[styles.sheetFindInput, { color: theme.text }]}
          />
        </View>
      ) : null}
      {list.slice(0, cut).map((o) => (
        <Pill key={String(o.value)} label={o.label} selected={values.includes(o.value)} onPress={() => toggle(o.value)} />
      ))}
      {left > 0 ? <Pill label={`Show more · ${left}`} selected={false} onPress={() => setShown(cut + SHEET_STEP)} /> : null}
      {q && !list.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No match
        </ThemedText>
      ) : null}
    </>
  );
}

export type Option<V extends string | number> = { value: V; label: string; hint?: string };

/**
 * A filter as a checkbox dropdown: pick any number of options. Shows the filter's name until something is
 * picked, then the pick ("Month: March") or how many ("Month · 3"). An empty list means no filter.
 */
export function MultiSelect<V extends string | number>({
  label,
  values,
  options,
  onChange,
}: {
  label: string;
  values: V[];
  options: Option<V>[];
  onChange: (v: V[]) => void;
}) {
  const theme = useTheme();
  const inSheet = useContext(InSheet);
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  if (!options.length) return null;
  if (inSheet)
    return (
      <SheetSection title={label}>
        <SheetPills label={label} values={values} options={options} onChange={onChange} />
      </SheetSection>
    );
  const picked = options.filter((o) => values.includes(o.value));
  // Long lists (Mark, 2026-12-16): a Find box on top, and the likeliest picks first (popular countries, then
  // biggest counts), with what's picked leading so it's never buried.
  const long = options.length >= MENU_FIND_FROM;
  const q = find.trim().toLowerCase();
  const ordered = long ? byPopularity(label, options) : options;
  const shown = q
    ? ordered.filter((o) => o.label.toLowerCase().includes(q))
    : long
      ? [...ordered.filter((o) => values.includes(o.value)), ...ordered.filter((o) => !values.includes(o.value))]
      : options;
  const close = () => {
    setOpen(false);
    setFind('');
  };
  const text = !picked.length ? label : picked.length === 1 ? `${label}: ${picked[0].label}` : `${label} · ${picked.length}`;
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <DropButton text={text} active={picked.length > 0} open={open} onPress={() => (open ? close() : setOpen(true))} label={`${label} filter`} />
      <Menu open={open} onClose={close}>
        {long ? (
          <View style={[styles.sheetFind, styles.menuFind, { borderColor: theme.backgroundSelected }]}>
            <LineIcon name="search" size={14} color={theme.textSecondary} />
            <TextInput
              value={find}
              onChangeText={setFind}
              placeholder={`Find a ${label.toLowerCase()}`}
              placeholderTextColor={theme.textSecondary}
              autoCorrect={false}
              autoFocus={Platform.OS === 'web'}
              accessibilityLabel={`Find a ${label.toLowerCase()}`}
              style={[styles.sheetFindInput, { color: theme.text }]}
            />
          </View>
        ) : null}
        {q && !shown.length ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ paddingHorizontal: Spacing.three, paddingVertical: Spacing.two }}>
            No match
          </ThemedText>
        ) : null}
        {shown.map((o) => {
          const on = values.includes(o.value);
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(on ? values.filter((v) => v !== o.value) : [...values, o.value])}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.check, (pressed || hovered) && { backgroundColor: theme.backgroundElement }]}>
              <View style={[styles.box, { borderColor: on ? Accent : theme.textSecondary, backgroundColor: on ? Accent : 'transparent' }]}>
                {on ? <ThemedText style={styles.tick}>✓</ThemedText> : null}
              </View>
              {/* One line per option: the name, then its hint quietly on the right. */}
              <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 0 }}>
                {o.label}
              </ThemedText>
              {o.hint ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.hint}>
                  {o.hint}
                </ThemedText>
              ) : null}
            </Pressable>
          );
        })}
        {values.length > 0 && (
          <Pressable onPress={() => onChange([])} style={[styles.menuFoot, { borderTopColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
              Clear
            </ThemedText>
          </Pressable>
        )}
      </Menu>
    </View>
  );
}

/** One labelled row of choices in More filters. `hint` is a quiet line under the title. */
export type MoreSection = { title: string; hint?: string; options: { value: string; label: string }[]; values: string[]; onChange: (v: string[]) => void };

/**
 * "More filters ▾" / "More filters · 2": the rest of a page's filters in one dropdown, as rows of chips, so the
 * filter line stays one line. Sections with nothing to pick are left out.
 */
export function MoreFilters({ sections, onClear }: { sections: MoreSection[]; onClear?: () => void }) {
  const theme = useTheme();
  const inSheet = useContext(InSheet);
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [x, setX] = useState(0);
  const { anchor, place, floats } = useFloat(open);
  const shown = sections.filter((s) => s.options.length);
  if (!shown.length) return null;
  if (inSheet)
    return (
      <>
        {shown.map((s) => (
          <SheetSection key={s.title} title={s.title} hint={s.hint}>
            <SheetPills label={s.title} values={s.values} options={s.options} onChange={s.onChange} />
          </SheetSection>
        ))}
      </>
    );
  const count = shown.filter((s) => s.values.length).length;
  const room = Math.min(420, width - 48);
  const shift = Math.max(0, x + room - (width - 48));
  return (
    <View style={{ zIndex: open ? 50 : 1 }} onLayout={(e) => setX(e.nativeEvent.layout.x)}>
      <DropButton text={count ? `More filters · ${count}` : 'More filters'} active={count > 0} open={open} onPress={() => setOpen(!open)} label="More filters" />
      {anchor}
      {open && (!floats || place('left', room)) ? (
        <>
          <Pressable onPress={() => setOpen(false)} style={styles.backdrop} accessibilityLabel="Close filters" />
          <View style={[styles.menu, place('left', room) ?? { left: -shift }, { width: room, maxWidth: room, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ padding: Spacing.three, gap: Spacing.three }}>
              {shown.map((s) => (
                <View key={s.title} style={{ gap: Spacing.two }}>
                  <View style={{ gap: 2 }}>
                    <ThemedText type="smallBold">{s.title}</ThemedText>
                    {s.hint ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {s.hint}
                      </ThemedText>
                    ) : null}
                  </View>
                  <View style={styles.pillWrap}>
                    {s.options.map((o) => {
                      const on = s.values.includes(o.value);
                      return <Pill key={o.value} label={o.label} selected={on} onPress={() => s.onChange(on ? s.values.filter((v) => v !== o.value) : [...s.values, o.value])} />;
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={[styles.moreFoot, { borderTopColor: theme.backgroundSelected }]}>
              {count > 0 && onClear ? (
                <Pressable onPress={onClear} hitSlop={8}>
                  <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                    Clear these
                  </ThemedText>
                </Pressable>
              ) : (
                <View />
              )}
              <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Done
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Pick one: the Sort menu, or a filter that always has a value (such as which airport). */
export function SingleSelect<V extends string | number>({
  label,
  value,
  options,
  onChange,
  align,
  find: findBox,
  off: _off,
}: {
  label: string;
  value: V;
  options: Option<V>[];
  onChange: (v: V) => void;
  /** The value that means "no filter"; when set, anything else counts toward the phone Filters badge. */
  off?: V;
  align?: 'left' | 'right';
  /** Show a Find box on top. On by itself for long lists (12+ options). */
  find?: boolean;
}) {
  const theme = useTheme();
  const inSheet = useContext(InSheet);
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  const current = options.find((o) => o.value === value);
  const long = findBox ?? options.length >= MENU_FIND_FROM;
  const q = find.trim().toLowerCase();
  // The first option ("Everywhere", "Any") always stays, so there's a way back.
  const shown = q ? options.filter((o, i) => i === 0 || o.label.toLowerCase().includes(q)) : options;
  const findBoxView = (menu: boolean) =>
    long ? (
      <View style={[styles.sheetFind, menu && styles.menuFind, { borderColor: theme.backgroundSelected }]}>
        <LineIcon name="search" size={14} color={theme.textSecondary} />
        <TextInput
          value={find}
          onChangeText={setFind}
          placeholder={`Find a ${label.toLowerCase()}`}
          placeholderTextColor={theme.textSecondary}
          autoCorrect={false}
          autoFocus={menu && Platform.OS === 'web'}
          accessibilityLabel={`Find a ${label.toLowerCase()}`}
          style={[styles.sheetFindInput, { color: theme.text }]}
        />
      </View>
    ) : null;
  const close = () => {
    setOpen(false);
    setFind('');
  };
  if (inSheet)
    return (
      <SheetSection title={label}>
        {findBoxView(false)}
        {shown.map((o) => (
          <Pill key={String(o.value)} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </SheetSection>
    );
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <DropButton text={`${label}: ${current?.label ?? ''}`} active={false} open={open} onPress={() => (open ? close() : setOpen(true))} label={`${label}: ${current?.label ?? ''}`} />
      <Menu open={open} onClose={close} align={align}>
        {findBoxView(true)}
        {shown.map((o) => (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              onChange(o.value);
              close();
            }}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.check, (pressed || hovered) && { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" style={o.value === value ? { color: Accent, fontWeight: '600' } : undefined}>
              {o.label}
            </ThemedText>
          </Pressable>
        ))}
        {q && shown.length <= 1 ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ paddingHorizontal: Spacing.three, paddingVertical: Spacing.two }}>
            No match
          </ThemedText>
        ) : null}
      </Menu>
    </View>
  );
}

/**
 * How many filters are on, read from the filters themselves: a MultiSelect with picks, each More filters
 * section with picks, a Chip that's selected. Used for the badge on the phone Filters button.
 */
function activeCount(fields: React.ReactNode[]): number {
  let n = 0;
  for (const f of fields) {
    if (!isValidElement(f)) continue;
    const p = f.props as { values?: unknown[]; sections?: MoreSection[]; selected?: boolean; children?: React.ReactNode; off?: unknown; value?: unknown };
    if (p.off !== undefined) n += p.value !== p.off ? 1 : 0;
    else if (Array.isArray(p.sections)) n += p.sections.filter((s) => s.values.length).length;
    else if (Array.isArray(p.values)) n += p.values.length ? 1 : 0;
    else if (p.selected === true) n += 1;
    else if (f.type === Fragment || (p.children && !p.values)) n += activeCount(Children.toArray(p.children));
  }
  return n;
}

/**
 * The filter bar at the top of an Explore list, always open: the filters (`children`, MultiSelects) on
 * the left, then the result count, Clear all and Sort. Wraps onto more lines on narrow screens.
 *
 * Phones get one line instead: the search (and ✨ Ask AI) then a "Filters" button, with a badge when filters
 * are on, that opens a sheet holding every filter, Sort, and the page's extra controls.
 */
export function FilterBar<S extends string>(props: {
  /** First on the line, before the filters: the SearchDrop(s) and the ✨ Ask AI switch. */
  search?: React.ReactNode;
  count: number;
  noun: [string, string];
  /** Leave the count off the desktop line, e.g. when the page title already shows the same number. */
  hideCount?: boolean;
  onClear?: () => void;
  sorts: { value: S; label: string }[];
  sort: S;
  onSort: (s: S) => void;
  /** A button after the sort, e.g. "Create alert" for this search. Drops to its own line on phones. */
  action?: React.ReactNode;
  /** Right after the sort on the same line, e.g. the Cards/List switch. */
  end?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  const phone = usePhone();
  if (phone) return <PhoneFilterBar {...props} />;
  const { count, noun, hideCount, onClear, sorts, sort, onSort, action, end, search, children } = props;
  const fields = Children.toArray(children).filter(Boolean);
  // One line: the search and filters scroll sideways on the left, then a divider, then the count, Clear
  // all and Sort, always in view on the right. Nothing wraps onto a second line.
  return (
    <View style={styles.filterBar}>
      <FilterScroll>
        {search}
        {fields.map((f, i) => (
          <View key={i}>{f}</View>
        ))}
      </FilterScroll>
      <View style={styles.barEnd}>
        <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
        {hideCount ? null : (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {countLabel(count)} {count === 1 ? noun[0] : noun[1]}
          </ThemedText>
        )}
        {onClear ? (
          <Pressable onPress={onClear} hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
              Clear all
            </ThemedText>
          </Pressable>
        ) : null}
        {sorts.length > 1 ? <SingleSelect label="Sort" value={sort} options={sorts} onChange={onSort} align="right" /> : null}
        {end}
        {action}
      </View>
    </View>
  );
}

/**
 * The sideways-scrolling part of the desktop filter line, with ‹ › buttons on the edges when there's
 * more. A plain overflow box rather than a ScrollView: React Native Web's ScrollView is transformed, which
 * would trap the dropdowns' fixed positioning inside it.
 */
function FilterScroll({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [tick, setTick] = useState(0);
  const [x, setX] = useState(0);
  const [width, setWidth] = useState(0);
  const [content, setContent] = useState(0);
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (Platform.OS !== 'web' || !el?.addEventListener) return;
    const onScroll = () => {
      setX(el.scrollLeft);
      setTick((t) => t + 1);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  const over = content > width + 4 && width > 0;
  const page = (dir: 1 | -1) => {
    const el = box.current as unknown as HTMLElement | null;
    el?.scrollBy?.({ left: dir * width * 0.7, behavior: 'smooth' });
  };
  const arrow = (dir: 1 | -1) => (
    <Pressable
      onPress={() => page(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Scroll filters left' : 'Scroll filters right'}
      style={[styles.scrollArrow, dir < 0 ? { left: 0 } : { right: 0 }, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, boxShadow: `${dir < 0 ? 12 : -12}px 0 12px ${theme.background}` } as object]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 20 }}>{dir < 0 ? '‹' : '›'}</ThemedText>
    </Pressable>
  );
  return (
    <View style={styles.scrollWrap}>
      <View ref={box} style={styles.scrollBox} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <BarScroll.Provider value={tick}>
          <View style={styles.scrollRow} onLayout={(e) => setContent(e.nativeEvent.layout.width)}>
            {children}
          </View>
        </BarScroll.Provider>
      </View>
      {over && x > 4 ? arrow(-1) : null}
      {over && x + width < content - 4 ? arrow(1) : null}
    </View>
  );
}

function PhoneFilterBar<S extends string>({
  count,
  noun,
  onClear,
  sorts,
  sort,
  onSort,
  action,
  end,
  search,
  children,
}: React.ComponentProps<typeof FilterBar<S>>) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const [open, setOpen] = useState(false);
  const fields = Children.toArray(children).filter(Boolean);
  const hasSheet = fields.length > 0 || sorts.length > 1 || !!end || !!action;
  const on = activeCount(fields);
  // Some filters (a custom chip row) can't be counted; Clear all being offered still means something is on.
  const badge = on || (onClear ? 1 : 0);
  const counted = `${countLabel(count)} ${count === 1 ? noun[0] : noun[1]}`;
  // Always one line. When the chips don't fit, squeeze step by step (bar-tight.ts): words off ✨ Ask AI and
  // Filters first, then the search chips lose their icon and shrink. Never goes back up while on the page.
  const [tight, setTight] = useState<BarTight>(0);
  // Checked on each new measurement (either side can come first); a line measured before a squeeze isn't a
  // reason to squeeze again, as the next layout brings a fresh width.
  const size = useRef({ room: 0, need: 0 });
  const measure = (k: 'room' | 'need', w: number) => {
    size.current[k] = w;
    const { room, need } = size.current;
    if (room && need > room + 1) setTight((t) => (t < 2 ? ((t + 1) as BarTight) : t));
  };
  const swipe = useSwipeDown(() => setOpen(false));
  return (
    <View style={styles.phoneBar} onLayout={(e) => measure('room', e.nativeEvent.layout.width)}>
      <BarTightContext.Provider value={tight}>
        <View style={[styles.phoneLine, tight > 0 && { gap: Spacing.one + 2 }, tight === 2 && { flexShrink: 1, minWidth: 0 }]} onLayout={(e) => measure('need', e.nativeEvent.layout.width)}>
          {search}
          {hasSheet ? (
            <Pressable
              onPress={() => setOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={badge ? `Filters, ${on || 'some'} on` : 'Filters and sort'}
              style={[styles.drop, tight > 0 && { paddingHorizontal: Spacing.two + 4 }, { borderColor: badge ? Accent : theme.backgroundSelected, backgroundColor: badge ? AccentTint : theme.background }]}>
              <LineIcon name="sliders" color={badge ? Accent : theme.text} size={14} />
              {tight > 0 ? null : (
                <ThemedText type="small" style={badge ? { color: Accent, fontWeight: '600' } : undefined}>
                  Filters
                </ThemedText>
              )}
              {on ? (
                <View style={styles.badge}>
                  <ThemedText style={styles.badgeText}>{on}</ThemedText>
                </View>
              ) : null}
            </Pressable>
          ) : null}
        </View>
      </BarTightContext.Provider>
      {/* With no search on the line there's room for the count; otherwise it's on the sheet's button. */}
      {!search ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 'auto' }}>
          {counted}
        </ThemedText>
      ) : null}
      {open ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setOpen(false)} accessibilityLabel="Close filters" />
          <View style={styles.sheetWrap} pointerEvents="box-none">
            <View ref={swipe} style={[styles.sheet, { backgroundColor: theme.background }, edge]}>
              <SheetGrab onClose={() => setOpen(false)} style={{ paddingBottom: 0 }} />
              <View style={[styles.sheetHead, { borderBottomColor: theme.backgroundSelected }]}>
                <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                  <LineIcon name="x" color={theme.text} size={20} />
                </Pressable>
                <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                  Filters
                </ThemedText>
                {onClear ? (
                  <Pressable onPress={onClear} hitSlop={8}>
                    <ThemedText type="small" style={{ color: Accent }}>
                      Clear all
                    </ThemedText>
                  </Pressable>
                ) : (
                  <View style={{ width: 20 }} />
                )}
              </View>
              <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.sheetBody}>
                {sorts.length > 1 ? (
                  <SheetSection title="Sort by">
                    {sorts.map((o) => (
                      <Pill key={o.value} label={o.label} selected={o.value === sort} onPress={() => onSort(o.value)} />
                    ))}
                  </SheetSection>
                ) : null}
                <InSheet.Provider value>
                  {fields.map((f, i) => (
                    // Same gap inside as between fields: More filters puts several sections in one field.
                    <View key={i} style={styles.sheetField}>
                      {f}
                    </View>
                  ))}
                </InSheet.Provider>
                {end || action ? (
                  <View style={[styles.pillWrap, { alignItems: 'center' }]}>
                    {end}
                    {action}
                  </View>
                ) : null}
              </ScrollView>
              <View style={[styles.sheetFoot, { borderTopColor: theme.backgroundSelected }]}>
                <Pressable onPress={() => setOpen(false)} accessibilityRole="button" style={styles.showButton}>
                  <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 15 }}>
                    Show {counted}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

/**
 * Shows a long list a page at a time. Starts over at the first page whenever `resetKey` changes
 * (new filters or sort), so a fresh search never opens halfway down.
 */
export function usePaging<T>(items: T[], resetKey: string, pageSize = 24) {
  const [paging, setPaging] = useState({ key: resetKey, count: pageSize });
  const count = paging.key === resetKey ? paging.count : pageSize;
  return {
    page: items.slice(0, count),
    more: () => setPaging({ key: resetKey, count: count + pageSize }),
    shown: Math.min(count, items.length),
    total: items.length,
  };
}

/** "Showing 24 of 450" and a quiet button for the next page. Hidden once everything is shown. */
/**
 * A result count. Trip search stops counting just past 100,000 (search_trips in explore-trip-when.sql) and
 * says so with one more than it counted, so anything over that reads "100,000+".
 */
export const COUNT_CAP = 100_000;
export const countLabel = (n: number) => (n > COUNT_CAP ? `${COUNT_CAP.toLocaleString('en-US')}+` : n.toLocaleString('en-US'));

export function ShowMore({ shown, total, noun, onPress }: { shown: number; total: number; noun: string; onPress: () => void }) {
  const theme = useTheme();
  if (shown >= total) return null;
  return (
    <View style={styles.more}>
      <ThemedText type="small" themeColor="textSecondary">
        Showing {shown.toLocaleString('en-US')} of {countLabel(total)} {noun}
      </ThemedText>
      <Pressable onPress={onPress} accessibilityRole="button" style={[styles.moreButton, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Show more</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Both bars pull the first results up by half the page gap: the filters belong to the list under them.
  phoneBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, zIndex: 5, marginBottom: -12 },
  phoneLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 11, lineHeight: 13, fontWeight: '700' },
  sheetBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '85%', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.three, borderBottomWidth: 1 },
  sheetBody: { padding: Spacing.three, gap: Spacing.four },
  sheetSection: { gap: Spacing.two },
  sheetField: { gap: Spacing.four },
  sheetFind: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, height: 36 },
  menuFind: { width: 'auto', minWidth: 260, marginHorizontal: Spacing.two, marginTop: Spacing.one, marginBottom: Spacing.one },
  sheetFindInput: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  sheetFoot: { borderTopWidth: 1, padding: Spacing.three },
  showButton: { backgroundColor: Accent, borderRadius: Radius.button, paddingVertical: Spacing.three, alignItems: 'center' },
  filterBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, zIndex: 5, marginBottom: -12 },
  scrollWrap: { flex: 1, minWidth: 0, position: 'relative', zIndex: 3 },
  // Hidden scrollbar; trackpads, shift+wheel and the ‹ › buttons scroll it. Vertical padding keeps focus rings in.
  scrollBox: { overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', paddingVertical: 2 } as object,
  scrollRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start' },
  scrollArrow: { position: 'absolute', top: '50%', marginTop: -16, width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', zIndex: 4 },
  divider: { width: 1, height: 24 },
  anchor: { position: 'absolute', left: 0, right: 0, top: '100%', height: 0 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, flexShrink: 1, zIndex: 3 },
  barEnd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 0, zIndex: 4 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 3, maxWidth: 240 },
  dropTight: { paddingHorizontal: Spacing.two + 2, gap: Spacing.one },
  backdrop: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, cursor: 'default' } as object,
  menu: { position: 'absolute', top: '100%', marginTop: 6, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 60, minWidth: 240, maxWidth: 380, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' } as object,
  check: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  moreFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  tick: { color: '#ffffff', fontSize: 11, lineHeight: 13, fontWeight: '800' },
  hint: { flex: 1, minWidth: 0, textAlign: 'right', fontSize: 13, marginLeft: Spacing.three },
  menuFoot: { borderTopWidth: 1, marginTop: Spacing.one, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  more: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  moreButton: { borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  searchMenu: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, gap: Spacing.one },
  searchCompact: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, fontSize: 15 },
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 4, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  sortActive: { fontWeight: '600' },
});

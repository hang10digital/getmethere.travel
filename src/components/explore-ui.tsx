import { Link } from 'expo-router';
import { Children, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { HScroll } from '@/components/hscroll';

export type ExploreTab = 'trips' | 'cities' | 'flights' | 'hotels' | 'rewards' | 'resources';
const TABS: { value: ExploreTab; label: string; href: '/discover' | '/cities' | '/flights' | '/hotels' | '/rewards' | '/resources' }[] = [
  { value: 'trips', label: 'Trips', href: '/discover' },
  { value: 'cities', label: 'Cities', href: '/cities' },
  { value: 'flights', label: 'Flights', href: '/flights' },
  { value: 'hotels', label: 'Hotels', href: '/hotels' },
  { value: 'rewards', label: 'Rewards', href: '/rewards' },
  { value: 'resources', label: 'Resources', href: '/resources' },
];
export const EXPLORE_PATHS = [...TABS.map((t) => t.href).filter((h) => h !== '/discover'), '/how-to', '/news'];

/** The Trips / Cities / Flights / Hotels / Rewards / Resources switch at the top of Explore. Each is its own page. */
export function ExploreTabs({ active, intro, sub }: { active: ExploreTab; /** A line under the tabs; left out when empty. */ intro?: string; sub?: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const small = width < 600 ? styles.smallTab : undefined;
  const phone = width < 600;
  const row = (
    <View style={[styles.tabs, phone && styles.tabsPhone]} accessibilityRole="tablist">
      {TABS.map((t) => (
        <Link key={t.value} href={t.href} asChild>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === t.value }}>
            <ThemedText type="subtitle" themeColor={active === t.value ? 'text' : 'textSecondary'} style={StyleSheet.flatten([small, active === t.value ? undefined : styles.off])}>
              {t.label}
            </ThemedText>
          </Pressable>
        </Link>
      ))}
    </View>
  );
  return (
    <View style={{ gap: Spacing.one }}>
      {/* Phones: one line that slides sideways, instead of wrapping Resources onto a second row. */}
      {phone ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
          {row}
        </ScrollView>
      ) : (
        row
      )}
      {sub}
      {intro ? <ThemedText themeColor="textSecondary">{intro}</ThemedText> : null}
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

/** A floating menu under a button; a tap anywhere else closes it. */
export function Menu({ open, onClose, children, align = 'left' }: { open: boolean; onClose: () => void; children: React.ReactNode; align?: 'left' | 'right' }) {
  const theme = useTheme();
  if (!open) return null;
  return (
    <>
      <Pressable onPress={onClose} style={styles.backdrop} accessibilityLabel="Close menu" />
      <View style={[styles.menu, align === 'right' ? { right: 0 } : { left: 0 }, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
        <ScrollView style={{ maxHeight: 340 }}>{children}</ScrollView>
      </View>
    </>
  );
}

/**
 * A search as one more filter chip: "🔍 Where", or "Where: Lisbon" once something is typed. A tap opens a
 * small box under it to type in (`children`, given `close`), so the search, ✨ Ask AI, the filters, the count
 * and Sort all share one line instead of a full-width search bar on its own row.
 */
export function SearchDrop({ label, value, onClear, children }: { label: string; value: string; onClear: () => void; children: (close: () => void) => React.ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [x, setX] = useState(0);
  const close = () => setOpen(false);
  const v = value.trim();
  const active = !!v;
  // Up to 380 wide; on phones the screen's width, moved left so it never runs off the edge.
  const room = Math.min(380, width - 48);
  const shift = Math.max(0, x + room - (width - 48));
  return (
    <View style={{ zIndex: open ? 50 : 2 }} onLayout={(e) => setX(e.nativeEvent.layout.x)}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={v ? `${label}: ${v}. Change search` : `Search ${label}`}
        accessibilityState={{ expanded: open }}
        style={[
          styles.drop,
          {
            borderColor: active ? Accent : open ? theme.textSecondary : theme.backgroundSelected,
            backgroundColor: active ? AccentTint : theme.background,
          },
        ]}>
        <LineIcon name="search" color={active ? Accent : theme.textSecondary} size={14} />
        <ThemedText type="small" numberOfLines={1} style={[{ flexShrink: 1 }, active ? { color: Accent, fontWeight: '600' } : undefined]}>
          {v ? `${label}: ${v}` : label}
        </ThemedText>
      </Pressable>
      {open ? (
        <>
          <Pressable onPress={close} style={styles.backdrop} accessibilityLabel="Close search" />
          <View style={[styles.menu, styles.searchMenu, { left: -shift, width: room, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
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
  const [open, setOpen] = useState(false);
  if (!options.length) return null;
  const picked = options.filter((o) => values.includes(o.value));
  const text = !picked.length ? label : picked.length === 1 ? `${label}: ${picked[0].label}` : `${label} · ${picked.length}`;
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <DropButton text={text} active={picked.length > 0} open={open} onPress={() => setOpen(!open)} label={`${label} filter`} />
      <Menu open={open} onClose={() => setOpen(false)}>
        {options.map((o) => {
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

/** Pick one: the Sort menu, or a filter that always has a value (such as which airport). */
export function SingleSelect<V extends string | number>({
  label,
  value,
  options,
  onChange,
  align,
}: {
  label: string;
  value: V;
  options: Option<V>[];
  onChange: (v: V) => void;
  align?: 'left' | 'right';
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <DropButton text={`${label}: ${current?.label ?? ''}`} active={false} open={open} onPress={() => setOpen(!open)} label={`${label}: ${current?.label ?? ''}`} />
      <Menu open={open} onClose={() => setOpen(false)} align={align}>
        {options.map((o) => (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
            }}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.check, (pressed || hovered) && { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" style={o.value === value ? { color: Accent, fontWeight: '600' } : undefined}>
              {o.label}
            </ThemedText>
          </Pressable>
        ))}
      </Menu>
    </View>
  );
}

/**
 * The filter bar at the top of an Explore list, always open: the filters (`children`, MultiSelects) on
 * the left, then the result count, Clear all and Sort. Wraps onto more lines on narrow screens.
 */
export function FilterBar<S extends string>({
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
}: {
  /** First on the line, before the filters: the SearchDrop(s) and the ✨ Ask AI switch. */
  search?: React.ReactNode;
  count: number;
  noun: [string, string];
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
  const fields = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.filterBar}>
      <View style={styles.filters}>
        {search}
        {fields.map((f, i) => (
          // Earlier filters sit above later ones, so an open menu covers the next line when the bar wraps.
          <View key={i} style={{ zIndex: fields.length - i + 2 }}>
            {f}
          </View>
        ))}
      </View>
      <View style={styles.barEnd}>
        <ThemedText type="small" themeColor="textSecondary">
          {count.toLocaleString('en-US')} {count === 1 ? noun[0] : noun[1]}
        </ThemedText>
        {onClear ? (
          <Pressable onPress={onClear} hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Clear all
            </ThemedText>
          </Pressable>
        ) : null}
        {sorts.length > 1 ? <SingleSelect label="Sort" value={sort} options={sorts} onChange={onSort} align="right" /> : null}
        {end}
      </View>
      {action}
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
export function ShowMore({ shown, total, noun, onPress }: { shown: number; total: number; noun: string; onPress: () => void }) {
  const theme = useTheme();
  if (shown >= total) return null;
  return (
    <View style={styles.more}>
      <ThemedText type="small" themeColor="textSecondary">
        Showing {shown} of {total} {noun}
      </ThemedText>
      <Pressable onPress={onPress} accessibilityRole="button" style={[styles.moreButton, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Show more</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  filterBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, zIndex: 5 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, flexShrink: 1, zIndex: 3 },
  barEnd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '100%', marginLeft: 'auto', zIndex: 2 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 3, maxWidth: 240 },
  backdrop: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, cursor: 'default' } as object,
  menu: { position: 'absolute', top: '100%', marginTop: 6, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 60, minWidth: 240, maxWidth: 380, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' } as object,
  check: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#ffffff', fontSize: 11, lineHeight: 13, fontWeight: '800' },
  hint: { flex: 1, minWidth: 0, textAlign: 'right', fontSize: 13, marginLeft: Spacing.three },
  menuFoot: { borderTopWidth: 1, marginTop: Spacing.one, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  more: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  moreButton: { borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one, alignItems: 'baseline' },
  smallTab: { fontSize: 17, lineHeight: 24 },
  tabsPhone: { flexWrap: 'nowrap', columnGap: Spacing.two + 6, paddingRight: Spacing.four },
  tabsScroll: { flexGrow: 0, marginRight: -Spacing.four },
  off: { opacity: 0.55 },
  searchMenu: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, gap: Spacing.one },
  searchCompact: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, fontSize: 15 },
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 4, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  sortActive: { fontWeight: '600' },
});

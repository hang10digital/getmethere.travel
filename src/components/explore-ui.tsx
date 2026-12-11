import { Link } from 'expo-router';
import { Children, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

export type ExploreTab = 'trips' | 'cities' | 'flights' | 'hotels' | 'lounges';
const TABS: { value: ExploreTab; label: string; href: '/' | '/cities' | '/flights' | '/hotels' | '/lounges' }[] = [
  { value: 'trips', label: 'Trips', href: '/' },
  { value: 'cities', label: 'Cities', href: '/cities' },
  { value: 'flights', label: 'Flights', href: '/flights' },
  { value: 'hotels', label: 'Hotels', href: '/hotels' },
  { value: 'lounges', label: 'Lounges', href: '/lounges' },
];
export const EXPLORE_PATHS = TABS.map((t) => t.href).filter((h) => h !== '/');

/** The Trips / Cities / Flights / Hotels / Lounges switch at the top of Explore. Each is its own page. */
export function ExploreTabs({ active, intro }: { active: ExploreTab; intro: string }) {
  const { width } = useWindowDimensions();
  const small = width < 600 ? styles.smallTab : undefined;
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={[styles.tabs, width < 600 && { columnGap: Spacing.two + 4 }]} accessibilityRole="tablist">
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
      <ThemedText themeColor="textSecondary">{intro}</ThemedText>
    </View>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const theme = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}
    />
  );
}

export function FilterRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

export function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, { borderColor: selected ? Accent : theme.backgroundSelected, backgroundColor: selected ? Accent : 'transparent' }]}>
      <ThemedText type="small" style={{ color: selected ? '#ffffff' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export type Option<V extends string | number> = { value: V; label: string; hint?: string };

/**
 * A labelled dropdown: "Trip length · Any length ▾". Picking "Any" clears it. The menu floats over what's
 * below, and a tap anywhere else closes it.
 */
export function Select<V extends string | number>({
  label,
  value,
  options,
  any,
  onChange,
  compact,
}: {
  label?: string;
  value?: V;
  options: Option<V>[];
  /** The "no filter" choice, such as "Any length". Leave out for a select that always has a value (sort). */
  any?: string;
  onChange: (v: V | undefined) => void;
  compact?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const choices: (Option<V> | { value: undefined; label: string; hint?: string })[] = any ? [{ value: undefined, label: any }, ...options] : options;
  return (
    <View style={[compact ? null : styles.field, { zIndex: open ? 50 : 1 }]}>
      {label ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.fieldLabel}>
          {label}
        </ThemedText>
      ) : null}
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Choose'}: ${current?.label ?? any ?? ''}`}
        style={[styles.select, { borderColor: open || current ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.background }]}>
        <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }} themeColor={current ? 'text' : 'textSecondary'}>
          {current?.label ?? any}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {open ? '▴' : '▾'}
        </ThemedText>
      </Pressable>
      {open && (
        <>
          {/* Closes the menu on a tap anywhere else. */}
          <Pressable onPress={() => setOpen(false)} style={styles.backdrop} accessibilityLabel="Close menu" />
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ScrollView style={{ maxHeight: 300 }}>
              {choices.map((o) => {
                const on = o.value === value;
                return (
                  <Pressable
                    key={String(o.value ?? 'any')}
                    onPress={() => {
                      onChange(o.value as V | undefined);
                      setOpen(false);
                    }}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                      styles.option,
                      (pressed || hovered) && { backgroundColor: theme.backgroundElement },
                    ]}>
                    <ThemedText type="small" style={on ? { color: Accent, fontWeight: '600' } : undefined}>
                      {o.label}
                    </ThemedText>
                    {o.hint ? (
                      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                        {o.hint}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );
}

/**
 * The filter card at the top of an Explore list: a Filters button (with how many are on), the result
 * count, Clear all, and Sort. Open, it shows `children` (Selects) in a grid.
 */
export function FilterPanel<S extends string>({
  open,
  onToggle,
  activeCount,
  count,
  noun,
  onClear,
  sorts,
  sort,
  onSort,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  activeCount: number;
  count: number;
  noun: [string, string];
  onClear?: () => void;
  sorts: { value: S; label: string }[];
  sort: S;
  onSort: (s: S) => void;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  // Five filters across on desktop, three on tablets, two on phones.
  const [width, setWidth] = useState(0);
  const gap = Spacing.three;
  const cols = width >= 900 ? 5 : width >= 560 ? 3 : 2;
  const cell = width ? (width - gap * (cols - 1)) / cols : undefined;
  const fields = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={styles.panelHead}>
        <View style={styles.panelLeft}>
          {children ? (
            <Pressable
              onPress={onToggle}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              style={[styles.filtersButton, { borderColor: open || activeCount ? Accent : theme.backgroundSelected }]}>
              <ThemedText type="smallBold" style={{ color: open || activeCount ? Accent : theme.text }}>
                Filters{activeCount ? ` · ${activeCount}` : ''} {open ? '▴' : '▾'}
              </ThemedText>
            </Pressable>
          ) : null}
          <ThemedText type="smallBold">
            {count.toLocaleString('en-US')} {count === 1 ? noun[0] : noun[1]}
          </ThemedText>
          {onClear ? (
            <Pressable onPress={onClear} hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                Clear all
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.sortBox}>
          <ThemedText type="small" themeColor="textSecondary">
            Sort
          </ThemedText>
          <View style={{ minWidth: 150 }}>
            <Select compact value={sort} options={sorts} onChange={(v) => v && onSort(v)} />
          </View>
        </View>
      </View>
      {open && fields.length ? (
        <View style={[styles.grid, { borderTopColor: theme.backgroundSelected }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {fields.map((f, i) => (
            // Earlier fields sit above later ones, so an open menu covers the row below it.
            <View key={i} style={{ width: cell, zIndex: fields.length - i }}>
              {f}
            </View>
          ))}
        </View>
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
  panel: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three, zIndex: 5 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two, zIndex: 3 },
  panelLeft: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  filtersButton: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  sortBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, zIndex: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.three, zIndex: 2 },
  field: { gap: 4 },
  fieldLabel: { fontSize: 12, fontWeight: '600' },
  select: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  backdrop: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, cursor: 'default' } as object,
  menu: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 60, minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' } as object,
  option: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 1 },
  more: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  moreButton: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one, alignItems: 'baseline' },
  smallTab: { fontSize: 17, lineHeight: 24 },
  off: { opacity: 0.55 },
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 4, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  sortActive: { fontWeight: '600' },
});

import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { subtypeOf } from '@/lib/item-types';
import { shortName } from '@/lib/profile';
import type { Category, ItineraryItem, User } from '@/lib/types';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

export type IdeaSort = 'newest' | 'oldest' | 'name' | 'place' | 'type';
export type IdeaFilters = { type: 'all' | Category; place: string; by: string; q: string; sort: IdeaSort };
export const NO_IDEA_FILTERS: IdeaFilters = { type: 'all', place: '', by: '', q: '', sort: 'newest' };

const TYPES: { value: Category; label: string; group: string }[] = [
  { value: 'travel', label: 'Travel', group: 'Travel' },
  { value: 'stay', label: 'Stays', group: 'Stays' },
  { value: 'activity', label: 'Activities', group: 'Activities' },
  { value: 'other', label: 'Other', group: 'Other' },
];

const SORTS: { value: IdeaSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'A to Z' },
  { value: 'place', label: 'Group by place' },
  { value: 'type', label: 'Group by type' },
];

/** Where an idea is: the first part of its place ("Old Town" from "Old Town, San Diego, CA"), or travel's destination. */
export function ideaPlace(i: ItineraryItem): string {
  const raw = (i.category === 'travel' ? i.details.to : i.details.location) ?? '';
  return raw.split(',')[0].trim();
}

const NO_PLACE = 'No place yet';

/**
 * Filters, searches and sorts a trip's ideas. Returns one untitled group, or titled groups when grouped
 * by place or type (biggest place first, "No place yet" last).
 */
export function organizeIdeas(ideas: ItineraryItem[], f: IdeaFilters): { title?: string; items: ItineraryItem[] }[] {
  const q = f.q.trim().toLowerCase();
  const hits = ideas.filter((i) => {
    if (f.type !== 'all' && i.category !== f.type) return false;
    if (f.place && ideaPlace(i).toLowerCase() !== f.place.toLowerCase()) return false;
    if (f.by && i.createdBy !== f.by) return false;
    if (!q) return true;
    const d = i.details;
    return [i.title, d.location, d.to, d.from, d.notes, d.placeName, subtypeOf(i.category, i.subtype).label]
      .filter(Boolean)
      .some((t) => t!.toLowerCase().includes(q));
  });
  // Items without a saved time keep the order they came in (oldest first).
  const order = new Map(ideas.map((i, n) => [i.id, n]));
  const age = (i: ItineraryItem) => i.createdAt ?? String(order.get(i.id) ?? 0).padStart(8, '0');
  const newest = (a: ItineraryItem, b: ItineraryItem) => age(b).localeCompare(age(a));
  const byName = (a: ItineraryItem, b: ItineraryItem) => a.title.localeCompare(b.title);
  if (f.sort === 'oldest') return [{ items: [...hits].sort((a, b) => -newest(a, b)) }];
  if (f.sort === 'name') return [{ items: [...hits].sort(byName) }];
  if (f.sort === 'type') {
    return TYPES.map((t) => ({ title: t.group, items: hits.filter((i) => i.category === t.value).sort(newest) })).filter((g) => g.items.length);
  }
  if (f.sort === 'place') {
    const groups = new Map<string, ItineraryItem[]>();
    for (const i of hits) {
      const p = ideaPlace(i) || NO_PLACE;
      const key = p.toLowerCase();
      groups.set(key, [...(groups.get(key) ?? []), i]);
    }
    return [...groups.values()]
      .map((items) => ({ title: ideaPlace(items[0]) || NO_PLACE, items: items.sort(newest) }))
      .sort((a, b) => (a.title === NO_PLACE ? 1 : b.title === NO_PLACE ? -1 : b.items.length - a.items.length || a.title.localeCompare(b.title)));
  }
  return [{ items: [...hits].sort(newest) }];
}

/** A quiet "Label ▾" with a small menu, like the trip's view switch. */
function Menu<T extends string>({
  label,
  active,
  value,
  options,
  onChange,
}: {
  label: string;
  active: boolean;
  value: T;
  options: { value: T; label: string; n?: number }[];
  onChange: (v: T) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.menuWrap}>
      <Pressable onPress={() => setOpen(!open)} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.menuButton}>
        <ThemedText type="small" style={{ color: active ? theme.text : theme.textSecondary, fontWeight: active ? '700' : '500' }} numberOfLines={1}>
          {label} ▾
        </ThemedText>
      </Pressable>
      {open ? (
        <>
          {Platform.OS === 'web' ? <Pressable style={styles.catcher} onPress={() => setOpen(false)} accessibilityLabel="Close" /> : null}
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            {options.map((o) => (
              <Pressable
                key={o.value}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                accessibilityRole="menuitem"
                style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ flex: 1, fontWeight: o.value === value ? '700' : '400' }} numberOfLines={1}>
                  {o.label}
                </ThemedText>
                {o.n !== undefined ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {o.n}
                  </ThemedText>
                ) : null}
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/**
 * Keeps a long Ideas list organised: type tabs with counts, then search, place, who added it and
 * sort / group. Each control only shows once it would do something (two places, two people...).
 */
export function IdeaTools({
  ideas,
  people,
  value,
  onChange,
  shown,
}: {
  ideas: ItineraryItem[];
  people: User[];
  value: IdeaFilters;
  onChange: (f: IdeaFilters) => void;
  /** How many ideas the filters leave. */
  shown: number;
}) {
  const theme = useTheme();
  const set = (patch: Partial<IdeaFilters>) => onChange({ ...value, ...patch });
  const typeTabs = [
    { value: 'all' as const, label: 'All', n: ideas.length },
    ...TYPES.map((t) => ({ value: t.value, label: t.label, n: ideas.filter((i) => i.category === t.value).length })),
  ].filter((t) => t.value === 'all' || t.n > 0 || t.value === value.type);
  const places = new Map<string, { label: string; n: number }>();
  for (const i of ideas) {
    const p = ideaPlace(i);
    if (!p) continue;
    const k = p.toLowerCase();
    places.set(k, { label: places.get(k)?.label ?? p, n: (places.get(k)?.n ?? 0) + 1 });
  }
  const placeOptions = [...places.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
  const adders = [...new Set(ideas.map((i) => i.createdBy).filter(Boolean))];
  const nameOf = (id: string) => (people.find((p) => p.id === id) ? shortName(people.find((p) => p.id === id)!) : 'Someone');
  const filtered = value.type !== 'all' || !!value.place || !!value.by || !!value.q.trim();
  if (ideas.length < 2) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.types}>
        {typeTabs.map((t) => {
          const on = value.type === t.value;
          return (
            <Pressable
              key={t.value}
              onPress={() => set({ type: t.value })}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.type, on && { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" style={{ color: on ? theme.text : theme.textSecondary, fontWeight: on ? '700' : '500' }}>
                {t.label} <ThemedText type="small" themeColor="textSecondary">{t.n}</ThemedText>
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.controls}>
        {ideas.length >= 5 ? (
          <View style={[styles.search, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            <LineIcon name="search" color={theme.textSecondary} size={14} />
            <TextInput
              value={value.q}
              onChangeText={(q) => set({ q })}
              placeholder="Search ideas"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Search ideas"
              style={[styles.searchInput, { color: theme.text }]}
            />
            {value.q ? (
              <Pressable onPress={() => set({ q: '' })} hitSlop={8} accessibilityLabel="Clear search">
                <LineIcon name="x" color={theme.textSecondary} size={14} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <View style={styles.menus}>
          {placeOptions.length >= 2 ? (
            <Menu
              label={value.place ? (places.get(value.place.toLowerCase())?.label ?? value.place) : 'All places'}
              active={!!value.place}
              value={value.place}
              options={[{ value: '', label: 'All places', n: ideas.length }, ...placeOptions.map((p) => ({ value: p.label, label: p.label, n: p.n }))]}
              onChange={(place) => set({ place })}
            />
          ) : null}
          {adders.length >= 2 ? (
            <Menu
              label={`Added by ${value.by ? nameOf(value.by) : 'anyone'}`}
              active={!!value.by}
              value={value.by}
              options={[
                { value: '', label: 'Added by anyone', n: ideas.length },
                ...adders.map((id) => ({ value: id, label: nameOf(id), n: ideas.filter((i) => i.createdBy === id).length })),
              ]}
              onChange={(by) => set({ by })}
            />
          ) : null}
          <Menu
            label={SORTS.find((s) => s.value === value.sort)?.label ?? 'Newest first'}
            active={value.sort !== 'newest'}
            value={value.sort}
            options={SORTS}
            onChange={(sort) => set({ sort })}
          />
        </View>
      </View>
      {filtered ? (
        <View style={styles.summary}>
          <ThemedText type="small" themeColor="textSecondary">
            {shown === 0 ? 'No ideas match.' : `Showing ${shown} of ${ideas.length}`}
          </ThemedText>
          <Pressable onPress={() => onChange({ ...NO_IDEA_FILTERS, sort: value.sort })} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: theme.text, fontWeight: '600', textDecorationLine: 'underline' }}>
              Clear filters
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** The heading over a group of ideas (a place or a type), with how many are in it. */
export function IdeaGroupTitle({ title, n }: { title: string; n: number }) {
  return (
    <View style={styles.groupTitle}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {n}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two, zIndex: 5 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  type: { borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 5 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, zIndex: 5 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two + 2, flexGrow: 1, flexBasis: 220, maxWidth: 360, height: 36 },
  searchInput: { flex: 1, fontSize: 14, height: 34, outlineStyle: 'none' } as object,
  menus: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto', zIndex: 5 },
  menuWrap: { position: 'relative', zIndex: 20 },
  menuButton: { paddingVertical: Spacing.one, maxWidth: 200 },
  catcher: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 },
  menu: { position: 'absolute', top: 30, right: 0, minWidth: 190, maxHeight: 320, overflow: 'scroll' as 'hidden', borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 2, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  summary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  groupTitle: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingTop: Spacing.two },
});

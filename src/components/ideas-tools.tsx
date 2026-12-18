import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { ideaDateLabel } from '@/lib/idea-date';
import { subtypeOf } from '@/lib/item-types';
import { experienceOf, planKind } from '@/lib/plan-kind';
import { kindOf } from '@/lib/thing-kinds';
import { shortName } from '@/lib/profile';
import { townOf } from '@/lib/suggest-day';
import type { ItineraryItem, User } from '@/lib/types';

import { HScroll } from './hscroll';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

export type IdeaSort = 'newest' | 'oldest' | 'name' | 'date' | 'place';
/** What an idea is, for the Ideas tab's sections and chips. */
export type IdeaGroup = 'eat' | 'do' | 'experiences' | 'loose' | 'stay' | 'travel' | 'other';
export type IdeaFilters = { type: 'all' | IdeaGroup; place: string; by: string; q: string; sort: IdeaSort };
export const NO_IDEA_FILTERS: IdeaFilters = { type: 'all', place: '', by: '', q: '', sort: 'newest' };

/** In the order the sections show. */
const GROUPS: { value: IdeaGroup; label: string }[] = [
  { value: 'eat', label: 'Food & drink' },
  { value: 'do', label: 'See & do' },
  { value: 'experiences', label: 'Experiences & tours' },
  { value: 'loose', label: 'Loose ideas' },
  { value: 'stay', label: 'Stays' },
  { value: 'travel', label: 'Travel' },
  { value: 'other', label: 'Other' },
];

/**
 * Which section an idea goes in. Eating and drinking first, even a loose "Dinner in Old Town"; then a
 * tour or bookable experience ("Whale watching"); then other loose plans; then real places to see and do.
 */
export function ideaGroup(i: ItineraryItem): IdeaGroup {
  if (i.category === 'travel') return 'travel';
  if (i.category === 'stay') return 'stay';
  if (i.category !== 'activity') return 'other';
  const pk = planKind(i);
  const eating = i.subtype === 'food' || i.subtype === 'nightlife';
  if (eating) return kindOf({ title: i.title, tips: [], subtype: i.subtype }).group === 'do' ? 'do' : 'eat';
  if (i.subtype === 'tour' || (pk.kind === 'idea' && pk.experience) || experienceOf(i.title)) return 'experiences';
  if (pk.kind === 'idea') return 'loose';
  return 'do';
}

const SORTS: { value: IdeaSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'A to Z' },
  { value: 'date', label: 'By date' },
  { value: 'place', label: 'Group by place' },
];
/** The sort menu: "Group by city" on trips with ideas in two or more towns, else "Group by area". */
const sortsFor = (cities: boolean) => SORTS.map((o) => (o.value === 'place' ? { ...o, label: cities ? 'Group by city' : 'Group by area' } : o));

/** The town an idea is in ("Kyoto" from "Nishiki Market, Kyoto"), or travel's destination town. */
export function ideaCity(i: ItineraryItem): string {
  return townOf(i.category === 'travel' ? i.details.to : i.details.location) ?? '';
}
/** True when the ideas are spread over two or more towns: then places mean towns (filter and group by city). */
export function ideasInCities(ideas: ItineraryItem[]): boolean {
  return new Set(ideas.map((i) => ideaCity(i).toLowerCase()).filter(Boolean)).size >= 2;
}
/** Where an idea is, for the place filter and grouping: its town on a multi-town trip, else its area. */
const whereFn = (ideas: ItineraryItem[]) => (ideasInCities(ideas) ? ideaCity : ideaPlace);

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
  const where = whereFn(ideas);
  const hits = ideas.filter((i) => {
    if (f.type !== 'all' && ideaGroup(i) !== f.type) return false;
    if (f.place && where(i).toLowerCase() !== f.place.toLowerCase()) return false;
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
  const order2 = f.sort === 'oldest' ? (a: ItineraryItem, b: ItineraryItem) => -newest(a, b) : f.sort === 'name' ? byName : newest;
  // By date: a group per date the ideas are for, in date order, then the ones with no date.
  if (f.sort === 'date') {
    const groups = new Map<string, ItineraryItem[]>();
    for (const i of hits) {
      const key = i.details.ideaDay ?? '';
      groups.set(key, [...(groups.get(key) ?? []), i]);
    }
    const dated = [...groups.keys()].filter(Boolean).sort();
    if (!dated.length) return [{ items: [...hits].sort(newest) }];
    return [...dated, ...(groups.has('') ? [''] : [])].map((key) => ({
      title: key ? formatDay(key) : 'No date yet',
      items: groups.get(key)!.sort((a, b) => (ideaDateLabel(a) ?? '').localeCompare(ideaDateLabel(b) ?? '') || newest(a, b)),
    }));
  }
  if (f.sort === 'place') {
    const groups = new Map<string, ItineraryItem[]>();
    for (const i of hits) {
      const p = where(i) || NO_PLACE;
      const key = p.toLowerCase();
      groups.set(key, [...(groups.get(key) ?? []), i]);
    }
    return [...groups.values()]
      .map((items) => ({ title: where(items[0]) || NO_PLACE, items: items.sort(newest) }))
      .sort((a, b) => (a.title === NO_PLACE ? 1 : b.title === NO_PLACE ? -1 : b.items.length - a.items.length || a.title.localeCompare(b.title)));
  }
  // One kind picked: one list. Otherwise a section per kind (Food & drink, See & do, ...), when there's more than one.
  if (f.type !== 'all') return [{ items: [...hits].sort(order2) }];
  const sections = GROUPS.map((g) => ({ title: g.label, items: hits.filter((i) => ideaGroup(i) === g.value).sort(order2) })).filter((g) => g.items.length);
  return sections.length > 1 ? sections : [{ items: [...hits].sort(order2) }];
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
  const groupOf = new Map(ideas.map((i) => [i.id, ideaGroup(i)]));
  const typeTabs = [
    { value: 'all' as const, label: 'All', n: ideas.length },
    ...GROUPS.map((t) => ({ value: t.value, label: t.label, n: ideas.filter((i) => groupOf.get(i.id) === t.value).length })),
  ].filter((t) => t.value === 'all' || t.n > 0 || t.value === value.type);
  const cities = ideasInCities(ideas);
  const where = whereFn(ideas);
  const places = new Map<string, { label: string; n: number }>();
  for (const i of ideas) {
    const p = where(i);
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
      <View style={styles.topRow}>
        {typeTabs.length > 2 || value.type !== 'all' ? (
          <HScroll style={styles.typesScroll} contentContainerStyle={styles.types}>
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
          </HScroll>
        ) : null}
        <View style={styles.menus}>
          {placeOptions.length >= 2 ? (
            <Menu
              label={value.place ? (places.get(value.place.toLowerCase())?.label ?? value.place) : cities ? 'All cities' : 'All places'}
              active={!!value.place}
              value={value.place}
              options={[{ value: '', label: cities ? 'All cities' : 'All places', n: ideas.length }, ...placeOptions.map((p) => ({ value: p.label, label: p.label, n: p.n }))]}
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
            label={sortsFor(cities).find((s) => s.value === value.sort)?.label ?? 'Newest first'}
            active={value.sort !== 'newest'}
            value={value.sort}
            options={sortsFor(cities)}
            onChange={(sort) => set({ sort })}
          />
        </View>
      </View>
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

/** How many ideas a section shows before "Show more": fewer per section when there are several. */
export const IDEAS_FIRST = { section: 6, list: 12 };

/** "Show N more" under a long section of ideas. */
export function ShowMoreIdeas({ hidden, onPress }: { hidden: number; onPress: () => void }) {
  const theme = useTheme();
  if (hidden <= 0) return null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.more, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" style={{ fontWeight: '600' }}>
        Show {Math.min(hidden, IDEAS_FIRST.list)} more
      </ThemedText>
    </Pressable>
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
  // Chips on the left, place / who / sort menus on the right of the same row.
  topRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: Spacing.one, zIndex: 5 },
  // The type tabs scroll sideways when they don't fit (phones), and shrink to the row instead of overflowing it.
  typesScroll: { flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: '100%' },
  types: { flexDirection: 'row', gap: Spacing.one },
  type: { borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 5 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two + 2, width: '100%', maxWidth: 360, height: 36 },
  searchInput: { flex: 1, fontSize: 14, height: 34, outlineStyle: 'none' } as object,
  menus: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto', zIndex: 5 },
  menuWrap: { position: 'relative', zIndex: 20 },
  menuButton: { paddingVertical: Spacing.one, maxWidth: 200 },
  catcher: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 },
  menu: { position: 'absolute', top: 30, right: 0, minWidth: 190, maxHeight: 320, overflow: 'scroll' as 'hidden', borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 2, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  summary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  more: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  groupTitle: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingTop: Spacing.two },
});

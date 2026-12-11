import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/** The Trips / Cities switch at the top of Explore. Each is its own page with its own search and filters. */
export function ExploreTabs({ active, intro }: { active: 'trips' | 'cities'; intro: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['trips', 'cities'] as const).map((v) => (
          <Link key={v} href={v === 'trips' ? '/' : '/cities'} asChild>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === v }}>
              <ThemedText type="subtitle" themeColor={active === v ? 'text' : 'textSecondary'} style={active === v ? undefined : styles.off}>
                {v === 'trips' ? 'Trips' : 'Cities'}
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

/** "Everywhere" plus one pill per continent. */
export function ContinentRow({ values, selected, onPick }: { values: string[]; selected?: string; onPick: (v?: string) => void }) {
  if (!values.length) return null;
  return (
    <FilterRow>
      <Pill label="Everywhere" selected={!selected} onPress={() => onPick(undefined)} />
      {values.map((c) => (
        <Pill key={c} label={c} selected={selected === c} onPress={() => onPick(selected === c ? undefined : c)} />
      ))}
    </FilterRow>
  );
}

/** A labelled row of pills for one filter. Tapping the selected pill clears it. */
export function Group({ label, values, selected, onPick }: { label: string; values: readonly string[]; selected?: string; onPick: (value: string) => void }) {
  if (!values.length) return null;
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <FilterRow>
        {values.map((v) => (
          <Pill key={v} label={v} selected={selected === v} onPress={() => onPick(v)} />
        ))}
      </FilterRow>
    </View>
  );
}

/** "More filters (2)" on the left, sort options on the right. */
export function Toolbar<S extends string>({
  showMore,
  onToggle,
  activeCount,
  sorts,
  sort,
  onSort,
}: {
  showMore: boolean;
  onToggle: () => void;
  activeCount: number;
  sorts: { value: S; label: string }[];
  sort: S;
  onSort: (s: S) => void;
}) {
  return (
    <View style={styles.bar}>
      <Pressable onPress={onToggle} hitSlop={8}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {showMore ? 'Hide filters' : `More filters${activeCount ? ` (${activeCount})` : ''}`}
        </ThemedText>
      </Pressable>
      <View style={styles.sorts}>
        {sorts.map((s) => (
          <Pressable key={s.value} onPress={() => onSort(s.value)} hitSlop={6}>
            <ThemedText type="small" themeColor={sort === s.value ? 'text' : 'textSecondary'} style={sort === s.value ? styles.sortActive : undefined}>
              {s.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** "12 trips" and, when anything is filtered, "Clear all". */
export function ResultCount({ count, noun, onClear }: { count: number; noun: [string, string]; onClear?: () => void }) {
  return (
    <View style={styles.bar}>
      <ThemedText type="small" themeColor="textSecondary">
        {count} {count === 1 ? noun[0] : noun[1]}
      </ThemedText>
      {onClear && (
        <Pressable onPress={onClear} hitSlop={8}>
          <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
            Clear all
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: Spacing.four, alignItems: 'baseline' },
  off: { opacity: 0.55 },
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 4, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  sortActive: { fontWeight: '600' },
});

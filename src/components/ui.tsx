import { Link, usePathname } from 'expo-router';
import { Children, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nearLimit } from '@/lib/limits';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

/**
 * A scrolling page, as wide as the site header so every page's edges line up with the nav.
 * `overlay` stays put while the page scrolls, e.g. a floating button; `onScroll` hears each scroll.
 */
export function Screen({ children, overlay, onScroll }: { children: ReactNode; overlay?: ReactNode; onScroll?: () => void }) {
  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll} onScroll={onScroll} scrollEventThrottle={onScroll ? 100 : undefined}>
        <View style={styles.content}>{children}</View>
        <SiteFooter />
      </ScrollView>
      {overlay}
    </ThemedView>
  );
}

/** A quiet line at the very bottom of every page with the way to reach support. */
function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith('/support')) return null;
  return (
    <View style={styles.footer}>
      <Link href={{ pathname: '/support', params: { from: pathname } }}>
        <ThemedText type="small" themeColor="textSecondary">
          Help & support
        </ThemedText>
      </Link>
    </View>
  );
}

/**
 * A responsive grid that fits as many columns as its own width allows, each at least `minWidth`,
 * up to `max`. It measures itself, so it works the same in a full-width page or a side column.
 */
export function Grid({
  children,
  minWidth,
  max = 4,
  min = 1,
  gap = Spacing.three,
  rowGap = Spacing.four,
}: {
  children: ReactNode;
  minWidth: number;
  max?: number;
  min?: number;
  gap?: number;
  rowGap?: number;
}) {
  const window = useWindowDimensions().width;
  const [measured, setMeasured] = useState(0);
  // Until it has measured, guess from the window so the first paint is close.
  const width = measured || Math.min(window, WideContentWidth) - Spacing.four * 2;
  const columns = Math.max(min, Math.min(max, Math.floor((width + gap) / (minWidth + gap)) || 1));
  const itemWidth = Math.floor((width - gap * (columns - 1)) / columns);
  const items = Children.toArray(children);
  return (
    <View
      style={[styles.grid, { columnGap: gap, rowGap }]}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w !== measured) setMeasured(w);
      }}>
      {items.map((child, i) => (
        <View key={i} style={{ width: itemWidth }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ThemedView type="backgroundElement" style={[styles.card, style]}>
      {children}
    </ThemedView>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const theme = useTheme();
  const bg = variant === 'primary' ? Accent : variant === 'danger' ? '#D93F3F' : theme.backgroundSelected;
  const fg = variant === 'secondary' ? theme.text : '#ffffff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }]}>
      <ThemedText type="smallBold" style={{ color: fg }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** "12/200": always shown, quiet grey, darker near the limit and red at it. */
export function CharCount({ value, max }: { value: string | undefined; max: number | undefined }) {
  const theme = useTheme();
  const n = value?.length ?? 0;
  if (!max) return null;
  return (
    <ThemedText
      type="small"
      style={{ color: n >= max ? '#D93F3F' : nearLimit(n, max) ? theme.text : theme.textSecondary, fontSize: 12, fontVariant: ['tabular-nums'] }}
      accessibilityLabel={`${n} of ${max} characters`}
      accessibilityLiveRegion="polite">
      {n}/{max}
    </ThemedText>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <CharCount value={props.value} max={props.maxLength} />
      </View>
      <TextInput
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? Accent : theme.backgroundSelected }]}>
      <ThemedText type="small" style={{ color: selected ? '#ffffff' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <ThemedText type="small" style={{ color: '#D93F3F' }}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: Spacing.six },
  content: { width: '100%', maxWidth: WideContentWidth, padding: Spacing.four, gap: Spacing.four },
  footer: { width: '100%', maxWidth: WideContentWidth, paddingHorizontal: Spacing.four, paddingTop: Spacing.four },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  button: {
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  field: { gap: Spacing.one, flexGrow: 1, minWidth: 160 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  chip: { paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});

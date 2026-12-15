import { Link, type Href } from 'expo-router';
import { Children, Fragment, useState, type ReactNode } from 'react';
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

import { Accent, Danger, Radius, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nearLimit } from '@/lib/limits';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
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

/** A quiet line at the bottom of every page: where businesses and the curious find their way in. */
function SiteFooter() {
  const theme = useTheme();
  const links: { label: string; href: Href }[] = [
    { label: 'Plans & pricing', href: '/pricing' },
    { label: 'For travel planners', href: '/pro' },
    { label: 'For businesses', href: '/business' },
    { label: 'Help & support', href: '/support' },
  ];
  return (
    <View style={[styles.footer, { borderColor: theme.backgroundSelected }]}>
      {links.map((l) => (
        <Link key={l.label} href={l.href}>
          <ThemedText type="small" themeColor="textSecondary">
            {l.label}
          </ThemedText>
        </Link>
      ))}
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
  insertAfter,
  insert,
}: {
  children: ReactNode;
  minWidth: number;
  /**
   * A full-width block under the row holding child `insertAfter` (e.g. a plan opened from its photo),
   * given the middle of that child's column so it can point up at it.
   */
  insertAfter?: number;
  insert?: (centerX: number) => ReactNode;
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
      {items.map((child, i) => {
        // Opened: the child gets a ring, and the others on its row step back, so it's clear which one the block below belongs to.
        const opened = insertAfter === i;
        const rowMate = insertAfter !== undefined && !opened && Math.floor(i / columns) === Math.floor(insertAfter / columns);
        const cell = (
          <View key={i} style={[{ width: itemWidth }, opened && styles.gridOpened, rowMate && styles.gridRowMate]}>
            {child}
          </View>
        );
        if (insertAfter === undefined || !insert) return cell;
        // The last child on the opened one's row: the block goes after it, on a line of its own.
        const rowEnd = Math.min(items.length - 1, (Math.floor(insertAfter / columns) + 1) * columns - 1);
        if (i !== rowEnd) return cell;
        const col = insertAfter % columns;
        return (
          <Fragment key={i}>
            {cell}
            <View style={{ width: '100%' }}>{insert(col * (itemWidth + gap) + itemWidth / 2)}</View>
          </Fragment>
        );
      })}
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

/**
 * The app's buttons. A button does something; to pick between options use Chip or Segmented instead.
 * - primary: filled green, bold. One per view, for the main action (Save, Update plan, Book).
 * - secondary: outlined, for other actions beside it (Cancel, Edit, Share).
 * - tertiary: text only, for small or low-stakes actions (Try again, Show more).
 * - danger: filled red, for deleting or leaving. `dangerOutline` is the quieter red version.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'dangerOutline';

/** The look of a button, for a Pressable that can't be a Button (a Link with asChild, custom content). */
export function useButtonStyle(variant: ButtonVariant = 'primary', size: 'md' | 'sm' = 'md') {
  const theme = useTheme();
  const filled = variant === 'primary' || variant === 'danger';
  const color = variant === 'danger' || variant === 'dangerOutline' ? Danger : Accent;
  const container: ViewStyle = {
    ...(variant === 'tertiary' ? styles.tertiary : size === 'sm' ? styles.buttonSm : styles.button),
    backgroundColor: filled ? color : 'transparent',
    borderWidth: variant === 'secondary' || variant === 'dangerOutline' ? 1 : 0,
    borderColor: variant === 'secondary' ? theme.textSecondary + '66' : color,
  };
  const text = filled ? '#ffffff' : variant === 'secondary' ? theme.text : color;
  return { container, text };
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  icon,
  style,
  accessibilityLabel,
  block,
}: {
  label: string;
  onPress: () => void;
  /** Stretch to the full width of its container (booking boxes, forms). */
  block?: boolean;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  disabled?: boolean;
  /** A short symbol before the label, e.g. "+" or "↻". */
  icon?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const look = useButtonStyle(variant, size);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [look.container, block && { alignSelf: 'stretch' }, { opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      {/* Labels are always one line: an owner-entered name can never wrap the arrow onto its own row. */}
      <ThemedText type="smallBold" numberOfLines={1} style={{ color: look.text, fontWeight: '700', textAlign: 'center', flexShrink: 1 }}>
        {icon ? `${icon} ` : ''}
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
      style={{ color: n >= max ? Danger : nearLimit(n, max) ? theme.text : theme.textSecondary, fontSize: 12, fontVariant: ['tabular-nums'] }}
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

/**
 * A pill to pick or filter with. Picked chips go dark (light in dark mode), never green, so they can't be
 * mistaken for a primary Button. Without `selected` it's a suggestion: an outlined pill you can tap.
 * With `user`, their small profile photo sits before the name, to tell people apart.
 */
export function Chip({
  label,
  selected,
  onPress,
  user,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  user?: Pick<User, 'id' | 'name' | 'avatarUrl'>;
}) {
  const look = useChipStyle(!!selected);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [look.container, user && styles.personChip, pressed && { opacity: 0.8 }]}>
      {user ? <Avatar user={user} size={20} /> : null}
      <ThemedText type="small" style={{ color: look.text, fontWeight: selected ? '600' : '400' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** The look of a Chip, for pickers that draw their own pill (counts, icons, links). */
export function useChipStyle(selected: boolean) {
  const theme = useTheme();
  const container: ViewStyle = {
    ...styles.chip,
    backgroundColor: selected ? theme.text : 'transparent',
    borderColor: selected ? theme.text : theme.backgroundSelected,
  };
  return { container, text: selected ? theme.background : theme.text };
}

/**
 * A segmented switch for 2 to 5 views of the same thing (Cards / Photos / List). The picked segment is a
 * raised white tile on a grey track, so it reads as a switch, not a button.
 */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  stretch,
  small,
}: {
  options: { value: V; label: string; accessibilityLabel?: string }[];
  value: V;
  onChange: (v: V) => void;
  accessibilityLabel?: string;
  /** Fill the container's width, segments shared equally (e.g. Sign in / Create account). */
  stretch?: boolean;
  /** A compact switch that sits inside a list row (e.g. Total / Each next to a price). */
  small?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.segTrack, small && styles.segTrackSmall, { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected }, stretch && { alignSelf: 'stretch' }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.accessibilityLabel}
            style={[styles.seg, stretch && styles.segStretch, small && styles.segSmall, on && [styles.segOn, { backgroundColor: theme.background }]]}>
            <ThemedText type="small" themeColor={on ? 'text' : 'textSecondary'} style={[{ fontWeight: on ? '700' : '500' }, small && styles.segSmallText]}>
              {o.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <ThemedText type="small" style={{ color: Danger }}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  // An outline, so the ring adds no size and the row doesn't shift (web; ignored on the phone apps).
  gridOpened: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: Accent, outlineOffset: 2, borderRadius: 18 } as ViewStyle,
  gridRowMate: { opacity: 0.55 },
  fill: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: Spacing.six, flexGrow: 1 },
  // zIndex 1 keeps open dropdowns (place suggestions, menus) above the footer, which comes later in the page.
  content: { width: '100%', maxWidth: WideContentWidth, padding: Spacing.four, gap: Spacing.four, zIndex: 1 },
  footer: { width: '100%', maxWidth: WideContentWidth - Spacing.four * 2, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.four, borderTopWidth: 1, paddingTop: Spacing.three, marginTop: 'auto', zIndex: 0 },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  button: {
    minWidth: 0,
    maxWidth: '100%',
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: Radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  buttonSm: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three - 4,
    borderRadius: Radius.button - 2,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  tertiary: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.half, alignItems: 'center', alignSelf: 'flex-start' },
  field: { gap: Spacing.one, flexGrow: 1, minWidth: 160 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  chip: { paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, borderWidth: 1 },
  segTrack: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, borderRadius: Radius.control, borderWidth: 1, gap: 2 },
  seg: { paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: Radius.control - 3 },
  segStretch: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two },
  segTrackSmall: { padding: 2, borderRadius: 8 },
  segSmall: { paddingVertical: 2, paddingHorizontal: Spacing.two, borderRadius: 6 },
  segSmallText: { fontSize: 12, lineHeight: 16 },
  segOn: { boxShadow: '0 1px 3px rgba(0,0,0,0.12)' },
  personChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});

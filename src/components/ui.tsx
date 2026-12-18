import { Link, type Href } from 'expo-router';
import { useProVisible, useSiteSetting } from '@/lib/site-settings';
import { getConsent, needsConsent, setConsent } from '@/lib/tracking';
import { Children, useState, type ReactNode } from 'react';
import {
  Platform,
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
import { selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

import { useNavMode } from './main-nav';

import { Avatar } from './avatar';
import { HScroll } from './hscroll';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

/**
 * A scrolling page, as wide as the site header so every page's edges line up with the nav.
 * `overlay` stays put while the page scrolls, e.g. a floating button; `onScroll` hears each scroll.
 */
export function Screen({ children, overlay, onScroll }: { children: ReactNode; overlay?: ReactNode; onScroll?: () => void }) {
  // Signed-in phones have the bottom tab bar and the account menu, so no footer (and no extra bottom room).
  const user = useStore(selectCurrentUser);
  const noFooter = useNavMode() === 'tabs' && !!user;
  const phone = useWindowDimensions().width < 640;
  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={[styles.scroll, noFooter ? styles.scrollTabs : phone && styles.scrollPhone]} onScroll={onScroll} scrollEventThrottle={onScroll ? 100 : undefined}>
        <View style={styles.content}>{children}</View>
        {noFooter ? null : <SiteFooter />}
      </ScrollView>
      {overlay}
    </ThemedView>
  );
}

/** Footer "Cookie choices": shows the banner again. Taking back a yes needs a reload to drop the tags. */
function askCookiesAgain() {
  const was = getConsent();
  setConsent(null);
  if (was === 'yes' && typeof window !== 'undefined') window.location.reload();
}

/**
 * A quiet line at the bottom of every page: where businesses and the curious find their way in.
 * Phones get a small two-line footer (site links, then legal links) with short labels, so nothing wraps.
 */
function SiteFooter() {
  const proOn = useProVisible();
  const theme = useTheme();
  const phone = useWindowDimensions().width < 640;
  const site: { label: string; short: string; href: Href }[] = [
    { label: 'Plans & pricing', short: 'Pricing', href: '/pricing' },
    ...(proOn ? [{ label: 'For travel planners', short: 'Planners', href: '/pro' as Href }] : []),
    { label: 'For businesses', short: 'Businesses', href: '/business' },
    { label: 'Help & support', short: 'Help', href: '/support' },
  ];
  const legal: { label: string; short: string; href: Href }[] = [
    { label: 'Privacy', short: 'Privacy', href: '/legal/privacy' },
    { label: 'Terms', short: 'Terms', href: '/legal/terms' },
    { label: 'Cookies', short: 'Cookies', href: '/legal/cookies' },
    { label: 'Legal', short: 'Legal', href: '/legal' },
  ];
  // Only while the cookie banner applies (Admin → Tracking asks visitors first): lets people change their answer.
  const tracking = useSiteSetting('tracking');
  const cookieChoices =
    Platform.OS === 'web' && needsConsent(tracking) ? (
      <Pressable key="cookie-choices" accessibilityRole="button" onPress={askCookiesAgain}>
        <ThemedText type="small" themeColor="textSecondary">
          {phone ? 'Choices' : 'Cookie choices'}
        </ThemedText>
      </Pressable>
    ) : null;
  const row = (links: typeof site) =>
    links.map((l) => (
      <Link key={l.label} href={l.href} accessibilityLabel={l.label}>
        <ThemedText type="small" themeColor="textSecondary">
          {phone ? l.short : l.label}
        </ThemedText>
      </Link>
    ));
  if (phone) {
    return (
      <View style={[styles.footer, styles.footerPhone, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.footerRow}>{row(site)}</View>
        <View style={styles.footerRow}>
          {row(legal)}
          {cookieChoices}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.footer, { borderColor: theme.backgroundSelected }]}>
      {row([...site, ...legal])}
      {cookieChoices}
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

/** Counters only on fields long enough to run out of room; a date or a 2-digit number never needs one. */
const COUNT_FROM = 20;

/**
 * Labelled text input. `width` gives a fixed-size field (dates, times, short numbers) that never grows past or spills
 * out of its slot; without it the field fills the row (min 160).
 */
export function Field({ label, width, ...props }: TextInputProps & { label: string; width?: number }) {
  const theme = useTheme();
  const showCount = (props.maxLength ?? 0) >= COUNT_FROM;
  return (
    <View style={[styles.field, width != null && { width, minWidth: 0, flexGrow: 0, flexShrink: 1 }]}>
      <View style={styles.fieldHead}>
        <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </ThemedText>
        {showCount ? <CharCount value={props.value} max={props.maxLength} /> : null}
      </View>
      <TextInput
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }, width != null && { width: '100%', minWidth: 0 }]}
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
  leading,
  soft,
}: {
  label: string;
  selected?: boolean;
  /** A quieter pick (accent outline, not solid): for second-level choices under a main one. */
  soft?: boolean;
  onPress?: () => void;
  user?: Pick<User, 'id' | 'name' | 'avatarUrl'>;
  /** A small picture before the label (a family member's face), drawn like `user`'s avatar. */
  leading?: ReactNode;
}) {
  const solid = useChipStyle(!!selected && !soft);
  const look = selected && soft ? { container: { ...solid.container, borderColor: Accent, borderWidth: 1.5 }, text: Accent } : solid;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [look.container, (user || leading) ? styles.personChip : null, pressed && { opacity: 0.8 }]}>
      {user ? <Avatar user={user} size={20} /> : leading}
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
  /** `icon`: draw just that icon (the label becomes its accessible name and hover hint). */
  options: { value: V; label: string; accessibilityLabel?: string; icon?: LineIconName }[];
  value: V;
  onChange: (v: V) => void;
  accessibilityLabel?: string;
  /** Fill the container's width, segments shared equally (e.g. Sign in / Create account). */
  stretch?: boolean;
  /** A compact switch that sits inside a list row (e.g. Total / Each next to a price). */
  small?: boolean;
}) {
  const theme = useTheme();
  // Narrow phones: tighter segments, and they may shrink (labels wrap) rather than run off the screen.
  const narrow = useWindowDimensions().width < 440;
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
            accessibilityLabel={o.accessibilityLabel ?? (o.icon ? o.label : undefined)}
            {...({ title: o.icon ? o.label : undefined } as object)}
            style={[styles.seg, narrow && styles.segNarrow, stretch && styles.segStretch, small && styles.segSmall, on && [styles.segOn, { backgroundColor: theme.background }]]}>
            {o.icon ? (
              <LineIcon name={o.icon} color={on ? theme.text : theme.textSecondary} size={16} />
            ) : (
              <ThemedText type="small" themeColor={on ? 'text' : 'textSecondary'} style={[{ fontWeight: on ? '700' : '500', textAlign: 'center' }, narrow && !small && styles.segNarrowText, small && styles.segSmallText]}>
                {o.label}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

/**
 * A row of filter Chips. On phones it stays on one line and scrolls sideways; on wider screens it wraps.
 * Use it for every chip filter row (not for pick-a-few form fields, which should show all their options).
 */
export function ChipRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { width } = useWindowDimensions();
  if (width >= 640) return <View style={[styles.row, style]}>{children}</View>;
  return (
    <HScroll style={{ flexGrow: 0 }} contentContainerStyle={styles.chipScroll} showsHorizontalScrollIndicator={false}>
      {children}
    </HScroll>
  );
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
  fill: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: Spacing.six, flexGrow: 1 },
  scrollTabs: { paddingBottom: Spacing.two },
  scrollPhone: { paddingBottom: Spacing.three },
  // zIndex 1 keeps open dropdowns (place suggestions, menus) above the footer, which comes later in the page.
  content: { width: '100%', maxWidth: WideContentWidth, padding: Spacing.four, gap: Spacing.four, zIndex: 1 },
  footer: { width: '100%', maxWidth: WideContentWidth - Spacing.four * 2, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: Spacing.four, rowGap: Spacing.two, paddingHorizontal: Spacing.four, borderTopWidth: 1, paddingTop: Spacing.three, marginTop: 'auto', zIndex: 0 },
  footerPhone: { flexDirection: 'column', alignItems: 'center', rowGap: Spacing.two, paddingTop: Spacing.two + 4, paddingHorizontal: Spacing.three },
  footerRow: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: Spacing.three, rowGap: Spacing.one },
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
  segTrack: { flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%', padding: 3, borderRadius: Radius.control, borderWidth: 1, gap: 2 },
  seg: { flexShrink: 1, justifyContent: 'center', paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: Radius.control - 3 },
  segNarrow: { paddingHorizontal: Spacing.two },
  segNarrowText: { fontSize: 13 },
  segStretch: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two },
  segTrackSmall: { padding: 2, borderRadius: 8 },
  segSmall: { paddingVertical: 2, paddingHorizontal: Spacing.two, borderRadius: 6 },
  segSmallText: { fontSize: 12, lineHeight: 16 },
  segOn: { boxShadow: '0 1px 3px rgba(0,0,0,0.12)' },
  personChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  chipScroll: { flexDirection: 'row', flexWrap: 'nowrap', gap: Spacing.two, alignItems: 'center', paddingVertical: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});

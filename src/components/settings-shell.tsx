import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { Screen } from './ui';

export type SettingsTab = 'profile' | 'travel' | 'wallet' | 'notifications' | 'preferences' | 'account';

/** The six Settings tabs, in order. `short` is the label on phones, where six have to fit across. */
export const SETTINGS_TABS: { value: SettingsTab; label: string; short: string; icon: LineIconName; href: Href }[] = [
  { value: 'profile', label: 'Profile', short: 'Profile', icon: 'user', href: '/settings/profile' },
  { value: 'travel', label: 'Travel info', short: 'Travel', icon: 'luggage', href: '/settings/travel' },
  { value: 'wallet', label: 'Wallet', short: 'Wallet', icon: 'wallet', href: '/settings/wallet' },
  { value: 'notifications', label: 'Notifications', short: 'Notify', icon: 'bell', href: '/settings/notifications' },
  { value: 'preferences', label: 'Preferences', short: 'Display', icon: 'sliders', href: '/settings/preferences' },
  { value: 'account', label: 'Account', short: 'Account', icon: 'lock', href: '/settings/account' },
];

/**
 * Every account page lives here: one Settings heading, a link to your public profile (which stays its own
 * showcase page at /account and /u/<handle>), and icon tabs like Discover's. Each tab is its own URL
 * (/settings/<tab>), so links, emails and the account menu can open the right one. Old pages redirect here.
 */
export function SettingsShell({ tab, intro, overlay, children }: { tab: SettingsTab; intro?: string; overlay?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 640;
  const current = SETTINGS_TABS.find((t) => t.value === tab)!;
  usePageMeta({ title: `${current.label} · Settings` });
  return (
    <Screen overlay={overlay}>
      <View style={styles.head}>
        <ThemedText type="subtitle">Settings</ThemedText>
        <Link href="/account" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              View your profile →
            </ThemedText>
          </Pressable>
        </Link>
      </View>
      <View style={[styles.band, { borderBottomColor: theme.backgroundSelected }, phone && styles.bandPhone]} accessibilityRole="tablist">
        {SETTINGS_TABS.map((t) => {
          const on = t.value === tab;
          return (
            <Link key={t.value} href={t.href} asChild replace>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t.label}
                style={StyleSheet.flatten([styles.tab, phone && styles.tabPhone, on && styles.tabOn])}>
                <LineIcon name={t.icon} color={on ? Accent : theme.textSecondary} size={phone ? 20 : 22} />
                <ThemedText
                  type={on ? 'smallBold' : 'small'}
                  themeColor={on ? 'text' : 'textSecondary'}
                  numberOfLines={1}
                  style={phone ? styles.labelPhone : undefined}>
                  {phone ? t.short : t.label}
                </ThemedText>
              </Pressable>
            </Link>
          );
        })}
      </View>
      {intro ? (
        <ThemedText themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
          {intro}
        </ThemedText>
      ) : null}
      {children}
    </Screen>
  );
}

/** A bordered card with a title, used by the Settings tabs. */
export function SettingsCard({ title, aside, hint, children }: { title: string; aside?: ReactNode; hint?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.cardHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17, flexShrink: 1 }}>
          {title}
        </ThemedText>
        {typeof aside === 'string' ? (
          <ThemedText type="small" style={{ color: Accent }}>
            {aside}
          </ThemedText>
        ) : (
          aside
        )}
      </View>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
          {hint}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: Spacing.two },
  band: { flexDirection: 'row', gap: Spacing.five, borderBottomWidth: 1, marginTop: -Spacing.two },
  bandPhone: { gap: 0, justifyContent: 'space-between' },
  tab: { alignItems: 'center', gap: 3, paddingTop: Spacing.two, paddingBottom: Spacing.two, paddingHorizontal: Spacing.one, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1, minWidth: 64 },
  tabPhone: { flex: 1, minWidth: 0, paddingHorizontal: 0 },
  tabOn: { borderBottomColor: Accent },
  labelPhone: { fontSize: 12, lineHeight: 16 },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
});

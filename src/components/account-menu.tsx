import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Switch, View, useWindowDimensions } from 'react-native';

import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCredits, getAiCredits, latestAiCredits, onCreditsChange, shortCredits } from '@/lib/ai-trip';
import { signOut } from '@/lib/api';
import { setScheme, useScheme } from '@/lib/color-scheme';
import { useMyBusinesses } from '@/lib/business';
import { isPro, loadInquiries } from '@/lib/pro';
import { useProVisible } from '@/lib/site-settings';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';

type Entry = {
  label: string;
  href?: string;
  badge?: number;
  onPress?: () => void;
  divider?: boolean;
  /** Quiet text on the right (the Travel credits balance). */
  value?: string;
  /** A switch on the right instead (Dark mode). Tapping the row flips it. */
  toggle?: boolean;
};

/** The signed-in traveller's Travel credits, kept fresh as AI features spend them. Null when unreadable. */
function useCreditBalance(userId: string, plan: Parameters<typeof getAiCredits>[0]) {
  const [total, setTotal] = useState<number | null>(latestAiCredits()?.total ?? null);
  useEffect(() => {
    const off = onCreditsChange((c) => setTotal(c ? c.total : null));
    getAiCredits(plan).catch(() => null);
    return off;
  }, [userId, plan]);
  return total;
}

/**
 * The avatar + first name at the top right. Opens a calm list of account places.
 * It sits in a transparent Modal so it draws above every page; a tap outside or Esc closes it.
 * On phones it slides up as a sheet from the bottom, on wider screens it hangs under the avatar.
 */
/** `compact` (phone header) shows just the photo, no first name or arrow. */
export function AccountMenu({
  user,
  isAdmin,
  supportUnread,
  friendRequests = 0,
  compact,
  tab,
  tabOn,
}: {
  user: User;
  isAdmin: boolean;
  supportUnread: number;
  friendRequests?: number;
  compact?: boolean;
  /** The Profile tab in the phone bottom bar: photo over a "Profile" label, menu as a sheet. */
  tab?: boolean;
  tabOn?: boolean;
}) {
  const proOn = useProVisible();
  const router = useRouter();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 600 || !!tab;
  const [open, setOpen] = useState(false);
  const swipe = useSwipeDown(() => setOpen(false), phone);
  const [top, setTop] = useState(56);
  const [right, setRight] = useState<number>(Spacing.four);
  const anchor = useRef<React.ComponentRef<typeof View>>(null);
  // Pro planners: "Plan my trip" requests they haven't opened yet.
  const [newRequests, setNewRequests] = useState(0);
  const balance = useCreditBalance(user.id, user.plan);
  const scheme = useScheme();
  const pro = isPro(user.plan);
  // Business owners (or anyone with a claim in) get their dashboard here; nobody else sees business links.
  const biz = useMyBusinesses(user.id).data;
  const owner = !!(biz && (biz.businesses.length || biz.claims.length));
  useEffect(() => {
    if (!pro || !proOn) return;
    let live = true;
    void loadInquiries(user.id).then((list) => live && setNewRequests(list.filter((q) => !q.seen).length));
    return () => {
      live = false;
    };
  }, [pro, proOn, user.id, open]);

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const show = () => {
    anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      setTop(y + h + 8);
      setRight(Math.max(Spacing.three, width - (x + w)));
      setOpen(true);
    });
  };
  const go = (href: string) => {
    setOpen(false);
    router.push(href as never);
  };

  // Your balance and your own places first, then Settings (every account page is a tab there), then Admin and Sign out.
  const entries: Entry[] = [
    ...(balance !== null ? [{ label: '✨ Travel credits', href: '/credits', value: shortCredits(balance) } as Entry] : []),
    { label: 'People', href: '/people', badge: friendRequests },
    { label: 'Your alerts', href: '/alerts' },
    { label: 'Your questions', href: '/world/questions?show=asked' },
    // Pro planners: their public profile, branding and trip requests.
    // Hidden while the Professional plan is tabled (PRO_VISIBLE), even for accounts on it.
    ...(pro && proOn ? [{ label: 'Planner profile', href: '/pro', badge: newRequests } as Entry] : []),
    ...(pro && proOn ? [{ label: 'Clients', href: '/clients' } as Entry] : []),
    ...(owner ? [{ label: 'Your businesses', href: '/business/dashboard' } as Entry] : []),
    { label: 'Settings', href: '/settings/profile', divider: true },
    { label: 'Plan & billing', href: '/settings/account' },
    { label: 'Dark mode', toggle: true, onPress: () => setScheme(scheme === 'dark' ? 'light' : 'dark') },
    { label: 'Plans & pricing', href: '/pricing' },
    ...(pro || !proOn ? [] : [{ label: 'For travel planners', href: '/pro' } as Entry]),
    ...(owner ? [] : [{ label: 'For businesses', href: '/business' } as Entry]),
    { label: 'Help & support', href: '/support', badge: supportUnread },
    ...(isAdmin ? [{ label: 'Admin', href: '/admin', divider: true } as Entry] : []),
    {
      label: 'Sign out',
      divider: !isAdmin,
      onPress: async () => {
        setOpen(false);
        await signOut();
        router.replace('/');
      },
    },
  ];

  return (
    <View ref={anchor} collapsable={false}>
      <Pressable
        style={tab ? styles.tab : styles.me}
        onPress={show}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={supportUnread ? `Account menu, ${supportUnread} unread support replies` : 'Account menu'}>
        <View style={tab ? [styles.tabRing, { borderColor: tabOn || open ? Accent : 'transparent' }] : undefined}>
          <Avatar user={user} size={tab ? 21 : 28} />
          {supportUnread || friendRequests ? <View style={[styles.dot, { borderColor: theme.backgroundElement }]} /> : null}
        </View>
        {tab ? (
          <ThemedText style={[styles.tabLabel, { color: tabOn || open ? theme.text : theme.textSecondary, fontWeight: tabOn || open ? '700' : '500' }]}>Profile</ThemedText>
        ) : compact ? null : (
          <>
            <ThemedText type="smallBold">{user.name.split(' ')[0]}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              ▾
            </ThemedText>
          </>
        )}
      </Pressable>
      <Modal visible={open} transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={() => setOpen(false)} accessibilityLabel="Close menu">
          <Pressable
            ref={swipe}
            // Swallow taps so only the empty backdrop closes the menu.
            onPress={() => {}}
            accessibilityRole="menu"
            style={[
              styles.panel,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              phone ? styles.sheet : { position: 'absolute', top, right, width: 260 },
            ]}>
            {phone ? <SheetGrab onClose={() => setOpen(false)} /> : null}
            {/* Who you are, once: tap to open your profile. */}
            <Pressable
              accessibilityRole="menuitem"
              accessibilityLabel={`${user.name}, view profile`}
              onPress={() => go('/account')}
              style={({ pressed }) => [styles.who, (pressed || undefined) && { backgroundColor: theme.backgroundElement }]}>
              <Avatar user={user} size={40} />
              <View style={{ flex: 1, gap: 1 }}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {user.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 13 }}>
                  {user.username ? `@${user.username} · ` : ''}View profile
                </ThemedText>
              </View>
            </Pressable>
            <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
            {entries.map((e) => (
              <View key={e.label}>
                {e.divider ? <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} /> : null}
                <Pressable
                  accessibilityRole={e.toggle ? 'switch' : 'menuitem'}
                  accessibilityState={e.toggle ? { checked: scheme === 'dark' } : undefined}
                  accessibilityLabel={e.value && balance !== null ? `${formatCredits(balance)} Travel credits. Top up` : undefined}
                  onPress={() => (e.href ? go(e.href) : e.onPress?.())}
                  style={({ pressed }) => [styles.item, (pressed || undefined) && { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="small">{e.label}</ThemedText>
                  {e.value ? (
                    <View style={styles.valuePill}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.valueText}>
                        {e.value}
                      </ThemedText>
                    </View>
                  ) : null}
                  {e.toggle ? (
                    <Switch
                      value={scheme === 'dark'}
                      onValueChange={(v) => setScheme(v ? 'dark' : 'light')}
                      trackColor={{ true: Accent, false: theme.backgroundSelected }}
                      style={styles.switch}
                    />
                  ) : null}
                  {e.badge ? (
                    <View style={styles.badge}>
                      <ThemedText style={styles.badgeText}>{e.badge}</ThemedText>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { alignItems: 'center', gap: 3 },
  tabRing: { borderWidth: 1.5, borderRadius: 13, padding: 0.5, marginTop: -1 },
  tabLabel: { fontSize: 11, lineHeight: 14 },
  me: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { position: 'absolute', top: -2, right: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: Accent, borderWidth: 2 },
  backdrop: { flex: 1, backgroundColor: 'transparent' },
  backdropPhone: { justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, paddingVertical: Spacing.one, maxWidth: WideContentWidth, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  sheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: Spacing.four },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  valuePill: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999, backgroundColor: `${Accent}1A` },
  valueText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  switch: { transform: [{ scale: 0.8 }], marginVertical: -6 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.one },
  badge: { minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '800' },
});

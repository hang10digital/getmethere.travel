import { router, usePathname } from 'expo-router';
import { lazy, Suspense, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { useIsAdmin } from '@/lib/admin';
import { memberOf } from '@/lib/group';
import { askToJoin } from '@/lib/join-prompt';
import { useNotifications } from '@/lib/notifications';
import { canCreateTrip } from '@/lib/plans';
import { useTabPlusOverride } from '@/lib/tab-plus';
import { useUnreadReplies } from '@/lib/support';
import { friendLists, selectAllUnreadMentions, selectCurrentUser, selectFriendships, selectMyTrips, selectOwnedTripCount, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

import { AccountMenu } from './account-menu';
import { LineIcon, type LineIconName } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { discoverSectionFor } from './section-bar';
import { ThemedText } from './themed-text';

// The New trip form loads when "Plan it myself" is tapped, not with every page.
const NewTripForm = lazy(() => import('./new-trip-form').then((m) => ({ default: m.NewTripForm })));

/**
 * The main navigation (Mark, 2026-12-16, design A): Travel first (your own trips and saved, the old My
 * travel), then Explore (places and other travellers' trips) and the other research sections as plain words.
 * Wide screens: one header bar. Phones and tablets (< TABS_BELOW): a slim top bar plus bottom tabs
 * Travel · Browse · + · Alerts · Profile, where Browse opens a sheet of the five sections.
 */
export const TABS_BELOW = 900;
/** Wide but not roomy (small laptops): the header tightens (no first name, closer words). */
export const COMPACT_BELOW = 1120;
const TAB_BAR = 60;

export type NavMode = 'tabs' | 'compact' | 'full';
export function useNavMode(): NavMode {
  const { width } = useWindowDimensions();
  return width < TABS_BELOW ? 'tabs' : width < COMPACT_BELOW ? 'compact' : 'full';
}

/** Routes with their own focused chrome: no header, no tabs. */
export function navHidden(pathname: string) {
  return pathname.startsWith('/c/') || pathname === '/welcome';
}
// A conversation keeps its message box at the bottom of the screen, like any messaging app.
const tabsHidden = (pathname: string) => navHidden(pathname) || pathname === '/sign-in' || pathname === '/reset-password' || /^\/messages\/./.test(pathname);

/** Room the bottom tabs take, for things pinned to the bottom of the screen (toasts, banners, the Ask AI bubble). */
export function useTabBarSpace() {
  const mode = useNavMode();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  return mode === 'tabs' && !tabsHidden(pathname) ? TAB_BAR + insets.bottom : 0;
}

/** Keeps pages clear of the bottom tabs: the page area ends where the tab bar starts. */
export function TabSpace({ children }: { children: React.ReactNode }) {
  const space = useTabBarSpace();
  return <View style={{ flex: 1, paddingBottom: space }}>{children}</View>;
}

export const SECTIONS: { key: string; label: string; href: '/world' | '/flights' | '/hotels' | '/rewards' | '/resources'; icon: LineIconName; note: string }[] = [
  { key: 'world', label: 'Explore', href: '/world', icon: 'globe', note: 'Countries, cities, events, trips, lists' },
  { key: 'flights', label: 'Flights', href: '/flights', icon: 'plane', note: 'Deals, search, points, lounges, airports' },
  { key: 'hotels', label: 'Hotels', href: '/hotels', icon: 'bed', note: 'Browse, prices, points stays, brands' },
  { key: 'rewards', label: 'Rewards', href: '/rewards', icon: 'gift', note: 'Programs, cards, transfer bonuses' },
  { key: 'resources', label: 'Resources', href: '/resources', icon: 'lightbulb', note: 'How-tos, tools and travel news' },
];

/** Where you are: Trips (your trips, saved, other travellers' trips), one of the five sections, or AI. */
export function useNavPlace() {
  const pathname = usePathname();
  const sec = discoverSectionFor(pathname);
  const ai = pathname.startsWith('/trips/ai') || pathname === '/ask';
  const trips = !ai && (pathname.startsWith('/trips') || pathname === '/saved' || pathname.startsWith('/alerts') || pathname === '/notifications');
  return { pathname, trips, ai, section: sec && sec !== 'trips' ? sec : null };
}

/** Invites you haven't answered plus chat messages that @mention you: the small count on Trips. */
export function useTripsWaiting() {
  const user = useStore(selectCurrentUser);
  const myTrips = useStore(selectMyTrips);
  const mentions = useStore(selectAllUnreadMentions);
  return user ? myTrips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited').length + mentions : 0;
}

/** + New trip goes to the new trip page, or to plans when you're at your plan's trip limit. */
export function useNewTripHref(): '/trips/new' | '/pricing' | '/sign-in' {
  const user = useStore(selectCurrentUser);
  const owned = useStore(selectOwnedTripCount);
  if (!user) return '/sign-in';
  return canCreateTrip(user.plan, owned) ? '/trips/new' : '/pricing';
}

export function CountBadge({ n, style }: { n: number; style?: object }) {
  const theme = useTheme();
  if (!n) return null;
  return (
    <View style={[styles.badge, { borderColor: theme.background }, style]} accessibilityLabel={`${n} waiting`}>
      <ThemedText style={styles.badgeText}>{n > 9 ? '9+' : n}</ThemedText>
    </View>
  );
}

/** Phones and tablets: the bottom tab bar. */
export function BottomTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const mode = useNavMode();
  const user = useStore(selectCurrentUser);
  const { pathname, trips, section } = useNavPlace();
  const waiting = useTripsWaiting();
  const newTrip = useNewTripHref();
  const { unread } = useNotifications(user?.id);
  const [sheet, setSheet] = useState(false);
  // A trip you can add to takes over the +: it adds a plan (or an idea) there instead of starting a new trip.
  const pagePlus = useTabPlusOverride();
  // New trip opens as a sheet over the page you're on (Mark, 2026-12-16); swipe down or tap outside to go back.
  const [newOpen, setNewOpen] = useState(false);
  if (mode !== 'tabs' || tabsHidden(pathname)) return null;

  const cur = SECTIONS.find((x) => x.key === section);
  // The feed and managing your alerts both light up Alerts (not Travel) on the bottom bar.
  const alerts = pathname.startsWith('/notifications') || pathname.startsWith('/alerts');
  const go = (href: string) => {
    setSheet(false);
    router.push(href as never);
  };

  return (
    <>
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { height: TAB_BAR + insets.bottom, paddingBottom: insets.bottom, backgroundColor: theme.background, borderTopColor: theme.backgroundSelected }]}>
        <Tab label="Travel" icon="route" on={trips && !alerts} badge={waiting} onPress={() => (user ? go('/trips') : askToJoin({ reason: 'trips', resume: () => router.push('/trips' as never) }))} />
        {/* In a section, the tab names it (Hotels, Flights...), so you always know where you are. */}
        <Tab label={cur?.label ?? 'Browse'} icon={cur?.icon ?? 'compass'} on={!!section || sheet} onPress={() => setSheet(true)} />
        <Pressable
          onPress={() => (pagePlus ? pagePlus.onPress() : newTrip === '/trips/new' && pathname !== '/trips/new' ? setNewOpen(true) : go(newTrip))}
          accessibilityRole="button"
          accessibilityLabel={pagePlus?.label ?? 'New trip'}
          style={styles.tab}
          {...({ title: pagePlus?.label ?? 'New trip' } as object)}>
          <View style={styles.plus}>
            <LineIcon name="plus" color="#ffffff" size={26} />
          </View>
        </Pressable>
        {user ? (
          <>
            <Tab label="Alerts" icon="bell" on={alerts} badge={unread} onPress={() => go('/notifications')} />
            <ProfileTab user={user} />
          </>
        ) : (
          <>
            {/* Alerts stays in the bar signed out so the tabs don't shift; tapping it invites them to join. */}
            <Tab label="Alerts" icon="bell" on={false} onPress={() => askToJoin({ reason: 'alert', resume: () => router.push('/notifications' as never) })} />
            <Tab label="Sign in" icon="users" on={pathname === '/sign-in'} onPress={() => go('/sign-in')} />
          </>
        )}
      </View>
      <ExploreSheet open={sheet} current={section} onClose={() => setSheet(false)} onGo={go} />
      {newOpen ? <NewTripSheet onClose={() => setNewOpen(false)} /> : null}
    </>
  );
}

function Tab({ label, icon, on, badge = 0, onPress, hidden }: { label: string; icon: LineIconName; on: boolean; badge?: number; onPress: () => void; hidden?: boolean }) {
  const theme = useTheme();
  if (hidden) return <View style={styles.tab} />;
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={badge ? `${label}, ${badge} new` : label} style={styles.tab}>
      <View>
        <LineIcon name={icon} color={on ? Accent : theme.textSecondary} size={23} />
        <CountBadge n={badge} style={styles.tabBadge} />
      </View>
      <ThemedText style={[styles.label, { color: on ? theme.text : theme.textSecondary, fontWeight: on ? '700' : '500' }]}>{label}</ThemedText>
    </Pressable>
  );
}

/** Profile opens the same account menu as the avatar on wide screens (as a sheet), with a Profile label under the photo. */
function ProfileTab({ user }: { user: User }) {
  const isAdmin = useIsAdmin(user.id);
  const supportReplies = useUnreadReplies(user.id);
  const friendships = useStore(selectFriendships);
  const friendRequests = friendLists(friendships, user.id).incoming.length;
  const pathname = usePathname();
  const on = pathname.startsWith('/account') || pathname.startsWith('/settings') || pathname.startsWith('/profile');
  return (
    <View style={styles.tab}>
      <AccountMenu tab tabOn={on} user={user} isAdmin={!!isAdmin} supportUnread={supportReplies} friendRequests={friendRequests} />
    </View>
  );
}

/** The New trip form as a tall sheet from the bottom, over whatever page you're on. */
function NewTripSheet({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const insets = useSafeAreaInsets();
  const swipe = useSwipeDown(onClose);
  // Starts with the ways to begin (Mark, 2026-12-17; Build a route added the same day); "Plan it myself" opens the form in the sheet.
  const [manual, setManual] = useState(false);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.newWrap} pointerEvents="box-none">
        <ScrollView
          ref={swipe}
          style={[styles.newSheet, { backgroundColor: theme.background }, edge]}
          contentContainerStyle={{ paddingHorizontal: Spacing.three, paddingBottom: insets.bottom, gap: Spacing.four }}
          keyboardShouldPersistTaps="handled">
          <View>
            <SheetGrab onClose={onClose} />
            <View style={styles.newHead}>
              <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 26 }}>
                New trip
              </ThemedText>
              <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                <LineIcon name="x" color={theme.text} size={20} />
              </Pressable>
            </View>
          </View>
          {manual ? (
            <Suspense fallback={null}>
              <NewTripForm onClose={onClose} />
            </Suspense>
          ) : (
            <View style={{ gap: Spacing.three, paddingBottom: Spacing.three }}>
              <ChoiceCard icon="route" title="Plan it myself" note="Name it, pick where and when, then add flights, stays and things to do." onPress={() => setManual(true)} />
              <ChoiceCard
                icon="map"
                title="🧭 Build a route"
                note="Pick the cities and nights in each, with the routes other travellers took. AI can sketch it too."
                onPress={() => {
                  onClose();
                  router.push('/routes/build' as never);
                }}
              />
              <ChoiceCard
                icon="lightbulb"
                title="✨ Plan with AI"
                note="Describe the trip and get a full draft itinerary to edit."
                accent
                onPress={() => {
                  onClose();
                  router.push('/trips/ai' as never);
                }}
              />
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function ChoiceCard({ icon, title, note, accent, onPress }: { icon: LineIconName; title: string; note: string; accent?: boolean; onPress: () => void }) {
  const theme = useTheme();
  // The light mint tint washes out the theme's light text in dark mode: use a deep green there.
  const dark = theme.background === '#000000';
  const tint = dark ? '#0f2b26' : AccentTint;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.choice, { borderColor: accent ? Accent : theme.backgroundSelected, backgroundColor: accent ? tint : theme.backgroundElement }, pressed && { opacity: 0.8 }]}>
      <View style={[styles.rowIcon, { backgroundColor: accent ? Accent : tint }]}>
        <LineIcon name={icon} color={accent ? '#ffffff' : Accent} size={20} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      </View>
      <ThemedText themeColor="textSecondary">›</ThemedText>
    </Pressable>
  );
}

/** Explore: the five research sections, one tap each. */
function ExploreSheet({ open, current, onClose, onGo }: { open: boolean; current: string | null; onClose: () => void; onGo: (href: string) => void }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const insets = useSafeAreaInsets();
  const swipe = useSwipeDown(onClose);
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable ref={swipe} onPress={() => {}} style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: Spacing.three + insets.bottom }, edge]}>
          <SheetGrab onClose={onClose} style={styles.grab} />
          <ThemedText type="smallBold" style={styles.sheetTitle}>
            Browse
          </ThemedText>
          {SECTIONS.map((x) => {
            const on = x.key === current;
            return (
              <Pressable
                key={x.key}
                onPress={() => onGo(x.href)}
                accessibilityRole="link"
                style={({ pressed }) => [styles.row, { borderTopColor: theme.backgroundSelected }, pressed && { opacity: 0.7 }]}>
                <View style={[styles.rowIcon, { backgroundColor: on ? Accent : AccentTint }]}>
                  <LineIcon name={x.icon} color={on ? '#ffffff' : Accent} size={20} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {x.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {x.note}
                  </ThemedText>
                </View>
                <ThemedText themeColor="textSecondary">›</ThemedText>
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const fixed = (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute';
const styles = StyleSheet.create({
  bar: { position: fixed, left: 0, right: 0, bottom: 0, flexDirection: 'row', borderTopWidth: 1, zIndex: 45 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, lineHeight: 14 },
  plus: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -16,
    boxShadow: '0 4px 12px rgba(14,159,139,0.35)',
  } as object,
  badge: { minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  tabBadge: { position: 'absolute', top: -5, right: -10, borderWidth: 2, minWidth: 19, height: 19, borderRadius: 10 },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: Spacing.four, paddingTop: Spacing.two, width: '100%', maxWidth: 640, alignSelf: 'center' },
  newWrap: { flex: 1, justifyContent: 'flex-end' },
  newSheet: { maxHeight: '94%', flexGrow: 0, width: '100%', maxWidth: 640, alignSelf: 'center', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: 16, borderWidth: 1.5 },
  newHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grab: { marginTop: -Spacing.two, marginBottom: Spacing.one },
  sheetTitle: { fontSize: 18, lineHeight: 24, marginBottom: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 11, borderTopWidth: 1 },
  rowIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});

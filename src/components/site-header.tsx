import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, WideContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { useIsAdmin } from '@/lib/admin';
import { loadUnreadComments } from '@/lib/api';
import { useUnreadReplies } from '@/lib/support';
import { friendLists, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';

import { AccountMenu } from './account-menu';
import { LineIcon } from './line-icon';
import { CountBadge, navHidden, SECTIONS, useNavMode, useNavPlace, useNewTripHref, useTripsWaiting } from './main-nav';
import { MessagesButton } from './messages-dropdown';
import { useHoverSubBar } from './nav-hover-menu';
import { NotificationBell } from './notifications-ui';
import { SiteSearchButton } from './site-search';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

/**
 * The site header. Wide screens: logo, then Travel (first and bold) and Explore · Flights · Hotels · Rewards ·
 * Resources as words with an accent line under where you are, then ✨ AI, + New trip, search, the bell and
 * the account menu. Phones and tablets: just the logo and search; the bottom tabs (main-nav.tsx) carry the rest.
 * Resting the mouse on a word shows its section's row of tabs (nav-hover-menu.tsx). No Home link: the logo goes home. Dark mode and Travel credits live in the account menu.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const isAdmin = useIsAdmin(user?.id);
  // Only shows up when support has replied and you haven't read it yet.
  const supportReplies = useUnreadReplies(user?.id);
  const friendships = useStore(selectFriendships);
  const friendRequests = friendLists(friendships, user?.id ?? null).incoming.length;
  // Chat messages that @mention you count toward the number on Trips.
  useLoad(loadUnreadComments, user?.id ?? '');
  const waiting = useTripsWaiting();
  const newTrip = useNewTripHref();
  const mode = useNavMode();
  const { trips, ai, section } = useNavPlace();
  // Desktop: resting the mouse on a section word shows that section's row of tabs under the header.
  const hover = useHoverSubBar();

  // A pro planner's client link (/c/<code>) carries the planner's branding, and the first-run welcome has its own top bar.
  if (navHidden(pathname)) return null;

  const brand = (
    <Link href="/" asChild>
      <Pressable accessibilityLabel="getmethere.travel home">
        <ThemedText type="smallBold" style={styles.brand}>
          getmethere<ThemedText type="smallBold" style={{ color: Accent }}>.travel</ThemedText>
        </ThemedText>
      </Pressable>
    </Link>
  );

  if (mode === 'tabs') {
    return (
      <ThemedView type="backgroundElement" style={styles.bar}>
        <View style={[styles.inner, styles.innerSlim]}>
          {brand}
          <View style={styles.tools}>
            {user ? <MessagesButton userId={user.id} size={22} /> : null}
            <SiteSearchButton />
            {user ? null : <SignIn />}
          </View>
        </View>
      </ThemedView>
    );
  }

  const compact = mode === 'compact';
  const items = [{ key: 'trips', label: 'Travel', href: '/trips' as const }, ...SECTIONS];
  return (
    <ThemedView type="backgroundElement" style={[styles.bar, { borderBottomColor: theme.backgroundSelected }, styles.barLine]} {...hover.bar}>
      <View style={[styles.inner, styles.innerWide]}>
        <View style={[styles.left, compact && { gap: Spacing.three + 2 }]}>
          <View style={[styles.brandWrap, compact && { marginRight: Spacing.one }]} {...hover.other}>
            {brand}
          </View>
          {items.map((x, i) => {
            // Where you are stays dark and bold while you look at another section's row; the green line follows the mouse.
            const here = x.key === 'trips' ? trips : x.key === section;
            const on = hover.key ? x.key === hover.key : here;
            const first = i === 0;
            return (
              <Link key={x.key} href={x.href} asChild>
                <Pressable {...hover.word(x.key)} accessibilityRole="link" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.word, on && styles.wordOn])}>
                  <ThemedText
                    themeColor={on || here || first ? 'text' : 'textSecondary'}
                    style={[styles.wordText, first && styles.wordFirst, (on || here) && { fontWeight: '700' }]}>
                    {x.label}
                  </ThemedText>
                  {first ? <CountBadge n={waiting} /> : null}
                </Pressable>
              </Link>
            );
          })}
        </View>
        <View style={[styles.tools, compact && { gap: Spacing.two + 4 }]} {...hover.other}>
          <Link href="/trips/ai" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="AI trip planner" style={styles.aiWord}>
              <ThemedText themeColor={ai ? 'text' : 'textSecondary'} style={[styles.wordText, ai && { fontWeight: '700' }]}>
                ✨ AI
              </ThemedText>
            </Pressable>
          </Link>
          <Link href={newTrip} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="New trip" style={StyleSheet.flatten([styles.newTrip, compact && styles.newTripCompact])}>
              <LineIcon name="plus" color="#ffffff" size={16} />
              <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                New trip
              </ThemedText>
            </Pressable>
          </Link>
          <SiteSearchButton />
          {user ? <MessagesButton userId={user.id} /> : null}
          {user ? <NotificationBell userId={user.id} /> : null}
          {user ? (
            <AccountMenu compact={compact} user={user} isAdmin={!!isAdmin} supportUnread={supportReplies} friendRequests={friendRequests} />
          ) : (
            <SignIn />
          )}
        </View>
      </View>
      {hover.row}
    </ThemedView>
  );
}

function SignIn() {
  return (
    <Link href="/sign-in" asChild>
      <Pressable style={styles.account}>
        <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
          Sign in
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', alignItems: 'center' },
  barLine: { borderBottomWidth: 1 },
  inner: {
    width: '100%',
    maxWidth: WideContentWidth,
    paddingHorizontal: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  innerSlim: { paddingVertical: Spacing.two + 2 },
  innerWide: { alignItems: 'stretch', minHeight: 64 },
  left: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.four + 4, flexShrink: 1 },
  brandWrap: { justifyContent: 'center', marginRight: Spacing.three },
  brand: { fontSize: 18 },
  // Words sit on the bar's bottom edge so the accent line under the current one meets the header's border.
  word: { flexDirection: 'row', alignItems: 'center', gap: 5, borderBottomWidth: 3, borderBottomColor: 'transparent', paddingTop: 3, marginBottom: -1 },
  aiWord: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  wordOn: { borderBottomColor: Accent },
  wordText: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  wordFirst: { fontSize: 16, fontWeight: '700' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three + 2 },
  newTrip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Accent, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, marginBottom: 0 },
  newTripCompact: { paddingHorizontal: 11 },
  account: { backgroundColor: Accent, paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
});

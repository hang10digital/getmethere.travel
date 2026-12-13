import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, WideContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useIsAdmin } from '@/lib/admin';
import { loadUnreadComments } from '@/lib/api';
import { setScheme, useScheme } from '@/lib/color-scheme';
import { useUnreadReplies } from '@/lib/support';
import { memberOf } from '@/lib/group';
import { friendLists, selectAllUnreadMentions, selectCurrentUser, selectFriendships, selectMyTrips, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { EXPLORE_PATHS } from './explore-ui';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const LINKS = [
  { href: '/home', label: 'Home', signedIn: true },
  { href: '/', label: 'Discover', signedIn: false },
  { href: '/trips', label: 'My travel', signedIn: false },
  { href: '/people', label: 'People', signedIn: true },
  { href: '/pricing', label: 'Pricing', signedIn: false },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const user = useStore(selectCurrentUser);
  const scheme = useScheme();
  const isAdmin = useIsAdmin(user?.id);
  // Only shows up when support has replied and you haven't read it yet.
  const supportReplies = useUnreadReplies(user?.id);
  // Small counts for things waiting on you: travel friend requests and trip invites.
  const friendships = useStore(selectFriendships);
  const myTrips = useStore(selectMyTrips);
  // Chat messages that @mention you count too.
  useLoad(loadUnreadComments, user?.id ?? '');
  const mentions = useStore(selectAllUnreadMentions);
  const waiting: Record<string, number> = {
    '/people': friendLists(friendships, user?.id ?? null).incoming.length,
    '/trips': user ? myTrips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited').length + mentions : 0,
  };

  return (
    <ThemedView type="backgroundElement" style={styles.bar}>
      <View style={styles.inner}>
        <Link href={user ? '/home' : '/'} asChild>
          <Pressable>
            <ThemedText type="smallBold" style={styles.brand}>
              getmethere<ThemedText type="smallBold" style={{ color: Accent }}>.travel</ThemedText>
            </ThemedText>
          </Pressable>
        </Link>
        <View style={styles.links}>
          {LINKS.filter((l) => user || !l.signedIn).map((l) => {
            const active = l.href === '/' ? pathname === '/' || pathname.startsWith('/places') || EXPLORE_PATHS.some((p) => pathname.startsWith(p)) : pathname.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} asChild>
                <Pressable style={styles.linkWrap}>
                  <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'} style={active ? styles.active : undefined}>
                    {l.label}
                  </ThemedText>
                  {waiting[l.href] ? (
                    <View style={styles.badge} accessibilityLabel={`${waiting[l.href]} waiting`}>
                      <ThemedText style={styles.badgeText}>{waiting[l.href]}</ThemedText>
                    </View>
                  ) : null}
                </Pressable>
              </Link>
            );
          })}
          {supportReplies ? (
            <Link href="/support" asChild>
              <Pressable style={styles.linkWrap} accessibilityLabel={`Support replied: ${supportReplies} unread`}>
                <ThemedText type="small" themeColor={pathname.startsWith('/support') ? 'text' : 'textSecondary'}>
                  Support
                </ThemedText>
                <View style={styles.badge}>
                  <ThemedText style={styles.badgeText}>{supportReplies}</ThemedText>
                </View>
              </Pressable>
            </Link>
          ) : null}
          {isAdmin ? (
            <Link href="/admin" asChild>
              <Pressable>
                <ThemedText
                  type="small"
                  themeColor={pathname.startsWith('/admin') ? 'text' : 'textSecondary'}
                  style={pathname.startsWith('/admin') ? styles.active : undefined}>
                  Admin
                </ThemedText>
              </Pressable>
            </Link>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onPress={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
            hitSlop={8}>
            <ThemedText style={styles.toggle}>{scheme === 'dark' ? '☀️' : '🌙'}</ThemedText>
          </Pressable>
          <Link href={user ? '/account' : '/sign-in'} asChild>
            {user ? (
              <Pressable style={styles.me} accessibilityLabel="Your profile">
                <Avatar user={user} size={28} />
                <ThemedText type="smallBold">{user.name.split(' ')[0]}</ThemedText>
              </Pressable>
            ) : (
              <Pressable style={styles.account}>
                <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                  Sign in
                </ThemedText>
              </Pressable>
            )}
          </Link>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  linkWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: { minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '800' },
  bar: { width: '100%', alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: WideContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  brand: { fontSize: 18 },
  links: { flexDirection: 'row', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two, flexWrap: 'wrap', flexShrink: 1 },
  active: { textDecorationLine: 'underline' },
  toggle: { fontSize: 18, lineHeight: 22 },
  me: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  account: { backgroundColor: Accent, paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
});

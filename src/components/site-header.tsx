import { Link, router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, WideContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useIsAdmin } from '@/lib/admin';
import { formatCredits, getAiCredits, latestAiCredits, onCreditsChange, shortCredits } from '@/lib/ai-trip';
import { loadUnreadComments } from '@/lib/api';
import { setScheme, useScheme } from '@/lib/color-scheme';
import { useUnreadReplies } from '@/lib/support';
import { memberOf } from '@/lib/group';
import { friendLists, selectAllUnreadMentions, selectCurrentUser, selectFriendships, selectMyTrips, useStore } from '@/lib/store';

import { AccountMenu } from './account-menu';
import { EXPLORE_PATHS } from './explore-ui';
import { NotificationBell } from './notifications-ui';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const LINKS = [
  { href: '/', label: 'Home', signedIn: true },
  { href: '/discover', label: 'Discover', signedIn: false },
  { href: '/trips', label: 'My travel', signedIn: false },
  { href: '/trips/ai', label: '✨ AI', signedIn: false },
] as const;

/** The signed-in traveller's Travel credits, kept fresh as AI features spend them. Null when signed out or unreadable. */
function useCreditBalance(userId?: string, plan?: Parameters<typeof getAiCredits>[0]) {
  const [total, setTotal] = useState<number | null>(latestAiCredits()?.total ?? null);
  useEffect(() => {
    if (!userId || !plan) return;
    const off = onCreditsChange((c) => setTotal(c ? c.total : null));
    getAiCredits(plan).catch(() => null);
    return off;
  }, [userId, plan]);
  return userId ? total : null;
}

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
  const friendRequests = friendLists(friendships, user?.id ?? null).incoming.length;
  const waiting: Record<string, number> = {
    '/trips': user ? myTrips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited').length + mentions : 0,
  };

  const balance = useCreditBalance(user?.id, user?.plan);

  // A pro planner's client link (/c/<code>) carries the planner's branding, not ours.
  if (pathname.startsWith('/c/')) return null;
  // The first-run welcome is a focused flow with its own top bar (Back, progress, Skip).
  if (pathname === '/welcome') return null;

  return (
    <ThemedView type="backgroundElement" style={styles.bar}>
      <View style={styles.inner}>
        <Link href="/" asChild>
          <Pressable>
            <ThemedText type="smallBold" style={styles.brand}>
              getmethere<ThemedText type="smallBold" style={{ color: Accent }}>.travel</ThemedText>
            </ThemedText>
          </Pressable>
        </Link>
        <View style={styles.links}>
          {LINKS.filter((l) => user || !l.signedIn).map((l) => {
            const active =
              l.href === '/'
                ? pathname === '/'
                : l.href === '/discover'
                ? pathname.startsWith('/discover') || pathname.startsWith('/places') || pathname.startsWith('/lounges') || EXPLORE_PATHS.some((p) => pathname.startsWith(p))
                : l.href === '/trips'
                  ? pathname.startsWith('/trips') && !pathname.startsWith('/trips/ai')
                  : pathname.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} asChild>
                <Pressable style={styles.linkWrap}>
                  <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'} style={active ? styles.active : undefined}>
                    {l.label}
                  </ThemedText>
                  {l.href === '/trips/ai' && balance !== null ? (
                    <Pressable
                      onPress={(e) => {
                        e.preventDefault?.();
                        e.stopPropagation?.();
                        router.push('/credits');
                      }}
                      hitSlop={6}
                      accessibilityRole="link"
                      accessibilityLabel={`${formatCredits(balance)} Travel credits. Top up`}
                      {...({ title: `${formatCredits(balance)} Travel credits` } as object)}
                      style={styles.creditPill}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.creditText}>
                        {shortCredits(balance)}
                      </ThemedText>
                    </Pressable>
                  ) : null}
                  {waiting[l.href] ? (
                    <View style={styles.badge} accessibilityLabel={`${waiting[l.href]} waiting`}>
                      <ThemedText style={styles.badgeText}>{waiting[l.href]}</ThemedText>
                    </View>
                  ) : null}
                </Pressable>
              </Link>
            );
          })}
          {user ? <NotificationBell userId={user.id} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onPress={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
            hitSlop={8}>
            <ThemedText style={styles.toggle}>{scheme === 'dark' ? '☀️' : '🌙'}</ThemedText>
          </Pressable>
          {user ? (
            <AccountMenu user={user} isAdmin={!!isAdmin} supportUnread={supportReplies} friendRequests={friendRequests} />
          ) : (
            <Link href="/sign-in" asChild>
              <Pressable style={styles.account}>
                <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                  Sign in
                </ThemedText>
              </Pressable>
            </Link>
          )}
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  linkWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: { minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '800' },
  creditPill: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999, backgroundColor: `${Accent}1A` },
  creditText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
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
  account: { backgroundColor: Accent, paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
});

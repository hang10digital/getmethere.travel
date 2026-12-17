/**
 * The sign-up sheet and the gentle sign-up banner for signed-out visitors (see lib/join-prompt.ts).
 * - JoinSheet: opens when they tap Save, +, Plan this trip, Copy, a vote... "Create a free account" or
 *   "I have an account" go to /sign-in and come back here, where the action finishes on its own.
 * - JoinBanner: after they've scrolled a page or two of content, a small dismissible bar at the bottom.
 *   Never a wall: everything stays readable (and indexable) without an account.
 */
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { copyTrip, loadTrip, PlanLimitError, toggleHeart } from '@/lib/api';
import { voteSharePoll } from '@/lib/share-polls';
import { useAskBubbleLift } from '@/lib/ask-bubble';
import {
  closeJoinSheet,
  currentJoinAsk,
  joinCopy,
  rememberAndGo,
  subscribeJoin,
  takePendingAction,
  type JoinAsk,
  type PersistedAction,
} from '@/lib/join-prompt';
import { askHref } from '@/lib/ask-href';
import { takePlan } from '@/lib/take-plan';
import { getState, selectCurrentUser, selectHearted, useStore } from '@/lib/store';

import { useTabBarSpace } from './main-nav';
import { ItemSheet } from './item-sheet';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { pickTripFor } from './trip-save';
import { Button } from './ui';

const PERKS = ['Save places, guides and trips you like', 'Copy real itineraries and make them yours', 'Plan trips with friends, all in one place'];

export function JoinSheetHost() {
  const ask = useSyncExternalStore(subscribeJoin, currentJoinAsk, () => null);
  const user = useStore(selectCurrentUser);
  const pathname = usePathname();

  // Signed in and back on the page where they tapped: finish what they started.
  useEffect(() => {
    if (!user) return;
    if (ask) closeJoinSheet();
    const p = takePendingAction(pathname);
    if (!p) return;
    // A moment for the page and its data to settle first.
    const t = setTimeout(() => (p.resume ? p.resume() : p.persist ? void runPersisted(p.persist) : undefined), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, pathname]);

  return (
    <>
      {ask && !user ? <JoinSheet ask={ask} /> : null}
      {!user ? <JoinBanner /> : null}
    </>
  );
}

async function runPersisted(a: PersistedAction) {
  try {
    if (a.kind === 'save') {
      if (!selectHearted(a.thing.kind, a.thing.key)(getState())) await toggleHeart(a.thing);
    } else if (a.kind === 'pick') {
      pickTripFor(a.thing);
    } else if (a.kind === 'copy-trip') {
      const id = await copyTrip(a.tripId);
      router.replace(`/trips/${id}`);
    } else if (a.kind === 'take-plan') {
      // One plan from someone else's trip: the trip is loaded again if this is a fresh tab.
      const find = () => getState().items.find((i) => i.id === a.itemId && i.tripId === a.tripId);
      if (!find()) await loadTrip(a.tripId);
      const item = find();
      if (item) takePlan(item);
    } else if (a.kind === 'ask') {
      router.push(askHref(a.q) as never);
    } else if (a.kind === 'poll-vote') {
      const me = getState().currentUserId;
      if (me) await voteSharePoll(a.pollId, a.option, me);
      router.replace(`/pick/${a.pollId}?voted=${Date.now()}` as never);
    }
  } catch (e) {
    if (e instanceof PlanLimitError) router.push('/pricing');
  }
}

function JoinSheet({ ask }: { ask: JoinAsk }) {
  const theme = useTheme();
  const { title, line, icon } = joinCopy(ask);
  const go = (create: boolean) => {
    const next = rememberAndGo(ask);
    router.push(`/sign-in?${create ? 'create=1&' : ''}next=${encodeURIComponent(next)}` as never);
  };
  return (
    <ItemSheet onClose={closeJoinSheet} panel={{ maxWidth: 420, backgroundColor: theme.background }}>
      <View style={styles.panel}>
        <Pressable onPress={closeJoinSheet} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Not now">
          <LineIcon name="x" color={theme.textSecondary} size={18} />
        </Pressable>
        <View style={[styles.badge, { backgroundColor: `${Accent}1A` }]}>
          <LineIcon name={icon} color={Accent} size={22} />
        </View>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="subtitle" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{line}</ThemedText>
        </View>
        <View style={{ gap: Spacing.two }}>
          {PERKS.map((p) => (
            <View key={p} style={styles.perk}>
              <LineIcon name="check" color={Accent} size={16} />
              <ThemedText type="small" style={{ flex: 1 }}>
                {p}
              </ThemedText>
            </View>
          ))}
        </View>
        <View style={{ gap: Spacing.two }}>
          <Button label="Create a free account" block onPress={() => go(true)} />
          <Button label="I have an account" variant="secondary" block onPress={() => go(false)} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={styles.fine}>
          Free forever. No card needed.
        </ThemedText>
      </View>
    </ItemSheet>
  );
}

// ---------- On someone else's trip, signed out ----------

/**
 * "Plan this trip yourself": the big ask on a trip someone else made (often opened from a post on social).
 * Signed out, the button opens the sign-up sheet and copies the trip once they're in; signed in, it copies
 * straight into their account. Signed-out visitors also get "See it on a map" (maps need an account).
 */
export function MakeItYours({ onCopy, onMap, signedIn, days }: { onCopy: () => void; onMap?: () => void; signedIn?: boolean; days?: number }) {
  const theme = useTheme();
  const whole = days ? `all ${days} ${days === 1 ? 'day' : 'days'}` : 'every plan';
  return (
    <View style={[styles.yours, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}33` }]}>
      <View style={{ gap: 2, flex: 1, minWidth: 220 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
          Want to go on this trip?
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {signedIn
            ? `Copy ${whole} into your account, then change dates, swap places and invite friends.`
            : `Copy ${whole} into a free account, then change dates, see the route on a map, track a budget and invite friends.`}
        </ThemedText>
      </View>
      <View style={styles.yoursButtons}>
        <Button label="Plan this trip yourself" onPress={onCopy} />
        {onMap ? (
          <Pressable onPress={onMap} hitSlop={8} accessibilityRole="button" style={styles.yoursLink}>
            <LineIcon name="pin" color={theme.text} size={14} />
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              See it on a map
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// ---------- The banner ----------

const DISMISS_KEY = 'getmethere-join-banner-closed';
const DISMISS_FOR = 3 * 24 * 60 * 60 * 1000;
/** Pages that already are a sign-up pitch, or where a banner would be in the way. */
const QUIET = /^\/($|sign-in|reset-password|invite\/|join\/|pricing|pro($|\/)|support|business|admin)/;

function dismissedRecently() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return !!at && Date.now() - at < DISMISS_FOR;
  } catch {
    return false;
  }
}

/** What the banner says, by the kind of page. */
function bannerLine(path: string): string {
  if (path.startsWith('/trips/')) return 'Like this trip? Copy it and make it yours, free.';
  if (path.startsWith('/places/') || path.startsWith('/c/')) return 'Save the places you like and plan your trip here, free.';
  if (path.startsWith('/flights') || path.startsWith('/hotels')) return 'Keep flights, stays and tickets in one trip plan, free.';
  if (path.startsWith('/rewards') || path.startsWith('/airlines') || path.startsWith('/airports') || path.startsWith('/lounges'))
    return 'Track your points and plan trips around them, free.';
  return 'Plan trips with friends, save places and copy real itineraries, free.';
}

function JoinBanner() {
  const theme = useTheme();
  // Clear of the bottom tabs on phones and tablets.
  const tabSpace = useTabBarSpace();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const [show, setShow] = useState(false);
  const scrolled = useRef(0);
  const quiet = QUIET.test(pathname);

  // Scrolling anywhere (pages scroll inside their own ScrollView, so listen in the capture phase).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || quiet || show || dismissedRecently()) return;
    scrolled.current = 0;
    const last = new WeakMap<EventTarget, number>();
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement | Document;
      const top = el instanceof Document ? window.scrollY : el.scrollTop;
      const before = last.get(el) ?? 0;
      last.set(el, top);
      if (top > before) scrolled.current += top - before;
      // About a page and a half of reading.
      if (scrolled.current > window.innerHeight * 1.5) setShow(true);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions);
  }, [pathname, quiet, show]);

  // The Ask AI bubble moves up while the banner is showing.
  useAskBubbleLift(show && !quiet);

  if (!show || quiet) return null;
  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Nothing to do.
    }
    setShow(false);
  };
  const go = (create: boolean) => router.push(`/sign-in?${create ? 'create=1&' : ''}next=${encodeURIComponent(pathname)}` as never);
  const narrow = width < 640;
  return (
    <View style={[styles.bannerWrap, tabSpace ? { bottom: Spacing.two + tabSpace } : null]} pointerEvents="box-none">
      <View style={[styles.banner, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, narrow && styles.bannerNarrow]}>
        <View style={{ flex: narrow ? undefined : 1, gap: 2, paddingRight: narrow ? Spacing.five : 0 }}>
          <ThemedText type="smallBold">{bannerLine(pathname)}</ThemedText>
          {!narrow ? (
            <ThemedText type="small" themeColor="textSecondary">
              Takes 30 seconds. No card needed.
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.bannerButtons}>
          <Button label="Create free account" size="sm" onPress={() => go(true)} />
          <Button label="Sign in" size="sm" variant="tertiary" onPress={() => go(false)} />
        </View>
        <Pressable onPress={close} hitSlop={10} style={styles.bannerClose} accessibilityRole="button" accessibilityLabel="Close">
          <LineIcon name="x" color={theme.textSecondary} size={16} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.three, padding: Spacing.two },
  close: { position: 'absolute', top: 0, right: 0, padding: 4, zIndex: 2 },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, lineHeight: 30 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  fine: { textAlign: 'center' },
  yours: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
  yoursButtons: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  yoursLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bannerWrap: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing.three,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    zIndex: 55,
  },
  banner: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: Spacing.three,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.five + Spacing.two,
    boxShadow: '0 10px 30px rgba(0,0,0,0.16)',
  },
  bannerNarrow: { flexDirection: 'column', alignItems: 'stretch', paddingLeft: Spacing.three, paddingRight: Spacing.three, gap: Spacing.two },
  bannerButtons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  bannerClose: { position: 'absolute', top: Spacing.two, right: Spacing.two, padding: 4 },
});

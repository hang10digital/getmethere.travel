import { usePathname } from 'expo-router';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineIcon } from '@/components/line-icon';
import { useTabBarSpace } from '@/components/main-nav';
import { SheetGrab, useSwipeDown } from '@/components/swipe-sheet';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { ASK_CREDITS, useAiSettings } from '@/lib/ai-settings';
import { askPageFor, closeAskBubble, newPanelChat, setBubblePageMode, setBubbleTripMode, useBubblePageMode, useBubbleTripMode, usePageAi, NO_BUBBLE, openAskBubble, setAskBubbleBig, useAskBubbleBig, usePanelHasChat, pageStarters, pickIdeas, useAskBubbleHidden, useAskBubbleLifted, useAskBubbleBarHeight, useAskBubbleOpen, useAskBubbleUsed } from '@/lib/ask-bubble';
import { currentJoinAsk, subscribeJoin } from '@/lib/join-prompt';
import { canEditTrip, selectAuthReady, selectCurrentUser, selectTrip, useStore } from '@/lib/store';

// The panel's contents (chat, trip assistant, page AI search) are big and only needed once the bubble is
// tapped, so they load then, not with every page (Mark, 2026-12-17: 3-4 s loads on phones).
const AskAi = lazy(() => import('@/components/ask-ai').then((m) => ({ default: m.AskAi })));
const AskPanelLocked = lazy(() => import('@/components/ask-ai').then((m) => ({ default: m.AskPanelLocked })));
const TripAssistantPanel = lazy(() => import('@/components/trip-assistant').then((m) => ({ default: m.TripAssistantPanel })));
const PageAiPanel = lazy(() => import('@/components/ai-search').then((m) => ({ default: m.PageAiPanel })));

const formatCredits = (n: number) => n.toLocaleString('en-US');

/** On a trip they can edit, the bubble is the trip's assistant (same rule as trip-assistant.tsx). */
function useCanAssistTrip(tripId: string | null, userId: string | null): boolean {
  const trip = useStore(selectTrip(tripId ?? ''), tripId ?? '');
  return !!tripId && !!trip && canEditTrip(trip, userId);
}

/*
 * The floating Ask AI bubble, bottom right on every page (root layout). It opens Ask AI in a side panel on
 * wide screens and a bottom sheet on phones, knowing which page you're on, so "is this worth it?" on a place
 * page is about that place and answers link to our own pages. Same chat, credits and guards as /ask.
 * Hidden on /ask and other AI or sign-in pages, and wherever a page says so (useHideAskBubble): the place
 * page's booking bar on phones, trip Chat and the trip assistant.
 */

const fixed = (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute';
const PANEL_W = 420;

export function AskBubbleHost() {
  const pathname = usePathname();
  const open = useAskBubbleOpen();
  const hidden = useAskBubbleHidden();
  const lifted = useAskBubbleLifted();
  const barH = useAskBubbleBarHeight();
  const joinOpen = useSyncExternalStore(subscribeJoin, () => !!currentJoinAsk(), () => false);
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const settings = useAiSettings();
  const { width } = useWindowDimensions();
  const phone = width < 760;
  const insets = useSafeAreaInsets();
  // Above the bottom tabs on phones and tablets.
  const tabSpace = useTabBarSpace();
  // The panel stays mounted once opened, so closing and reopening carries on the same conversation.
  const mounted = useAskBubbleUsed();

  // Pages name themselves a moment after they load (usePageTitle, the tab title), so read the name again a
  // little later. In state, not worked out while drawing: the React Compiler would keep the first answer.
  const [page, setPage] = useState(() => askPageFor(pathname));
  useEffect(() => {
    const read = () => setPage(askPageFor(pathname));
    const soon = setTimeout(read, 0);
    const later = setTimeout(read, 900);
    return () => {
      clearTimeout(soon);
      clearTimeout(later);
    };
  }, [pathname, open]);

  const blocked = NO_BUBBLE.test(pathname);
  // On a phone the sheet covers the page (so does the large popup), so a link in an answer closes it to show
  // where it went. The side panel stays open beside the new page.
  const covers = useRef(false);
  const big = useAskBubbleBig() && !phone;
  useEffect(() => {
    covers.current = phone || big;
  });
  useEffect(() => {
    if (covers.current) closeAskBubble();
  }, [pathname]);
  useEffect(() => {
    if (blocked) closeAskBubble();
  }, [blocked]);
  // Esc closes it (web).
  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeAskBubble();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // A few of the page's example questions, picked fresh each visit.
  const [seed] = useState(() => Math.random());
  const starters = useMemo(() => pickIdeas(pageStarters({ path: page.path, title: page.title }), 4, seed), [page.path, page.title, seed]);
  const title = page.title && !['Back', 'Home'].includes(page.title) ? page.title : undefined;
  // On a trip they can edit, the panel is the trip's assistant ("This trip"), with "Ask anything" beside it.
  const tripId = /^\/trips\/([0-9a-f-]{36})(\/|$)/i.exec(pathname)?.[1] ?? null;
  const canAssist = useCanAssistTrip(tripId, user?.id ?? null);
  const tripMode = useBubbleTripMode();
  const onTrip = canAssist && tripMode;
  // On a Discover page with AI search, its tab ("✈ Flight deals") sets that page's filters, beside "Ask anything".
  const pageAi = usePageAi();
  const pageMode = useBubblePageMode();
  const hasPage = !!pageAi && !canAssist && !!user;
  const onPage = hasPage && pageMode;
  const tabs = canAssist
    ? { first: '✏️ This trip', on: onTrip, set: setBubbleTripMode, title: 'Trip assistant' }
    : hasPage
      ? { first: pageAi.label, on: onPage, set: setBubblePageMode, title: 'Ask AI' }
      : undefined;

  if (!authReady || blocked) return null;
  const showButton = !open && !hidden && !joinOpen;
  const bottom = barH + (tabSpace ? (lifted ? 150 : 16) + tabSpace : (lifted ? (phone ? 150 : 104) : phone ? 16 : 24) + insets.bottom);

  return (
    <>
      {showButton ? <Bubble phone={phone} bottom={bottom} /> : null}
      {mounted ? (
        <Panel
          phone={phone}
          big={big}
          open={open && !hidden}
          tabs={tabs}
          footer={user && !onPage ? `About ${ASK_CREDITS[settings.assistantModel].map(formatCredits).join('–')} credits a question (questions about the app are free). AI can be wrong, so check details before you book.` : undefined}>
          {user && canAssist && tripId ? (
            <View style={onTrip ? undefined : styles.gone}>
              <TripAssistantPanel tripId={tripId} user={user} />
            </View>
          ) : null}
          {hasPage ? (
            <View style={onPage ? undefined : styles.gone}>
              <PageAiPanel covers={phone || big} />
            </View>
          ) : null}
          {user ? (
            // Kept mounted under the trip assistant, so its conversation is still there when they switch back.
            <View style={onTrip || onPage ? styles.gone : undefined}>
              <AskAi key={user.id} user={user} panel={{ page: () => askPageFor(pathname), pageTitle: title, starters }} />
            </View>
          ) : (
            <AskPanelLocked pageTitle={title} starters={starters} />
          )}
        </Panel>
      ) : null}
    </>
  );
}

function Bubble({ phone, bottom }: { phone: boolean; bottom: number }) {
  return (
    <Pressable
      onPress={openAskBubble}
      accessibilityRole="button"
      accessibilityLabel="Ask AI a travel question"
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
        styles.bubble,
        phone ? styles.bubblePhone : styles.bubbleWide,
        { bottom, transform: [{ scale: pressed ? 0.96 : hovered ? 1.04 : 1 }] },
      ]}>
      <ThemedText style={{ fontSize: phone ? 22 : 17, lineHeight: phone ? 26 : 22 }}>✨</ThemedText>
      {phone ? null : <ThemedText style={styles.bubbleText}>Ask AI</ThemedText>}
    </Pressable>
  );
}

function Panel({
  phone,
  big,
  open,
  footer,
  tabs,
  children,
}: {
  phone: boolean;
  /** Wide screens: a large popup in the middle instead of the side panel. */
  big: boolean;
  open: boolean;
  footer?: string;
  /**
   * Two tabs: the trip assistant ("This trip") on a trip they can edit, or the page's AI search on a Discover
   * page, then "Ask anything". `on`: the first is showing. Undefined elsewhere.
   */
  tabs?: { first: string; on: boolean; set: (on: boolean) => void; title: string };
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const insets = useSafeAreaInsets();
  const hasChat = usePanelHasChat() && tabs?.on !== true;
  const swipe = useSwipeDown(closeAskBubble, phone);
  const head = (
    <View style={[styles.head, { borderBottomColor: theme.backgroundSelected }]}>
      <View style={styles.headTitle}>
        <View style={styles.headIcon}>
          <ThemedText style={{ fontSize: 14 }}>✨</ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {tabs?.title ?? 'Ask AI'}
        </ThemedText>
      </View>
      {hasChat ? (
        <Pressable onPress={newPanelChat} accessibilityRole="button" hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            ＋ New question
          </ThemedText>
        </Pressable>
      ) : null}
      {phone ? null : (
        <Pressable
          onPress={() => setAskBubbleBig(!big)}
          accessibilityRole="button"
          accessibilityLabel={big ? 'Make Ask AI smaller' : 'Make Ask AI bigger'}
          hitSlop={8}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.close, hovered && { backgroundColor: theme.backgroundSelected }]}>
          <LineIcon name={big ? 'shrink' : 'expand'} color={theme.textSecondary} size={16} />
        </Pressable>
      )}
      <Pressable onPress={closeAskBubble} accessibilityRole="button" accessibilityLabel="Close Ask AI" hitSlop={10} style={styles.close}>
        <LineIcon name="x" color={theme.text} size={18} />
      </Pressable>
    </View>
  );
  const body = (
    <>
      {tabs ? (
        <View style={[styles.switchRow, { borderBottomColor: theme.backgroundSelected }]}>
          {[
            { on: true, label: tabs.first },
            { on: false, label: '💬 Ask anything' },
          ].map((o) => (
            <Pressable
              key={o.label}
              onPress={() => tabs.set(o.on)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tabs.on === o.on }}
              style={[styles.switchBtn, tabs.on === o.on && { backgroundColor: theme.text }]}>
              <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '700', color: tabs.on === o.on ? theme.background : theme.textSecondary }}>
                {o.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: big ? Spacing.four : Spacing.three, paddingBottom: Spacing.two + (footer ? 0 : insets.bottom) }} keyboardShouldPersistTaps="handled">
        <View style={big ? styles.bigInner : undefined}>
          {/* The panel's parts load on first open; a spinner shows meanwhile. */}
          <Suspense fallback={<ActivityIndicator style={{ marginTop: Spacing.four }} />}>{children}</Suspense>
        </View>
      </ScrollView>
      {/* Always in view under the chat, small and grey: what a question costs, and to check before booking. */}
      {footer ? (
        <View style={[styles.foot, { borderTopColor: theme.backgroundSelected, paddingBottom: 6 + insets.bottom }]}>
          <ThemedText themeColor="textSecondary" style={styles.footText}>
            {footer}
          </ThemedText>
        </View>
      ) : null}
    </>
  );
  if (phone) {
    return (
      <View style={[styles.cover, !open && styles.gone]} pointerEvents={open ? 'auto' : 'none'}>
        <Pressable style={styles.backdrop} onPress={closeAskBubble} accessibilityLabel="Close Ask AI" />
        <View ref={swipe} style={[styles.sheet, { backgroundColor: theme.background }, edge]} accessibilityViewIsModal>
          <SheetGrab onClose={closeAskBubble} />
          {head}
          {body}
        </View>
      </View>
    );
  }
  // Side panel or (big) a large popup in the middle over a dimmed page. One tree for both, so switching
  // keeps the conversation on screen. A click outside the popup closes it. No role on the box: on web a role
  // picks the HTML element, and changing it would remount (and empty) the chat.
  return (
    <View style={[big ? [styles.cover, styles.coverBig] : styles.sideHost, !open && styles.gone]} pointerEvents={open ? 'box-none' : 'none'}>
      {big ? <Pressable style={styles.backdrop} onPress={closeAskBubble} accessibilityLabel="Close Ask AI" /> : null}
      <View
        style={big ? [styles.popup, { backgroundColor: theme.background }] : [styles.side, { backgroundColor: theme.background, borderLeftColor: theme.backgroundSelected }]}
        accessibilityLabel="Ask AI"
        accessibilityViewIsModal={big}>
        {head}
        {body}
      </View>
    </View>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.22,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 10,
};

const styles = StyleSheet.create({
  bubble: { position: fixed, right: 20, zIndex: 40, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, ...shadow },
  bubbleWide: { height: 50, borderRadius: 25, paddingHorizontal: 20, right: 24 },
  bubblePhone: { width: 56, height: 56, borderRadius: 28, right: 16 },
  bubbleText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
  gone: { display: 'none' },
  switchRow: { flexDirection: 'row', gap: Spacing.one, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  switchBtn: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 999 },
  side: {
    position: fixed,
    top: 0,
    right: 0,
    bottom: 0,
    width: PANEL_W,
    maxWidth: '100%',
    zIndex: 60,
    borderLeftWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 30,
    shadowOffset: { width: -6, height: 0 },
    elevation: 12,
  },
  cover: { position: fixed, top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sideHost: { position: fixed, top: 0, right: 0, width: 0, height: 0, zIndex: 60 },
  coverBig: { justifyContent: 'center', alignItems: 'center', padding: Spacing.four },
  popup: { width: 880, maxWidth: '100%', height: '90%', maxHeight: 980, borderRadius: 20, overflow: 'hidden', ...shadow },
  bigInner: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  sheet: { height: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, borderBottomWidth: StyleSheet.hairlineWidth },
  headTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  headIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E3F6F2', alignItems: 'center', justifyContent: 'center' },
  foot: { paddingHorizontal: Spacing.three, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
  footText: { fontSize: 11, lineHeight: 15, textAlign: 'center' },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});

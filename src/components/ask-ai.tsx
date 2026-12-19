import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, type Href } from 'expo-router';
import { citySlug } from '@/lib/discover';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { AiFeedbackBar } from '@/components/ai-feedback-bar';
import { AiModeTabs, useHeroPhoto } from '@/components/ai-planner-home';
import { LineIcon } from '@/components/line-icon';
import { linkIn, linkSite } from '@/lib/link-import';
import { Photo } from '@/components/place-card';
import { AskQuickLook, type AskLookCard } from '@/components/ask-quick-look';
import { AddToTripButton } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { TopUpCredits } from '@/components/top-up-credits';
import { ResourceCover } from '@/components/trip-resources-ui';
import { openTripPicker } from '@/components/trip-pick-state';
import { CharCount, ErrorText } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { ASK_MESSAGE_MAX, askAi, deleteAskMessage, deleteChat, loadAskNotes, loadChat, newChatId, recentChats, saveAskNotes, shareAnswer, type SharedAnswer, type AskCard, type AskChat, type AskMessage } from '@/lib/ai-ask';
import { rateAi } from '@/lib/ai-feedback';
import { ASK_CREDITS, minAskCredits, useAiSettings } from '@/lib/ai-settings';
import { AiPlanError, afterSpend, formatCredits, getAiCredits, type AiCredits } from '@/lib/ai-trip';
import { airlineLogoUrl } from '@/lib/airlines';
import { areaHeartKey, dayHeartKey } from '@/lib/hearts';
import { formatDay } from '@/lib/dates';
import { money } from '@/lib/deals';
import { directionsUrl } from '@/lib/directions';
import { cityOf, legItem, tripDates, tripTitle, useFlightSearch, type Cabin, type SearchFlight } from '@/lib/flight-search';
import { pickFlights } from '@/lib/flight-picks';
import { formatDuration } from '@/lib/duration';
import { useHotelSearch } from '@/lib/hotel-search';
import { askToJoin } from '@/lib/join-prompt';
import { formatTime } from '@/lib/prefs';
import { standInFor } from '@/lib/stock-photos';
import { askCardPath, PHOTO_CARD_KINDS } from '@/lib/ask-cards';
import { micWide, useMic } from '@/components/mic-button';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { nearLimit } from '@/lib/limits';
import { routeName } from '@/lib/route-name';
import { askTripAssistant, generalIdeas, useAskBubbleBig, useIdeas, setPanelChat, takeBubbleAsk, useBubbleAsk, useNewPanelChat, type AskPage } from '@/lib/ask-bubble';
import type { User } from '@/lib/types';

/*
 * Ask AI (/ask): a general travel chat. A photo hero with a big question box and example questions, then
 * the conversation: the answer as a bubble, our own trips/places/experiences/guides as cards with + Add to
 * trip, live flight and hotel searches, a directions button, and follow-up questions to tap.
 * The AI work happens in api/ask.ts; this only draws it.
 */

/** Example questions, with the asker's home town where it makes them personal. */

/** The small question box: one line (22px text + 11px padding top and bottom) up to about eight, then it scrolls. */
const INPUT_MIN = 44;
const INPUT_MAX = 200;
/** The big box on /ask: about two lines up to about seven. */
const BIG_MIN = 64;
const BIG_MAX = 230;

const MORE = ['Any hidden gems nearby?', 'What do people book ahead?', 'Where should I stay?', 'Plan me a rainy day', 'Best food to try there?'];

/** The floating bubble's panel (components/ask-bubble.tsx) instead of the /ask page. */
export type AskPanel = {
  /** The page they are looking at, read as each question is asked. */
  page: () => AskPage;
  /** Its name, for the "About this page" line. */
  pageTitle?: string;
  /** Example questions that fit the page (empty: the general ones). */
  starters: string[];
};

export function AskAi({ user, chat, q, panel }: { user: User; chat?: string; q?: string; panel?: AskPanel }) {
  const theme = useTheme();
  const settings = useAiSettings();
  // Example questions: a new pick from the pool on each visit.
  const ideas = useIdeas(generalIdeas(user.homeCity), 6);
  // In the panel everything is laid out as on a phone: it is about as narrow.
  const phone = useWindowDimensions().width < 640 || !!panel;
  const [chatId, setChatId] = useState(() => chat ?? newChatId());
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [loading, setLoading] = useState(!!chat);
  const [recent, setRecent] = useState<AskChat[]>([]);
  // Mid-conversation: the list of past chats, opened from "Past chats" at the top.
  const [showRecent, setShowRecent] = useState(false);
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const [text, setText] = useState(q ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // The box starts small and grows with the question (typed, spoken or an idea), then scrolls.
  const smallRef = useRef<ComponentRef<typeof TextInput>>(null);
  const bigRef = useRef<ComponentRef<typeof TextInput>>(null);
  const small = useGrowingInput(smallRef, INPUT_MIN, INPUT_MAX, text);
  const bigBox = useGrowingInput(bigRef, BIG_MIN, BIG_MAX, text);
  // The panel switching between side and large popup changes the width: fit the box again.
  const bigPanel = useAskBubbleBig();
  const regrow = small.grow;
  useEffect(() => {
    regrow();
  }, [bigPanel]); // eslint-disable-line react-hooks/exhaustive-deps
  const write = (t: string) => {
    setText(t.slice(0, ASK_MESSAGE_MAX));
    small.grow();
    bigBox.grow();
  };
  const lastQuestion = useRef<unknown>(null);

  useEffect(() => {
    let live = true;
    getAiCredits(user.plan)
      .then((c) => live && setCredits(c))
      .catch(() => live && setCredits(null));
    recentChats().then((r) => live && setRecent(r));
    return () => {
      live = false;
    };
  }, [user.plan]);

  // Opening a saved conversation (?chat=…). Not the one on screen (its id goes into the link after the first answer).
  const shown = useRef<string | null>(chat ? null : chatId);
  useEffect(() => {
    if (!chat || chat === shown.current) return;
    shown.current = chat;
    let live = true;
    setLoading(true);
    setChatId(chat);
    loadChat(chat).then((m) => {
      if (!live) return;
      setMessages(m);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [chat]);

  // Keep the newest question in view while its answer arrives (web).
  const scrollToLatest = () =>
    setTimeout(() => (lastQuestion.current as unknown as HTMLElement | null)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 50);

  // replacing: the answer Try again replaces.
  // Voice: the shared mic shows only where the browser can turn speech into text.
  const { mic, listening, wide, error: micError, stop: stopMic } = useMic(text, write, { disabled: busy });
  const send = async (message = text, regenerate = false, replacing?: string) => {
    const m = message.trim();
    if (!m || busy) return;
    stopMic();
    setBusy(true);
    setError(null);
    setUpgrade(false);
    if (!regenerate) {
      setText('');
      small.reset();
      bigBox.reset();
      setMessages((all) => [...all, { id: 'pending', role: 'user', content: m, cards: [], createdAt: new Date().toISOString() }]);
      scrollToLatest();
    }
    try {
      const res = await askAi(chatId, m, regenerate, panel?.page());
      setMessages((all) => (regenerate ? [...all.filter((x) => x.id !== replacing), res.answer] : [...all.filter((x) => x.id !== 'pending'), res.question, res.answer]));
      if (credits && res.credits) setCredits(afterSpend(credits, res.credits.left));
      if (!messages.length && !regenerate) setRecent((r) => [{ chatId, title: m, messages: 2, lastAt: new Date().toISOString() }, ...r.filter((x) => x.chatId !== chatId)]);
      if (Platform.OS === 'web' && !chat && !panel) router.setParams({ chat: chatId, q: undefined });
    } catch (e) {
      if (!regenerate) {
        setMessages((all) => all.filter((x) => x.id !== 'pending'));
        write(m);
      }
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(false);
    }
  };

  // A question from elsewhere (?q=… from Home or a city page) is asked straight away.
  const askedQ = useRef(false);
  useEffect(() => {
    if (!q || askedQ.current || credits === undefined) return;
    askedQ.current = true;
    void send(q);
    // send is recreated each render; this only runs once per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, credits === undefined]);

  const lastAnswerId = [...messages].reverse().find((x) => x.role === 'assistant')?.id;
  const questionOf = (m: AskMessage) => {
    const i = messages.findIndex((x) => x.id === m.id);
    return [...messages.slice(0, i)].reverse().find((x) => x.role === 'user')?.content ?? '';
  };
  const feedback = (m: AskMessage, rating: 1 | -1, reason?: string, regenerated = false) =>
    void rateAi(user.id, {
      kind: 'ask',
      rating,
      ref: `${chatId}:${m.id}`,
      prompt: questionOf(m),
      answer: { reply: m.content, cards: m.cards.map((c) => c.kind) },
      model: m.model,
      reason,
      regenerated,
    });
  const retry = () => {
    const old = messages.find((x) => x.id === lastAnswerId);
    if (!old || busy) return;
    feedback(old, -1, undefined, true);
    void deleteAskMessage(old.id);
    void send(questionOf(old), true, old.id);
  };

  const newChat = () => {
    if (busy) return;
    const id = newChatId();
    shown.current = id;
    setChatId(id);
    setMessages([]);
    write('');
    setError(null);
    if (!panel) router.setParams({ chat: undefined, q: undefined });
  };
  // The panel header's "New question".
  const newAsked = useNewPanelChat();
  const newSeen = useRef(newAsked);
  useEffect(() => {
    if (!panel || newAsked === newSeen.current) return;
    newSeen.current = newAsked;
    const t = setTimeout(newChat, 0);
    return () => clearTimeout(t);
    // newChat is recreated each render; this runs only when the header asks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newAsked]);
  // The panel: a question from an ask box elsewhere on the page starts a new conversation (once the one on
  // screen is cleared and credits are known).
  const bubbleAsk = useBubbleAsk();
  const bubbleAsked = useRef(0);
  useEffect(() => {
    if (!panel || !bubbleAsk || bubbleAsk === bubbleAsked.current || credits === undefined || busy) return;
    // After this render: both start a new conversation's state.
    const t = setTimeout(() => {
      if (messages.length) return newChat();
      bubbleAsked.current = bubbleAsk;
      const next = takeBubbleAsk();
      if (next) void send(next);
    }, 0);
    return () => clearTimeout(t);
    // send/newChat are recreated each render; this runs when a question arrives or the screen clears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbleAsk, messages.length, credits === undefined, busy]);

  const openChat = (c: AskChat) => {
    setShowRecent(false);
    if (!panel) return router.setParams({ chat: c.chatId, q: undefined });
    // The panel has no address bar of its own: load it here.
    shown.current = c.chatId;
    setChatId(c.chatId);
    setMessages([]);
    setError(null);
    setLoading(true);
    void loadChat(c.chatId).then((m) => {
      if (shown.current !== c.chatId) return;
      setMessages(m);
      setLoading(false);
    });
  };
  const removeChat = (c: AskChat) => {
    setRecent((all) => all.filter((x) => x.chatId !== c.chatId));
    void deleteChat(c.chatId);
    if (c.chatId === chatId) newChat();
  };

  // The bubble's "Full page" opens this conversation on /ask once it has one.
  const hasMessages = messages.length > 0;
  useEffect(() => {
    if (panel) setPanelChat(hasMessages ? chatId : null);
  }, [panel, hasMessages, chatId]);

  const outOfCredits = upgrade || (credits ? credits.total < minAskCredits(settings) : false);
  const perAsk = ASK_CREDITS[settings.assistantModel].map(formatCredits).join('–');
  const started = messages.length > 0 || loading;


  // Near the limit, a count shows under the box (questions stay short: long ones don't get better answers).
  // A pasted reel, video, blog or Google Maps list: offer to pull its places into a trip (/trips/import).
  const pastedLink = outOfCredits ? null : linkIn(text);
  const composer = (big: boolean) =>
    pastedLink ? (
      <View style={{ gap: 6 }}>
        {composerInner(big)}
        <Pressable
          onPress={() => router.push(`/trips/import?url=${encodeURIComponent(pastedLink)}`)}
          accessibilityRole="link"
          style={({ pressed }) => [styles.linkOffer, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, pressed && { opacity: 0.85 }]}>
          <LineIcon name="link" color={Accent} size={15} />
          <ThemedText type="small" style={{ flex: 1, fontWeight: '600' }}>
            Add the places in this {linkSite(pastedLink)} link to a trip
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            →
          </ThemedText>
        </Pressable>
      </View>
    ) : (
      composerInner(big)
    );
  const composerInner = (big: boolean) =>
    !outOfCredits && nearLimit(text.length, ASK_MESSAGE_MAX) ? (
      <View style={{ gap: 4 }}>
        {composerBox(big)}
        <View style={{ alignSelf: 'flex-end', paddingHorizontal: Spacing.two }}>
          <CharCount value={text} max={ASK_MESSAGE_MAX} />
        </View>
      </View>
    ) : (
      composerBox(big)
    );
  const composerBox = (big: boolean) =>
    outOfCredits ? (
      <TopUpCredits monthly={settings.monthly[user.plan]} what="keep asking" />
    ) : (
      <View style={[big ? styles.promptCard : styles.composer, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, !big && small.height <= INPUT_MIN && { alignItems: 'center' }, big && phone && styles.promptCardPhone, wide && micWide.box]}>
        <TextInput
          ref={big ? bigRef : smallRef}
          value={text}
          onChangeText={write}
          multiline
          maxLength={ASK_MESSAGE_MAX}
          placeholder={listening ? 'Listening… say your question' : big && !phone ? 'Ask anything: where to go, how to get there, what people love…' : messages.length ? 'Ask a follow-up…' : 'Ask anything about travel…'}
          placeholderTextColor={theme.textSecondary}
          style={[big ? [styles.promptInput, { height: bigBox.height }] : [styles.input, { height: small.height }], { color: theme.text }, big && phone && { fontSize: 17, flexBasis: '100%' }, wide && micWide.input]}
          onContentSizeChange={big ? bigBox.onContentSizeChange : small.onContentSizeChange}
          accessibilityLabel="Ask AI a travel question"
          onKeyPress={(e) => {
            const ev = e.nativeEvent as { key: string; shiftKey?: boolean };
            if (ev.key === 'Enter' && !ev.shiftKey) {
              (e as unknown as { preventDefault?: () => void }).preventDefault?.();
              void send();
            }
          }}
        />
        {/* Big box on wide screens: the mic (and the sound bar while recording) lines up with the middle of the
            taller Ask button (52 high + 4 margin) rather than its bottom edge. */}
        {big && !phone && !wide ? <View style={{ marginBottom: 10 }}>{mic}</View> : mic}
        <Pressable
          onPress={() => send()}
          disabled={busy || !text.trim()}
          accessibilityRole="button"
          accessibilityLabel="Ask"
          style={({ pressed }) => [styles.sendBtn, { opacity: busy || !text.trim() ? 0.45 : pressed ? 0.8 : 1 }, big && styles.sendBig, big && phone && styles.sendBigPhone]}>
          {/* Phones keep the box wide: just the arrow, no "Ask" label. */}
          {big && !phone ? <ThemedText style={{ color: '#ffffff', fontWeight: '800', fontSize: 16 }}>Ask</ThemedText> : null}
          <LineIcon name="arrowUp" color="#ffffff" size={big ? 18 : 20} />
        </Pressable>
      </View>
    );

  if (!started && panel) {
    // Kept light: a short heading, the box, three example questions as plain rows, and past chats and
    // memory folded behind two small links.
    const picks = (panel.starters.length ? panel.starters : ideas).slice(0, 3);
    return (
      <View style={{ gap: Spacing.three }}>
        <PanelIntro pageTitle={panel.pageTitle} />
        {composer(false)}
        <ErrorText message={error ?? micError} />
        <View>
          {picks.map((s) => (
            <PanelStarter key={s} text={s} disabled={busy || outOfCredits} onPress={() => send(s)} />
          ))}
        </View>
        <StartFolds userId={user.id} recent={recent.slice(0, 8)} onOpen={openChat} onRemove={removeChat} />
      </View>
    );
  }

  if (!started) {
    return (
      <View style={{ gap: Spacing.five }}>
        <AskHero phone={phone} badge={null}>
          {composer(true)}
          <View style={styles.starters}>
            {/* Phones: three to start from, so the page isn't a wall of chips. */}
            {(phone ? ideas.slice(0, 3) : ideas).map((s) => (
              <Pressable key={s} onPress={() => send(s)} disabled={busy || outOfCredits} accessibilityRole="button" style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.starter, hovered && { backgroundColor: 'rgba(255,255,255,0.28)' }]}>
                <ThemedText style={styles.starterText}>{s}</ThemedText>
              </Pressable>
            ))}
          </View>
          {credits && !outOfCredits ? (
            <ThemedText style={[styles.creditLine, { color: 'rgba(255,255,255,0.75)', textAlign: 'left' }]}>{`About ${perAsk} credits a question (questions about the app are free). AI can be wrong, so check details before you book.`}</ThemedText>
          ) : null}
        </AskHero>
        <ErrorText message={error ?? micError} />
        {recent.length ? <RecentChats chats={recent} onOpen={openChat} onRemove={removeChat} /> : null}
        <StartFolds userId={user.id} recent={[]} onOpen={openChat} onRemove={removeChat} />
        <WhatItKnows />
      </View>
    );
  }

  const followups = (() => {
    const last = messages[messages.length - 1];
    if (last?.role === 'assistant' && last.followups?.length) return last.followups;
    const asked = new Set(messages.filter((m) => m.role === 'user').map((m) => m.content.toLowerCase()));
    return MORE.filter((p) => !asked.has(p.toLowerCase())).slice(0, 3);
  })();
  const lastUserId = [...messages].reverse().find((m) => m.role === 'user')?.id;

  const pastChats = recent.some((c) => c.chatId !== chatId) ? (
    <Pressable
      onPress={() => {
        setShowRecent((v) => !v);
        // The list sits at the top of the conversation, which is usually scrolled past: bring it into view.
        if (!showRecent && Platform.OS === 'web' && typeof document !== 'undefined')
          setTimeout(() => document.getElementById('ask-past-chats')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      }}
      accessibilityRole="button" accessibilityState={{ expanded: showRecent }} hitSlop={8} style={styles.pastBtn}>
      <LineIcon name="clock" color={theme.textSecondary} size={15} />
      <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
        Past chats {showRecent ? '▴' : '▾'}
      </ThemedText>
    </Pressable>
  ) : null;

  return (
    <View style={{ gap: Spacing.four, paddingBottom: Spacing.four }}>
      {panel && pastChats ? <View style={{ alignSelf: 'flex-end' }}>{pastChats}</View> : null}
      {panel ? null : (
        // Stays at the top while the conversation scrolls, so a new question is always one tap away.
        <View style={[styles.topBar, styles.topBarSticky, { backgroundColor: theme.background }]}>
          <Pressable onPress={newChat} disabled={busy} accessibilityRole="button" hitSlop={8}>
            <ThemedText style={{ color: Accent, fontWeight: '700' }}>＋ New question</ThemedText>
          </Pressable>
          <View style={styles.topRight}>
            {pastChats}
            {phone ? null : (
              <Pressable onPress={() => router.push('/trips/ai')} accessibilityRole="link" hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  ✨ Plan a whole trip
                </ThemedText>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {showRecent ? (
        <View nativeID="ask-past-chats" style={[styles.pastList, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <RecentChats chats={recent.filter((c) => c.chatId !== chatId)} onOpen={openChat} onRemove={removeChat} compact />
        </View>
      ) : null}
      {loading ? <ActivityIndicator color={Accent} /> : null}

      {messages.map((m) =>
        m.role === 'user' ? (
          <View key={m.id} ref={m.id === lastUserId || m.id === 'pending' ? (el: unknown) => void (lastQuestion.current = el) : undefined} style={styles.userRow}>
            <View style={[styles.userBubble, { backgroundColor: Accent }]}>
              <ThemedText style={{ color: '#ffffff', fontSize: 16, lineHeight: 23 }}>{m.content}</ThemedText>
            </View>
          </View>
        ) : (
          <View key={m.id} style={styles.answer}>
            <View style={styles.answerHead}>
              {phone ? null : (
                <View style={styles.avatar}>
                  <ThemedText style={{ fontSize: 15 }}>✨</ThemedText>
                </View>
              )}
              <View style={[styles.aiBubble, { backgroundColor: theme.backgroundElement }]}>
                <AnswerText text={m.content} />
              </View>
            </View>
            {m.cards.length ? <AnswerCards cards={m.cards} narrow={phone} inPanel={!!panel} /> : null}
            <View style={{ paddingLeft: phone ? 0 : 44, gap: Spacing.one }}>
              <AnswerSources cards={m.cards} />
              {m.remembered?.length ? (
                <Remembered
                  userId={user.id}
                  notes={m.remembered}
                  onUndone={() => setMessages((all) => all.map((x) => (x.id === m.id ? { ...x, remembered: [] } : x)))}
                />
              ) : null}
            </View>
            {!m.id.startsWith('a-') ? (
              <View style={{ paddingLeft: phone ? 0 : 44 }}>
                <AiFeedbackBar
                  key={`fb-${m.id}`}
                  onRate={(rating, reason) => feedback(m, rating, reason)}
                  onRetry={m.id === lastAnswerId ? retry : undefined}
                  retrying={busy}
                  extra={<ShareAnswerLink question={questionOf(m)} answer={m} />}
                />
                {m.id === lastAnswerId ? <AskTravellersLink question={questionOf(m)} cityKey={m.cards.map((c) => ('cityKey' in c ? (c as { cityKey?: string }).cityKey : undefined)).find(Boolean)} /> : null}
              </View>
            ) : null}
          </View>
        ),
      )}

      {busy ? <Thinking /> : null}
      <ErrorText message={error ?? micError} />

      {!busy && !outOfCredits && followups.length ? (
        <View style={[styles.followups, { paddingLeft: phone ? 0 : 44 }]}>
          {followups.map((f) => (
            <Pressable key={f} onPress={() => send(f)} accessibilityRole="button" style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.followup, { borderColor: hovered ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
              <ThemedText type="small" style={{ fontWeight: '600' }}>
                {f}
              </ThemedText>
              <LineIcon name="arrowUp" color={Accent} size={14} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={[styles.composerWrap, { backgroundColor: theme.background }, panel && { paddingBottom: Spacing.two }]}>
        {composer(false)}
        {credits && !outOfCredits && !panel ? (
          <ThemedText themeColor="textSecondary" style={styles.creditLine}>
            {`About ${perAsk} credits a question (questions about the app are free). AI can be wrong, so check details before you book.`}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/**
 * /ask for signed-out visitors: the same start page, locked. The box and the example questions show what it
 * can do; tapping any of them opens the sign-up sheet, and the question they tapped is asked once they're in.
 */
export function AskLocked() {
  const theme = useTheme();
  const ideas = useIdeas(generalIdeas(), 6);
  const phone = useWindowDimensions().width < 700;
  const join = (q?: string) => {
    // Kept in the URL so it is asked on the way back from /sign-in (and in a new tab after a confirm email).
    if (q) router.setParams({ q });
    askToJoin({ reason: 'ask', persist: q ? { kind: 'ask', q } : undefined });
  };
  return (
    <View style={{ gap: Spacing.five }}>
      <AskHero phone={phone} badge={<LockedPill />}>
        <Pressable
          onPress={() => join()}
          accessibilityRole="button"
          accessibilityLabel="Sign up free to ask AI"
          style={[styles.promptCard, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, alignItems: 'center' }]}>
          <View style={[styles.lockedText, phone && { minHeight: 56 }]}>
            <LineIcon name="lock" color={theme.textSecondary} size={18} />
            <ThemedText themeColor="textSecondary" style={{ flex: 1, fontSize: phone ? 16 : 18 }}>
              Ask anything: where to go, how to get there, what people love…
            </ThemedText>
          </View>
          <View style={[styles.sendBtn, styles.sendBig]}>
            <ThemedText style={{ color: '#ffffff', fontWeight: '800', fontSize: 16 }}>{phone ? 'Sign up' : 'Sign up free to ask'}</ThemedText>
          </View>
        </Pressable>
        <View style={styles.starters}>
          {ideas.map((s) => (
            <Pressable key={s} onPress={() => join(s)} accessibilityRole="button" style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.starter, { opacity: 0.8 }, hovered && { backgroundColor: 'rgba(255,255,255,0.28)', opacity: 1 }]}>
              <ThemedText style={styles.starterText}>{s}</ThemedText>
            </Pressable>
          ))}
        </View>
      </AskHero>
      <WhatItKnows />
    </View>
  );
}

function LockedPill() {
  return (
    <View style={styles.lockedPill}>
      <LineIcon name="lock" color="#ffffff" size={13} />
      <ThemedText style={{ color: '#ffffff', fontSize: 13, fontWeight: '700' }}>Free account needed</ThemedText>
    </View>
  );
}

// ---------- The bubble's panel ----------

function PanelIntro({ pageTitle }: { pageTitle?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText style={{ fontSize: 18, lineHeight: 24, fontWeight: '700' }}>What can I help with?</ThemedText>
      {pageTitle ? (
        <View style={styles.aboutPage}>
          <LineIcon name="pin" color={Accent} size={12} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1, fontSize: 13 }} numberOfLines={1}>
            {`Knows you're on ${pageTitle}`}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/** An example question: a plain row, no box. */
function PanelStarter({ text, onPress, disabled, locked }: { text: string; onPress: () => void; disabled?: boolean; locked?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.panelStarter, { backgroundColor: hovered ? theme.backgroundElement : 'transparent', opacity: disabled ? 0.5 : 1 }]}>
      <ThemedText style={{ fontSize: 13, opacity: 0.8 }}>✨</ThemedText>
      <ThemedText type="small" style={{ flex: 1, fontSize: 15, color: theme.text }}>
        {text}
      </ThemedText>
      {locked ? <LineIcon name="lock" color={theme.textSecondary} size={13} /> : null}
    </Pressable>
  );
}

/**
 * The panel for signed-out visitors: the same start, locked. Any tap opens the sign-up sheet, and the question
 * they picked is asked on /ask once they're in (askToJoin reason 'ask', as on /ask itself).
 */
export function AskPanelLocked({ pageTitle, starters: picks }: { pageTitle?: string; starters: string[] }) {
  const theme = useTheme();
  const general = useIdeas(generalIdeas(), 4);
  const join = (q?: string) => askToJoin({ reason: 'ask', persist: q ? { kind: 'ask', q } : undefined });
  return (
    <View style={{ gap: Spacing.three }}>
      <PanelIntro pageTitle={pageTitle} />
      <View>
        {(picks.length ? picks : general).slice(0, 3).map((s) => (
          <PanelStarter key={s} text={s} onPress={() => join(s)} locked />
        ))}
      </View>
      <Pressable
        onPress={() => join()}
        accessibilityRole="button"
        accessibilityLabel="Sign up free to ask AI"
        style={[styles.composer, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, alignItems: 'center' }]}>
        <LineIcon name="lock" color={theme.textSecondary} size={16} />
        <ThemedText themeColor="textSecondary" style={{ flex: 1, paddingVertical: 11 }} numberOfLines={1}>
          Ask anything…
        </ThemedText>
        <View style={[styles.sendBtn, { width: 'auto', paddingHorizontal: Spacing.three, borderRadius: 22 }]}>
          <ThemedText style={{ color: '#ffffff', fontWeight: '800', fontSize: 14 }}>Sign up free</ThemedText>
        </View>
      </Pressable>
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        New accounts get free Travel credits to ask with.
      </ThemedText>
    </View>
  );
}

// ---------- Start page pieces ----------

function AskHero({ phone, badge, children }: { phone: boolean; badge: ReactNode; children: ReactNode }) {
  const hero = useHeroPhoto();
  return (
    // Phones: edge to edge and up to the header, like the AI planner.
    <View style={[styles.hero, phone && styles.heroPhone]}>
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Image source={{ uri: hero.cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityLabel={hero.place} />
      <LinearGradient colors={['rgba(4,30,40,0.6)', 'rgba(4,30,40,0.4)', 'rgba(4,30,40,0.85)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[styles.heroInner, phone && { padding: Spacing.three, paddingTop: Spacing.four }]}>
        <View style={styles.heroTop}>
          <AiModeTabs current="ask" />
          {badge}
        </View>
        <View style={{ gap: Spacing.two, maxWidth: 680 }}>
          <ThemedText style={[styles.headline, phone && { fontSize: 32, lineHeight: 38 }]}>Ask anything about travel</ThemedText>
          <ThemedText style={[styles.sub, phone && { fontSize: 15, lineHeight: 21 }]}>
            {phone
              ? 'Where to go, how to get around, when to book.'
              : 'Where to go, how to get around, when to book. Answers use what real travellers saved on getmethere, live flight and hotel prices, and your own trips.'}
          </ThemedText>
        </View>
        {children}
        <ThemedText style={styles.credit} numberOfLines={1}>
          📍 {hero.place}
        </ThemedText>
      </View>
    </View>
  );
}

const KNOWS: { icon: string; title: string; text: string }[] = [
  { icon: '🧭', title: 'Real trips', text: 'Trips other travellers shared, ranked by how often they were saved.' },
  { icon: '📍', title: 'Places people love', text: 'Sights, food and stays from our catalog, with saves and votes.' },
  { icon: '✈️', title: 'Live flights and hotels', text: 'Real fares and prices, ready to book or add to a trip.' },
  { icon: '🧳', title: 'Your trips', text: 'Ask about your own plans: “how do I get from my hotel to…”. Only you see your chat.' },
];

/**
 * Share: makes a read-only link to this question and answer (/answers/<id>) and copies it (or opens the
 * phone's share sheet). Whoever opens it sees the saved answer; it never calls the AI or uses credits.
 */
function ShareAnswerLink({ question, answer }: { question: string; answer: AskMessage }) {
  const [state, setState] = useState<'idle' | 'busy' | 'copied' | 'shown'>('idle');
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const share = async () => {
    setError(null);
    setState('busy');
    try {
      const url = link ?? `${typeof window !== 'undefined' ? window.location.origin : 'https://getmethere.travel'}/answers/${await shareAnswer(question, answer)}`;
      setLink(url);
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: { title?: string; url: string }) => Promise<void> }) : null;
      const touch = Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
      if (touch && nav?.share) {
        await nav.share({ title: question.slice(0, 80), url }).catch(() => {});
        setState('idle');
      } else if (nav?.clipboard) {
        await nav.clipboard.writeText(url);
        setState('copied');
        setTimeout(() => setState('idle'), 3000);
      } else {
        setState('shown');
      }
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  };
  return (
    <>
      <Pressable onPress={() => void share()} disabled={state === 'busy'} hitSlop={6} accessibilityRole="button" accessibilityLabel="Share this answer as a link" style={styles.shareBtn}>
        <LineIcon name="share" color={Accent} size={13} />
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          {state === 'busy' ? 'Making link…' : state === 'copied' ? 'Link copied' : 'Share'}
        </ThemedText>
      </Pressable>
      {state === 'shown' && link ? (
        <ThemedText type="small" selectable themeColor="textSecondary">
          {link}
        </ThemedText>
      ) : null}
      {error ? (
        <ThemedText type="small" style={{ color: '#E5484D' }}>
          {error}
        </ThemedText>
      ) : null}
    </>
  );
}

/** A shared answer (/answers/<id>): the question, the answer and its cards, read-only. */
export function SharedAnswerView({ shared }: { shared: SharedAnswer }) {
  const theme = useTheme();
  const phone = useWindowDimensions().width < 640;
  return (
    <View style={{ gap: Spacing.four }}>
      <View style={styles.userRow}>
        <View style={[styles.userBubble, { backgroundColor: Accent }]}>
          <ThemedText style={{ color: '#ffffff', fontSize: 16, lineHeight: 23 }}>{shared.question}</ThemedText>
        </View>
      </View>
      <View style={styles.answer}>
        <View style={styles.answerHead}>
          {phone ? null : (
            <View style={styles.avatar}>
              <ThemedText style={{ fontSize: 15 }}>✨</ThemedText>
            </View>
          )}
          <View style={[styles.aiBubble, { backgroundColor: theme.backgroundElement }]}>
            <AnswerText text={shared.reply} />
          </View>
        </View>
        {shared.cards.length ? <AnswerCards cards={shared.cards.filter((c) => c.kind !== 'tripchange' && c.kind !== 'newtrip')} narrow={phone} /> : null}
        <View style={{ paddingLeft: phone ? 0 : 44 }}>
          <AnswerSources cards={shared.cards} />
        </View>
      </View>
    </View>
  );
}

/** Under an answer: what it drew on (our data, live prices, their trips) or that it's general knowledge. */
function AnswerSources({ cards }: { cards: AskCard[] }) {
  const src = cards.find((c): c is Extract<AskCard, { kind: 'sources' }> => c.kind === 'sources');
  // Answers from before this line existed have none: say nothing rather than guess.
  if (!src) return null;
  return (
    <View style={styles.sourceRow}>
      <LineIcon name={src.from.length ? 'check' : 'info'} color={src.from.length ? Accent : '#8a8f98'} size={13} />
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, lineHeight: 18, flexShrink: 1 }}>
        {src.from.length ? `Based on ${listJoin(src.from)} on getmethere.` : 'From general travel knowledge, not our data. Check details before you book.'}
      </ThemedText>
    </View>
  );
}
const listJoin = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** "Noted for next time: …" when an answer picked up a lasting preference, with Undo. */
function Remembered({ userId, notes, onUndone }: { userId: string; notes: string[]; onUndone: () => void }) {
  const [busy, setBusy] = useState(false);
  const undo = async () => {
    setBusy(true);
    try {
      const all = await loadAskNotes(userId);
      const drop = new Set(notes.map((n) => n.toLowerCase()));
      await saveAskNotes(userId, all.filter((n) => !drop.has(n.toLowerCase())));
      onUndone();
    } catch {
      setBusy(false);
    }
  };
  return (
    <View style={styles.sourceRow}>
      <LineIcon name="bookmark" color={Accent} size={13} />
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, lineHeight: 18, flexShrink: 1 }}>
        Noted for next time: {notes.join(', ').toLowerCase()}.{' '}
        <ThemedText type="small" onPress={busy ? undefined : () => void undo()} style={{ fontSize: 13, color: Accent, fontWeight: '700' }}>
          Undo
        </ThemedText>
      </ThemedText>
    </View>
  );
}

/** What Ask AI remembers about them (near-duplicates already dropped by loadAskNotes). */
function useAskNotes(userId: string) {
  const [notes, setNotes] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void loadAskNotes(userId).then((n) => live && setNotes(n));
    return () => {
      live = false;
    };
  }, [userId]);
  return [notes, setNotes] as const;
}

/**
 * Under the start screen: "Recent questions" and "What I remember", each a small link that folds open, so
 * the start stays calm. Hidden when there's nothing behind them.
 */
function StartFolds({ userId, recent, onOpen, onRemove }: { userId: string; recent: AskChat[]; onOpen: (c: AskChat) => void; onRemove: (c: AskChat) => void }) {
  const theme = useTheme();
  const [notes, setNotes] = useAskNotes(userId);
  const [open, setOpen] = useState<'recent' | 'memory' | null>(null);
  const links = [
    recent.length ? { key: 'recent' as const, icon: 'clock' as const, label: 'Recent questions' } : null,
    notes.length ? { key: 'memory' as const, icon: 'bookmark' as const, label: `What I remember (${notes.length})` } : null,
  ].filter((l) => l !== null);
  if (!links.length) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.foldLinks}>
        {links.map((l) => (
          <Pressable key={l.key} onPress={() => setOpen(open === l.key ? null : l.key)} accessibilityRole="button" accessibilityState={{ expanded: open === l.key }} hitSlop={6} style={styles.pastBtn}>
            <LineIcon name={l.icon} color={theme.textSecondary} size={14} />
            <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
              {l.label} {open === l.key ? '▴' : '▾'}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      {open === 'recent' && recent.length ? <RecentChats chats={recent} onOpen={onOpen} onRemove={onRemove} compact /> : null}
      {open === 'memory' && notes.length ? <RememberedNotes userId={userId} notes={notes} setNotes={setNotes} /> : null}
    </View>
  );
}

/** What Ask AI remembers about them, each removable. */
function RememberedNotes({ userId, notes, setNotes }: { userId: string; notes: string[]; setNotes: (n: string[]) => void }) {
  const theme = useTheme();
  const [error, setError] = useState<string | null>(null);
  const forget = async (note: string) => {
    const before = notes;
    const next = notes.filter((n) => n !== note);
    setNotes(next);
    setError(null);
    try {
      await saveAskNotes(userId, next);
    } catch (e) {
      setNotes(before);
      setError((e as Error).message);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        Picked up from your questions and used in later answers. Private to you. Tap × to forget one.
      </ThemedText>
      <View style={styles.noteChips}>
        {notes.map((n) => (
          <View key={n} style={[styles.noteChip, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small">{n}</ThemedText>
            <Pressable onPress={() => void forget(n)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Forget “${n}”`}>
              <LineIcon name="x" color={theme.textSecondary} size={13} />
            </Pressable>
          </View>
        ))}
      </View>
      <ErrorText message={error} />
    </View>
  );
}

function WhatItKnows() {
  const wide = useWindowDimensions().width >= 900;
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText style={[styles.sectionTitle, { fontSize: 18, lineHeight: 24 }]}>What it knows</ThemedText>
      <View style={[styles.knowsGrid, { flexDirection: wide ? 'row' : 'column' }]}>
        {KNOWS.map((k) => (
          <View key={k.title} style={[styles.know, wide && { flex: 1 }]}>
            <ThemedText style={{ fontSize: 20 }}>{k.icon}</ThemedText>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {k.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {k.text}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

function RecentChats({ chats, onOpen, onRemove, compact }: { chats: AskChat[]; onOpen: (c: AskChat) => void; onRemove: (c: AskChat) => void; compact?: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.two }}>
      {compact ? null : (
        <>
          <ThemedText style={styles.sectionTitle}>Your recent questions</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Private to you. We keep your last 30.
          </ThemedText>
        </>
      )}
      <View>
        {chats.slice(0, 12).map((c) => (
          <View key={c.chatId} style={[styles.recentRow, { borderColor: compact ? 'transparent' : theme.backgroundSelected }]}>
            <Pressable onPress={() => onOpen(c)} accessibilityRole="link" style={{ flex: 1, flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
              <LineIcon name="chat" color={theme.textSecondary} size={16} />
              <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                {c.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDay(c.lastAt.slice(0, 10))}
              </ThemedText>
            </Pressable>
            <Pressable onPress={() => onRemove(c)} accessibilityRole="button" accessibilityLabel={`Delete “${c.title}”`} hitSlop={8}>
              <LineIcon name="trash" color={theme.textSecondary} size={15} />
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------- The answer ----------

/** One line of an answer, with [name](/path) links to our own pages (api/ask.ts only lets those through). */
function Linked({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]\n]+\]\(\/[^)\s]*\))/g);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) => {
        const m = /^\[([^\]\n]+)\]\((\/[^)\s]*)\)$/.exec(p);
        return m ? (
          <Link key={i} href={m[2] as Href} style={styles.answerLink}>
            {m[1]}
          </Link>
        ) : (
          p
        );
      })}
    </>
  );
}

/**
 * A long paragraph with no breaks (older answers, or the AI forgot) split into paragraphs of about two
 * sentences, so an answer never reads as one wall of text. Lists and short paragraphs stay as they are.
 */
function shortParagraphs(block: string): string[] {
  if (block.length < 280 || block.includes('\n')) return [block];
  const sentences = block.split(/(?<=[.!?])\s+(?=[A-Z"“(\[])/);
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    cur = cur ? `${cur} ${s}` : s;
    if (cur.length >= 160) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) {
    // A short leftover joins the paragraph before it rather than standing alone.
    if (out.length && cur.length < 70) out[out.length - 1] += ` ${cur}`;
    else out.push(cur);
  }
  return out;
}

/** The reply text: paragraphs and "- " lists, nothing fancier, plus links to our pages. */
function AnswerText({ text }: { text: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .flatMap(shortParagraphs);
  return (
    <View style={{ gap: Spacing.two }}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
          return (
            <View key={i} style={{ gap: 4 }}>
              {lines.map((l, j) => (
                <View key={j} style={{ flexDirection: 'row', gap: Spacing.two }}>
                  <ThemedText style={styles.answerText}>•</ThemedText>
                  <ThemedText style={[styles.answerText, { flex: 1 }]}>
                    <Linked text={l.replace(/^\s*[-•]\s+/, '')} />
                  </ThemedText>
                </View>
              ))}
            </View>
          );
        }
        return (
          <ThemedText key={i} style={styles.answerText}>
            <Linked text={b} />
          </ThemedText>
        );
      })}
    </View>
  );
}

const PLANE_STEPS = ['Reading your question', 'Looking through saved trips', 'Checking places travellers love', 'Putting it together'];

function Thinking() {
  const theme = useTheme();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, PLANE_STEPS.length - 1)), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={styles.answerHead}>
      <View style={styles.avatar}>
        <ThemedText style={{ fontSize: 15 }}>✨</ThemedText>
      </View>
      <View style={[styles.aiBubble, styles.thinking, { backgroundColor: theme.backgroundElement }]}>
        <ActivityIndicator color={Accent} size="small" />
        <ThemedText type="small" themeColor="textSecondary">
          {PLANE_STEPS[step]}…
        </ThemedText>
      </View>
    </View>
  );
}

/** Cards under an answer: photo cards scroll sideways; searches and directions take the full width. */
function AnswerCards({ cards, narrow, inPanel }: { cards: AskCard[]; narrow?: boolean; inPanel?: boolean }) {
  const phone = useWindowDimensions().width < 640 || !!narrow;
  const [open, setOpen] = useState<number | null>(null);
  // Beside the side panel; over the large popup.
  const bigPanel = useAskBubbleBig();
  const photo = cards.filter((c): c is AskLookCard => (PHOTO_CARD_KINDS as readonly string[]).includes(c.kind));
  const wide = cards.filter((c) => c.kind === 'flights' || c.kind === 'hotels' || c.kind === 'directions' || c.kind === 'compare' || c.kind === 'tripchange' || c.kind === 'newtrip' || c.kind === 'app');
  return (
    <View style={{ gap: Spacing.three, paddingLeft: phone ? 0 : 44 }}>
      {photo.length ? (
        <CardRow>
          {photo.map((c, i) => (
            <PhotoCard key={i} card={c} onOpen={() => setOpen(i)} />
          ))}
        </CardRow>
      ) : null}
      {open !== null ? <AskQuickLook cards={photo} index={open} onIndex={setOpen} onClose={() => setOpen(null)} beside={inPanel && !bigPanel} /> : null}
      {wide.map((c, i) =>
        c.kind === 'flights' ? <FlightsCard key={`w${i}`} card={c} /> : c.kind === 'hotels' ? <HotelsCard key={`w${i}`} card={c} /> : c.kind === 'directions' ? <DirectionsCard key={`w${i}`} card={c} /> : c.kind === 'compare' ? (
          <CompareCard key={`w${i}`} card={c} narrow={phone} />
        ) : c.kind === 'tripchange' ? (
          <TripChangeCard key={`w${i}`} card={c} />
        ) : c.kind === 'newtrip' ? (
          <NewTripCard key={`w${i}`} card={c} />
        ) : c.kind === 'app' ? (
          <AppPageCard key={`w${i}`} card={c} />
        ) : null,
      )}
    </View>
  );
}

const CARD_W = 236;
const CARD_GAP = Spacing.three;

/**
 * Photo cards side by side: swipe on phones, ‹ › buttons over the ends with a mouse (a mouse wheel only
 * scrolls the chat up and down). Snaps to whole cards.
 */
function CardRow({ children }: { children: ReactNode[] }) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  const unit = CARD_W + CARD_GAP;
  const maxX = Math.max(0, children.length * unit - CARD_GAP - width);
  const go = (dir: 1 | -1) => {
    const perPage = Math.max(1, Math.floor((width + CARD_GAP) / unit));
    const to = Math.min(maxX, Math.max(0, (Math.round(x / unit) + dir * perPage) * unit));
    scroller.current?.scrollTo({ x: to, animated: true });
  };
  const arrow = (dir: 1 | -1) => (
    <Pressable
      key={dir}
      onPress={() => go(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Previous cards' : 'More cards'}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.rowArrow, dir < 0 ? { left: 6 } : { right: 6 }, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, hovered && { borderColor: Accent }]}>
      <LineIcon name={dir < 0 ? 'chevronLeft' : 'chevronRight'} color={theme.text} size={18} />
    </Pressable>
  );
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        snapToInterval={unit}
        decelerationRate="fast"
        contentContainerStyle={{ gap: CARD_GAP }}>
        {children}
      </ScrollView>
      {width > 0 && x > 4 ? arrow(-1) : null}
      {width > 0 && x < maxX - 4 ? arrow(1) : null}
    </View>
  );
}

/** A card under an answer: a tap opens its quick look (AskQuickLook); + saves it to a trip. */
function PhotoCard({ card, onOpen }: { card: AskLookCard; onOpen: () => void }) {
  const theme = useTheme();
  let kicker = '';
  let title = '';
  let sub = '';
  let image: ReactNode = null;
  let plus: ReactNode = null;
  if (card.kind === 'city') {
    kicker = card.country ? `CITY · ${card.country.toUpperCase()}` : 'CITY';
    title = card.name;
    sub = card.weather ?? [card.trips ? `${card.trips} ${card.trips === 1 ? 'trip' : 'trips'}` : '', card.things ? `${card.things} things to do` : '', card.styles.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={['#0B5D73', '#0E9F8B']} style={StyleSheet.absoluteFill} />;
    plus = <AddToTripButton thing={{ kind: 'city', key: card.key, name: card.name, location: card.country, photoUrl: card.photo }} />;
  } else if (card.kind === 'trip') {
    kicker = 'TRIP';
    title = card.title;
    sub = [card.days ? `${card.days} days` : '', card.saves ? `♥ ${card.saves} saves` : '', card.places.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
    image = card.cover ? <Image source={{ uri: card.cover }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={['#0B5D73', '#0E9F8B']} style={StyleSheet.absoluteFill} />;
    plus = <AddToTripButton label="Save to one of your trips" thing={{ kind: 'trip', key: card.id, name: card.title, location: card.destination, photoUrl: card.cover }} />;
  } else if (card.kind === 'place') {
    kicker = card.category === 'stay' ? 'STAY' : (card.subtype ?? 'PLACE').toUpperCase();
    title = card.name;
    sub = [card.location, card.saves ? `♥ ${card.saves}` : ''].filter(Boolean).join(' · ');
    image = <Photo id={`${card.cityKey}/${card.slug}`} url={card.photo} icon={card.category === 'stay' ? '🛏️' : '📍'} height={150} standIn={standInFor(card.category, card.subtype, card.name)} />;
    plus = <AddToTripButton place={{ title: card.name, category: card.category as 'stay' | 'activity', subtype: card.subtype ?? 'other', location: card.location ?? card.cityKey, photoUrl: card.photo }} />;
  } else if (card.kind === 'experience') {
    kicker = card.label.toUpperCase();
    title = card.title;
    sub = `by ${card.provider} · Get tickets`;
    image = <Photo id={`exp:${card.url}`} icon="🎟️" height={150} standIn={standInFor('activity', 'tour', card.title)} now />;
    plus = <AddToTripButton place={{ title: card.title, category: 'activity', subtype: 'tour', location: card.city }} />;
  } else if (card.kind === 'guide') {
    kicker = 'GUIDE';
    title = card.title;
    sub = card.dek;
    image = <LinearGradient colors={['#1d3b4a', '#0E9F8B']} style={StyleSheet.absoluteFill} />;
    plus = <AddToTripButton thing={{ kind: 'guide', key: card.areaKey ? `${card.cityKey}|${card.areaKey}` : card.cityKey, name: card.title, location: card.cityKey }} />;
  } else if (card.kind === 'list') {
    kicker = card.ranked ? 'RANKED LIST' : 'LIST';
    title = card.title;
    sub = [`${card.places} places`, card.saves ? `♥ ${card.saves}` : ''].filter(Boolean).join(' · ');
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <ResourceCover kind="list" id={card.id} name={card.title} cityKey={card.cityKey} height={150} />;
    plus = <AddToTripButton thing={{ kind: 'list', key: card.id, name: card.title, location: card.cityKey }} />;
  } else if (card.kind === 'day') {
    kicker = 'SAMPLE DAY';
    title = card.title;
    sub = card.stops.slice(0, 3).join(' → ');
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <ResourceCover kind="day" id={dayHeartKey(card.cityKey, card.dayId)} name={card.title} cityKey={card.cityKey} height={150} />;
    plus = <AddToTripButton thing={{ kind: 'day', key: dayHeartKey(card.cityKey, card.dayId), name: card.title, location: card.cityKey }} />;
  } else if (card.kind === 'route') {
    kicker = `ROUTE · ${card.names.length} CITIES`;
    title = routeName(card.names);
    sub = [card.days ? `${card.days} nights` : '', `${card.travellers} ${card.travellers === 1 ? 'traveller' : 'travellers'}`].filter(Boolean).join(' · ');
    image = <LinearGradient colors={['#0B5D73', '#3b6fa8']} style={StyleSheet.absoluteFill} />;
  } else if (card.kind === 'area') {
    kicker = 'NEIGHBOURHOOD';
    title = card.name;
    sub = card.blurb;
    image = <ResourceCover kind="area" id={areaHeartKey(card.cityKey, card.areaKey)} name={card.name} cityKey={card.cityKey} height={150} />;
    plus = <AddToTripButton thing={{ kind: 'area', key: areaHeartKey(card.cityKey, card.areaKey), name: card.name, location: card.cityKey }} />;
  } else if (card.kind === 'airline') {
    kicker = 'AIRLINE';
    title = `${card.name} (${card.code})`;
    sub = [card.alliance, card.loyalty].filter(Boolean).join(' · ');
    image = <LogoTile uri={airlineLogoUrl(card.code)} colors={['#20304a', '#3b6fa8']} />;
  } else if (card.kind === 'brand') {
    kicker = 'HOTEL GROUP';
    title = card.name;
    sub = card.loyalty ?? card.brands.slice(0, 3).join(', ');
    image = <LinearGradient colors={['#3a2b4a', '#8a5a9a']} style={StyleSheet.absoluteFill} />;
  } else if (card.kind === 'rewards') {
    kicker = card.programKind === 'card' ? 'CARD POINTS' : 'REWARDS';
    title = card.name;
    sub = `by ${card.by}`;
    image = <LinearGradient colors={['#6b4e10', '#c8962a']} style={StyleSheet.absoluteFill} />;
  } else if (card.kind === 'card') {
    kicker = 'CARD GUIDE';
    title = card.name;
    sub = [card.fee, card.offer ? card.offer.split(' (')[0] : ''].filter(Boolean).join(' · ');
    image = <LinearGradient colors={['#1d2b3a', '#4a6a8a']} style={StyleSheet.absoluteFill} />;
  } else if (card.kind === 'howto') {
    kicker = card.path.startsWith('/how-to/currency') ? 'TRAVEL TOOL' : card.path.startsWith('/news/') ? 'TRAVEL NEWS' : card.travel ? 'OUR ARTICLE' : card.path.startsWith('/how-to') ? 'TRAVEL HOW-TO' : 'POINTS HOW-TO';
    title = card.title;
    sub = card.blurb;
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={['#0f4a44', '#0E9F8B']} style={StyleSheet.absoluteFill} />;
  } else if (card.kind === 'event') {
    kicker = `EVENT · ${card.eventKind.toUpperCase()}`;
    title = card.name;
    sub = `${card.dates} · ${card.place}`;
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={['#5a2a6b', '#d0603a']} style={StyleSheet.absoluteFill} />;
    plus = <AddToTripButton place={{ title: card.name, category: 'activity', subtype: 'other', location: card.location ?? card.place, photoUrl: card.photo }} tip={card.dates} />;
  } else {
    kicker = 'AIRPORT';
    title = `${card.name} (${card.code})`;
    sub = card.toTown ?? card.place;
    image = card.photo ? <Image source={{ uri: card.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={['#20304a', '#3b6fa8']} style={StyleSheet.absoluteFill} />;
  }
  const body = (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityHint="Opens a quick look"
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.photoCard, { backgroundColor: theme.backgroundElement }, hovered && styles.photoCardHover]}>
      <View style={styles.cardPhoto}>
        {image}
        <View style={styles.kicker}>
          <ThemedText style={styles.kickerText} numberOfLines={1}>
            {kicker}
          </ThemedText>
        </View>
      </View>
      <View style={styles.cardBody}>
        <ThemedText type="smallBold" numberOfLines={2} style={{ fontSize: 15, lineHeight: 20 }}>
          {title}
        </ThemedText>
        {sub ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {sub}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
  return (
    <View style={{ width: CARD_W }}>
      {body}
      {plus}
    </View>
  );
}

/** A logo on a colour band, for cards with no photo (airlines). */
function LogoTile({ uri, colors }: { uri: string; colors: [string, string] }) {
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
      <View style={{ width: 72, height: 72, borderRadius: 16, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={{ uri }} style={{ width: 54, height: 54 }} contentFit="contain" />
      </View>
    </View>
  );
}

function WideCard({ icon, title, sub, children, more }: { icon: string; title: string; sub?: string; children?: ReactNode; more?: { label: string; onPress: () => void } }) {
  const theme = useTheme();
  return (
    <View style={[styles.wide, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={styles.wideHead}>
        <ThemedText style={{ fontSize: 20 }}>{icon}</ThemedText>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 15 }}>
            {title}
          </ThemedText>
          {sub ? (
            <ThemedText type="small" themeColor="textSecondary">
              {sub}
            </ThemedText>
          ) : null}
        </View>
        {more ? (
          <Pressable onPress={more.onPress} accessibilityRole="link" hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              {more.label} →
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** "Open Travel documents"; trip features asked about away from a trip open My travel; "Share a trip" → "Open". */
const appOpenLabel = (card: Extract<AskCard, { kind: 'app' }>) =>
  card.path === '/trips' && card.where.startsWith('On a') ? 'Open My travel' : /^(Share|Invite|Add|Start|Change|Delete|Archive|Print|Split|Check|Duplicate|Make|Claim|Find|Sign|Edit|Forward)\b/.test(card.title) || card.title.length > 28 ? 'Open' : `Open ${card.title}`;

/** A page of the app (questions about getmethere itself): where it is, the plan it needs, and Open. */
function AppPageCard({ card }: { card: Extract<AskCard, { kind: 'app' }> }) {
  const path = askCardPath(card);
  const open = () => path && router.push(path as never);
  return (
    <Pressable onPress={open} disabled={!path} accessibilityRole="link" accessibilityLabel={`Open ${card.title}`}>
      <WideCard icon="🧭" title={card.title} sub={card.where}>
        {card.plan ? (
          <ThemedText type="small" themeColor="textSecondary">
            {card.plan}
          </ThemedText>
        ) : null}
        {path ? (
          <View style={[styles.bookBtn, { alignSelf: 'flex-start', paddingHorizontal: Spacing.four }]}>
            <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '800' }}>
              {appOpenLabel(card)}
            </ThemedText>
          </View>
        ) : null}
      </WideCard>
    </Pressable>
  );
}

/** "Make this change": hands it to the trip assistant on that trip, which shows the edits to apply (with Undo). */
function TripChangeCard({ card }: { card: Extract<AskCard, { kind: 'tripchange' }> }) {
  const go = () => {
    askTripAssistant(card.tripId, card.change);
    // On another page: open the trip, which picks the change up.
    if (typeof window === 'undefined' || !window.location.pathname.startsWith(`/trips/${card.tripId}`)) router.push(`/trips/${card.tripId}` as never);
  };
  return (
    <WideCard icon="✏️" title={`Change ${card.tripTitle}`} sub={card.change}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' }}>
        <Pressable onPress={go} accessibilityRole="button" style={[styles.bookBtn, { paddingHorizontal: Spacing.three }]}>
          <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '700' }}>
            ✨ Make this change
          </ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          The trip assistant makes the change on the trip, with Undo.
        </ThemedText>
      </View>
    </WideCard>
  );
}

/** Starts a new trip: the AI planner drafting from their request, or an empty trip made and opened at once. */
function NewTripCard({ card }: { card: Extract<AskCard, { kind: 'newtrip' }> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    if (card.plan) return router.push(`/trips/ai?q=${encodeURIComponent(card.request)}&go=1` as never);
    setBusy(true);
    setError(null);
    try {
      const { createTrip, PlanLimitError } = await import('@/lib/api');
      try {
        const trip = await createTrip({ title: card.title, visibility: 'private', ...(card.start ? { plannedStart: card.start, plannedEnd: card.end ?? card.start } : {}) });
        router.push(`/trips/${trip.id}` as never);
      } catch (e) {
        if (e instanceof PlanLimitError) router.push('/pricing?show=trips' as never);
        else throw e;
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <WideCard icon={card.plan ? '✨' : '🧳'} title={card.title} sub={card.plan ? card.request : card.start ? `${formatDay(card.start)}${card.end && card.end !== card.start ? ` to ${formatDay(card.end)}` : ''}` : 'A new, empty trip'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' }}>
        <Pressable onPress={go} disabled={busy} accessibilityRole="button" style={[styles.bookBtn, { paddingHorizontal: Spacing.three }]}>
          <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '700' }}>
            {card.plan ? '✨ Plan this trip' : busy ? 'Creating…' : '＋ Create trip'}
          </ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          {card.plan ? 'The AI planner drafts it for you to review, then you save it as a trip.' : 'Makes the trip and opens it, ready for plans.'}
        </ThemedText>
      </View>
      <ErrorText message={error} />
    </WideCard>
  );
}

/** "X vs Y": one column per option (photo and name, tap for its page), a row per point, then the verdict. */
function CompareCard({ card, narrow }: { card: Extract<AskCard, { kind: 'compare' }>; narrow: boolean }) {
  const theme = useTheme();
  const colW = narrow ? 150 : Math.max(150, Math.floor(560 / card.options.length));
  const labelW = narrow ? 96 : 120;
  return (
    <WideCard icon="⚖️" title={card.title}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={styles.cmpRow}>
            <View style={{ width: labelW }} />
            {card.options.map((o) => (
              <Pressable key={o.name} disabled={!o.path} onPress={() => o.path && router.push(o.path as never)} style={[styles.cmpHead, { width: colW }]} accessibilityRole={o.path ? 'link' : undefined}>
                {o.photo ? <Image source={{ uri: o.photo }} style={styles.cmpPhoto} contentFit="cover" /> : null}
                <ThemedText type="smallBold" numberOfLines={2} style={o.path ? { color: Accent } : undefined}>
                  {o.name}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          {card.rows.map((r, n) => (
            <View key={r.label} style={[styles.cmpRow, { borderTopColor: theme.backgroundSelected, borderTopWidth: StyleSheet.hairlineWidth }, n % 2 === 0 && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.cmpCell, { width: labelW, fontWeight: '600' }]}>
                {r.label}
              </ThemedText>
              {r.values.map((v, i) => (
                <ThemedText key={i} type="small" style={[styles.cmpCell, { width: colW }]}>
                  {v}
                </ThemedText>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {card.verdict ? (
        <ThemedText type="small" style={{ fontWeight: '600' }}>
          {card.verdict}
        </ThemedText>
      ) : null}
    </WideCard>
  );
}

function FlightsCard({ card }: { card: Extract<AskCard, { kind: 'flights' }> }) {
  const theme = useTheme();
  const { loading, answer } = useFlightSearch({ from: card.from, to: card.to, depart: card.depart, ret: card.return, adults: card.adults, cabin: card.cabin as Cabin | undefined });
  const flights = pickFlights(answer?.flights ?? []);
  const q = new URLSearchParams({ from: card.from, to: card.to, depart: card.depart, ...(card.return ? { return: card.return } : {}), ...(card.adults ? { adults: String(card.adults) } : {}) });
  const party = card.adults ?? 1;
  return (
    <WideCard
      icon="✈️"
      title={`${cityOf(card.from)} → ${cityOf(card.to)}`}
      sub={`${formatDay(card.depart)}${card.return ? ` to ${formatDay(card.return)}` : ', one way'}${party > 1 ? ` · ${party} travellers` : ''}`}
      more={{ label: 'All flights', onPress: () => router.push(`/flights/search?${q.toString()}` as Href) }}>
      {loading ? (
        <View style={styles.wideRow}>
          <ActivityIndicator color={Accent} size="small" />
          <ThemedText type="small" themeColor="textSecondary">
            Checking fares…
          </ThemedText>
        </View>
      ) : flights.length ? (
        flights.map(({ f, tag }) => <FlightRow key={f.id} f={f} tag={tag} party={party} border={theme.backgroundSelected} />)
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {answer?.error === 'slow-down'
            ? 'You’ve searched a lot of flights this hour. Open All flights in a bit.'
            : answer?.error === 'confirm-email'
              ? 'Confirm your email for live prices: open the link we sent when you signed up. Or open All flights for recent prices.'
              : answer?.error === 'free-paused'
                ? 'Free live searches are very busy today and start again at midnight UTC. Open All flights for recent prices.'
            : answer?.error === 'allowance-used'
              ? 'You’ve used this month’s live flight searches. Get Travel credits on the Plans page, or open All flights for recent prices.'
              : 'No fares found for those dates. Try All flights to change them.'}
        </ThemedText>
      )}
    </WideCard>
  );
}

function FlightRow({ f, tag, party, border }: { f: SearchFlight; tag?: string; party: number; border: string }) {
  const theme = useTheme();
  const t = (iso?: string) => (iso ? formatTime(iso.slice(11, 16)) : '');
  const add = () =>
    openTripPicker({
      name: f.back ? `Flights to ${cityOf(f.out.to)} and back` : `Flight to ${cityOf(f.out.to)}`,
      where: cityOf(f.out.to),
      items: [legItem(f.out, f.airline), ...(f.back ? [legItem(f.back, f.airline)] : [])],
      cost: { amount: f.price, currency: f.currency, perPerson: false },
      newTripTitle: tripTitle(f),
      newTripDates: tripDates(f),
    });
  return (
    <View style={[styles.flightRow, { borderTopColor: border }]}>
      {f.airlineCode ? <Image source={{ uri: airlineLogoUrl(f.airlineCode) }} alt={`${f.airlineCode} logo`} style={styles.logo} contentFit="contain" /> : <View style={styles.logo} />}
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">
          {t(f.out.depart)}
          {f.out.arrive ? ` – ${t(f.out.arrive)}` : ''}
          {tag ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              {`  ${tag}`}
            </ThemedText>
          ) : null}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[f.airline, f.out.minutes ? formatDuration(f.out.minutes) : '', f.out.stops ? `${f.out.stops} stop${f.out.stops > 1 ? 's' : ''}` : 'Nonstop'].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {money(Math.round(f.price))}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {f.back ? 'round trip' : 'one way'}
          {party > 1 ? `, ${party}` : ''}
        </ThemedText>
      </View>
      <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="Add to trip" hitSlop={6} style={[styles.iconBtn, { borderColor: theme.backgroundSelected }]}>
        <LineIcon name="plus" color={theme.text} size={16} />
      </Pressable>
      <Pressable onPress={() => openPartner(f.link)} accessibilityRole="link" style={styles.bookBtn}>
        <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '800' }}>
          Book
        </ThemedText>
      </Pressable>
    </View>
  );
}

function HotelsCard({ card }: { card: Extract<AskCard, { kind: 'hotels' }> }) {
  const theme = useTheme();
  const { loading, answer } = useHotelSearch({ where: card.where, checkin: card.checkin, checkout: card.checkout, adults: card.adults });
  const hotels = (answer?.hotels ?? []).filter((h) => h.total || h.nightly).slice(0, 3);
  const q = new URLSearchParams({ where: card.where, checkin: card.checkin, checkout: card.checkout, adults: String(card.adults) });
  const open = () => router.push(`/hotels/search?${q.toString()}` as Href);
  return (
    <WideCard icon="🛏️" title={`Hotels in ${card.where.split(',')[0]}`} sub={`${formatDay(card.checkin)} to ${formatDay(card.checkout)} · ${card.adults} adult${card.adults === 1 ? '' : 's'}`} more={{ label: 'All hotels', onPress: open }}>
      {loading ? (
        <View style={styles.wideRow}>
          <ActivityIndicator color={Accent} size="small" />
          <ThemedText type="small" themeColor="textSecondary">
            Checking prices…
          </ThemedText>
        </View>
      ) : hotels.length ? (
        hotels.map((h) => (
          <View key={h.id} style={[styles.flightRow, { borderTopColor: theme.backgroundSelected }]}>
            {h.photo ? <Image source={{ uri: h.photo }} style={styles.hotelPhoto} contentFit="cover" /> : <View style={[styles.hotelPhoto, { backgroundColor: theme.backgroundElement }]} />}
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {h.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {[h.stars ? `${h.stars}★` : '', h.rating ? `${h.rating.toFixed(1)}/10` : '', h.freeCancellation ? 'Free cancellation' : ''].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                {money(Math.round(h.nightly ?? h.total ?? 0))}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {h.nightly ? 'a night' : 'total'}
              </ThemedText>
            </View>
            <Pressable
              onPress={() =>
                openTripPicker({
                  name: h.name,
                  where: card.where.split(',')[0],
                  items: [{ category: 'stay', subtype: 'hotel', title: h.name, day: card.checkin, time: null, details: { location: card.where.split(',')[0], endDay: card.checkout, ...(h.address ? { address: h.address } : {}) } }],
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Add ${h.name} to a trip`}
              hitSlop={6}
              style={[styles.iconBtn, { borderColor: theme.backgroundSelected }]}>
              <LineIcon name="plus" color={theme.text} size={16} />
            </Pressable>
            <Pressable onPress={() => openPartner(h.url)} accessibilityRole="link" style={styles.bookBtn}>
              <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '800' }}>
                See price
              </ThemedText>
            </Pressable>
          </View>
        ))
      ) : (
        <Pressable onPress={open} accessibilityRole="link" style={[styles.wideRow, { paddingTop: Spacing.one }]}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            Compare prices on the hotel map →
          </ThemedText>
        </Pressable>
      )}
    </WideCard>
  );
}

const MODE_LABEL = { transit: 'by public transport', driving: 'by car', walking: 'on foot' } as const;

function DirectionsCard({ card }: { card: Extract<AskCard, { kind: 'directions' }> }) {
  const url = `${directionsUrl(card.to, card.from)}${directionsUrl(card.to, card.from).includes('google.com') ? `&travelmode=${card.mode}` : card.mode === 'transit' ? '&dirflg=r' : card.mode === 'walking' ? '&dirflg=w' : ''}`;
  return (
    <WideCard icon="🧭" title={`Directions ${MODE_LABEL[card.mode]}`} sub={`${card.from} → ${card.to}`}>
      <Pressable onPress={() => openPartner(url)} accessibilityRole="link" style={[styles.bookBtn, { alignSelf: 'flex-start', paddingHorizontal: Spacing.four, paddingVertical: 10 }]}>
        <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '800' }}>
          Open in Maps
        </ThemedText>
      </Pressable>
    </WideCard>
  );
}

const styles = StyleSheet.create({
  linkOffer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  hero: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#0B5D73' },
  heroPhone: { borderRadius: 0, marginHorizontal: -Spacing.four, marginTop: -Spacing.four },
  // Phones: the question gets the full width; mic and send sit on a line under it, at the right.
  promptCardPhone: { flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', rowGap: 0 },
  heroInner: { padding: Spacing.five, paddingTop: Spacing.four, gap: Spacing.four },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  headline: { color: '#ffffff', fontSize: 46, lineHeight: 52, fontWeight: '800', letterSpacing: -0.5 },
  sub: { color: 'rgba(255,255,255,0.92)', fontSize: 17, lineHeight: 25 },
  credit: { color: 'rgba(255,255,255,0.75)', fontSize: 11, lineHeight: 14, alignSelf: 'flex-end' },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    borderRadius: 18,
    padding: Spacing.two,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  promptInput: {
    flex: 1,
    minHeight: BIG_MIN,
    maxHeight: BIG_MAX,
    padding: Spacing.three,
    fontSize: 20,
    lineHeight: 28,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  sendBigPhone: { width: 48, height: 48, paddingHorizontal: 0 },
  sendBig: { width: 'auto', height: 52, borderRadius: Radius.button + 2, flexDirection: 'row', gap: Spacing.two, paddingHorizontal: 22, margin: 4 },
  starters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  lockedText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 64, paddingLeft: Spacing.one },
  lockedPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  starter: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  starterText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  sectionTitle: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  knowsGrid: { gap: Spacing.three },
  know: { gap: 2, paddingVertical: Spacing.one },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  // Web only: React Native has no sticky; the page itself scrolls on /ask.
  topBarSticky: Platform.OS === 'web' ? ({ position: 'sticky', top: 0, zIndex: 5, paddingVertical: Spacing.two } as object) : {},
  cmpRow: { flexDirection: 'row', alignItems: 'stretch' },
  cmpHead: { gap: 6, paddingHorizontal: Spacing.two, paddingBottom: Spacing.two },
  cmpPhoto: { width: '100%', height: 84, borderRadius: 10 },
  cmpCell: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, lineHeight: 19 },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sourceRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingTop: 2 },
  noteChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  noteChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 1 },
  userRow: { alignItems: 'flex-end' },
  userBubble: { maxWidth: '80%', borderRadius: 20, borderBottomRightRadius: 6, paddingVertical: Spacing.two + 2, paddingHorizontal: Spacing.three + 2 },
  answer: { gap: Spacing.three },
  answerHead: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E3F6F2', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  aiBubble: { flexShrink: 1, maxWidth: 760, borderRadius: 20, borderTopLeftRadius: 6, paddingVertical: Spacing.three, paddingHorizontal: Spacing.three + 2 },
  answerText: { fontSize: 16, lineHeight: 24 },
  rowArrow: { position: 'absolute', top: 54, width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ boxShadow: '0 2px 8px rgba(0,0,0,0.18)' } as object) : null) },
  answerLink: { color: Accent, fontWeight: '700', textDecorationLine: 'underline' },
  panelStarter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 10, paddingHorizontal: Spacing.two, paddingVertical: 8 },
  foldLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  aboutPage: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%' },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  followups: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  followup: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  composerWrap: { gap: Spacing.two, paddingTop: Spacing.two, paddingBottom: Spacing.three, ...(Platform.OS === 'web' ? ({ position: 'sticky', bottom: 0, zIndex: 5 } as object) : null) },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: 26,
    padding: 6,
    paddingLeft: Spacing.three,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  input: { flex: 1, minHeight: INPUT_MIN, maxHeight: INPUT_MAX, fontSize: 16, lineHeight: 22, paddingVertical: 11, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  pastBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pastList: { borderWidth: 1, borderRadius: 16, padding: Spacing.three },
  creditLine: { fontSize: 11, lineHeight: 15, textAlign: 'center' },
  photoCardHover: { opacity: 0.92 },
  photoCard: { borderRadius: 18, overflow: 'hidden', height: 250 },
  cardPhoto: { height: 150, overflow: 'hidden', backgroundColor: '#1d2a30' },
  kicker: { position: 'absolute', left: Spacing.two, bottom: Spacing.two, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, maxWidth: CARD_W - 60 },
  kickerText: { color: '#ffffff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  cardBody: { padding: Spacing.three, gap: 4 },
  wide: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.two, maxWidth: 760 },
  wideHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  wideRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flightRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth },
  logo: { width: 28, height: 28, borderRadius: 6 },
  hotelPhoto: { width: 44, height: 44, borderRadius: 8 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bookBtn: { backgroundColor: Accent, borderRadius: Radius.button, paddingHorizontal: Spacing.three, paddingVertical: 8, alignItems: 'center' },
});

/**
 * Under Ask AI's latest answer: when the AI isn't enough, ask people who've been. Opens Explore → Questions
 * with the question typed in (and the city of the answer's cards picked, when there is one). Nothing posts
 * until they press Post, and asking still needs a paid plan.
 */
function AskTravellersLink({ question, cityKey }: { question: string; cityKey?: string }) {
  const q = question.trim().slice(0, 300);
  if (q.length < 10) return null;
  const href = `/world/questions?ask=${encodeURIComponent(q)}${cityKey ? `&city=${encodeURIComponent(citySlug(cityKey))}` : ''}`;
  return (
    <Pressable onPress={() => router.push(href as Href)} accessibilityRole="link" hitSlop={6} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
      <ThemedText type="small" themeColor="textSecondary">
        No good answer? <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>Ask travellers who’ve been →</ThemedText>
      </ThemedText>
    </Pressable>
  );
}

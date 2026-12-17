import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadFriends, loadPeople } from '@/lib/api';
import { inboxWhen, loadThread, markThreadRead, openConversation, sendMessage, useInbox, useThread, type Conversation } from '@/lib/messages';
import { friendLists, selectFriendships, useStore, type State } from '@/lib/store';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
import { clock, Composer, dayLabel, Linked } from './chat-parts';
import { LineIcon } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';

const selectUsers = (s: State) => s.users;
/** The dropdown shows the latest messages of a chat; the full page has the rest. */
const SHOWN = 40;

/**
 * 💬 in the top bar with the unread count. Opens a dropdown (a sheet from the bottom on phones) like the 🔔:
 * your latest chats, tap one to read it and reply right there, ✎ to start one with a travel friend, and
 * See all → /messages. The full page still has the chat's options (mute, report, block, delete).
 */
export function MessagesButton({ userId, size = 21 }: { userId: string; size?: number }) {
  const router = useRouter();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 600;
  const { inbox, unread, missingTable } = useInbox(userId);
  const users = useStore(selectUsers);
  const friendships = useStore(selectFriendships);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'list' | 'new' | string>('list');
  const [error, setError] = useState<string | null>(null);
  const close = () => setOpen(false);
  const swipe = useSwipeDown(close, phone);
  const [top, setTop] = useState(56);
  const [right, setRight] = useState<number>(Spacing.four);
  const anchor = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Names and photos for the people in the list (and your friends, for ✎).
  const friends = friendLists(friendships, userId).friends;
  const want = open ? [...new Set([...(inbox ?? []).slice(0, 8).map((c) => c.otherId), ...(view === 'new' ? friends : [])])].filter((id) => !users.some((u) => u.id === id)) : [];
  const wantKey = want.join(',');
  useEffect(() => {
    if (wantKey) void loadPeople(wantKey.split(',')).catch(() => undefined);
  }, [wantKey]);
  useEffect(() => {
    if (open && view === 'new') void loadFriends().catch(() => undefined);
  }, [open, view]);

  const person = (id: string): User => users.find((u) => u.id === id) ?? ({ id, name: 'Travel friend' } as User);
  const show = () =>
    anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      setTop(y + h + 8);
      setRight(Math.max(Spacing.three, width - (x + w) - 40));
      setView('list');
      setError(null);
      setOpen(true);
    });
  const go = (href: string) => {
    setOpen(false);
    router.push(href as never);
  };
  const start = async (otherId: string) => {
    setError(null);
    try {
      setView(await openConversation(otherId));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const chatId = view !== 'list' && view !== 'new' ? view : null;
  const latest = (inbox ?? []).slice(0, 8);

  return (
    <View ref={anchor} collapsable={false}>
      <Pressable
        onPress={show}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={unread ? `Messages, ${unread} unread` : 'Messages'}
        style={styles.iconButton}
        {...({ title: 'Messages' } as object)}>
        <LineIcon name="chat" color={theme.text} size={size} />
        {unread ? (
          <View style={[styles.count, { borderColor: theme.backgroundElement }]}>
            <ThemedText style={styles.countText}>{unread > 9 ? '9+' : unread}</ThemedText>
          </View>
        ) : null}
      </Pressable>
      <Modal visible={open} transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={close}>
        <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={close} accessibilityLabel="Close messages">
          <Pressable
            ref={swipe}
            onPress={() => {}}
            style={[
              styles.panel,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              phone ? styles.sheet : { position: 'absolute', top, right, width: 380 },
            ]}>
            {phone ? <SheetGrab onClose={close} /> : null}
            {chatId ? (
              <ChatPane key={chatId} threadId={chatId} person={person} phone={phone} onBack={() => setView('list')} onGo={go} />
            ) : (
              <>
                <View style={styles.head}>
                  {view === 'new' ? (
                    <Pressable onPress={() => setView('list')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to messages" style={styles.headLeft}>
                      <LineIcon name="chevronLeft" color={theme.textSecondary} size={20} />
                      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                        New message
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                      Messages
                    </ThemedText>
                  )}
                  {view === 'list' && friends.length ? (
                    <Pressable onPress={() => setView('new')} hitSlop={10} accessibilityRole="button" accessibilityLabel="New message" {...({ title: 'New message' } as object)}>
                      <LineIcon name="pencil" color={Accent} size={18} />
                    </Pressable>
                  ) : null}
                </View>
                {error ? (
                  <ThemedText type="small" style={[styles.empty, { color: '#D93F3F' }]}>
                    {error}
                  </ThemedText>
                ) : null}
                <ScrollView style={{ maxHeight: phone ? 460 : 480 }}>
                  {view === 'new' ? (
                    friends.length ? (
                      friends
                        .map(person)
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((f) => (
                          <Pressable
                            key={f.id}
                            onPress={() => void start(f.id)}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
                            <Avatar user={f} size={36} />
                            <ThemedText numberOfLines={1} style={{ flex: 1, fontSize: 15, fontWeight: '600' }}>
                              {f.name}
                            </ThemedText>
                          </Pressable>
                        ))
                    ) : (
                      <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                        Only travel friends can message each other.
                      </ThemedText>
                    )
                  ) : missingTable ? (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                      Messages need a database update first.
                    </ThemedText>
                  ) : inbox === null ? (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                      Loading…
                    </ThemedText>
                  ) : latest.length ? (
                    latest.map((c) => <ChatRow key={c.threadId} c={c} person={person(c.otherId)} onPress={() => setView(c.threadId)} />)
                  ) : (
                    <View style={styles.empty}>
                      <ThemedText type="small" themeColor="textSecondary">
                        No messages yet. Only travel friends can message each other, so no one else can reach you here.
                      </ThemedText>
                      {friends.length ? (
                        <Pressable onPress={() => setView('new')} hitSlop={6}>
                          <ThemedText type="small" style={{ color: Accent }}>
                            Message a travel friend
                          </ThemedText>
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => go('/people?tab=friends')} hitSlop={6}>
                          <ThemedText type="small" style={{ color: Accent }}>
                            Find travel friends
                          </ThemedText>
                        </Pressable>
                      )}
                    </View>
                  )}
                </ScrollView>
                <View style={[styles.foot, { borderColor: theme.backgroundSelected }]}>
                  <Pressable onPress={() => go('/messages')} hitSlop={6}>
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      See all
                    </ThemedText>
                  </Pressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** One chat in the list: photo, name, when, the last line and the unread count. */
function ChatRow({ c, person, onPress }: { c: Conversation; person: User; onPress: () => void }) {
  const theme = useTheme();
  const unread = c.unread > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${unread ? `, ${c.unread} unread` : ''}`}
      style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <Avatar user={person} size={40} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <View style={styles.line}>
          <ThemedText numberOfLines={1} style={{ flexShrink: 1, fontSize: 15, fontWeight: unread ? '700' : '600' }}>
            {person.name}
          </ThemedText>
          <ThemedText type="small" themeColor={unread ? undefined : 'textSecondary'} style={[{ marginLeft: 'auto', fontSize: 12 }, unread && { color: Accent, fontWeight: '600' }]}>
            {inboxWhen(c.lastAt, clock)}
          </ThemedText>
        </View>
        <View style={styles.line}>
          <ThemedText type="small" themeColor={unread ? undefined : 'textSecondary'} numberOfLines={1} style={[{ flex: 1, fontSize: 13 }, unread && { fontWeight: '600' }]}>
            {c.fromMe ? 'You: ' : ''}
            {c.preview}
          </ThemedText>
          {unread ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>{c.unread > 9 ? '9+' : c.unread}</ThemedText>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** A chat inside the dropdown: the latest messages and a reply box. ⤢ opens the full page. */
function ChatPane({ threadId, person, phone, onBack, onGo }: { threadId: string; person: (id: string) => User; phone: boolean; onBack: () => void; onGo: (href: string) => void }) {
  const theme = useTheme();
  const { messages, meta } = useThread(threadId);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!meta);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let live = true;
    loadThread(threadId)
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [threadId]);
  // Reading it here counts as reading it, including what arrives while it's open.
  const count = messages?.length ?? 0;
  useEffect(() => {
    if (meta) void markThreadRead(threadId).catch(() => undefined);
  }, [threadId, meta, count]);

  const who = meta ? person(meta.otherId) : null;
  const first = who?.name.split(' ')[0] || 'them';
  const list = (messages ?? []).slice(-SHOWN);
  const send = async (text: string) => {
    setError(null);
    try {
      await sendMessage(threadId, text);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  return (
    <View>
      <View style={[styles.head, { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>
        <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to messages" style={styles.headLeft}>
          <LineIcon name="chevronLeft" color={theme.textSecondary} size={20} />
          {who ? <Avatar user={who} size={28} /> : null}
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 15, flexShrink: 1 }}>
            {who?.name ?? ''}
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => onGo(`/messages/${threadId}`)} hitSlop={10} accessibilityRole="link" accessibilityLabel="Open full chat" {...({ title: 'Open full chat' } as object)}>
          <LineIcon name="expand" color={theme.textSecondary} size={18} />
        </Pressable>
      </View>
      <ScrollView
        ref={scroller}
        style={{ height: phone ? 380 : 340 }}
        contentContainerStyle={styles.bubbles}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
        {loading && !list.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        ) : !list.length ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
            You&apos;re travel friends. Say hi to {first}.
          </ThemedText>
        ) : null}
        {(messages?.length ?? 0) > SHOWN ? (
          <Pressable onPress={() => onGo(`/messages/${threadId}`)} hitSlop={6} style={{ alignSelf: 'center', marginBottom: Spacing.two }}>
            <ThemedText type="small" style={{ color: Accent, fontSize: 12 }}>
              Earlier messages
            </ThemedText>
          </Pressable>
        ) : null}
        {list.map((m, i) => {
          const prev = list[i - 1];
          const next = list[i + 1];
          const mine = !!meta && m.senderId !== meta.otherId;
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const joinsNext = !!next && next.senderId === m.senderId && Date.parse(next.createdAt) - Date.parse(m.createdAt) < 5 * 60000;
          return (
            <View key={m.id}>
              {newDay ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.day}>
                  {dayLabel(m.createdAt)}
                </ThemedText>
              ) : null}
              <View style={[styles.bubbleRow, mine ? { justifyContent: 'flex-end' } : null, { marginBottom: joinsNext ? 3 : Spacing.two }]}>
                <View style={[styles.bubble, mine ? [styles.mine, { backgroundColor: Accent }] : [styles.theirs, { backgroundColor: theme.backgroundElement }]]}>
                  <Linked text={m.body} color={mine ? '#ffffff' : theme.text} />
                </View>
              </View>
              {!joinsNext ? (
                <ThemedText type="small" themeColor="textSecondary" style={[styles.time, mine ? { textAlign: 'right' } : null]}>
                  {clock(m.createdAt)}
                </ThemedText>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.dock, { borderColor: theme.backgroundSelected }]}>
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
        {!meta ? null : meta.canSend ? (
          <Composer placeholder={`Message ${first}`} onSend={send} autoFocus={!phone} />
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {meta.blockedByMe ? `You blocked ${first}.` : `You can message ${first} again once you're travel friends.`}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: { padding: 2 },
  count: { position: 'absolute', top: -6, right: -9, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  countText: { color: '#ffffff', fontSize: 9, lineHeight: 11, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'transparent' },
  backdropPhone: { justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  sheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: Spacing.three },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1, minWidth: 0 },
  foot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, borderTopWidth: StyleSheet.hairlineWidth },
  empty: { padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, borderTopWidth: StyleSheet.hairlineWidth },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '700' },
  bubbles: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, flexGrow: 1, justifyContent: 'flex-end' },
  day: { fontSize: 11, textAlign: 'center', marginVertical: Spacing.two },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '82%', flexShrink: 1, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18 },
  mine: { borderBottomRightRadius: 6 },
  theirs: { borderBottomLeftRadius: 6 },
  time: { fontSize: 10, marginTop: -4, marginBottom: Spacing.two, paddingHorizontal: 6 },
  dock: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
});

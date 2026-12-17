import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { LineIcon } from '@/components/line-icon';
import { BlockSheet, ReportSheet, Sheet, SheetAction } from '@/components/messages-ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CharCount, ErrorText } from '@/components/ui';
import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadPeople } from '@/lib/api';
import { LIMITS, nearLimit } from '@/lib/limits';
import {
  clearConversation,
  loadThread,
  markThreadRead,
  sendMessage,
  setMuted,
  unsendMessage,
  useInbox,
  useThread,
  type DirectMessage,
} from '@/lib/messages';
import { useBack } from '@/lib/nav-trail';
import { formatTime } from '@/lib/prefs';
import { selectAuthReady, selectCurrentUser, selectUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

const clock = (iso: string) => {
  const d = new Date(iso);
  return formatTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
};
/** "Today", "Yesterday" or "Fri, Dec 11", for the line between days (as in trip chat). */
function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return 'Today';
  if (d.toDateString() === new Date(Date.now() - 86400000).toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}

/**
 * One conversation with a travel friend: bubbles (yours on the right), a line between days, and the box at the
 * bottom. Tap a message for its time and Unsend (yours) or Report (theirs). ⋯ in the header: mute, profile,
 * report, block, delete chat. New messages arrive live; opening it marks it read.
 */
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useInbox(me?.id);
  const { messages, meta } = useThread(id);
  const other = useStore(selectUser(meta?.otherId ?? ''), meta?.otherId ?? '');
  const back = useBack({ label: 'Messages', href: '/messages' }, { title: other?.name ?? 'Messages' });
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | 'menu' | 'block' | 'clear' | { report: DirectMessage | null }>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const atBottom = useRef(true);

  const { loading } = useLoad(async () => {
    if (!id || !me) return;
    const m = await loadThread(id);
    if (!m) setMissing(true);
    else if (!other) await loadPeople([m.otherId]);
  }, `${id}:${me?.id ?? ''}`);

  // Reading the conversation counts as reading what's in it, including what arrives while it's open.
  const count = messages?.length ?? 0;
  useEffect(() => {
    if (!id || !meta) return;
    void markThreadRead(id).catch(() => undefined);
  }, [id, meta, count]);

  if (!authReady) return null;
  if (!me) return <Redirect href="/sign-in" />;

  const person: Pick<User, 'id' | 'name' | 'avatarUrl'> = other ?? { id: meta?.otherId ?? 'x', name: meta ? 'Travel friend' : '' };
  const first = person.name.split(' ')[0] || 'them';
  const list = messages ?? [];

  const send = async (text: string) => {
    setError(null);
    try {
      await sendMessage(id, text);
      atBottom.current = true;
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  return (
    <ThemedView style={styles.page}>
      <KeyboardAvoidingView style={styles.column} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, { borderBottomColor: theme.backgroundSelected }]}>
          <Pressable onPress={back.go} hitSlop={10} accessibilityRole="link" accessibilityLabel={`Back to ${back.label}`} style={styles.backHit}>
            <ThemedText style={{ fontSize: 22, lineHeight: 24 }} themeColor="textSecondary">
              ←
            </ThemedText>
          </Pressable>
          {meta ? (
            <Link href={`/people/${person.id}`} asChild>
              <Pressable style={styles.who} accessibilityRole="link" accessibilityLabel={`${person.name}'s profile`}>
                <Avatar user={person} size={36} />
                <View style={{ flexShrink: 1, minWidth: 0 }}>
                  <ThemedText numberOfLines={1} style={{ fontSize: 16, fontWeight: '700' }}>
                    {person.name}
                  </ThemedText>
                  {meta.muted ? (
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                      Muted
                    </ThemedText>
                  ) : null}
                </View>
              </Pressable>
            </Link>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {meta ? (
            <Pressable
              onPress={() => setSheet('menu')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Conversation options"
              style={({ pressed }) => [styles.round, { borderColor: theme.textSecondary + '55' }, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={{ fontSize: 16, lineHeight: 18, color: theme.text }}>⋯</ThemedText>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={100}
          onScroll={(e) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            atBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 120;
          }}
          onContentSizeChange={() => {
            if (atBottom.current) scroller.current?.scrollToEnd({ animated: false });
          }}>
          {missing ? (
            <ThemedText themeColor="textSecondary">This conversation isn&apos;t here any more.</ThemedText>
          ) : !loading && meta && !list.length ? (
            <View style={styles.hello}>
              <Avatar user={person} size={72} />
              <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                {person.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                You&apos;re travel friends. Say hi, or share a tip for their next trip.
              </ThemedText>
            </View>
          ) : null}
          {list.map((m, i) => {
            const prev = list[i - 1];
            const next = list[i + 1];
            const mine = m.senderId === me.id;
            const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
            // Bubbles from the same person within a few minutes sit close together.
            const joinsNext = !!next && next.senderId === m.senderId && Date.parse(next.createdAt) - Date.parse(m.createdAt) < 5 * 60000 && new Date(next.createdAt).toDateString() === new Date(m.createdAt).toDateString();
            const open = picked === m.id;
            return (
              <View key={m.id}>
                {newDay ? (
                  <View style={styles.dayLine}>
                    <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                      {dayLabel(m.createdAt)}
                    </ThemedText>
                    <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
                  </View>
                ) : null}
                <Pressable
                  onPress={() => setPicked(open ? null : m.id)}
                  onLongPress={() => setPicked(m.id)}
                  accessibilityRole="button"
                  accessibilityHint="Shows the time and more"
                  style={[styles.bubbleRow, mine ? styles.mineRow : styles.theirRow, { marginBottom: joinsNext ? 3 : Spacing.two }]}>
                  <View
                    style={[
                      styles.bubble,
                      mine ? [styles.mine, { backgroundColor: Accent }] : [styles.theirs, { backgroundColor: theme.backgroundElement }],
                      open && { opacity: 0.85 },
                    ]}>
                    <Linked text={m.body} color={mine ? '#ffffff' : theme.text} />
                  </View>
                </Pressable>
                {open || !joinsNext ? (
                  <View style={[styles.under, mine ? { justifyContent: 'flex-end' } : null]}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                      {clock(m.createdAt)}
                    </ThemedText>
                    {open ? (
                      mine ? (
                        <Pressable
                          onPress={() => {
                            setPicked(null);
                            unsendMessage(id, m.id).catch((e: Error) => setError(e.message));
                          }}
                          hitSlop={8}
                          accessibilityRole="button">
                          <ThemedText type="small" themeColor="textSecondary" style={styles.underAction}>
                            Unsend
                          </ThemedText>
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => setSheet({ report: m })} hitSlop={8} accessibilityRole="button">
                          <ThemedText type="small" themeColor="textSecondary" style={styles.underAction}>
                            Report
                          </ThemedText>
                        </Pressable>
                      )
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>

        <View style={[styles.dock, { borderTopColor: theme.backgroundSelected, paddingBottom: Spacing.two + insets.bottom }]}>
          <ErrorText message={error} />
          {notice ? (
            <ThemedText type="small" themeColor="textSecondary">
              {notice}
            </ThemedText>
          ) : null}
          {!meta ? null : meta.canSend ? (
            <Composer placeholder={`Message ${first}`} onSend={send} />
          ) : (
            <View style={[styles.cant, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 180 }}>
                {meta.blockedByMe ? `You blocked ${first}.` : `You can message ${first} again once you're travel friends.`}
              </ThemedText>
              {meta.blockedByMe ? (
                <Pressable onPress={() => setSheet('block')} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    Unblock
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {sheet === 'menu' && meta ? (
        <Sheet title={person.name} onClose={() => setSheet(null)}>
          <View>
            <SheetAction
              icon={meta.muted ? 'bell' : 'pause'}
              label={meta.muted ? 'Unmute' : 'Mute'}
              note={meta.muted ? undefined : 'No alerts for new messages here. They still show in Messages.'}
              onPress={() => {
                setSheet(null);
                setMuted(id, !meta.muted).catch((e: Error) => setError(e.message));
              }}
            />
            <SheetAction icon="user" label="View profile" onPress={() => (setSheet(null), router.push(`/people/${person.id}`))} />
            <SheetAction icon="info" label={`Report ${first}`} note="Spam, a fake account, or something that isn't right." onPress={() => setSheet({ report: null })} />
            <SheetAction icon="lock" danger={!meta.blockedByMe} label={meta.blockedByMe ? `Unblock ${first}` : `Block ${first}`} onPress={() => setSheet('block')} />
            <SheetAction icon="trash" danger label="Delete chat" note="Clears it for you only." onPress={() => setSheet('clear')} />
          </View>
        </Sheet>
      ) : null}
      {sheet === 'clear' ? (
        <Sheet title="Delete this chat?" onClose={() => setSheet(null)}>
          <ThemedText style={{ fontSize: 15, lineHeight: 22 }}>
            The messages so far disappear for you. {first} keeps their copy. If either of you writes again, the chat comes back with just the new messages.
          </ThemedText>
          <Pressable
            onPress={() => {
              setSheet(null);
              clearConversation(id)
                .then(() => router.replace('/messages'))
                .catch((e: Error) => setError(e.message));
            }}
            accessibilityRole="button"
            style={styles.dangerButton}>
            <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
              Delete chat
            </ThemedText>
          </Pressable>
        </Sheet>
      ) : null}
      {sheet === 'block' && meta ? (
        <BlockSheet
          person={person}
          blocked={meta.blockedByMe}
          onClose={() => setSheet(null)}
          onDone={(b) => {
            setSheet(null);
            setNotice(b ? `${first} is blocked.` : `${first} is unblocked.`);
          }}
        />
      ) : null}
      {sheet && typeof sheet === 'object' && meta ? (
        <ReportSheet
          kind={sheet.report ? 'message' : 'person'}
          targetId={sheet.report ? sheet.report.id : person.id}
          excerpt={sheet.report?.body}
          person={person}
          onClose={() => setSheet(null)}
          onDone={(b) => {
            setSheet(null);
            setPicked(null);
            setNotice(b ? `Thanks. We've got your report and ${first} is blocked.` : "Thanks. We've got your report.");
          }}
        />
      ) : null}
    </ThemedView>
  );
}

/** Text with web links you can tap. */
function Linked({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <ThemedText selectable style={{ color, fontSize: 15, lineHeight: 21 }}>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <ThemedText key={i} onPress={() => void Linking.openURL(p)} style={{ color, textDecorationLine: 'underline', fontSize: 15, lineHeight: 21 }}>
            {p}
          </ThemedText>
        ) : (
          p
        ),
      )}
    </ThemedText>
  );
}

/** The box at the bottom: grows to a few lines, Enter sends on the web (Shift+Enter for a new line). */
function Composer({ placeholder, onSend }: { placeholder: string; onSend: (text: string) => Promise<boolean> }) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [height, setHeight] = useState(40);
  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    const ok = await onSend(text);
    setSending(false);
    if (ok) {
      setDraft('');
      setHeight(40);
    }
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          multiline
          maxLength={LIMITS.chat}
          onContentSizeChange={(e) => setHeight(Math.min(140, Math.max(40, e.nativeEvent.contentSize.height)))}
          onKeyPress={(e) => {
            const ev = e.nativeEvent as { key?: string; shiftKey?: boolean };
            if (Platform.OS === 'web' && ev.key === 'Enter' && !ev.shiftKey) {
              (e as unknown as { preventDefault?: () => void }).preventDefault?.();
              void send();
            }
          }}
          style={[styles.input, { color: theme.text, height }]}
          accessibilityLabel="Message"
        />
        <Pressable
          onPress={() => void send()}
          disabled={!draft.trim() || sending}
          accessibilityRole="button"
          accessibilityLabel="Send"
          style={[styles.send, { backgroundColor: Accent, opacity: !draft.trim() || sending ? 0.4 : 1 }]}>
          <LineIcon name="up" color="#ffffff" size={18} />
        </Pressable>
      </View>
      {nearLimit(draft.length, LIMITS.chat) ? (
        <View style={{ alignSelf: 'flex-end' }}>
          <CharCount value={draft} max={LIMITS.chat} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: WideContentWidth },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 2, borderBottomWidth: 1 },
  backHit: { paddingRight: Spacing.one },
  who: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  round: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: Spacing.four, paddingTop: Spacing.three, paddingBottom: Spacing.three, flexGrow: 1, justifyContent: 'flex-end' },
  hello: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.six, alignSelf: 'center', maxWidth: 360 },
  dayLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginVertical: Spacing.three },
  rule: { flex: 1, height: 1 },
  bubbleRow: { flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: 560, flexShrink: 1, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  mine: { borderBottomRightRadius: 6, marginLeft: 48 },
  theirs: { borderBottomLeftRadius: 6, marginRight: 48 },
  under: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: -4, marginBottom: Spacing.two, paddingHorizontal: 6 },
  underAction: { fontSize: 12, fontWeight: '600' },
  dock: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, borderTopWidth: 1, gap: Spacing.one },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, borderWidth: 1, borderRadius: 22, paddingLeft: Spacing.three, paddingRight: 5, paddingVertical: 5 },
  input: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 9, outlineStyle: 'none' } as object,
  send: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  cant: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, padding: Spacing.three, borderRadius: 14 },
  dangerButton: { backgroundColor: '#D93F3F', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});

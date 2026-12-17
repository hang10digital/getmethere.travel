import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { deleteComment, loadComments, markCommentsRead, postComment } from '@/lib/api';
import { subtypeOf } from '@/lib/item-types';
import { formatDay } from '@/lib/dates';
import { encodeMentions, mentionQuery, mentions, splitMentions, type Picked } from '@/lib/mentions';
import { formatTime } from '@/lib/prefs';
import { getState, selectComments, selectCurrentUser, useStore, type State } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { ItineraryItem, Trip, TripComment, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';
import { Button, CharCount, ErrorText } from './ui';
import { LIMITS } from '@/lib/limits';

const selectUsers = (s: State) => s.users;

/** "Today", "Yesterday" or "Fri, Dec 11", for the line between days. */
function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
const clock = (iso: string) => {
  const d = new Date(iso);
  return formatTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
};

/** Threads with more replies than this start folded to a "3 replies" line (unless one is new to you). */
const FOLD_AFTER = 2;

/**
 * The trip's chat: everyone on the trip (planners and viewers) can talk here, and a message can be
 * about one plan ("Is this booked?"), shown as a small link to it. Private to the people on the trip.
 *
 * Any top-level message can start a thread of replies under it, so a question gets its answers right
 * there instead of lost further down. Replies are one level deep: Reply on a reply adds to the same
 * thread and @mentions the person you answered.
 */
export function TripChat({
  trip,
  items,
  people,
  aboutId,
  onClearAbout,
  onOpenItem,
}: {
  trip: Trip;
  items: ItineraryItem[];
  /** Everyone on the trip, for @mentions. */
  people: User[];
  /** A plan the next message is about (from a plan's "Comment" action). */
  aboutId: string | null;
  onClearAbout: () => void;
  onOpenItem: (item: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const users = useStore(selectUsers);
  const comments = useStore(selectComments(trip.id), trip.id);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(true);
  // The thread you're replying in, and who (when you hit Reply on someone's reply, they're @mentioned).
  const [replying, setReplying] = useState<{ rootId: string; to?: User } | null>(null);
  // Folded threads you opened, and open threads you folded.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({});
  const { loading } = useLoad(async () => setReady(await loadComments(trip.id)), trip.id);
  // When you last read the chat before opening it: replies after this are new to you (kept while the tab is open).
  // Taken once the chat (and your last read time) has loaded, just before this visit marks it read.
  const [seenAt, setSeenAt] = useState<string | null>(null);
  // Reading the tab counts as reading the messages, including ones that arrive while it's open.
  useEffect(() => {
    if (loading) return;
    const before = getState().commentReads?.[`${getState().currentUserId}|${trip.id}`] ?? '';
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, before markCommentsRead moves it
    setSeenAt((s) => s ?? before);
    void markCommentsRead(trip.id).catch(() => undefined);
  }, [trip.id, comments.length, loading]);

  const about = aboutId ? items.find((i) => i.id === aboutId) : undefined;
  const person = (id: string): Pick<User, 'id' | 'name' | 'avatarUrl'> => users.find((u) => u.id === id) ?? { id, name: 'Someone' };

  // Top-level messages in time order, each with its replies (a reply whose message is gone shows on its own).
  const ids = new Set(comments.map((c) => c.id));
  const roots = comments.filter((c) => !c.parentId || !ids.has(c.parentId));
  const repliesOf = new Map<string, TripComment[]>();
  for (const c of comments) if (c.parentId && ids.has(c.parentId)) repliesOf.set(c.parentId, [...(repliesOf.get(c.parentId) ?? []), c]);

  const send = async (text: string, parentId?: string) => {
    setError(null);
    try {
      await postComment(trip.id, text, parentId ? undefined : about?.id, parentId);
      if (parentId) {
        setReplying(null);
        setUnfolded((u) => ({ ...u, [parentId]: true }));
      } else onClearAbout();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const messageProps = (c: TripComment) => ({
    comment: c,
    author: person(c.userId),
    mine: c.userId === me?.id,
    mentionsMe: c.userId !== me?.id && mentions(c.body, me?.id),
    meId: me?.id,
    nameOf: (uid: string) => person(uid).name,
    planOf: (itemId: string) => items.find((x) => x.id === itemId),
    canDelete: c.userId === me?.id || trip.ownerId === me?.id,
    onDelete: () => deleteComment(trip.id, c.id).catch((e: Error) => setError(e.message)),
    onOpenItem,
  });

  return (
    <View style={{ gap: Spacing.three }}>
      {!ready ? (
        <ThemedText type="small" themeColor="textSecondary">
          Chat needs a database update first: run trip-chat.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : comments.length === 0 && !loading ? (
        <View style={[styles.empty, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={{ fontSize: 28 }}>💬</ThemedText>
          <ThemedText type="smallBold">Talk it over here</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
            Everyone on the trip can see this. Ask who&apos;s in for the boat day, share a find, or tap Comment on any plan to talk about just
            that.
          </ThemedText>
        </View>
      ) : null}

      <View>
        {roots.map((c, i) => {
          const prev = roots[i - 1];
          const replies = repliesOf.get(c.id) ?? [];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(c.createdAt).toDateString();
          // Messages from the same person within a few minutes sit together under one name (not after a thread).
          const grouped =
            !!prev &&
            !newDay &&
            !repliesOf.get(prev.id)?.length &&
            prev.userId === c.userId &&
            Date.parse(c.createdAt) - Date.parse(prev.createdAt) < 5 * 60000;
          const seen = seenAt ?? '\uffff';
          const fresh = (r: TripComment) => r.userId !== me?.id && r.createdAt > seen;
          const hasNew = replies.some(fresh);
          const open = unfolded[c.id] ?? (replies.length <= FOLD_AFTER || hasNew);
          const replyHere = replying?.rootId === c.id;
          const startReply = (to?: User) => {
            setReplying({ rootId: c.id, to: to && to.id !== me?.id ? to : undefined });
            setUnfolded((u) => ({ ...u, [c.id]: true }));
          };
          return (
            <View key={c.id}>
              {newDay ? (
                <View style={styles.dayLine}>
                  <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                    {dayLabel(c.createdAt)}
                  </ThemedText>
                  <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
                </View>
              ) : null}
              <Message
                {...messageProps(c)}
                grouped={grouped}
                item={c.itemId && !c.parentId ? items.find((x) => x.id === c.itemId) : undefined}
                replies={replies.length}
                onReply={ready && me ? () => startReply() : undefined}
              />
              {replies.length || replyHere ? (
                <View style={[styles.thread, { borderColor: theme.backgroundSelected }]}>
                  {replies.length > FOLD_AFTER ? (
                    <Pressable
                      onPress={() => setUnfolded((u) => ({ ...u, [c.id]: !open }))}
                      style={styles.fold}
                      accessibilityRole="button"
                      accessibilityLabel={open ? 'Hide replies' : `Show ${replies.length} replies`}>
                      <View style={styles.faces}>
                        {[...new Set(replies.map((r) => r.userId))].slice(0, 3).map((uid, k) => (
                          <View key={uid} style={[styles.face, k > 0 && { marginLeft: -6 }, { borderColor: theme.background }]}>
                            <Avatar user={person(uid)} size={18} />
                          </View>
                        ))}
                      </View>
                      <ThemedText type="small" style={[styles.foldText, { color: Accent }]}>
                        {open ? 'Hide replies' : `${replies.length} replies`}
                      </ThemedText>
                      {!open ? (
                        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                          {hasNew ? `${replies.filter(fresh).length} new · ` : ''}last {ago(replies[replies.length - 1].createdAt)}
                        </ThemedText>
                      ) : null}
                    </Pressable>
                  ) : null}
                  {open
                    ? replies.map((r) => (
                        <Message
                          key={r.id}
                          {...messageProps(r)}
                          reply
                          grouped={false}
                          fresh={fresh(r) && c.userId === me?.id}
                          onReply={ready && me ? () => startReply(users.find((u) => u.id === r.userId)) : undefined}
                        />
                      ))
                    : null}
                  {replyHere ? (
                    <Composer
                      key={`${c.id}-${replying?.to?.id ?? ''}`}
                      compact
                      people={people}
                      items={items}
                      me={me}
                      start={replying?.to}
                      placeholder={`Reply to ${c.userId === me?.id ? 'your message' : shortName(person(c.userId) as User)}`}
                      onSend={(text) => send(text, c.id)}
                      onCancel={() => setReplying(null)}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {ready ? (
        // The box sits on a strip of page colour, so messages scrolling behind it never show under or around it.
        <View style={[styles.composerDock, { backgroundColor: theme.background }]}>
        <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          {about ? (
            <View style={[styles.aboutChip, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                {subtypeOf(about.category, about.subtype).icon} About {about.title}
              </ThemedText>
              <Pressable onPress={onClearAbout} hitSlop={8} accessibilityLabel="Not about this plan">
                <ThemedText type="small" themeColor="textSecondary">
                  ✕
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
          <Composer
            people={people}
            items={items}
            me={me}
            autoFocus={!!about}
            placeholder={about ? `Say something about ${about.title}` : 'Message everyone, @ to mention someone or a plan'}
            onSend={(text) => send(text)}
          />
        </View>
        </View>
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}

/** "just now", "5m ago", "3h ago", "2d ago": how long since the last reply in a folded thread. */
function ago(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
}

/**
 * The text box with @mentions: typing "@" suggests people on the trip, then its plans. Used for new
 * messages (full size, under the chat) and for replies (compact, at the end of a thread).
 */
function Composer({
  people,
  items,
  me,
  placeholder,
  onSend,
  onCancel,
  start,
  autoFocus,
  compact,
}: {
  people: User[];
  items: ItineraryItem[];
  me: User | null | undefined;
  placeholder: string;
  /** Sends the text (mentions already swapped for ids); resolves true once sent, to clear the box. */
  onSend: (text: string) => Promise<boolean>;
  onCancel?: () => void;
  /** Someone to @mention to begin with (replying to their reply). */
  start?: User;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState(start ? `@${start.name} ` : '');
  // People and plans @mentioned in the draft, swapped for their ids when it's sent.
  const [picked, setPicked] = useState<Picked[]>(start ? [{ kind: 'person', id: start.id, name: start.name }] : []);
  const [sending, setSending] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  // After picking a name, keep typing right after it (applied once the new draft is on screen).
  const caretTo = useRef<number | null>(start ? draft.length : null);
  useEffect(() => {
    if (caretTo.current === null) return;
    const at = caretTo.current;
    caretTo.current = null;
    const el = input.current as unknown as { focus: () => void; setSelectionRange?: (a: number, b: number) => void } | null;
    el?.focus();
    el?.setSelectionRange?.(at, at);
  }, [draft]);

  // Typing "@" (or "@an", "@sunset") suggests people on the trip first, then its plans and ideas.
  const query = mentionQuery(draft);
  const suggestions: Suggestion[] = query === null ? [] : mentionSuggestions(query, people, items, me?.id);
  const pick = (s: Suggestion) => {
    const name = s.kind === 'person' ? s.user.name : s.item.title.trim();
    const next = draft.replace(/@[^\s@]*$/, `@${name} `);
    setDraft(next);
    const id = s.kind === 'person' ? s.user.id : s.item.id;
    setPicked((list) => [...list.filter((x) => x.id !== id), { kind: s.kind, id, name }]);
    caretTo.current = next.length;
  };

  const send = async () => {
    const text = encodeMentions(draft.trim(), picked);
    if (!text || sending) return;
    // Enter picks the top suggestion while one is showing.
    if (suggestions.length) return pick(suggestions[0]);
    setSending(true);
    const ok = await onSend(text);
    setSending(false);
    if (ok) {
      setDraft('');
      setPicked([]);
    }
  };

  return (
    <View style={{ gap: compact ? Spacing.one : Spacing.two }}>
      {suggestions.length ? (
        <View style={styles.suggestions} accessibilityRole="menu">
          {suggestions.map((s, i) => {
            const heading =
              s.kind !== suggestions[i - 1]?.kind && suggestions.some((x) => x.kind !== s.kind) ? (s.kind === 'person' ? 'People' : 'Plans') : null;
            return (
              <View key={`${s.kind}-${s.kind === 'person' ? s.user.id : s.item.id}`}>
                {heading ? (
                  <ThemedText type="small" themeColor="textSecondary" style={[styles.suggestHeading, i > 0 && { marginTop: Spacing.one }]}>
                    {heading}
                  </ThemedText>
                ) : null}
                <Pressable
                  onPress={() => pick(s)}
                  style={[styles.suggestion, i === 0 && { backgroundColor: theme.backgroundElement }]}
                  accessibilityRole="menuitem">
                  {s.kind === 'person' ? (
                    <>
                      <Avatar user={s.user} size={24} />
                      <ThemedText type="small">{s.user.name}</ThemedText>
                    </>
                  ) : (
                    <>
                      <View style={[styles.planIcon, { backgroundColor: theme.backgroundElement }]}>
                        <ThemedText style={{ fontSize: 13 }}>{subtypeOf(s.item.category, s.item.subtype).icon}</ThemedText>
                      </View>
                      <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                        {s.item.title}
                      </ThemedText>
                      <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        numberOfLines={1}
                        style={{ fontSize: 12, marginLeft: 'auto', paddingLeft: Spacing.two, flexShrink: 0 }}>
                        {whenOf(s.item)}
                      </ThemedText>
                    </>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
      <View
        style={[
          styles.composeRow,
          compact && [styles.replyBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }],
        ]}>
        {me ? <Avatar user={me} size={compact ? 24 : 32} /> : null}
        <TextInput
          ref={input}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={send}
          onKeyPress={(e) => {
            if (onCancel && (e.nativeEvent as { key?: string }).key === 'Escape') onCancel();
          }}
          blurOnSubmit={false}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text }, compact && { fontSize: 14, paddingVertical: 6 }]}
          accessibilityLabel={compact ? 'Reply' : 'Message'}
          maxLength={LIMITS.chat}
          autoFocus={autoFocus || compact}
        />
        {onCancel ? (
          <Pressable onPress={onCancel} hitSlop={8} accessibilityLabel="Cancel reply">
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              Cancel
            </ThemedText>
          </Pressable>
        ) : null}
        <Button label={compact ? 'Reply' : 'Send'} size={compact ? 'sm' : 'md'} onPress={send} disabled={!draft.trim() || sending} />
      </View>
      {/* Replies stay small: the count only shows once a reply gets near the limit. */}
      {!compact || draft.length > LIMITS.chat * 0.8 ? (
        <View style={{ alignSelf: 'flex-end' }}>
          <CharCount value={draft} max={LIMITS.chat} />
        </View>
      ) : null}
    </View>
  );
}

function Message({
  comment,
  author,
  grouped,
  item,
  mine,
  mentionsMe,
  meId,
  nameOf,
  planOf,
  canDelete,
  onDelete,
  onOpenItem,
  onReply,
  reply,
  replies = 0,
  fresh,
}: {
  comment: TripComment;
  author: Pick<User, 'id' | 'name' | 'avatarUrl'>;
  grouped: boolean;
  item?: ItineraryItem;
  mine: boolean;
  /** Someone else's message that @mentions you: lightly highlighted. */
  mentionsMe: boolean;
  meId?: string;
  nameOf: (userId: string) => string;
  /** The plan a `<#id>` mention points at, or undefined once it's been deleted. */
  planOf: (itemId: string) => ItineraryItem | undefined;
  canDelete: boolean;
  onDelete: () => void;
  onOpenItem: (item: ItineraryItem) => void;
  /** Opens the reply box at the end of this message's thread. */
  onReply?: () => void;
  /** Shown smaller, inside a thread. */
  reply?: boolean;
  /** How many replies this message has (deleting it removes them too, so Delete asks first). */
  replies?: number;
  /** A reply to your message you haven't seen yet: lightly highlighted. */
  fresh?: boolean;
}) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const size = reply ? 24 : 36;
  // Reply and Delete sit on the name line, at its right end (under the message for a grouped one), so the
  // message keeps the full width (Mark, 2026-12-16: a column beside it squeezed the text on phones).
  const actions = onReply || canDelete ? (
    <View style={[styles.actions, grouped && styles.actionsUnder]}>
      {/* Delete first (quiet until hovered), so Reply always sits at the right edge. */}
      {canDelete ? (
        <Pressable
          onPress={() => (replies && !confirm ? setConfirm(true) : onDelete())}
          hitSlop={8}
          style={{ opacity: hover || confirm ? 1 : 0.0001 }}
          accessibilityLabel={confirm ? `Delete message and ${replies} ${replies === 1 ? 'reply' : 'replies'}` : 'Delete message'}>
          <ThemedText type="small" themeColor={confirm ? undefined : 'textSecondary'} style={[{ fontSize: 12 }, confirm && { color: '#c0392b' }]}>
            {confirm ? `Delete with ${replies} ${replies === 1 ? 'reply' : 'replies'}?` : 'Delete'}
          </ThemedText>
        </Pressable>
      ) : null}
      {onReply ? (
        <Pressable onPress={onReply} hitSlop={8} accessibilityLabel={`Reply to ${mine ? 'your message' : author.name}`}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Reply
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  ) : null;
  return (
    <View
      style={[styles.message, reply && styles.reply, grouped && { paddingTop: 2 }, (mentionsMe || fresh) && styles.mentioned, reply && (mentionsMe || fresh) && { marginRight: 0 }]}
      // Web: Delete shows on hover so the list stays quiet.
      {...({
        onMouseEnter: () => setHover(true),
        onMouseLeave: () => {
          setHover(false);
          setConfirm(false);
        },
      } as object)}>
      <View style={{ width: size }}>
        {grouped ? null : (
          <Pressable onPress={() => router.push(`/people/${author.id}`)} accessibilityLabel={author.name}>
            <Avatar user={author} size={size} />
          </Pressable>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {grouped ? null : (
          <View style={styles.meta}>
            <ThemedText type="smallBold" style={reply && { fontSize: 13 }}>
              {mine ? 'You' : author.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {clock(comment.createdAt)}
            </ThemedText>
            {actions}
          </View>
        )}
        {item ? (
          <Pressable onPress={() => onOpenItem(item)} style={[styles.itemRef, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {subtypeOf(item.category, item.subtype).icon} {item.title}
            </ThemedText>
          </Pressable>
        ) : null}
        <ThemedText selectable style={reply ? { fontSize: 14, lineHeight: 20 } : { fontSize: 15, lineHeight: 21 }}>
          {splitMentions(comment.body).map((part, i) =>
            'text' in part ? (
              part.text
            ) : 'itemId' in part ? (
              <PlanChip key={i} item={planOf(part.itemId)} onOpen={onOpenItem} />
            ) : (
              <ThemedText
                key={i}
                onPress={() => router.push(`/people/${part.userId}`)}
                style={[styles.mention, part.userId === meId && styles.mentionMe]}>
                @{nameOf(part.userId).split(' ')[0]}
              </ThemedText>
            ),
          )}
        </ThemedText>
        {grouped ? actions : null}
      </View>
    </View>
  );
}

type Suggestion = { kind: 'person'; user: User } | { kind: 'plan'; item: ItineraryItem };

/** "Fri, Apr 2 · 10:00", or "Idea" for a plan with no day yet. */
function whenOf(item: ItineraryItem): string {
  if (!item.day) return 'Idea';
  return [formatDay(item.day), item.time ? formatTime(item.time) : null].filter(Boolean).join(' · ');
}

/** Words in a title or name start with what's typed (or, from 3 letters, it appears anywhere in it). */
function matches(text: string, q: string): boolean {
  const t = text.toLowerCase();
  return !q || t.split(/[\s\-/,&()]+/).some((w) => w.startsWith(q)) || (q.length >= 3 && t.includes(q));
}

/**
 * Who and what "@query" could mean: people on the trip first (up to 4), then plans and ideas (up to 6),
 * itinerary in date order before ideas.
 */
export function mentionSuggestions(query: string, people: User[], items: ItineraryItem[], meId?: string): Suggestion[] {
  const q = query.toLowerCase();
  const who = people.filter((p) => p.id !== meId && matches(p.name, q)).slice(0, q ? 4 : 3);
  const plans = items
    .filter((i) => i.title.trim() && matches(i.title, q))
    .sort((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999') || (a.time ?? '99').localeCompare(b.time ?? '99'))
    .slice(0, q ? 6 : 4);
  return [...who.map((user) => ({ kind: 'person' as const, user })), ...plans.map((item) => ({ kind: 'plan' as const, item }))];
}

/**
 * A plan mentioned in a message: a small chip with its current title that opens the plan.
 * Once the plan has been deleted it stays as a struck-through "removed plan".
 */
function PlanChip({ item, onOpen }: { item?: ItineraryItem; onOpen: (item: ItineraryItem) => void }) {
  const theme = useTheme();
  if (!item)
    return (
      <ThemedText themeColor="textSecondary" style={[styles.planChip, styles.planGone, { backgroundColor: theme.backgroundElement }]}>
        removed plan
      </ThemedText>
    );
  return (
    <ThemedText
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      style={[styles.planChip, { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected }]}>
      {subtypeOf(item.category, item.subtype).icon} {item.title}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: Spacing.one, padding: Spacing.five, borderRadius: 16 },
  dayLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginVertical: Spacing.three },
  rule: { flex: 1, height: 1 },
  message: { flexDirection: 'row', gap: Spacing.three, paddingTop: Spacing.three },
  reply: { gap: Spacing.two, paddingTop: Spacing.two },
  // Replies sit indented under their message, behind a thin line, so a thread reads as one conversation.
  thread: { marginLeft: 17, paddingLeft: Spacing.three + 2, borderLeftWidth: 2, marginTop: Spacing.one, gap: 2, paddingBottom: 2 },
  fold: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 6, alignSelf: 'flex-start' },
  foldText: { fontSize: 13, fontWeight: '600' },
  faces: { flexDirection: 'row' },
  face: { borderWidth: 2, borderRadius: 999 },
  actions: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center', marginLeft: 'auto', paddingLeft: Spacing.two },
  actionsUnder: { marginLeft: 0, paddingLeft: 0 },
  replyBox: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.two, paddingVertical: 2, marginTop: Spacing.two },
  meta: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  itemRef: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2, marginVertical: 2, maxWidth: '100%' },
  composerDock: { position: 'sticky' as 'relative', bottom: 0, paddingTop: Spacing.two, paddingBottom: Spacing.two, zIndex: 5 },
  composer: { borderWidth: 1, borderRadius: 20, padding: Spacing.two, gap: Spacing.two },
  aboutChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 4, maxWidth: '100%' },
  mentioned: { backgroundColor: 'rgba(14,159,139,0.07)', borderRadius: 12, marginHorizontal: -Spacing.two, paddingHorizontal: Spacing.two, paddingBottom: Spacing.two },
  mention: { color: Accent, fontWeight: '600' },
  mentionMe: { backgroundColor: 'rgba(14,159,139,0.14)', borderRadius: 4, paddingHorizontal: 2 },
  suggestions: { gap: 2, maxHeight: 340, overflow: 'scroll' as 'hidden' },
  suggestHeading: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  planIcon: { width: 24, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  planChip: {
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    cursor: 'pointer',
  } as object,
  planGone: { textDecorationLine: 'line-through', fontWeight: '400', cursor: 'default' } as object,
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 10 },
  composeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  input: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: Spacing.two, outlineStyle: 'none' } as object,
});

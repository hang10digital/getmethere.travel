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
import { selectComments, selectCurrentUser, useStore, type State } from '@/lib/store';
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

/**
 * The trip's chat: everyone on the trip (planners and viewers) can talk here, and a message can be
 * about one plan ("Is this booked?"), shown as a small link to it. Private to the people on the trip.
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
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(true);
  // People and plans @mentioned in the draft, swapped for their ids when it's sent.
  const [picked, setPicked] = useState<Picked[]>([]);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  // After picking a name, keep typing right after it (applied once the new draft is on screen).
  const caretTo = useRef<number | null>(null);
  useEffect(() => {
    if (caretTo.current === null) return;
    const at = caretTo.current;
    caretTo.current = null;
    const el = input.current as unknown as { focus: () => void; setSelectionRange?: (a: number, b: number) => void } | null;
    el?.focus();
    el?.setSelectionRange?.(at, at);
  }, [draft]);
  const { loading } = useLoad(async () => setReady(await loadComments(trip.id)), trip.id);
  // Reading the tab counts as reading the messages, including ones that arrive while it's open.
  useEffect(() => {
    void markCommentsRead(trip.id).catch(() => undefined);
  }, [trip.id, comments.length]);

  const about = aboutId ? items.find((i) => i.id === aboutId) : undefined;
  const person = (id: string): Pick<User, 'id' | 'name' | 'avatarUrl'> => users.find((u) => u.id === id) ?? { id, name: 'Someone' };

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
    if (!text) return;
    // Enter picks the top suggestion while one is showing.
    if (suggestions.length) return pick(suggestions[0]);
    setError(null);
    try {
      await postComment(trip.id, text, about?.id);
      setDraft('');
      setPicked([]);
      onClearAbout();
    } catch (e) {
      setError((e as Error).message);
    }
  };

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
        {comments.map((c, i) => {
          const prev = comments[i - 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(c.createdAt).toDateString();
          // Messages from the same person within a few minutes sit together under one name.
          const grouped = !!prev && !newDay && prev.userId === c.userId && Date.parse(c.createdAt) - Date.parse(prev.createdAt) < 5 * 60000;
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
                comment={c}
                author={person(c.userId)}
                grouped={grouped}
                item={c.itemId ? items.find((x) => x.id === c.itemId) : undefined}
                mine={c.userId === me?.id}
                mentionsMe={c.userId !== me?.id && mentions(c.body, me?.id)}
                meId={me?.id}
                nameOf={(uid) => person(uid).name}
                planOf={(itemId) => items.find((x) => x.id === itemId)}
                canDelete={c.userId === me?.id || trip.ownerId === me?.id}
                onDelete={() => deleteComment(trip.id, c.id).catch((e: Error) => setError(e.message))}
                onOpenItem={onOpenItem}
              />
            </View>
          );
        })}
      </View>

      {ready ? (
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
                          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, marginLeft: 'auto', paddingLeft: Spacing.two, flexShrink: 0 }}>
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
          <View style={styles.composeRow}>
            {me ? <Avatar user={me} size={32} /> : null}
            <TextInput
              ref={input}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              blurOnSubmit={false}
              placeholder={about ? `Say something about ${about.title}` : 'Message everyone, @ to mention someone or a plan'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text }]}
              accessibilityLabel="Message"
              maxLength={LIMITS.chat}
              autoFocus={!!about}
            />
            <Button label="Send" onPress={send} disabled={!draft.trim()} />
          </View>
          <View style={{ alignSelf: 'flex-end' }}>
            <CharCount value={draft} max={LIMITS.chat} />
          </View>
        </View>
      ) : null}
      <ErrorText message={error} />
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
}) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  return (
    <View
      style={[styles.message, grouped && { paddingTop: 2 }, mentionsMe && styles.mentioned]}
      // Web: Delete shows on hover so the list stays quiet.
      {...({ onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) } as object)}>
      <View style={{ width: 36 }}>
        {grouped ? null : (
          <Pressable onPress={() => router.push(`/people/${author.id}`)} accessibilityLabel={author.name}>
            <Avatar user={author} size={36} />
          </Pressable>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {grouped ? null : (
          <View style={styles.meta}>
            <ThemedText type="smallBold">{mine ? 'You' : author.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {clock(comment.createdAt)}
            </ThemedText>
          </View>
        )}
        {item ? (
          <Pressable onPress={() => onOpenItem(item)} style={[styles.itemRef, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {subtypeOf(item.category, item.subtype).icon} {item.title}
            </ThemedText>
          </Pressable>
        ) : null}
        <ThemedText selectable style={{ fontSize: 15, lineHeight: 21 }}>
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
      </View>
      {canDelete ? (
        <Pressable onPress={onDelete} hitSlop={8} style={{ opacity: hover ? 1 : 0.0001 }} accessibilityLabel="Delete message">
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Delete
          </ThemedText>
        </Pressable>
      ) : null}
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
  meta: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  itemRef: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2, marginVertical: 2, maxWidth: '100%' },
  composer: { borderWidth: 1, borderRadius: 20, padding: Spacing.two, gap: Spacing.two, position: 'sticky' as 'relative', bottom: Spacing.two },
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
  input: { flex: 1, fontSize: 15, paddingVertical: Spacing.two, outlineStyle: 'none' } as object,
});

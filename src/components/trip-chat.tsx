import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { deleteComment, loadComments, markCommentsRead, postComment } from '@/lib/api';
import { subtypeOf } from '@/lib/item-types';
import { formatTime } from '@/lib/prefs';
import { selectComments, selectCurrentUser, useStore, type State } from '@/lib/store';
import type { ItineraryItem, Trip, TripComment, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';
import { Button, ErrorText } from './ui';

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
  aboutId,
  onClearAbout,
  onOpenItem,
}: {
  trip: Trip;
  items: ItineraryItem[];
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
  const { loading } = useLoad(async () => setReady(await loadComments(trip.id)), trip.id);
  // Reading the tab counts as reading the messages, including ones that arrive while it's open.
  useEffect(() => {
    void markCommentsRead(trip.id).catch(() => undefined);
  }, [trip.id, comments.length]);

  const about = aboutId ? items.find((i) => i.id === aboutId) : undefined;
  const person = (id: string): Pick<User, 'id' | 'name' | 'avatarUrl'> => users.find((u) => u.id === id) ?? { id, name: 'Someone' };

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    setError(null);
    try {
      await postComment(trip.id, text, about?.id);
      setDraft('');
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
          <View style={styles.composeRow}>
            {me ? <Avatar user={me} size={32} /> : null}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              placeholder={about ? `Say something about ${about.title}` : 'Message everyone on the trip'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text }]}
              accessibilityLabel="Message"
              maxLength={2000}
              autoFocus={!!about}
            />
            <Button label="Send" onPress={send} disabled={!draft.trim()} />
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
  canDelete,
  onDelete,
  onOpenItem,
}: {
  comment: TripComment;
  author: Pick<User, 'id' | 'name' | 'avatarUrl'>;
  grouped: boolean;
  item?: ItineraryItem;
  mine: boolean;
  canDelete: boolean;
  onDelete: () => void;
  onOpenItem: (item: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  return (
    <View
      style={[styles.message, grouped && { paddingTop: 2 }]}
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
          {comment.body}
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

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: Spacing.one, padding: Spacing.five, borderRadius: 16 },
  dayLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginVertical: Spacing.three },
  rule: { flex: 1, height: 1 },
  message: { flexDirection: 'row', gap: Spacing.three, paddingTop: Spacing.three },
  meta: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  itemRef: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2, marginVertical: 2, maxWidth: '100%' },
  composer: { borderWidth: 1, borderRadius: 20, padding: Spacing.two, gap: Spacing.two, position: 'sticky' as 'relative', bottom: Spacing.two },
  aboutChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 4, maxWidth: '100%' },
  composeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  input: { flex: 1, fontSize: 15, paddingVertical: Spacing.two, outlineStyle: 'none' } as object,
});

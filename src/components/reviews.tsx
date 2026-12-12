import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';
import { LIMITS } from '@/lib/limits';

/**
 * Votes on places and lounges, shared by both pages: each person gives one thumbs up or down, with an
 * optional comment. A place's rating is the share of thumbs up. Everything here is our own data, stored
 * in our database, so showing it costs nothing per view (Google's reviews were a paid call every time).
 */

export type Vote = { userId: string; vote?: 1 | -1; note?: string; createdAt: string };

/** Fewer votes than this and the share isn't shown yet: 1 of 1 isn't "100%". */
export const MIN_VOTES = 5;

/** Ups, downs and the share of ups (null below MIN_VOTES). */
export function tally(votes: Vote[]): { up: number; down: number; total: number; percent: number | null } {
  const up = votes.filter((v) => v.vote === 1).length;
  const down = votes.filter((v) => v.vote === -1).length;
  const total = up + down;
  return { up, down, total, percent: total >= MIN_VOTES ? Math.round((up / total) * 100) : null };
}

/** "92% 👍 · 38 votes", "New · 3 votes", or null with no votes. */
export function voteLine(votes: Vote[]): string | null {
  const t = tally(votes);
  if (!t.total) return null;
  const count = `${t.total} ${t.total === 1 ? 'vote' : 'votes'}`;
  return t.percent === null ? `New · ${count}` : `${t.percent}% 👍 · ${count}`;
}

/** The big summary at the top of the comments: the share of thumbs up, or an invitation to vote. */
export function VoteSummary({ votes, what = 'place' }: { votes: Vote[]; what?: string }) {
  const theme = useTheme();
  const t = tally(votes);
  if (!t.total) {
    return (
      <ThemedText themeColor="textSecondary">No votes yet. Been here? Be the first to say if you&apos;d recommend this {what}.</ThemedText>
    );
  }
  return (
    <View style={styles.summary}>
      <ThemedText style={styles.big}>{t.percent === null ? 'New' : `${t.percent}%`}</ThemedText>
      <View style={{ gap: 4, flex: 1 }}>
        <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
          <View style={[styles.barUp, { width: `${Math.round((t.up / t.total) * 100)}%` }]} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {t.percent === null
            ? `${t.up} 👍 · ${t.down} 👎 so far. A percentage shows from ${MIN_VOTES} votes.`
            : `of ${t.total} travellers recommend it · ${t.up} 👍 · ${t.down} 👎`}
        </ThemedText>
      </View>
    </View>
  );
}

/** Your vote: 👍 or 👎 and an optional comment. Shows your saved vote with Change and Remove. */
export function VoteBox({
  mine,
  what = 'place',
  onSave,
  onRemove,
}: {
  mine?: Vote;
  what?: string;
  onSave: (vote: 1 | -1, note: string) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [vote, setVote] = useState<1 | -1 | undefined>(mine?.vote);
  const [note, setNote] = useState(mine?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await job();
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (mine && !editing) {
    return (
      <View style={styles.row}>
        <ThemedText type="small" themeColor="textSecondary">
          {mine.vote === 1 ? 'You recommend it 👍' : mine.vote === -1 ? "You don't recommend it 👎" : 'Your comment is below.'}
        </ThemedText>
        <Pressable
          onPress={() => {
            setVote(mine.vote);
            setNote(mine.note ?? '');
            setEditing(true);
          }}
          hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent }}>
            Change
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => run(onRemove)} hitSlop={8} disabled={busy}>
          <ThemedText type="small" themeColor="textSecondary">
            Remove
          </ThemedText>
        </Pressable>
        <ErrorText message={error} />
      </View>
    );
  }

  const thumb = (v: 1 | -1) => (
    <Pressable
      onPress={() => setVote(v)}
      accessibilityRole="radio"
      accessibilityState={{ selected: vote === v }}
      accessibilityLabel={v === 1 ? 'Thumbs up' : 'Thumbs down'}
      style={[styles.thumb, { borderColor: vote === v ? Accent : theme.backgroundSelected, backgroundColor: vote === v ? `${Accent}1A` : theme.background }]}>
      <ThemedText style={{ fontSize: 22 }}>{v === 1 ? '👍' : '👎'}</ThemedText>
      <ThemedText type="smallBold">{v === 1 ? 'Recommend' : "Don't recommend"}</ThemedText>
    </Pressable>
  );

  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Been here? Would you recommend this {what}?</ThemedText>
      <View style={styles.row}>
        {thumb(1)}
        {thumb(-1)}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={LIMITS.tip}
        multiline
        placeholder="Add a comment (optional): what was good, what to know before you go"
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={styles.row}>
        <Pressable
          onPress={() => (vote ? run(() => onSave(vote, note)) : setError('Choose 👍 or 👎 first.'))}
          disabled={busy}
          style={({ pressed }) => [styles.button, (busy || !vote) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            {busy ? 'Saving…' : mine ? 'Save' : 'Post'}
          </ThemedText>
        </Pressable>
        {mine ? (
          <Pressable onPress={() => setEditing(false)} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Cancel
            </ThemedText>
          </Pressable>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {note.length > LIMITS.tip - 200 ? `${LIMITS.tip - note.length} left` : ''}
        </ThemedText>
      </View>
      <ErrorText message={error} />
    </View>
  );
}

/** One comment: who, their 👍 or 👎, when, and what they said. */
export function CommentRow({ item }: { item: Vote }) {
  const author = useStore(selectUser(item.userId), item.userId);
  const [more, setMore] = useState(false);
  const name = author?.name ?? 'A traveller';
  const long = (item.note?.length ?? 0) > 360;
  return (
    <View style={styles.comment}>
      <Link href={`/people/${item.userId}`} asChild>
        <Pressable>
          <Avatar user={{ id: item.userId, name, avatarUrl: author?.avatarUrl }} size={36} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.row}>
          <ThemedText type="smallBold">{name}</ThemedText>
          {item.vote ? <ThemedText type="small">{item.vote === 1 ? '👍 Recommends' : "👎 Doesn't recommend"}</ThemedText> : null}
          <ThemedText type="small" themeColor="textSecondary">
            {formatDay(item.createdAt.slice(0, 10))}
          </ThemedText>
        </View>
        {item.note ? (
          <ThemedText type="small" numberOfLines={more ? undefined : 6}>
            {item.note}
          </ThemedText>
        ) : null}
        {long && !more ? (
          <Pressable onPress={() => setMore(true)} hitSlop={6}>
            <ThemedText type="small" themeColor="textSecondary">
              Read more
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Votes with a comment first (newest first), then nothing else: a bare vote only counts in the summary. */
export const commentsOf = (votes: Vote[]) => votes.filter((v) => v.note?.trim()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  big: { fontSize: 40, lineHeight: 44, fontWeight: '700' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barUp: { height: 8, borderRadius: 4, backgroundColor: Accent },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  thumb: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1.5, borderRadius: 999, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  input: { borderWidth: 1, borderRadius: 12, padding: Spacing.two + 2, minHeight: 72, fontSize: 15, textAlignVertical: 'top' },
  button: { backgroundColor: Accent, borderRadius: 999, paddingVertical: Spacing.two, paddingHorizontal: Spacing.four },
  comment: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', paddingVertical: Spacing.one },
});

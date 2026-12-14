import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { CharCount, ErrorText } from './ui';
import { LIMITS } from '@/lib/limits';
import { askToJoin } from '@/lib/join-prompt';
import { useHeldVoters } from '@/lib/vote-trust';

/**
 * Votes on places and lounges, shared by both pages, Reddit style: each person gives one up or down vote
 * (tap again to take it back) and can leave one comment. The score is ups minus downs, with the share of
 * ups beside it. Everything here is our own data, so showing it costs nothing per view.
 */

export type Vote = { userId: string; vote?: 1 | -1; note?: string; createdAt: string };
/** Saves your row: a vote (or null for none) and a comment (or '' for none). */
export type SaveVote = (vote: 1 | -1 | null, note: string) => Promise<void>;

const DOWN = '#6C63D9';

/**
 * Ups, downs, the score (ups minus downs) and the share of ups (null with no votes). Votes from accounts
 * in `held` (new or held-back accounts, account-trust.sql) are left out, as the server's scores do.
 */
export function tally(votes: Vote[], held?: Set<string>): { up: number; down: number; total: number; score: number; percent: number | null } {
  const counted = held?.size ? votes.filter((v) => !held.has(v.userId)) : votes;
  const up = counted.filter((v) => v.vote === 1).length;
  const down = counted.filter((v) => v.vote === -1).length;
  const total = up + down;
  return { up, down, total, score: up - down, percent: total ? Math.round((up / total) * 100) : null };
}

/** "92% upvoted · 38 votes", or null with no votes. */
export function voteLine(votes: Vote[], held?: Set<string>): string | null {
  const t = tally(votes, held);
  if (!t.total) return null;
  return `${t.percent}% upvoted · ${t.total} ${t.total === 1 ? 'vote' : 'votes'}`;
}

/**
 * ▲ 38 ▼ with "92% upvoted" beside it. Tapping an arrow votes; tapping your own arrow again takes the vote
 * back (your comment stays). Signed-out visitors go to sign in. `onPhoto` styles it to sit on a photo.
 */
export function VoteArrows({
  votes,
  mine,
  signedIn,
  onSave,
  onRemove,
  onPhoto,
}: {
  votes: Vote[];
  mine?: Vote;
  signedIn: boolean;
  onSave: SaveVote;
  onRemove: () => Promise<void>;
  onPhoto?: boolean;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const held = useHeldVoters();
  const t = tally(votes, held);
  // Your own vote is kept, but a new account's vote waits to count (account-trust.sql).
  const waiting = !!mine?.vote && held.has(mine.userId);
  const ink = onPhoto ? '#ffffff' : theme.text;
  const press = async (v: 1 | -1) => {
    if (!signedIn) return askToJoin({ reason: 'vote' });
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const next = mine?.vote === v ? null : v;
      if (next === null && !mine?.note) await onRemove();
      else await onSave(next, mine?.note ?? '');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const arrow = (v: 1 | -1) => {
    const on = mine?.vote === v;
    const color = on ? (v === 1 ? Accent : DOWN) : ink;
    return (
      <Pressable
        onPress={() => void press(v)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={v === 1 ? (on ? 'Remove upvote' : 'Upvote') : on ? 'Remove downvote' : 'Downvote'}
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
          styles.arrow,
          (hovered || pressed) && { backgroundColor: onPhoto ? 'rgba(255,255,255,0.18)' : theme.backgroundElement },
        ]}>
        <LineIcon name={v === 1 ? 'up' : 'down'} color={color} fill={on ? color : undefined} size={20} />
      </Pressable>
    );
  };
  const scoreColor = mine?.vote === 1 ? Accent : mine?.vote === -1 ? DOWN : ink;
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.arrowsRow}>
        <View
          style={[
            styles.pill,
            onPhoto ? { backgroundColor: 'rgba(0,0,0,0.38)' } : { borderWidth: 1, borderColor: theme.backgroundSelected },
            busy && { opacity: 0.7 },
          ]}>
          {arrow(1)}
          <ThemedText style={[styles.score, { color: scoreColor }]} accessibilityLabel={`Score ${t.score}`}>
            {t.score}
          </ThemedText>
          {arrow(-1)}
        </View>
        <ThemedText type="small" style={{ color: onPhoto ? '#ffffff' : theme.textSecondary, fontWeight: '600' }}>
          {t.total ? `${t.percent}% upvoted · ${t.total} ${t.total === 1 ? 'vote' : 'votes'}` : 'No votes yet'}
        </ThemedText>
      </View>
      {waiting ? (
        <ThemedText type="small" style={{ color: onPhoto ? '#ffffff' : theme.textSecondary, maxWidth: 360 }}>
          Your vote is saved. It starts counting once your account is a week old and you&apos;ve planned a trip or saved a few things.
        </ThemedText>
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}

/** Your comment: write one, or edit or delete the one you left. Keeps your vote as it is. */
export function CommentBox({ mine, what = 'place', onSave, onRemove }: { mine?: Vote; what?: string; onSave: SaveVote; onRemove: () => Promise<void> }) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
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
  const vote = mine?.vote ?? null;
  const remove = () => run(() => (vote ? onSave(vote, '') : onRemove()));

  if (mine?.note && !editing) {
    return (
      <View style={styles.row}>
        <Pressable
          onPress={() => {
            setNote(mine.note ?? '');
            setEditing(true);
          }}
          hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            Edit your comment
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => void remove()} hitSlop={8} disabled={busy}>
          <ThemedText type="small" themeColor="textSecondary">
            Delete
          </ThemedText>
        </Pressable>
        <ErrorText message={error} />
      </View>
    );
  }

  const text = note.trim();
  return (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={LIMITS.tip}
        multiline
        placeholder={`Been to this ${what}? Share what was good and what to know before you go`}
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={{ alignItems: 'flex-end', marginTop: -Spacing.one }}>
        <CharCount value={note} max={LIMITS.tip} />
      </View>
      <View style={styles.row}>
        <Pressable
          onPress={() => (text ? void run(() => onSave(vote, text)) : undefined)}
          disabled={busy || !text}
          style={({ pressed }) => [styles.button, (busy || !text) && { opacity: 0.45 }, pressed && { opacity: 0.85 }]}>
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            {busy ? 'Saving…' : mine?.note ? 'Save' : 'Comment'}
          </ThemedText>
        </Pressable>
        {editing ? (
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

/** One comment: who, whether they upvoted, when, and what they said. */
export function CommentRow({ item }: { item: Vote }) {
  const theme = useTheme();
  const author = useStore(selectUser(item.userId), item.userId);
  const [more, setMore] = useState(false);
  const name = author?.name ?? 'A traveller';
  const long = (item.note?.length ?? 0) > 360;
  return (
    <View style={styles.comment}>
      <Link href={`/people/${item.userId}`} asChild>
        <Pressable>
          <Avatar user={{ id: item.userId, name, avatarUrl: author?.avatarUrl }} size={32} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={[styles.row, { gap: Spacing.two }]}>
          <ThemedText type="smallBold">{name}</ThemedText>
          {item.vote ? (
            <View style={styles.tag}>
              <LineIcon name={item.vote === 1 ? 'up' : 'down'} color={item.vote === 1 ? Accent : DOWN} fill={item.vote === 1 ? Accent : DOWN} size={12} />
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {item.vote === 1 ? 'Upvoted' : 'Downvoted'}
              </ThemedText>
            </View>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {formatDay(item.createdAt.slice(0, 10))}
          </ThemedText>
        </View>
        {item.note ? (
          <ThemedText type="small" numberOfLines={more ? undefined : 6} style={{ lineHeight: 21 }}>
            {item.note}
          </ThemedText>
        ) : null}
        {long && !more ? (
          <Pressable onPress={() => setMore(true)} hitSlop={6}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Read more
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Votes with a comment, newest first: a bare vote only counts in the score. */
export const commentsOf = (votes: Vote[]) => votes.filter((v) => v.note?.trim()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** The comments section's contents: your box (or a sign-in link), then everyone's comments. */
/** Comments show a few at a time; "Show more" adds the next few. */
const COMMENTS_PAGE = 3;

export function Comments({
  votes,
  mine,
  signedIn,
  what,
  onSave,
  onRemove,
}: {
  votes: Vote[];
  mine?: Vote;
  signedIn: boolean;
  what?: string;
  onSave?: SaveVote;
  onRemove: () => Promise<void>;
}) {
  const theme = useTheme();
  const list = commentsOf(votes);
  const [shown, setShown] = useState(COMMENTS_PAGE);
  const more = Math.min(COMMENTS_PAGE, list.length - shown);
  return (
    <View style={{ gap: Spacing.four }}>
      {signedIn && onSave ? (
        <CommentBox key={mine?.note ?? ''} mine={mine} what={what} onSave={onSave} onRemove={onRemove} />
      ) : !signedIn ? (
        <Link href="/sign-in">
          <ThemedText type="small" style={{ color: Accent }}>
            Sign in to vote and comment →
          </ThemedText>
        </Link>
      ) : null}
      {list.length ? (
        <View style={{ gap: Spacing.four }}>
          {list.slice(0, shown).map((c, i) => (
            <View key={c.userId} style={i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected, paddingTop: Spacing.four } : undefined}>
              <CommentRow item={c} />
            </View>
          ))}
          {more > 0 ? (
            <Pressable onPress={() => setShown((n) => n + COMMENTS_PAGE)} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Show more comments ({list.length - shown} more)
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          No comments yet.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  arrowsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two + 2 },
  pill: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingHorizontal: 2, paddingVertical: 2 },
  arrow: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  score: { minWidth: 22, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  input: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 88, fontSize: 15, textAlignVertical: 'top' },
  button: { alignSelf: 'flex-start', backgroundColor: Accent, borderRadius: Radius.button, paddingVertical: Spacing.two, paddingHorizontal: Spacing.four },
  comment: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
});

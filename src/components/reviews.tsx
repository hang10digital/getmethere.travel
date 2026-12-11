import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { Stars } from './stars';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText, Row } from './ui';

/** Any traveller rating: lounges and places share the same shape. */
export type Rating = { userId: string; rating: number; note?: string; createdAt: string };

/** Your rating: tap stars, add a short note, save. Shows your saved rating with Edit and Remove. */
export function RateBox({
  mine,
  onSave,
  onRemove,
  placeholder = 'What should people know? (optional)',
}: {
  mine?: Rating;
  onSave: (rating: number, note: string) => Promise<void>;
  onRemove: () => Promise<void>;
  placeholder?: string;
}) {
  const theme = useTheme();
  const [editing, setEditing] = useState(!mine);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [note, setNote] = useState(mine?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (mine && !editing) {
    return (
      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary">
          You rated it {mine.rating} of 5.
        </ThemedText>
        <Row style={{ alignItems: 'center' }}>
          <Pressable
            onPress={() => {
              setRating(mine.rating);
              setNote(mine.note ?? '');
              setEditing(true);
            }}
            hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Edit
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => onRemove().catch((e: Error) => setError(e.message))} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Remove
            </ThemedText>
          </Pressable>
        </Row>
        <ErrorText message={error} />
      </View>
    );
  }

  const save = async () => {
    if (!rating) return setError('Tap the stars to rate it first.');
    setBusy(true);
    setError(null);
    try {
      await onSave(rating, note);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold">{mine ? 'Update your rating' : 'Been here? Rate it'}</ThemedText>
      <Stars value={rating} onChange={setRating} size={30} />
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={280}
        multiline
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        style={[styles.note, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save rating'} onPress={save} disabled={busy} />
        {mine ? (
          <Pressable onPress={() => setEditing(false)} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Cancel
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      <ErrorText message={error} />
    </Card>
  );
}

export function ReviewRow({ review }: { review: Rating }) {
  const author = useStore(selectUser(review.userId), review.userId);
  const name = author?.name ?? 'A traveller';
  return (
    <View style={styles.review}>
      <Link href={`/people/${review.userId}`} asChild>
        <Pressable>
          <Avatar user={{ id: review.userId, name, avatarUrl: author?.avatarUrl }} size={36} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.reviewHead}>
          <ThemedText type="smallBold">{name}</ThemedText>
          <Stars value={review.rating} size={14} />
          <ThemedText type="small" themeColor="textSecondary">
            {formatDay(review.createdAt.slice(0, 10))}
          </ThemedText>
        </View>
        {review.note ? <ThemedText type="small">{review.note}</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  note: { borderWidth: 1, borderRadius: 10, padding: Spacing.two + 2, minHeight: 70, fontSize: 15, textAlignVertical: 'top' },
  review: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', paddingVertical: Spacing.one },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
});

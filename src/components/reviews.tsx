import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { placeReviews, type GoogleDetails, type GoogleReview } from '@/lib/google-places';
import { selectUser, useStore } from '@/lib/store';

import { Stars } from './stars';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';

/**
 * Reviews and tips, shared by place and lounge pages. Ratings are Google's (shown live, never stored);
 * travellers here leave short tips instead of stars.
 */

/**
 * Google's rating, and on tap the reviews it picks (up to five), shown live as Google's terms ask: each
 * with its author's name linking to their Google profile, and a link to read the rest on Google Maps.
 * Reviews are Google's priciest tier, so they load only when someone asks for them.
 */
export function GoogleReviews({ g, mapsLink, title = 'Reviews' }: { g: GoogleDetails; mapsLink: string; title?: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [reviews, setReviews] = useState<GoogleReview[]>([]);
  const load = () => {
    setState('loading');
    void placeReviews(g.id).then((list) => {
      setReviews(list);
      setState('done');
    });
  };
  const list = reviews.filter((r) => r.text);
  const shown = open ? list : list.slice(0, 3);
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      <View style={styles.googleHead}>
        <ThemedText style={styles.bigRating}>{g.rating!.toFixed(1)}</ThemedText>
        <View style={{ gap: 2 }}>
          <Stars value={Math.floor(g.rating! + 0.25)} size={16} />
          <ThemedText type="small" themeColor="textSecondary">
            {g.ratingCount ? `${g.ratingCount.toLocaleString()} reviews on Google` : 'On Google'}
          </ThemedText>
        </View>
      </View>
      {shown.length ? (
        <View style={styles.reviewGrid}>
          {shown.map((r, i) => (
            <GoogleReviewCard key={`${r.author}-${i}`} review={r} border={theme.backgroundSelected} />
          ))}
        </View>
      ) : null}
      <View style={styles.reviewLinks}>
        {state !== 'done' ? (
          <Pressable onPress={load} disabled={state === 'loading'} hitSlop={6} accessibilityRole="button">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {state === 'loading' ? 'Loading reviews…' : 'Show Google reviews'}
            </ThemedText>
          </Pressable>
        ) : null}
        {state === 'done' && !list.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            No written reviews to show here.
          </ThemedText>
        ) : null}
        {list.length > 3 && !open ? (
          <Pressable onPress={() => setOpen(true)} hitSlop={6}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Show {list.length - 3} more
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable onPress={() => Linking.openURL(mapsLink)} hitSlop={6}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Read all reviews on Google ↗
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function GoogleReviewCard({ review, border }: { review: GoogleReview; border: string }) {
  const [more, setMore] = useState(false);
  const long = review.text.length > 280;
  const author = (
    <ThemedText type="smallBold" style={review.authorLink ? { color: Accent } : undefined}>
      {review.author}
    </ThemedText>
  );
  return (
    <View style={[styles.reviewCard, { borderColor: border }]}>
      <View style={styles.reviewTop}>
        {review.authorPhoto ? <Image source={{ uri: review.authorPhoto }} style={styles.reviewPhoto} /> : null}
        <View style={{ flex: 1, gap: 1 }}>
          {review.authorLink ? (
            <Pressable onPress={() => Linking.openURL(review.authorLink!)} accessibilityRole="link">
              {author}
            </Pressable>
          ) : (
            author
          )}
          <View style={styles.reviewMeta}>
            <Stars value={review.rating} size={12} />
            {review.when ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {review.when}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </View>
      <ThemedText type="small" numberOfLines={more ? undefined : 6}>
        {review.text}
      </ThemedText>
      {long && !more ? (
        <Pressable onPress={() => setMore(true)} hitSlop={6}>
          <ThemedText type="small" themeColor="textSecondary">
            Read more
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Your tip on a place or lounge: write one short note, or see yours with Edit and Remove. */
export function TipBox({
  mine,
  placeholder,
  onSave,
  onRemove,
}: {
  mine?: string;
  placeholder: string;
  onSave: (text: string) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(mine ?? '');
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
      <View style={styles.tipBar}>
        <ThemedText type="small" themeColor="textSecondary">
          Your tip is below.
        </ThemedText>
        <Pressable onPress={() => setEditing(true)} hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent }}>
            Edit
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
  return (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        value={text}
        onChangeText={setText}
        maxLength={280}
        multiline
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.tipInput,
          {
            color: theme.text,
            borderColor: theme.backgroundSelected,
            backgroundColor: theme.background,
          },
        ]}
      />
      <View style={styles.tipBar}>
        <Pressable
          onPress={() => run(() => onSave(text))}
          disabled={busy || !text.trim()}
          style={({ pressed }) => [styles.tipButton, (busy || !text.trim()) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            {busy ? 'Saving…' : mine ? 'Save tip' : 'Add tip'}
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
          {text.length > 200 ? `${280 - text.length} left` : ''}
        </ThemedText>
      </View>
      <ErrorText message={error} />
    </View>
  );
}

export function TipRow({ tip }: { tip: { text: string; userId: string } }) {
  const theme = useTheme();
  const user = useStore(selectUser(tip.userId), tip.userId);
  return (
    <View style={[styles.tip, { borderLeftColor: theme.backgroundSelected }]}>
      <ThemedText>“{tip.text}”</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {user ? user.name.split(' ')[0] : 'A traveller'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  googleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginTop: -Spacing.one,
  },
  bigRating: { fontSize: 40, lineHeight: 44, fontWeight: '700' },
  reviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  reviewCard: {
    flexGrow: 1,
    flexBasis: 300,
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  reviewTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reviewPhoto: { width: 32, height: 32, borderRadius: 16 },
  reviewMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reviewLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  tipInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.two + 2,
    minHeight: 64,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  tipBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  tipButton: {
    backgroundColor: Accent,
    borderRadius: 999,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  tip: { borderLeftWidth: 3, paddingLeft: Spacing.three, gap: 2 },
});

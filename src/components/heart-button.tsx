import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { requestThingStats, toggleHeart } from '@/lib/api';
import type { Heartable } from '@/lib/hearts';
import { selectCurrentUser, selectHearted, selectThingStats, useStore } from '@/lib/store';

import { ThemedText } from './themed-text';

/** Loads (once) and returns a place's or lounge's hearts, trips and ratings totals. */
export function useThingStats(kind: Heartable['kind'], key: string) {
  useEffect(() => requestThingStats(kind, key), [kind, key]);
  return useStore(selectThingStats(kind, key), `${kind}:${key}`);
}

/**
 * The quiet heart, like the one on trips: tap to keep a place, hotel or lounge on your Saved page.
 * - `photo`: a small white heart in a soft dark circle, for the corner of a photo card.
 * - `text`: "♡ 12" in a line of text, for a page's header.
 * Sits happily inside a card link: tapping the heart doesn't open the card.
 */
export function HeartButton({ thing, look = 'photo', showCount = look === 'text', light }: { thing: Heartable; look?: 'photo' | 'text'; showCount?: boolean; light?: boolean }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const hearted = useStore(selectHearted(thing.kind, thing.key), `${thing.kind}:${thing.key}`);
  const stats = useThingStats(thing.kind, thing.key);
  const [error, setError] = useState<string | null>(null);

  const press = (e: GestureResponderEvent) => {
    // Inside a card link on the web: don't follow the link.
    e.preventDefault?.();
    e.stopPropagation?.();
    if (!user) return router.push('/sign-in');
    setError(null);
    toggleHeart(thing).catch((err: Error) => setError(err.message));
  };

  const label = hearted ? `Remove ${thing.name} from Saved` : `Heart ${thing.name} to keep it on your Saved page`;
  const count = showCount && stats?.hearts ? ` ${stats.hearts}` : '';

  if (look === 'text') {
    const color = hearted ? Accent : light ? '#ffffff' : theme.text;
    return (
      <View style={{ gap: 2 }}>
        <Pressable
          onPress={press}
          hitSlop={8}
          style={({ pressed }) => [styles.text, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityState={{ selected: hearted }}
          accessibilityLabel={label}>
          <ThemedText type="small" style={{ color, fontWeight: '600', fontSize: 16 }}>
            {hearted ? '♥' : '♡'}
            {count}
          </ThemedText>
        </Pressable>
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    );
  }

  return (
    <Pressable
      onPress={press}
      hitSlop={6}
      style={({ pressed }) => [styles.photo, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityState={{ selected: hearted }}
      accessibilityLabel={error ?? label}>
      <ThemedText style={[styles.photoHeart, { color: hearted ? '#FF5A6E' : '#ffffff' }]}>{hearted ? '♥' : '♡'}</ThemedText>
      {count ? <ThemedText style={styles.photoCount}>{count.trim()}</ThemedText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { borderRadius: 8, paddingHorizontal: Spacing.one, paddingVertical: 2, alignSelf: 'flex-start' },
  photo: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  photoHeart: { fontSize: 18, lineHeight: 22, fontWeight: '700' },
  photoCount: { color: '#ffffff', fontSize: 13, lineHeight: 18, fontWeight: '700' },
});

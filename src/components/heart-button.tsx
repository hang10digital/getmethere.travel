import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { requestThingStats, toggleHeart } from '@/lib/api';
import type { Heartable } from '@/lib/hearts';
import { selectCurrentUser, selectHearted, selectThingStats, useStore } from '@/lib/store';
import { askToJoin } from '@/lib/join-prompt';

import { HoverHint } from './hover-hint';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { offerTripSave } from './trip-save';

/** Loads (once) and returns a place's or lounge's hearts, trips and ratings totals. */
export function useThingStats(kind: Heartable['kind'], key: string) {
  useEffect(() => requestThingStats(kind, key), [kind, key]);
  return useStore(selectThingStats(kind, key), `${kind}:${key}`);
}

/**
 * Save: a quiet bookmark that keeps a place, hotel, lounge, city, neighbourhood, list or day in My travel
 * → Saved. (It was a heart; votes now say whether something is good, so this one only means "keep it".
 * The data is still the hearts table, so the code keeps the name.)
 * - `photo`: a small white bookmark in a soft dark circle, for the corner of a photo card.
 * - `text`: a bookmark and its count in a line of text, for a page's header.
 * - `stat`: a small bookmark and its count (0 too) in a card's icon row under the photo (CardStats `save`).
 * - `round`: a bookmark in a small outlined circle, beside the + on a plan of someone else's trip.
 * Sits happily inside a card link: tapping it doesn't open the card.
 */
export function HeartButton({
  thing,
  look = 'photo',
  showCount = look === 'text',
  light,
  withLabel,
}: {
  thing: Heartable;
  look?: 'photo' | 'text' | 'stat' | 'round';
  showCount?: boolean;
  light?: boolean;
  /** Text look: "Save" / "Saved" beside the bookmark. */
  withLabel?: boolean;
}) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const hearted = useStore(selectHearted(thing.kind, thing.key), `${thing.kind}:${thing.key}`);
  const stats = useThingStats(thing.kind, thing.key);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState(false);

  const press = (e: GestureResponderEvent) => {
    // Inside a card link on the web: don't follow the link.
    e.preventDefault?.();
    e.stopPropagation?.();
    if (!user) return askToJoin({ reason: 'save', name: thing.name, persist: { kind: 'save', thing } });
    setError(null);
    const saving = !hearted;
    toggleHeart(thing).then(
      // Saved for later: offer to put it in a trip too (places as ideas; guides, areas, cities, days kept with it).
      () => saving && offerTripSave(thing),
      (err: Error) => setError(err.message),
    );
  };

  const label = hearted ? `Remove ${thing.name} from Saved` : `Save ${thing.name} to My travel`;
  const count = showCount && stats?.hearts ? ` ${stats.hearts}` : '';

  if (look === 'stat') {
    const color = hearted ? Accent : theme.textSecondary;
    const n = stats?.hearts ?? 0;
    const hint = hearted ? `Saved to My travel · tap to remove · ${n} saved` : `Save to My travel · saved by ${n} ${n === 1 ? 'traveller' : 'travellers'}`;
    const button = (
      <Pressable
        onPress={press}
        hitSlop={8}
        style={({ pressed }) => [styles.stat, error && { zIndex: 20 }, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityState={{ selected: hearted }}
        accessibilityLabel={error ?? label}>
        <LineIcon name="bookmark" color={color} fill={hearted ? color : undefined} size={14} />
        <ThemedText type="small" style={[styles.statCount, { color }]}>
          {n}
        </ThemedText>
        {error ? (
          <View style={styles.statHint} pointerEvents="none">
            <ThemedText style={styles.photoErrorText}>{error}</ThemedText>
          </View>
        ) : null}
      </Pressable>
    );
    // The hover label sits on top of everything (HoverHint draws it on the page itself).
    return error ? button : <HoverHint label={hint}>{button}</HoverHint>;
  }

  if (look === 'round') {
    const button = (
      <Pressable
        onPress={press}
        hitSlop={8}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.round,
          { borderColor: hearted || hovered ? Accent : theme.backgroundSelected },
          pressed && { backgroundColor: theme.backgroundElement },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: hearted }}
        accessibilityLabel={error ?? label}>
        <LineIcon name="bookmark" color={hearted ? Accent : theme.textSecondary} fill={hearted ? Accent : undefined} size={14} />
      </Pressable>
    );
    return <HoverHint label={error ?? (hearted ? 'Saved · tap to remove' : 'Save to My travel')} below align="right">{button}</HoverHint>;
  }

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
          <LineIcon name="bookmark" color={color} fill={hearted ? color : undefined} size={18} />
          {count || withLabel ? (
            <ThemedText type="small" style={{ color, fontWeight: '600', fontSize: 15 }}>
              {[withLabel ? (hearted ? 'Saved' : 'Save') : '', count.trim()].filter(Boolean).join(' · ')}
            </ThemedText>
          ) : null}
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
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      hitSlop={6}
      style={({ pressed }) => [styles.photo, hover && { zIndex: 20 }, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityState={{ selected: hearted }}
      accessibilityLabel={error ?? label}>
      <LineIcon name="bookmark" color="#ffffff" fill={hearted ? '#ffffff' : undefined} size={17} />
      {count ? <ThemedText style={styles.photoCount}>{count.trim()}</ThemedText> : null}
      {error || hover ? (
        <View style={[styles.photoError, !error && { width: 'max-content' as never }]} pointerEvents="none">
          <ThemedText style={styles.photoErrorText}>{error ?? (hearted ? 'Saved · tap to remove' : 'Save to My travel')}</ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  text: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: Spacing.one, paddingVertical: 2, alignSelf: 'flex-start' },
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
  // Saving failed: say why under the button (it clears on the next tap).
  photoError: { position: 'absolute', top: 40, right: 0, width: 220, maxWidth: 220, backgroundColor: 'rgba(20,20,20,0.92)', borderRadius: 8, padding: 8 },
  photoErrorText: { color: '#ffffff', fontSize: 12, lineHeight: 16 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statCount: { fontSize: 13, fontWeight: '600' },
  statHint: { position: 'absolute', bottom: '100%', marginBottom: 6, left: 0, width: 220, maxWidth: 220, backgroundColor: 'rgba(20,20,20,0.92)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  photoCount: { color: '#ffffff', fontSize: 13, lineHeight: 18, fontWeight: '700' },
});

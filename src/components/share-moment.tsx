import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil } from '@/lib/dates';
import { canMakeShareImage } from '@/lib/share-image';
import { tripStage } from '@/lib/trip-stage';
import { tripRoute } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { LineIcon } from './line-icon';
import type { ShareMode, StoryKind } from './trip-share-sheet';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * A nudge to post about the trip at the moments people want to anyway: it's booked ("We're going!"), the
 * last two weeks (a countdown), or the plan is filled in (the route video). One at a time, for people on the
 * trip, and "Not now" hides that moment on this device. Past trips get the Recap tab's share instead.
 */

type Moment = { key: string; mode: ShareMode; story?: StoryKind; title: string; body: string; button: string };

function momentFor(trip: Trip, items: ItineraryItem[], today: string): Moment | null {
  const stage = tripStage(trip, items, today);
  if (stage === 'past' || !trip.startDate) return null;
  const left = daysUntil(trip.startDate);
  if (left === null) return null;
  const slept = tripRoute(items.filter((i) => i.day && !i.details.idea))
    .filter((s) => !s.home && s.nights > 0)
    .map((s) => s.name.split(',')[0].trim());
  const where = trip.destination?.split(',')[0] ?? (slept.length ? (slept.length > 2 ? `${slept[0]} and more` : slept.join(' and ')) : trip.title);
  if (left <= 14) {
    // Comes back at a week and the day before, even after "Not now".
    const bucket = left <= 1 ? 1 : left <= 7 ? 7 : 14;
    return {
      key: `countdown-${bucket}`,
      mode: 'story',
      story: 'countdown',
      title: left === 0 ? 'Today’s the day!' : `${left} ${left === 1 ? 'day' : 'days'} to go`,
      body: `Share a countdown to ${where} on your story.`,
      button: 'Make a countdown',
    };
  }
  if (stage === 'booked') {
    return { key: 'going', mode: 'story', story: 'going', title: 'It’s booked! 🎉', body: `Tell everyone you’re going to ${where}.`, button: 'Make a “We’re going” story' };
  }
  const days = new Set(items.filter((i) => i.day && !i.details.idea && (i.category === 'activity' || i.category === 'stay')).map((i) => i.day));
  if (days.size >= 3) {
    return { key: 'video', mode: 'video', title: 'Your route is taking shape', body: 'Turn it into a 10-second video for Reels or TikTok.', button: 'Make the video' };
  }
  return null;
}

const KEY = (tripId: string, key: string) => `getmethere-share-moment:${tripId}:${key}`;
function dismissed(tripId: string, key: string) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return false;
  try {
    return !!localStorage.getItem(KEY(tripId, key));
  } catch {
    return false;
  }
}

export function ShareMoment({ trip, items, today, onShare }: { trip: Trip; items: ItineraryItem[]; today: string; onShare: (mode: ShareMode, story?: StoryKind) => void }) {
  const theme = useTheme();
  const [hidden, setHidden] = useState(false);
  const m = canMakeShareImage() ? momentFor(trip, items, today) : null;
  if (!m || hidden || dismissed(trip.id, m.key)) return null;
  const close = () => {
    try {
      localStorage.setItem(KEY(trip.id, m.key), '1');
    } catch {
      // ignore
    }
    setHidden(true);
  };
  return (
    <View style={[styles.card, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}33` }]}>
      <View style={[styles.icon, { backgroundColor: `${Accent}22` }]}>
        <LineIcon name={m.mode === 'video' ? 'image' : 'share'} color={Accent} size={18} />
      </View>
      <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
        <ThemedText type="smallBold">{m.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {m.body}
        </ThemedText>
      </View>
      <View style={styles.actions}>
        <Button label={m.button} size="sm" onPress={() => onShare(m.mode, m.story)} />
        <Pressable onPress={close} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Not now
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});

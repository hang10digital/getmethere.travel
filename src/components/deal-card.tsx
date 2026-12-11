import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { addItem, createTrip, PlanLimitError } from '@/lib/api';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import type { Heartable } from '@/lib/hearts';

import { HeartButton } from './heart-button';
import { Photo } from './place-card';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';

/** A deal: a big destination photo with the price over it, a line of facts, and "Plan this trip". */
export function DealCard({
  id,
  photoOf,
  photoFallback,
  icon = '✈️',
  kicker,
  title,
  price,
  priceNote,
  off,
  badge,
  facts,
  extra,
  tripTitle,
  items,
  heart,
}: {
  id: string;
  /** What to find a photo of, e.g. "Lisbon" or "Park Hyatt Tokyo". */
  photoOf: string;
  /** A second place to try when the first has no photo, e.g. the hotel's city. */
  photoFallback?: string;
  icon?: string;
  kicker: string;
  title: string;
  price: string;
  priceNote: string;
  off: number;
  badge?: string;
  facts: string;
  extra?: React.ReactNode;
  tripTitle: string;
  items: NewItem[];
  /** What the heart keeps, e.g. the hotel. No heart when left out. */
  heart?: Heartable;
}) {
  const user = useStore(selectCurrentUser);
  const first = usePlacePhoto(photoOf);
  const second = usePlacePhoto(photoFallback ?? '');
  const photo = first ?? (photoFallback ? second : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plan = async () => {
    if (!user) return router.push('/sign-in');
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip({ title: tripTitle, visibility: 'private', coverEmoji: '✈️' });
      for (const item of items) await addItem(trip.id, item);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View>
        <Photo id={id} url={photo?.url} icon={icon} height={220} />
        {badge ? (
          <View style={styles.badge}>
            <ThemedText type="small" style={styles.badgeText}>
              {badge}
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.overlay}>
          <ThemedText style={styles.kicker}>{kicker}</ThemedText>
          <ThemedText style={styles.title} numberOfLines={2}>
            {title}
          </ThemedText>
          <View style={styles.priceRow}>
            <ThemedText style={styles.price}>{price}</ThemedText>
            <ThemedText style={styles.priceNote}>{priceNote}</ThemedText>
            {off > 0 ? <ThemedText style={styles.off}>{off}% below usual</ThemedText> : null}
          </View>
        </View>
        {heart ? <HeartButton thing={heart} /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
        {facts}
      </ThemedText>
      {extra}
      <View style={styles.actions}>
        <Pressable onPress={plan} disabled={busy} hitSlop={8} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: Accent, opacity: busy ? 0.5 : 1 }}>
            {busy ? 'Making your trip…' : 'Plan this trip →'}
          </ThemedText>
        </Pressable>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 180 }}>
          <SaveToTrip items={items} newTripTitle={tripTitle} label="+ Add to a trip I have" />
        </View>
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** "Sample deals" note: there's no live fare feed yet. */
export function SampleNote({ what }: { what: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Sample {what} for now, to show how this will work. Live prices are coming.
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.four },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  title: { color: '#ffffff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' },
  price: { color: '#ffffff', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  priceNote: { color: '#ffffff', fontSize: 13, opacity: 0.9 },
  off: { color: '#ffffff', fontSize: 12, fontWeight: '700', backgroundColor: Accent, borderRadius: 6, paddingHorizontal: 6, overflow: 'hidden' },
  badge: { position: 'absolute', top: Spacing.three, left: Spacing.three, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3 },
  badgeText: { color: '#111', fontSize: 12, fontWeight: '700' },
});

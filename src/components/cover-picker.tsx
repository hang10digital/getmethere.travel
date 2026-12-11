import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { updateTrip } from '@/lib/api';
import { useCoverIdeas } from '@/lib/cover-ideas';
import { photoKey } from '@/lib/place-photos';
import { tripRoute } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Button, Row } from './ui';

/** Where a trip mostly goes: its main destination, else the stop with the most nights, else the first stop. */
export function mainPlaceOf(trip: Pick<Trip, 'destination'>, items: ItineraryItem[]): string {
  if (trip.destination?.trim()) return trip.destination.trim();
  const stops = tripRoute(items).filter((s) => !s.home);
  const best = [...stops].sort((a, b) => b.nights - a.nights)[0];
  return best?.name ?? '';
}

/**
 * Trip settings → Cover photo: Shuffle picks another photo of where the trip goes, or tap one of the
 * suggestions. Upload and Remove stay for people who want their own.
 */
export function CoverPicker({
  trip,
  items,
  busy,
  onUpload,
  onError,
}: {
  trip: Trip;
  items: ItineraryItem[];
  busy: boolean;
  onUpload: () => void;
  onError: (message: string) => void;
}) {
  const place = useMemo(() => mainPlaceOf(trip, items), [trip, items]);
  const { ideas, looking } = useCoverIdeas(place);
  const current = trip.coverUrl ? photoKey(trip.coverUrl) : '';
  const set = (url: string) => updateTrip(trip.id, { coverUrl: url }).catch((e: Error) => onError(e.message));

  const shuffle = () => {
    const others = ideas.filter((p) => photoKey(p.url) !== current);
    if (!others.length) return;
    void set(others[Math.floor(Math.random() * others.length)].url);
  };

  return (
    <View style={{ gap: Spacing.three }}>
      {place ? (
        <ThemedText type="small" themeColor="textSecondary">
          {looking && !ideas.length
            ? `Finding photos of ${place}...`
            : ideas.length
              ? `Photos of ${place}. Shuffle for a new one, or pick one.`
              : `No photos of ${place} found yet. Upload your own instead.`}
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Add a stay or a flight (or set where you&apos;re going) and Shuffle finds photos of it.
        </ThemedText>
      )}
      {ideas.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
          {ideas.map((p) => {
            const on = photoKey(p.url) === current;
            return (
              <Pressable key={p.url} onPress={() => set(p.url)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={p.credit}>
                <View style={[styles.tile, { borderColor: on ? Accent : 'transparent' }]}>
                  <Image source={{ uri: p.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      <Row style={{ alignItems: 'center' }}>
        <Button label="🔀 Shuffle" onPress={shuffle} disabled={ideas.length < (current ? 2 : 1)} />
        <Button label={busy ? 'Uploading...' : 'Upload your own'} variant="secondary" onPress={onUpload} />
        {trip.coverUrl ? (
          <Pressable onPress={() => set('')} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Remove cover
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 120, height: 80, borderRadius: 10, overflow: 'hidden', borderWidth: 3 },
});

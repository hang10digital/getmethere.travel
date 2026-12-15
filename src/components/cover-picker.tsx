import { Image } from '@/components/image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { updateTrip } from '@/lib/api';
import { useCoverIdeas } from '@/lib/cover-ideas';
import { photoKey } from '@/lib/place-photos';
import { tripRoute } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ThemedText } from './themed-text';
import { LineIcon, type LineIconName } from './line-icon';
import { Row } from './ui';
import { useTheme } from '@/hooks/use-theme';
import { HScroll } from '@/components/hscroll';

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
  const theme = useTheme();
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
    <View style={{ gap: Spacing.two }}>
      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <ThemedText type="smallBold">Cover photo</ThemedText>
        <Row style={{ alignItems: 'center', gap: Spacing.one }}>
          <IconAction icon="shuffle" label="Shuffle cover photo" onPress={shuffle} disabled={ideas.length < (current ? 2 : 1)} color={theme.text} />
          <IconAction icon="upload" label={busy ? 'Uploading cover photo' : 'Upload your own cover photo'} onPress={onUpload} disabled={busy} color={theme.text} />
          {trip.coverUrl ? <IconAction icon="trash" label="Remove cover photo" onPress={() => set('')} color={theme.text} /> : null}
        </Row>
      </Row>
      {place ? (
        <ThemedText type="small" themeColor="textSecondary">
          {looking && !ideas.length
            ? `Finding photos of ${place}...`
            : ideas.length
              ? `Photos of ${place}. Shuffle, or pick one.`
              : `No photos of ${place} found yet. Upload your own instead.`}
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Add a stay or a flight (or set where you&apos;re going) and Shuffle finds photos of it.
        </ThemedText>
      )}
      {ideas.length ? (
        <HScroll contentContainerStyle={{ gap: Spacing.two }}>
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
        </HScroll>
      ) : null}
    </View>
  );
}

/** A small icon-only button (with an accessibility label and a hover tooltip on the web). */
function IconAction({ icon, label, onPress, disabled, color }: { icon: LineIconName; label: string; onPress: () => void; disabled?: boolean; color: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      // @ts-expect-error title is a web-only prop that react-native-web passes to the DOM
      title={label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconBtn, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <LineIcon name={icon} color={color} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  tile: { width: 120, height: 80, borderRadius: 10, overflow: 'hidden', borderWidth: 3 },
});

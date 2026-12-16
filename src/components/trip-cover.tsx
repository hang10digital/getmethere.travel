import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { coverGradient } from '@/constants/theme';
import type { Trip } from '@/lib/types';

import { PhotoScrim } from './photo-scrim';
import { ThemedText } from './themed-text';

/**
 * A trip's cover: its photo, or a colour gradient with its emoji when there is no photo yet.
 * A dark fade at the bottom keeps white text readable. Children are laid over the cover.
 */
export function TripCover({
  trip,
  height,
  children,
  style,
  hero = false,
}: {
  trip: Pick<Trip, 'id' | 'coverUrl' | 'coverEmoji'>;
  height: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** The trip page's own cover, with the title over it: the stronger shared shade (PhotoScrim). */
  hero?: boolean;
}) {
  return (
    <View style={[styles.cover, { height }, style]}>
      {/* The gradient sits underneath, so it still shows if the photo is slow or fails to load. */}
      <LinearGradient colors={coverGradient(trip.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fallback}>
        {!trip.coverUrl && (
          <ThemedText style={{ fontSize: height * 0.32, lineHeight: height * 0.4, opacity: 0.9 }}>{trip.coverEmoji}</ThemedText>
        )}
      </LinearGradient>
      {trip.coverUrl ? (
        <Image source={{ uri: trip.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      ) : null}
      {hero ? (
        <PhotoScrim />
      ) : (
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.65)']}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden', borderRadius: 20, backgroundColor: '#1d2a30' },
  fallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
});

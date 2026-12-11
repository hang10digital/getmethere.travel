import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Children } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { coverGradient, Spacing } from '@/constants/theme';
import { timeLabel, type City, type Place } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';

import { ThemedText } from './themed-text';

/** A photo, or a colour gradient with an icon when there's no photo yet, with a dark fade for text. */
export function Photo({ id, url, icon, height }: { id: string; url?: string; icon: string; height: number }) {
  return (
    <View style={[styles.photo, { height }]}>
      <LinearGradient colors={coverGradient(id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fallback}>
        {!url && <ThemedText style={{ fontSize: height * 0.28, lineHeight: height * 0.36 }}>{icon}</ThemedText>}
      </LinearGradient>
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.6)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    </View>
  );
}

export const placeHref = (p: Place) => `/places/${encodeURIComponent(p.cityKey)}/${p.key}` as const;
export const cityHref = (c: Pick<City, 'key'>) => `/places/${encodeURIComponent(c.key)}` as const;

/** A thing to do: photo with its name over it, and how many trips include it underneath. */
export function PlaceCard({ place, showCity }: { place: Place; showCity?: string }) {
  const n = place.trips.length;
  const meta = [showCity, `In ${n} ${n === 1 ? 'trip' : 'trips'}`, timeLabel(place.timeOfDay)].filter(Boolean).join(' · ');
  return (
    <Link href={placeHref(place)} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={place.key} url={place.photoUrl} icon={subtypeOf(place.category, place.subtype).icon} height={180} />
          <View style={styles.overlay}>
            <ThemedText style={styles.placeTitle} numberOfLines={2}>
              {place.title}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {meta}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A city: big photo with its name, and how much travellers have planned there. */
export function CityCard({ city, note }: { city: City; note?: string }) {
  const things = city.places.length + city.dayTrips.length;
  return (
    <Link href={cityHref(city)} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={city.key} url={city.photoUrl} icon="📍" height={220} />
          <View style={styles.overlay}>
            {city.country ? <ThemedText style={styles.kicker}>{city.country}</ThemedText> : null}
            <ThemedText style={styles.cityTitle}>{city.name}</ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {note ?? `${city.trips.length} ${city.trips.length === 1 ? 'trip' : 'trips'} · ${things} ${things === 1 ? 'thing' : 'things'} to do`}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** Responsive grid: one column on phones, `wide` columns on wider screens. */
export function CardGrid({ children, wide = 3 }: { children: React.ReactNode; wide?: number }) {
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? wide : width >= 560 ? 2 : 1;
  const w = columns === 1 ? '100%' : columns === 2 ? '48.9%' : '31.9%';
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={{ width: w }}>
          {child}
        </View>
      ))}
      {/* Keeps the last row left-aligned. */}
      {Array.from({ length: (columns - (Children.count(children) % columns)) % columns }, (_, i) => (
        <View key={`pad-${i}`} style={{ width: w }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { overflow: 'hidden', borderRadius: 18, backgroundColor: '#1d2a30' },
  fallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 30 },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  placeTitle: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  cityTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.four },
});

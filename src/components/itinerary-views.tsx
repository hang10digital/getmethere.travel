import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, coverGradient, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { subtypeOf } from '@/lib/item-types';
import { useItemPhoto } from '@/lib/place-photos';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

export type ItineraryView = 'day' | 'photos' | 'cards' | 'list';

const VIEWS: { value: ItineraryView; label: string }[] = [
  { value: 'day', label: '📅 Day by day' },
  { value: 'photos', label: '▦ Photos' },
  { value: 'cards', label: '☰ Cards' },
  { value: 'list', label: '≡ List' },
];

const VIEW_KEY = 'getmethere-itinerary-view';

/** The itinerary layout the person picked last time, remembered in this browser. Null until they pick one. */
export function useItineraryView(): [ItineraryView | null, (v: ItineraryView) => void] {
  const [view, setView] = useState<ItineraryView | null>(() => {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(VIEW_KEY);
      if (saved === 'day' || saved === 'photos' || saved === 'cards' || saved === 'list') return saved;
    }
    return null;
  });
  const set = (v: ItineraryView) => {
    setView(v);
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(VIEW_KEY, v);
  };
  return [view, set];
}

export function ViewSwitch({
  value,
  onChange,
  dayLabel,
}: {
  value: ItineraryView;
  onChange: (v: ItineraryView) => void;
  /** Label for the day-by-day view, or omit to hide it (e.g. for undated ideas). */
  dayLabel?: string;
}) {
  const theme = useTheme();
  const views = VIEWS.filter((v) => v.value !== 'day' || dayLabel).map((v) =>
    v.value === 'day' && dayLabel ? { ...v, label: `📅 ${dayLabel}` } : v,
  );
  return (
    <View style={[styles.switch, { backgroundColor: theme.backgroundElement }]} accessibilityRole="tablist">
      {views.map((v) => {
        const on = v.value === value;
        return (
          <Pressable
            key={v.value}
            onPress={() => onChange(v.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.switchItem, on && { backgroundColor: theme.background }]}>
            <ThemedText type="small" themeColor={on ? 'text' : 'textSecondary'} style={on ? { fontWeight: '600' } : undefined}>
              {v.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const placeOf = (item: ItineraryItem) =>
  item.category === 'travel'
    ? [item.details.from, item.details.to].filter(Boolean).join(' → ')
    : (item.details.location ?? '');

const timeOf = (item: ItineraryItem) => {
  if (item.category === 'travel') return [item.time, item.details.endTime].filter(Boolean).join(' – ');
  if (item.category === 'stay' && item.details.endDay) return `until ${formatDay(item.details.endDay)}`;
  return item.time ?? '';
};

/** One tight line per item: time, icon, title and place. */
export function CompactRow({ item, onPress }: { item: ItineraryItem; onPress: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  return (
    <Pressable onPress={onPress} style={[styles.compact, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
      <ThemedText type="small" themeColor="textSecondary" style={styles.compactTime}>
        {item.category === 'stay' ? 'Stay' : (item.time ?? '—')}
      </ThemedText>
      <ThemedText style={styles.compactIcon}>{sub.icon}</ThemedText>
      <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
        <ThemedText type="smallBold">{item.title}</ThemedText>
        {placeOf(item) ? <ThemedText type="small" themeColor="textSecondary">{`  ${placeOf(item)}`}</ThemedText> : null}
      </ThemedText>
    </Pressable>
  );
}

/** A stay or activity as a big photo with its name over it. Falls back to a colour wash with its icon. */
export function PhotoTile({ item, onPress, wide }: { item: ItineraryItem; onPress: () => void; wide: boolean }) {
  const photo = useItemPhoto(item);
  const sub = subtypeOf(item.category, item.subtype);
  const time = timeOf(item);
  return (
    <Pressable onPress={onPress} style={[styles.tile, { width: wide ? '48.9%' : '100%' }]} accessibilityRole="button" accessibilityLabel={item.title}>
      <LinearGradient colors={coverGradient(item.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
        {!photo && (
          <View style={styles.tileIconWrap}>
            <ThemedText style={styles.tileIcon}>{sub.icon}</ThemedText>
          </View>
        )}
      </LinearGradient>
      {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']}
        locations={[0.35, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.tileTop}>
        <View style={styles.tag}>
          <ThemedText type="small" style={styles.tagText}>
            {sub.icon} {sub.label}
          </ThemedText>
        </View>
        {!item.day ? (
          <View style={[styles.tag, { backgroundColor: AccentTint }]}>
            <ThemedText type="small" style={[styles.tagText, { color: Accent }]}>
              Idea
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={styles.tileText}>
        {time ? <ThemedText style={styles.tileTime}>{time}</ThemedText> : null}
        <ThemedText style={styles.tileTitle} numberOfLines={2}>
          {item.title}
        </ThemedText>
        {item.details.location ? (
          <ThemedText style={styles.tilePlace} numberOfLines={1}>
            📍 {item.details.location}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Travel between places as a slim connector, so the photos stay the focus. */
export function TransitStrip({ item, onPress }: { item: ItineraryItem; onPress: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const d = item.details;
  return (
    <Pressable onPress={onPress} style={[styles.strip, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
      <View style={styles.stripIcon}>
        <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>{sub.icon}</ThemedText>
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText type="smallBold">
          {[d.from, d.to].filter(Boolean).join('  →  ') || item.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[timeOf(item), [d.airline, d.flightNumber].filter(Boolean).join(' '), d.endDay && d.endDay !== item.day ? `arrives ${formatDay(d.endDay)}` : '']
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/** Lays out one day's items in the photo view: photos in a grid, travel as full-width strips. */
export function PhotoDay({ items, onOpen }: { items: ItineraryItem[]; onOpen: (item: ItineraryItem) => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 640;
  return (
    <View style={styles.grid}>
      {items.map((i) =>
        i.category === 'travel' ? (
          <TransitStrip key={i.id} item={i} onPress={() => onOpen(i)} />
        ) : (
          <PhotoTile key={i.id} item={i} wide={wide} onPress={() => onOpen(i)} />
        ),
      )}
    </View>
  );
}

/** A pop-up holding one item's full card, for views that only show a summary. */
export function ItemSheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheetWrap} pointerEvents="box-none">
        <ScrollView style={styles.sheet} contentContainerStyle={{ padding: Spacing.three }}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', borderRadius: 999, padding: 3, alignSelf: 'flex-start' },
  switchItem: { borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 1 },
  compact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: 1 },
  compactTime: { width: 52, fontVariant: ['tabular-nums'] },
  compactIcon: { fontSize: 16, lineHeight: 20, width: 22, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.three },
  tile: { height: 230, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1d2a30' },
  tileIconWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 50 },
  tileIcon: { fontSize: 64, lineHeight: 76, opacity: 0.9 },
  tileTop: { flexDirection: 'row', gap: Spacing.one, padding: Spacing.three },
  tag: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  tagText: { color: '#11181C', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  tileText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  tileTime: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.95 },
  tileTitle: { color: '#ffffff', fontSize: 20, lineHeight: 25, fontWeight: '800' },
  tilePlace: { color: '#ffffff', fontSize: 13, opacity: 0.9 },
  strip: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three },
  stripIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: AccentTint, alignItems: 'center', justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 160, maxHeight: '90%', flexGrow: 0 },
});

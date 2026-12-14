import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { router } from 'expo-router';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Attachment, pickAndAttach } from '@/lib/attachments';
import { formatDay } from '@/lib/dates';
import { itemTime } from '@/lib/item-types';
import { formatMb, STORAGE_MB } from '@/lib/plans';
import { selectUser, useStore } from '@/lib/store';
import type { ItineraryItem, Trip } from '@/lib/types';

import { FileTiles } from './item-attachments';
import { ItemIcon } from './item-icon';
import { ThemedText } from './themed-text';

/**
 * Every file on the trip in one place: trip-wide documents (passports, insurance, visas) that belong to
 * no plan, then the tickets and bookings attached to each plan, in trip order.
 * Planners only, like all attachments: never shown on public trips and never copied with the trip.
 */
export function TripFiles({
  trip,
  items,
  days,
  attachments,
  onOpen,
}: {
  trip: Trip;
  items: ItineraryItem[];
  days: string[];
  attachments: Attachment[];
  onOpen: (item: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const owner = useStore(selectUser(trip.ownerId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tripFiles = attachments.filter((a) => !a.itemId);
  const withFiles = items
    .map((item) => ({ item, files: attachments.filter((a) => a.itemId === item.id) }))
    .filter((g) => g.files.length)
    .sort((a, b) => `${a.item.day ?? '9999'}${itemTime(a.item)}`.localeCompare(`${b.item.day ?? '9999'}${itemTime(b.item)}`));

  const add = async () => {
    setError(null);
    setBusy(true);
    try {
      await pickAndAttach(trip.id, null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const when = (item: ItineraryItem) =>
    item.day ? `${days.includes(item.day) ? `Day ${days.indexOf(item.day) + 1} · ` : ''}${formatDay(item.day)}` : 'Idea';

  return (
    <View style={{ gap: Spacing.five }}>
      <View style={{ gap: Spacing.two }}>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="smallBold" style={styles.heading}>
              Trip documents
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Passports, insurance, visas and anything else for the whole trip.
            </ThemedText>
          </View>
          <Pressable
            onPress={add}
            disabled={busy}
            hitSlop={6}
            accessibilityRole="button"
            style={[styles.addButton, { borderColor: theme.backgroundSelected }]}>
            {busy ? (
              <ActivityIndicator size="small" />
            ) : (
              <ThemedText type="small" style={{ fontWeight: '700', color: theme.text }}>
                + Add files
              </ThemedText>
            )}
          </Pressable>
        </View>
        {tripFiles.length ? (
          <FileTiles attachments={tripFiles} />
        ) : (
          <Pressable
            onPress={add}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.empty, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary">
              No trip documents yet. Add PDFs or photos, up to 10 MB each.
            </ThemedText>
          </Pressable>
        )}
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>

      <View style={{ gap: Spacing.three }}>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" style={styles.heading}>
            Tickets & bookings
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {withFiles.length
              ? 'Files attached to plans on this trip.'
              : 'Nothing attached to a plan yet. Add boarding passes and confirmations with the paperclip on any plan.'}
          </ThemedText>
        </View>
        {withFiles.map(({ item, files }) => (
          <View key={item.id} style={[styles.group, { borderColor: theme.backgroundSelected }]}>
            <Pressable onPress={() => onOpen(item)} style={styles.itemRow} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`}>
              <View style={[styles.icon, { backgroundColor: AccentTint }]}>
                <ItemIcon item={item} size={14} />
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
                  {item.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {when(item)} · {files.length === 1 ? '1 file' : `${files.length} files`}
                </ThemedText>
              </View>
            </Pressable>
            <FileTiles attachments={files} />
          </View>
        ))}
      </View>

      <StorageMeter
        usedMb={attachments.reduce((n, a) => n + (a.size ?? 0), 0) / (1024 * 1024)}
        capMb={STORAGE_MB[owner?.plan ?? 'free']}
        trackColor={theme.backgroundSelected}
      />

      <ThemedText type="small" themeColor="textSecondary">
        Only people planning this trip can see these files, even if the trip is public. Copies of the trip don’t include them.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  heading: { fontSize: 16 },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  addButton: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.one, minHeight: 30, justifyContent: 'center' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, padding: Spacing.four, alignItems: 'center' },
  group: { gap: Spacing.two, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  icon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});

/** "12 MB of 50 MB used": file space comes with the trip owner's plan (trip-storage-limits.sql enforces it). */
function StorageMeter({ usedMb, capMb, trackColor }: { usedMb: number; capMb: number; trackColor: string }) {
  const share = Math.min(1, usedMb / capMb);
  const near = share >= 0.8;
  return (
    <View style={{ gap: 6 }}>
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <View style={[styles.fill, { width: `${Math.max(2, share * 100)}%`, backgroundColor: near ? '#D97706' : Accent }]} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatMb(usedMb)} of {formatMb(capMb)} used on this trip.{' '}
        {near ? (
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} onPress={() => router.push('/pricing')}>
            More room on bigger plans →
          </ThemedText>
        ) : null}
      </ThemedText>
    </View>
  );
}

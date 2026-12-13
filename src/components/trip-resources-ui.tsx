import { Image } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { heartHref } from '@/lib/hearts';
import { RESOURCE_KINDS, RESOURCE_LABEL, type TripResource } from '@/lib/trip-resources';
import type { User } from '@/lib/types';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * Saved for this trip: the guides, neighbourhoods, sample days and cities the people planning a trip
 * keep with it, as one row of small photo cards at the top of its Ideas tab. Each opens its page.
 * Planners can take one off (×), and copy a sample day's stops onto a day of the trip.
 */
export function TripResources({
  resources,
  people,
  editable,
  copying,
  onCopyDay,
  onRemove,
}: {
  resources: TripResource[];
  people: User[];
  editable: boolean;
  /** The sample day being copied (its key), while its stops load. */
  copying?: string | null;
  onCopyDay: (r: TripResource) => void;
  onRemove: (r: TripResource) => void;
}) {
  const theme = useTheme();
  if (!resources.length) {
    return editable ? (
      <View style={[styles.empty, { borderColor: theme.backgroundSelected }]}>
        <LineIcon name="bookmark" color={theme.textSecondary} size={16} />
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          Keep guides, neighbourhoods and sample days with this trip: tap Save on one, then Add to a trip.
        </ThemedText>
      </View>
    ) : null;
  }

  // Guides first, then neighbourhoods, days and cities; newest first within each.
  const sorted = [...resources].sort(
    (a, b) => RESOURCE_KINDS.indexOf(a.kind) - RESOURCE_KINDS.indexOf(b.kind) || b.createdAt.localeCompare(a.createdAt),
  );
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name.split(' ')[0];

  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.head}>
        <ThemedText type="smallBold">Saved for this trip</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {resources.length}
        </ThemedText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.three, paddingBottom: Spacing.one }}>
        {sorted.map((r) => {
          const by = nameOf(r.addedBy);
          return (
            <View key={`${r.kind}:${r.key}`} style={styles.card}>
              <Link href={heartHref(r) as Href} style={{ textDecorationLine: 'none' }}>
                <View style={{ gap: Spacing.one, width: CARD }}>
                  <View style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
                    {r.photoUrl ? (
                      <Image source={{ uri: r.photoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                    ) : (
                      <View style={styles.noPhoto}>
                        <LineIcon name={r.kind === 'day' ? 'sun' : r.kind === 'list' ? 'bookmark' : 'pin'} color={theme.textSecondary} size={22} />
                      </View>
                    )}
                  </View>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.kind}>
                    {RESOURCE_LABEL[r.kind]}
                    {r.location && r.kind !== 'city' ? ` · ${r.location}` : ''}
                  </ThemedText>
                  <ThemedText type="smallBold" numberOfLines={2}>
                    {r.name}
                  </ThemedText>
                  {by ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      Saved by {by}
                    </ThemedText>
                  ) : null}
                </View>
              </Link>
              {editable ? (
                <Pressable
                  onPress={() => onRemove(r)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Take ${r.name} off this trip`}
                  style={styles.remove}>
                  <LineIcon name="x" color="#ffffff" size={14} />
                </Pressable>
              ) : null}
              {editable && r.kind === 'day' ? (
                <Pressable onPress={() => onCopyDay(r)} hitSlop={6} accessibilityRole="button" style={styles.copy} disabled={copying === r.key}>
                  <LineIcon name="calendarPlus" color={theme.text} size={15} />
                  <ThemedText type="small" style={{ fontWeight: '600' }}>
                    {copying === r.key ? 'Loading its stops…' : 'Copy into a day'}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const CARD = 200;

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  empty: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three },
  card: { width: CARD, gap: Spacing.one },
  photo: { width: CARD, height: 120, borderRadius: 14, overflow: 'hidden' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kind: { fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' },
  remove: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  copy: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2, marginTop: 2 },
});

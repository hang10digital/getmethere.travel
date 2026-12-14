import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { planById } from '@/lib/plans';
import type { ItineraryItem } from '@/lib/types';

import { ItemIcon } from './item-icon';
import { ItemSheet } from './itinerary-views';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/** A sheet with a title row and a close button, the way Check my trip looks. */
export function TitledSheet({ title, intro, onClose, children }: { title: string; intro?: string; onClose: () => void; children: ReactNode }) {
  const theme = useTheme();
  return (
    <ItemSheet onClose={onClose}>
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <View style={styles.head}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28, flex: 1 }}>
            {title}
          </ThemedText>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <LineIcon name="x" color={theme.textSecondary} size={18} />
          </Pressable>
        </View>
        {intro ? (
          <ThemedText type="small" themeColor="textSecondary">
            {intro}
          </ThemedText>
        ) : null}
        {children}
      </View>
    </ItemSheet>
  );
}

/**
 * "Compare with…": pick the plan or idea to put up against this one. Ideas come first (that's where
 * "maybe this instead" usually lives), then other plans on the same day. Picking one makes the two a set
 * of options the group votes on.
 */
export function CompareSheet({
  item,
  candidates,
  onPick,
  onClose,
}: {
  item: ItineraryItem;
  candidates: ItineraryItem[];
  onPick: (other: ItineraryItem) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [q, setQ] = useState('');
  const shown = candidates.filter((c) => !q.trim() || c.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <TitledSheet
      title={`${item.title}, or…`}
      intro="Pick a plan or idea to put up against it. The two become a poll: everyone on the trip votes for one, then a planner picks."
      onClose={onClose}>
      {candidates.length > 6 ? (
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search ideas and plans"
          placeholderTextColor={theme.textSecondary}
          style={[styles.search, { borderColor: theme.backgroundSelected, color: theme.text }]}
          accessibilityLabel="Search ideas and plans"
        />
      ) : null}
      {candidates.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing to compare with yet. Save a few ideas first, or use Add an option to add a new one.
        </ThemedText>
      ) : (
        <View>
          {shown.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => onPick(c)}
              accessibilityRole="button"
              accessibilityLabel={`Poll against ${c.title}`}
              style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ItemIcon item={c} size={18} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <ThemedText type="small" style={{ fontWeight: '600', color: theme.text }} numberOfLines={1}>
                  {c.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {c.day ? [formatDay(c.day), c.time].filter(Boolean).join(' · ') : 'Idea'}
                </ThemedText>
              </View>
              <LineIcon name="chevronRight" color={theme.textSecondary} size={14} />
            </Pressable>
          ))}
        </View>
      )}
    </TitledSheet>
  );
}

/** Making options on a trip with no paid planner: what polls do and where to get them. */
export function PollsUpsell({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  return (
    <TitledSheet title="Let the group decide" onClose={onClose}>
      <View style={[styles.upsell, { backgroundColor: AccentTint, borderColor: Accent }]}>
        {[
          'Put two or three hotels, dinners or day trips side by side',
          'Everyone on the trip votes for the one they’d like',
          'A planner picks one; the rest fold away',
        ].map((t) => (
          <ThemedText key={t} type="small" style={{ color: theme.text }}>
            ✓ {t}
          </ThemedText>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Group polls come with Traveller, from ${planById('traveller').pricePerYear} a year. One paid planner covers the whole group, and anyone on the trip can vote.
      </ThemedText>
      <Button
        label="See plans"
        onPress={() => {
          onClose();
          router.push('/pricing');
        }}
      />
    </TitledSheet>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: Spacing.three, borderRadius: 20, padding: Spacing.four, width: '100%', maxWidth: 560, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  search: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two + 2, borderBottomWidth: 1 },
  upsell: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4 },
});

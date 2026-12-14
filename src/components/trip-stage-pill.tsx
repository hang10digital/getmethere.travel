import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { autoStage, STAGE_HINT, STAGE_LABEL, tripStage, type TripStage, type TripStageOverride } from '@/lib/trip-stage';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ThemedText } from './themed-text';

/** One quiet colour per stage, so it reads at a glance without shouting. */
export const STAGE_TONE: Record<TripStage, { fg: string; bg: string; dot: string }> = {
  dreaming: { fg: '#6B4FA0', bg: 'rgba(124,92,196,0.12)', dot: '#7C5CC4' },
  planning: { fg: '#8A5A00', bg: 'rgba(217,151,26,0.14)', dot: '#D9971A' },
  booked: { fg: '#0B6B55', bg: 'rgba(16,150,120,0.13)', dot: '#109678' },
  past: { fg: '#5B6470', bg: 'rgba(91,100,112,0.12)', dot: '#8A939E' },
};

const CHOICES: { value: 'auto' | TripStageOverride; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'dreaming', label: 'Dreaming' },
  { value: 'planning', label: 'Planning' },
  { value: 'booked', label: 'Booked' },
];

/**
 * The trip's stage (Dreaming, Planning, Booked, Past) as a small tinted pill, first thing in the facts line
 * under the cover. The owner can tap it to pin a stage or put it back on Automatic; Past can't be changed.
 */
export function TripStagePill({
  trip,
  items,
  today,
  canChange,
  onChange,
}: {
  trip: Trip;
  items: ItineraryItem[];
  today: string;
  canChange: boolean;
  onChange: (stage: TripStageOverride | undefined) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const stage = tripStage(trip, items, today);
  const auto = autoStage(trip, items, today);
  const tone = STAGE_TONE[stage];
  const editable = canChange && stage !== 'past';
  const pill = (
    <View style={[styles.pill, { backgroundColor: tone.bg }]}>
      <View style={[styles.dot, { backgroundColor: tone.dot }]} />
      <ThemedText type="small" style={{ color: tone.fg, fontWeight: '700' }}>
        {STAGE_LABEL[stage]}
        {editable ? ' ▾' : ''}
      </ThemedText>
    </View>
  );
  if (!editable)
    return (
      <View accessibilityLabel={`Stage: ${STAGE_HINT[stage]}`} accessibilityRole="text">
        {pill}
      </View>
    );
  const picked = trip.stage ?? 'auto';
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen(!open)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Trip stage: ${STAGE_LABEL[stage]}. Change`}>
        {pill}
      </Pressable>
      {open ? (
        <>
          {Platform.OS === 'web' ? <Pressable style={styles.catcher} onPress={() => setOpen(false)} accessibilityLabel="Close" /> : null}
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.menuNote}>
              Trip stage. My travel sorts your trips by it.
            </ThemedText>
            {CHOICES.map((c) => {
              const t = c.value === 'auto' ? null : STAGE_TONE[c.value];
              return (
                <Pressable
                  key={c.value}
                  onPress={() => {
                    setOpen(false);
                    if (c.value !== picked) onChange(c.value === 'auto' ? undefined : c.value);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: c.value === picked }}
                  style={({ pressed }) => [styles.item, pressed && { backgroundColor: theme.backgroundElement }]}>
                  <View style={[styles.dot, { backgroundColor: t ? t.dot : theme.backgroundSelected }]} />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="small" style={{ fontWeight: c.value === picked ? '700' : '500' }}>
                      {c.label}
                      {c.value === picked ? '  ✓' : ''}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                      {c.value === 'auto' ? `Sets itself. Right now: ${STAGE_LABEL[auto]}` : STAGE_HINT[c.value].split(': ')[1]}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 30 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  catcher: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 },
  menu: { position: 'absolute', top: 32, left: 0, width: 260, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 2, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  menuNote: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one, paddingBottom: Spacing.one, fontSize: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});

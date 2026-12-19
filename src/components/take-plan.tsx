import { createContext, useContext } from 'react';
import { type GestureResponderEvent, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { planHeart } from '@/lib/take-plan';
import type { ItineraryItem } from '@/lib/types';

import { usePhone } from './explore-ui';
import { HeartButton } from './heart-button';

import { HoverHint } from './hover-hint';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * Set on a trip you don't plan (someone else's public trip, or one you only view): every plan and idea
 * then shows a + that takes that one plan into one of your own trips (lib/take-plan.ts). Left unset on
 * your own trips, so nothing changes there.
 */
export const TakePlanContext = createContext<((item: ItineraryItem) => void) | null>(null);
export const useTakePlan = () => useContext(TakePlanContext);

const HINT = 'Add to my trip';

/**
 * The + for one plan. `round`: a small outlined circle for a closed card or a list row; `photo`: the
 * frosted one used on every card photo; `pill`: "+ Add to my trip" on an opened plan.
 * Real places and lounges also get Save (a bookmark, the same save as the place's own card) beside it,
 * except on photos (no save buttons on photos).
 */
export function TakePlanButton({
  item,
  look = 'round',
  stacked,
}: {
  item: ItineraryItem;
  look?: 'round' | 'photo' | 'pill';
  /** Save above + instead of beside it, so the column beside a closed plan stays one button wide. */
  stacked?: boolean;
}) {
  const take = useTakePlan();
  const theme = useTheme();
  if (!take) return null;
  const press = (e?: GestureResponderEvent) => {
    // Inside a card that opens on tap: add, don't open it.
    e?.preventDefault?.();
    e?.stopPropagation?.();
    take(item);
  };
  const a11y = `Add ${item.title.trim()} to one of your trips`;
  const heart = look === 'photo' ? null : planHeart(item);
  if (look === 'pill')
    return (
      <>
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        hitSlop={6}
        style={({ pressed }) => [styles.pill, { borderColor: Accent }, pressed && { backgroundColor: theme.backgroundElement }]}>
        <LineIcon name="plus" color={Accent} size={14} />
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {HINT}
        </ThemedText>
      </Pressable>
      {heart ? <HeartButton thing={heart} look="text" withLabel /> : null}
      </>
    );
  const plus = (
    <HoverHint label={HINT} below align="right">
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        hitSlop={8}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) =>
          look === 'photo'
            ? [styles.photo, { opacity: pressed ? 0.7 : 1 }]
            : [styles.round, { borderColor: hovered ? Accent : theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]
        }>
        <LineIcon name="plus" color={look === 'photo' ? '#1F2937' : Accent} size={look === 'photo' ? 16 : 15} />
      </Pressable>
    </HoverHint>
  );
  return heart ? (
    <View style={[styles.pair, stacked && styles.stack]}>
      <HeartButton thing={heart} look="round" />
      {plus}
    </View>
  ) : (
    plus
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stack: { flexDirection: 'column' },
  column: { alignItems: 'flex-end', gap: Spacing.two },
  round: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', boxShadow: '0 1px 3px rgba(0,0,0,0.18)', cursor: 'pointer' } as object)
      : { elevation: 1 }),
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
  },
});

/**
 * The right-hand column of a closed plan on someone else's trip: Save above +, one button wide, so the
 * photo stays near the card's edge. Nothing on your own trips, or on phones (the opened plan has them). The booking link stays on the type line.
 */
export function TakeColumn({ item }: { item: ItineraryItem }) {
  const take = useTakePlan();
  // Phones: no room on the closed card. Save and + wait in the opened plan ("Add to my trip").
  const phone = usePhone();
  if (!take || phone) return null;
  return (
    <View style={styles.column}>
      {/* Save above +, so the column stays one button wide and the photo sits close to the edge. */}
      <TakePlanButton item={item} stacked />
    </View>
  );
}

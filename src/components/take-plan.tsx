import { createContext, useContext } from 'react';
import { type GestureResponderEvent, Platform, Pressable, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ItineraryItem } from '@/lib/types';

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
 */
export function TakePlanButton({ item, look = 'round' }: { item: ItineraryItem; look?: 'round' | 'photo' | 'pill' }) {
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
  if (look === 'pill')
    return (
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
    );
  return (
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
}

const styles = StyleSheet.create({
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

import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CheckAction } from '@/components/trip-check';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { formatDay } from '@/lib/dates';
import { airportInfo } from '@/lib/airport-guide';
import { bestTransfer } from '@/lib/partner-links';
import { arrivalPrompts, carPricesUrl, moreCarsAt, type CarPrompt } from '@/lib/rental-cars';
import type { ItineraryItem } from '@/lib/types';

/**
 * Quiet "Need a car in San Diego?" lines after a flight lands (see arrivalPrompts): compare prices with the
 * airport filled in, book a ride into town instead, add the car you booked (pick-up and drop-off already
 * filled in), or wave it away. In cities where you won't want a car it's "Getting into Paris?" with a ride only.
 */
export function CarPrompts({
  items,
  hidden,
  onHide,
  onAdd,
}: {
  items: ItineraryItem[];
  /** Prompts waved away on this trip (by `car-prompt:<flight id>`). */
  hidden: Set<string>;
  onHide: (id: string) => void;
  /** Opens the Add form with this rental car filled in. */
  onAdd: (p: CarPrompt) => void;
}) {
  const theme = useTheme();
  const prompts = arrivalPrompts(items).filter((p) => !hidden.has(promptId(p)));
  if (!prompts.length) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      {prompts.map((p) => {
        const ride = bestTransfer(p.city, airportInfo(p.code)?.country);
        const more = moreCarsAt(p.code)[0];
        if (p.need === 'no')
          return (
            <View key={p.itemId} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <ThemedText type="smallBold">Getting into {p.city}?</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  You land at {p.code} on {formatDay(p.day)}. You won’t need a car here: take the train or bus, or have a driver meet you.
                </ThemedText>
                <View style={styles.actions}>
                  <CheckAction label={`Book a ride · ${ride.label} ↗`} onPress={() => openPartner(ride.url, 'trip')} />
                  <Pressable onPress={() => onHide(promptId(p))} accessibilityRole="button" accessibilityLabel={`No ride needed in ${p.city}`} hitSlop={6}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Not needed
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        return (
          <View key={p.itemId} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <ThemedText type="smallBold">Need a car in {p.city}?</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                You land at {p.code} on {formatDay(p.day)}
                {p.need === 'yes' ? '. Most visitors here rent one.' : '.'}
              </ThemedText>
              <View style={styles.actions}>
                <CheckAction label={`Compare prices at ${p.code} ↗`} onPress={() => openPartner(carPricesUrl({ code: p.code, city: p.city }), 'trip')} />
                {more ? <CheckAction label={`${more.label} ↗`} onPress={() => openPartner(more.url, 'trip')} /> : null}
                {p.need !== 'yes' ? <CheckAction label={`Or a ride · ${ride.label} ↗`} onPress={() => openPartner(ride.url, 'trip')} /> : null}
                <CheckAction label="+ Add my rental car" onPress={() => onAdd(p)} />
                <Pressable onPress={() => onHide(promptId(p))} accessibilityRole="button" accessibilityLabel={`No car needed in ${p.city}`} hitSlop={6}>
                  <ThemedText type="small" themeColor="textSecondary">
                    No car needed
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const promptId = (p: CarPrompt) => `car-prompt:${p.itemId}`;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.one, marginTop: Spacing.one },
});

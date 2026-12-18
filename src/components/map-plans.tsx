import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { formatDay } from '@/lib/dates';
import { itemTime } from '@/lib/item-types';
import type { ItineraryItem } from '@/lib/types';

import { jumpTo } from './guide-contents';
import { CompactRow } from './itinerary-views';
import { ThemedText } from './themed-text';

export type TripMapProps = {
  items: ItineraryItem[];
  /** The plan open under the map. */
  openId: string | null;
  /** Opens a plan (or folds it away if it's the open one). */
  onOpen: (item: ItineraryItem) => void;
  /** A plan's full card. */
  renderOpen: (item: ItineraryItem) => ReactNode;
};

/**
 * Under the trip map: the open plan's card, right below the map so both stay in view, then every plan
 * by day. Tapping a row (or a pin) opens it there; from far down the list the page glides back up to it.
 */
export function MapPlans({ items, openId, onOpen, renderOpen }: TripMapProps) {
  const open = items.find((i) => i.id === openId);
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    if (!reveal) return;
    const t = setTimeout(() => jumpTo('trip-map'), 60);
    return () => clearTimeout(t);
  }, [reveal]);
  const dated = items.filter((i) => i.day).sort((a, b) => `${a.day}${itemTime(a)}`.localeCompare(`${b.day}${itemTime(b)}`));
  const days = [...new Set(dated.map((i) => i.day!))];
  if (!dated.length) return null;
  return (
    <View style={{ gap: Spacing.three }}>
      {open ? <View nativeID="map-open-plan">{renderOpen(open)}</View> : null}
      <View style={{ gap: Spacing.three }}>
        {days.map((day, n) => (
          <View key={day}>
            <ThemedText type="smallBold">
              Day {n + 1}{' '}
              <ThemedText type="small" themeColor="textSecondary">
                {formatDay(day)}
              </ThemedText>
            </ThemedText>
            {dated
              .filter((i) => i.day === day)
              .map((i) => (
                <CompactRow
                  key={i.id}
                  item={i}
                  selected={i.id === openId}
                  onPress={() => {
                    onOpen(i);
                    if (i.id !== openId) setReveal((r) => r + 1);
                  }}
                />
              ))}
          </View>
        ))}
      </View>
    </View>
  );
}

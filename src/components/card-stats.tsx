import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ThingStats } from '@/lib/hearts';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';

export type CardNumbers = Pick<ThingStats, 'ups' | 'downs' | 'hearts' | 'trips'>;

/**
 * A card's numbers as small icons instead of a sentence: how travellers voted (an up arrow, the share of
 * ups and the number of votes), hearts, and trips that include it. Each one hides at zero; hovering
 * (web) or a screen reader gets the words.
 */
export function CardStats({ stats, children }: { stats: Partial<CardNumbers> | undefined; children?: React.ReactNode }) {
  const theme = useTheme();
  const ups = stats?.ups ?? 0;
  const votes = ups + (stats?.downs ?? 0);
  const hearts = stats?.hearts ?? 0;
  const trips = stats?.trips ?? 0;
  if (!votes && !hearts && !trips && !children) return null;
  const percent = votes ? Math.round((ups / votes) * 100) : 0;
  const chip = (icon: LineIconName, label: string, text: React.ReactNode, color: string = theme.textSecondary, fill?: string) => (
    <View style={styles.chip} accessible accessibilityLabel={label} {...({ title: label } as object)}>
      <LineIcon name={icon} color={color} fill={fill} size={14} />
      {text}
    </View>
  );
  return (
    <View style={styles.row}>
      {votes
        ? chip(
            'up',
            `${percent}% upvoted, ${votes} ${votes === 1 ? 'vote' : 'votes'}`,
            <ThemedText type="small" style={styles.num}>
              {percent}%
              <ThemedText type="small" themeColor="textSecondary" style={styles.sub}>
                {' '}
                ({votes})
              </ThemedText>
            </ThemedText>,
            Accent,
            Accent,
          )
        : null}
      {hearts
        ? chip(
            'heart',
            `${hearts} ${hearts === 1 ? 'heart' : 'hearts'}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {hearts}
            </ThemedText>,
          )
        : null}
      {trips
        ? chip(
            'luggage',
            `In ${trips} ${trips === 1 ? 'trip' : 'trips'}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {trips}
            </ThemedText>,
          )
        : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 1, minWidth: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  num: { fontSize: 13, fontWeight: '600' },
  sub: { fontSize: 12, fontWeight: '400' },
});

import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Heartable, ThingStats } from '@/lib/hearts';
import type { TimeOfDay } from '@/lib/discover';

import { HeartButton } from './heart-button';
import { LineIcon, type LineIconName } from './line-icon';
import { HoverHint } from './hover-hint';
import { ThemedText } from './themed-text';

export type CardNumbers = Pick<ThingStats, 'ups' | 'downs' | 'hearts' | 'trips'>;

/**
 * A card's numbers as small icons instead of a sentence: how travellers voted (an up arrow, the share of
 * ups and the number of votes), saves, trips that include it, and the best time to go (icon only).
 * Each hides at zero; hovering (web) or a screen reader gets the words.
 */
/** Best time to go, as a quiet icon: sunrise, sun, moon, or a clock for a full day. */
const TIME_ICON: Record<TimeOfDay, LineIconName> = { morning: 'sunrise', afternoon: 'sun', evening: 'moon', 'full day': 'clock' };
const TIME_WORDS: Record<TimeOfDay, string> = {
  morning: 'Best in the morning',
  afternoon: 'Best in the afternoon',
  evening: 'Best in the evening',
  'full day': 'Give it a full day',
};

export function CardStats({
  stats,
  time,
  things = 0,
  save,
  children,
}: {
  /** Makes the bookmark a save button for this thing, always shown (0 too); its count comes from the store. */
  save?: Heartable;
  stats: Partial<CardNumbers> | undefined;
  time?: TimeOfDay;
  /** A city's things to do. */
  things?: number;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  const ups = stats?.ups ?? 0;
  const votes = ups + (stats?.downs ?? 0);
  const hearts = stats?.hearts ?? 0;
  const trips = stats?.trips ?? 0;
  if (!votes && !hearts && !trips && !things && !time && !save && !children) return null;
  const percent = votes ? Math.round((ups / votes) * 100) : 0;
  const chip = (icon: LineIconName, label: string, text: React.ReactNode, color: string = theme.textSecondary, fill?: string) => (
    <HoverHint label={label} style={styles.chip}>
      <LineIcon name={icon} color={color} fill={fill} size={14} />
      {text}
    </HoverHint>
  );
  return (
    <View style={styles.row}>
      {votes
        ? chip(
            'up',
            `${percent}% voted it up (${votes} ${votes === 1 ? 'vote' : 'votes'})`,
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
      {save ? (
        <HeartButton thing={save} look="stat" />
      ) : hearts
        ? chip(
            'bookmark',
            `Saved by ${hearts} ${hearts === 1 ? 'traveller' : 'travellers'}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {hearts}
            </ThemedText>,
          )
        : null}
      {trips
        ? chip(
            'luggage',
            `In ${trips} ${trips === 1 ? "traveller's trip" : "travellers' trips"}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {trips}
            </ThemedText>,
          )
        : null}
      {things
        ? chip(
            'pin',
            `${things} ${things === 1 ? 'thing' : 'things'} to do`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {things}
            </ThemedText>,
          )
        : null}
      {time && TIME_ICON[time] ? chip(TIME_ICON[time], TIME_WORDS[time], null) : null}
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

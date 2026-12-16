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
 * Every icon a card has shows even at zero, so rows look the same across cards (Mark, 2026-12-13): the
 * bookmark always, trips when the card counts them, places/things when given. Hovering (web) or a
 * screen reader gets the words.
 */
/** Best time to go, as a quiet icon: sunrise, sun, moon, or a clock for a full day. */
const TIME_ICON: Record<TimeOfDay, LineIconName> = { morning: 'sunrise', afternoon: 'sun', evening: 'moon', 'full day': 'clock' };
const TIME_WORDS: Record<TimeOfDay, string> = {
  morning: 'Best in the morning',
  afternoon: 'Best in the afternoon',
  evening: 'Best in the evening',
  'full day': 'Give it a full day',
};

/** Kinds people vote on, so their cards show the vote chip even at zero. */
const VOTABLE: Heartable['kind'][] = ['place', 'lounge', 'city', 'area', 'experience', 'country'];

export function CardStats({
  stats,
  time,
  things,
  cities,
  save,
  votable = !!save && VOTABLE.includes(save.kind),
  places,
  cost,
  children,
}: {
  /** Show the vote chip at zero votes too (things people can vote on). On by default for votable saves. */
  votable?: boolean;
  /** Places it holds (a neighbourhood's or a list's). */
  places?: number;
  /** A price level ("$$") and what it means, shown as its own symbols. */
  cost?: { label: string; hint: string };
  /** Makes the bookmark a save button for this thing, always shown (0 too); its count comes from the store. */
  save?: Heartable;
  stats: Partial<CardNumbers> | undefined;
  time?: TimeOfDay;
  /** A city's things to do. */
  things?: number;
  /** A country's cities with guides. */
  cities?: number;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  const ups = stats?.ups ?? 0;
  const votes = ups + (stats?.downs ?? 0);
  const hearts = stats?.hearts ?? 0;
  const trips = stats?.trips ?? 0;
  const countsTrips = stats?.trips !== undefined;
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
        : votable
          ? chip(
              'up',
              'No votes yet · open it to vote',
              <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
                0
              </ThemedText>,
            )
          : null}
      {save ? (
        <HeartButton thing={save} look="stat" />
      ) : (
        chip(
          'bookmark',
          `Saved by ${hearts} ${hearts === 1 ? 'traveller' : 'travellers'}`,
          <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
            {hearts}
          </ThemedText>,
        )
      )}
      {trips || countsTrips
        ? chip(
            'luggage',
            `In ${trips} ${trips === 1 ? "traveller's trip" : "travellers' trips"}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {trips}
            </ThemedText>,
          )
        : null}
      {places !== undefined
        ? chip(
            'pin',
            `${places} ${places === 1 ? 'place' : 'places'}`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {places}
            </ThemedText>,
          )
        : null}
      {cities !== undefined
        ? chip(
            'pin',
            `${cities} ${cities === 1 ? 'city' : 'cities'} with guides`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {cities}
            </ThemedText>,
          )
        : null}
      {things !== undefined
        ? chip(
            'pin',
            `${things} ${things === 1 ? 'thing' : 'things'} to do`,
            <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
              {things}
            </ThemedText>,
          )
        : null}
      {cost ? (
        <HoverHint label={cost.hint} style={styles.chip}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
            {cost.label}
          </ThemedText>
        </HoverHint>
      ) : null}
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

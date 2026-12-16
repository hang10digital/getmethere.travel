import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Heartable } from '@/lib/hearts';
import type { TimeOfDay } from '@/lib/discover';

import { CardStats } from './card-stats';
import { ThemedText } from './themed-text';

/**
 * What a detail page says about its subject, under the hero photo so the photo carries only the name:
 * a quiet kicker ("Nightlife · San Diego") leading one row with the vote arrows and the same icon row as the cards
 * (trips, things to do, best time, and the save button), each icon with a hover label.
 */
export function HeroFacts({
  kicker,
  votes,
  save,
  trips = 0,
  things,
  cities,
  time,
  aside,
  children,
}: {
  /** Sits at the right end of the facts row (a city's airports): kept to one line, never wraps. */
  aside?: React.ReactNode;
  kicker?: React.ReactNode;
  /** The page's VoteArrows (off-photo look). */
  votes?: React.ReactNode;
  save?: Heartable;
  trips?: number;
  things?: number;
  /** A country's cities with guides. */
  cities?: number;
  time?: TimeOfDay;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      {/* One row: the kicker ("United States", "Nightlife · San Diego") leads it, so it takes no line of its own. */}
      <View style={styles.row}>
        {kicker ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {kicker}
          </ThemedText>
        ) : null}
        {votes}
        <CardStats stats={{ trips }} things={things} cities={cities} time={time} save={save} votable={false} />
        {children}
        {/* Pinned right (margin auto), so votes changing the row's width never push it around. */}
        {aside ? <View style={styles.aside}>{aside}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginTop: -Spacing.two },
  aside: { marginLeft: 'auto', flexShrink: 1, minWidth: 0, maxWidth: '100%' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two },
});

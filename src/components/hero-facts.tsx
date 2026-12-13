import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Heartable } from '@/lib/hearts';
import type { TimeOfDay } from '@/lib/discover';

import { CardStats } from './card-stats';
import { ThemedText } from './themed-text';

/**
 * What a detail page says about its subject, under the hero photo so the photo carries only the name:
 * a quiet kicker line ("Nightlife · San Diego"), then the vote arrows and the same icon row as the cards
 * (trips, things to do, best time, and the save button), each icon with a hover label.
 */
export function HeroFacts({
  kicker,
  votes,
  save,
  trips = 0,
  things = 0,
  time,
  aside,
  children,
}: {
  /** Sits at the right end of the row (a city's airports). */
  aside?: React.ReactNode;
  kicker?: React.ReactNode;
  /** The page's VoteArrows (off-photo look). */
  votes?: React.ReactNode;
  save?: Heartable;
  trips?: number;
  things?: number;
  time?: TimeOfDay;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      {kicker ? (
        <ThemedText type="small" themeColor="textSecondary">
          {kicker}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        {votes}
        <CardStats stats={{ trips }} things={things} time={time} save={save} votable={false} />
        {children}
        {aside ? <View style={styles.aside}>{aside}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginTop: -Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two },
  aside: { marginLeft: 'auto' },
});

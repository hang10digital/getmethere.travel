import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { shortName } from '@/lib/profile';

import { type PlanVotes, VoteButtons } from './item-row';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * A set of options: two or three alternatives for the same slot, framed together so it's clear only one
 * will happen. On a planner's client trip the client picks from their link; on a group trip everyone votes
 * 👍/👎 on each and a trip planner picks. `title` replaces the "2 options · pick one" heading.
 */
export function OptionsBox({ count, title, note, children }: { count: number; title?: string; note?: string; children: ReactNode }) {
  return (
    <View style={[styles.box, { borderColor: Accent + '88' }]}>
      <View style={styles.head}>
        <LineIcon name="sliders" color={Accent} size={14} />
        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
          {title ?? `${count} options · pick one`}
        </ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ gap: Spacing.three }}>{children}</View>
    </View>
  );
}

/**
 * Under each option in a group poll: 👍/👎 right there (no need to open the plan), who voted, and a
 * planner's "Pick this one".
 */
export function OptionFooter({
  title,
  votes,
  onVote,
  onPick,
}: {
  title: string;
  votes?: PlanVotes;
  onVote?: (vote: 1 | -1 | null) => void;
  onPick?: () => void;
}) {
  const names = votes ? [votes.up.length ? `👍 ${votes.up.map(shortName).join(', ')}` : '', votes.down.length ? `👎 ${votes.down.map(shortName).join(', ')}` : ''].filter(Boolean).join('  ') : '';
  if (!votes && !onPick) return null;
  return (
    <View style={styles.footer}>
      {votes ? <VoteButtons votes={votes} onVote={onVote} title={title} label={null} /> : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 80 }} numberOfLines={2}>
        {names || (votes && onVote ? 'Your vote?' : '')}
      </ThemedText>
      {onPick ? <Button label="Pick this one" icon="✓" variant="secondary" size="sm" onPress={onPick} accessibilityLabel={`Pick ${title}`} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 16, padding: Spacing.two, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', paddingHorizontal: Spacing.one },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.two, marginTop: -Spacing.one },
});

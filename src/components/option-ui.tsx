import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shortName } from '@/lib/profile';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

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
 * The bottom row of each option in a group poll: one Vote chip (you get one vote per poll; voting for
 * another option moves it), who voted for it, and a planner's quiet "Pick this one".
 */
export function OptionFooter({
  title,
  voters,
  mine,
  onVote,
  onPick,
}: {
  title: string;
  /** Who voted for this option. Undefined when votes aren't shown (a trip with one person on it). */
  voters?: User[];
  mine?: boolean;
  onVote?: () => void;
  onPick?: () => void;
}) {
  const theme = useTheme();
  if (!voters && !onPick) return null;
  const n = voters?.length ?? 0;
  return (
    <View style={[styles.footer, { borderTopColor: theme.backgroundSelected }]}>
      {voters && onVote ? (
        <Pressable
          onPress={onVote}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityState={{ selected: !!mine }}
          accessibilityLabel={mine ? `Take back your vote for ${title}` : `Vote for ${title}`}
          style={({ pressed }) => [
            styles.vote,
            { borderColor: mine ? Accent : theme.backgroundSelected, backgroundColor: mine ? AccentTint : 'transparent' },
            pressed && { backgroundColor: theme.backgroundElement },
          ]}>
          <LineIcon name="check" color={mine ? Accent : theme.textSecondary} size={13} />
          <ThemedText type="small" style={{ fontWeight: '700', color: mine ? Accent : theme.textSecondary }}>
            {mine ? 'Your vote' : 'Vote'}
          </ThemedText>
        </Pressable>
      ) : null}
      {voters ? (
        <View style={styles.voters}>
          {voters.slice(0, 4).map((u) => (
            <Avatar key={u.id} user={u} size={18} />
          ))}
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {n ? `${n} ${n === 1 ? 'vote' : 'votes'} · ${voters.map(shortName).join(', ')}` : 'No votes yet'}
          </ThemedText>
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {onPick ? (
        <Pressable onPress={onPick} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Pick ${title}`}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            Pick this one
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 16, padding: Spacing.two, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', paddingHorizontal: Spacing.one },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.two },
  vote: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 4 },
  voters: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 0 },
});

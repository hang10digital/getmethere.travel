import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, ScrollView, useWindowDimensions } from 'react-native';

import { Danger, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';

export type PlanActionHandlers = {
  onEdit?: () => void;
  /** Move the plan to the day before / after (dated plans, not at the trip's first / last day). */
  onDayBefore?: () => void;
  onDayAfter?: () => void;
  /** Move the plan one place earlier / later within its day. */
  onEarlier?: () => void;
  onLater?: () => void;
  /** Take a dated plan off the itinerary, back to Ideas. */
  onToIdeas?: () => void;
  onDelete?: () => void;
  /** Options to choose from: add an alternative to this plan, pick it, take the pick back, or leave the set. */
  onAddOption?: () => void;
  onPickOption?: () => void;
  onUnpickOption?: () => void;
  onLeaveOptions?: () => void;
  /** The plan is already one of a poll's options (Pick this one lives on its card, not here). */
  inPoll?: boolean;
};

/**
 * What a planner can do with one plan, shown when it's opened: a quiet row of grey icon + word buttons.
 * Only the moves that make sense show (no "Day before" on day 1). Delete asks once ("Delete?").
 */
export function PlanMoves({ title, ...a }: PlanActionHandlers & { title: string }) {
  const theme = useTheme();
  const buttons: {
    key: string;
    icon: LineIconName;
    label: string;
    a11y: string;
    onPress?: () => void;
  }[] = [
    {
      key: 'before',
      icon: 'chevronLeft',
      label: 'Day before',
      a11y: `Move ${title} to the day before`,
      onPress: a.onDayBefore,
    },
    {
      key: 'after',
      icon: 'chevronRight',
      label: 'Day after',
      a11y: `Move ${title} to the next day`,
      onPress: a.onDayAfter,
    },
    {
      key: 'up',
      icon: 'arrowUp',
      label: 'Earlier',
      a11y: `Move ${title} earlier in the day`,
      onPress: a.onEarlier,
    },
    {
      key: 'down',
      icon: 'arrowDown',
      label: 'Later',
      a11y: `Move ${title} later in the day`,
      onPress: a.onLater,
    },
    {
      key: 'idea',
      icon: 'lightbulb',
      label: 'To ideas',
      a11y: `Move ${title} to ideas`,
      onPress: a.onToIdeas,
    },
    {
      key: 'pick',
      icon: 'check',
      label: 'Pick this one',
      a11y: `Pick ${title} from the options`,
      onPress: a.onPickOption,
    },
    {
      key: 'unpick',
      icon: 'sliders',
      label: 'Reopen the vote',
      a11y: `Take back the pick of ${title}`,
      onPress: a.onUnpickOption,
    },
    {
      key: 'option',
      icon: 'copyPlus',
      label: 'Add an option',
      a11y: `Add another option instead of ${title}`,
      onPress: a.onAddOption,
    },
    {
      key: 'leave',
      icon: 'x',
      label: 'Remove from poll',
      a11y: `Take ${title} out of the options`,
      onPress: a.onLeaveOptions,
    },
  ];
  // The poll actions sit behind one "Poll ▾" button so the row stays on one line, each with a line on what it does.
  const POLL_KEYS = ['pick', 'unpick', 'option', 'leave'];
  const hints: Record<string, string> = {
    pick: 'Choose this one; the others fold away',
    unpick: 'Bring back every choice so the group can vote again',
    option: a.inPoll
      ? 'Another choice to vote on: from your ideas, a place search or your own details'
      : 'Put another choice beside this one (from your ideas, a place search or your own details); the group votes',
    leave: 'Take this out of the vote (it stays on the trip)',
  };
  // Day before/after and earlier/later are two small steppers ("‹ Day ›", "↑ Time ↓") so the row fits on one line.
  const STEP_KEYS = ['before', 'after', 'up', 'down'];
  const shown = buttons.filter((b) => b.onPress && !POLL_KEYS.includes(b.key) && !STEP_KEYS.includes(b.key));
  const byKey = (k: string) => buttons.find((b) => b.key === k)!;
  const stepper = (label: string, prev: string, next: string) => {
    const p = byKey(prev);
    const n = byKey(next);
    if (!p.onPress && !n.onPress) return null;
    const arrow = (b: typeof p) => (
      <Pressable
        onPress={b.onPress}
        disabled={!b.onPress}
        accessibilityRole="button"
        accessibilityLabel={b.a11y}
        accessibilityState={{ disabled: !b.onPress }}
        // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
        title={b.label}
        hitSlop={4}
        style={({ pressed }) => [styles.arrow, !b.onPress && { opacity: 0.3 }, pressed && { backgroundColor: theme.backgroundElement }]}>
        <LineIcon name={b.icon} color={theme.textSecondary} size={14} />
      </Pressable>
    );
    return (
      <View key={label} style={[styles.stepper, { borderColor: theme.backgroundSelected }]}>
        {arrow(p)}
        <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
          {label}
        </ThemedText>
        {arrow(n)}
      </View>
    );
  };
  const poll = buttons.filter((b) => b.onPress && POLL_KEYS.includes(b.key));
  const [pollOpen, setPollOpen] = useState(false);
  // Phones: shorter labels and one line that slides sideways if it still doesn't fit, never a second line.
  const narrow = useWindowDimensions().width < 560;
  if (!shown.length && !poll.length && !buttons.some((b) => b.onPress && STEP_KEYS.includes(b.key))) return null;
  const button = (b: { key: string; icon: LineIconName; label: string; a11y: string; onPress?: () => void }) => (
    <Pressable
      key={b.key}
      onPress={b.onPress}
      accessibilityRole="button"
      accessibilityLabel={b.a11y}
      hitSlop={4}
      style={({ pressed }) => [styles.button, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <LineIcon name={b.icon} color={theme.textSecondary} size={14} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {narrow && b.key === 'idea' ? 'Ideas' : b.label}
      </ThemedText>
    </Pressable>
  );
  return (
    <View style={{ marginBottom: Spacing.two, gap: Spacing.two }}>
      <Line narrow={narrow}>
        {stepper('Day', 'before', 'after')}
        {stepper('Time', 'up', 'down')}
        {shown.map(button)}
        {poll.length ? (
          <Pressable
            onPress={() => setPollOpen(!pollOpen)}
            accessibilityRole="button"
            accessibilityState={{ expanded: pollOpen }}
            accessibilityLabel={a.inPoll ? 'Poll choices' : 'Group vote'}
            hitSlop={4}
            style={({ pressed }) => [
              styles.button,
              { borderColor: pollOpen ? theme.textSecondary : theme.backgroundSelected },
              pressed && { backgroundColor: theme.backgroundElement },
            ]}>
            <LineIcon name="sliders" color={theme.textSecondary} size={14} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              {a.inPoll ? 'Poll' : narrow ? 'Vote' : 'Group vote'} {pollOpen ? '▴' : '▾'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Line>
      {pollOpen ? (
        <View style={[styles.menu, { borderColor: theme.backgroundSelected }]}>
          {poll.map((b) => (
            <Pressable
              key={b.key}
              onPress={() => {
                setPollOpen(false);
                b.onPress?.();
              }}
              accessibilityRole="button"
              accessibilityLabel={b.a11y}
              style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
              <LineIcon name={b.icon} color={theme.textSecondary} size={15} />
              <View style={{ flex: 1 }}>
                <ThemedText type="small" style={{ fontWeight: '600', color: theme.text }}>
                  {b.label}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {hints[b.key]}
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The action buttons: wrapping on wide screens, one sideways-scrolling line on phones. */
function Line({ narrow, children }: { narrow: boolean; children: React.ReactNode }) {
  if (!narrow) return <View style={[styles.row, { marginBottom: 0 }]}>{children}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, { flexWrap: 'nowrap', marginBottom: 0 }]}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 6,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 8, overflow: 'hidden' },
  arrow: { paddingHorizontal: 8, paddingVertical: 7 },
  round: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -Spacing.one,
  },
  confirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 16,
    height: 32,
    paddingHorizontal: Spacing.two + 2,
  },
  menu: { borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, alignSelf: 'flex-start', minWidth: 280, maxWidth: 420 },
  menuItem: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
});

/**
 * Edit and Delete as two small round icon buttons, shown with the map pin / paperclip / info icons at the
 * bottom of an opened plan so the row of moves above stays on one line. Delete asks once: it turns into a
 * red "Delete?" pill that must be tapped again.
 */
export function PlanManage({ title, onEdit, onDelete }: { title: string; onEdit?: () => void; onDelete?: () => void }) {
  const theme = useTheme();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);
  return (
    <>
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${title}`}
          // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
          title="Edit"
          hitSlop={6}
          style={({ pressed }) => [styles.round, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}
        >
          <LineIcon name="pencil" color={theme.textSecondary} size={16} />
        </Pressable>
      ) : null}
      {onDelete ? (
        confirming ? (
          <Pressable
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel={`Confirm delete ${title}`}
            hitSlop={6}
            style={[styles.confirm, { borderColor: Danger }]}
          >
            <LineIcon name="trash" color={Danger} size={14} />
            <ThemedText type="small" style={[styles.label, { color: Danger }]}>
              Delete?
            </ThemedText>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => setConfirming(true)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${title}`}
            // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
            title="Delete"
            hitSlop={6}
            style={({ pressed }) => [styles.round, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}
          >
            <LineIcon name="trash" color={Danger} size={16} />
          </Pressable>
        )
      ) : null}
    </>
  );
}

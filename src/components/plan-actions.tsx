import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
  /** Put this plan up against another one (an idea, or another plan that day): they become options. */
  onCompare?: () => void;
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
      label: 'Move to ideas',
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
      label: 'Reopen the poll',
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
      key: 'compare',
      icon: 'sliders',
      label: a.inPoll ? 'Add an idea to the poll' : 'Start a poll with…',
      a11y: `Start a poll: ${title} or another plan or idea`,
      onPress: a.onCompare,
    },
    {
      key: 'leave',
      icon: 'x',
      label: 'Remove from poll',
      a11y: `Take ${title} out of the options`,
      onPress: a.onLeaveOptions,
    },
  ];
  const shown = buttons.filter((b) => b.onPress);
  if (!shown.length) return null;
  return (
    <View style={styles.row}>
      {shown.map((b) => (
        <Pressable
          key={b.key}
          onPress={b.onPress}
          accessibilityRole="button"
          accessibilityLabel={b.a11y}
          hitSlop={4}
          style={({ pressed }) => [styles.button, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}
        >
          <LineIcon name={b.icon} color={theme.textSecondary} size={14} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
            {b.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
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

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, isIsoDate } from '@/lib/dates';
import type { MoveClash } from '@/lib/idea-date';
import { suggestDays, summarizeDays } from '@/lib/suggest-day';
import type { ItineraryItem } from '@/lib/types';

import { DateField } from './date-field';
import { ItemSheet } from './itinerary-views';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * "Which day?" for moving an idea onto the itinerary: every day of the trip in a scrolling list with the
 * towns and plans already on it, the best fits marked Suggested (more than one on a long trip). One tap moves it. Another date (or the only choice, when the trip has
 * no dates yet) goes through a date field.
 */
export function DayPicker({
  idea,
  items,
  days,
  onPick,
  onClose,
  note,
  action = 'Move to itinerary',
  clashFor,
  onResolve,
  canPoll = false,
}: {
  idea: ItineraryItem;
  items: ItineraryItem[];
  days: string[];
  onPick: (day: string) => void;
  onClose: () => void;
  /** The line under "Which day?" (default: moving this idea). */
  note?: string;
  /** The button under Another date. */
  action?: string;
  /**
   * Checks a picked day against what's already planned. A clash asks first, right here: make the two a poll,
   * replace the plan that's there (it goes back to Ideas) or keep both. Without it, a tap moves straight away.
   */
  clashFor?: (day: string) => MoveClash | null;
  onResolve?: (day: string, how: 'poll' | 'replace' | 'both', clash: MoveClash) => void;
  /** Offer "Make it a poll" on a clash. */
  canPoll?: boolean;
}) {
  const theme = useTheme();
  const dated = items.filter((i) => i.day);
  const summaries = summarizeDays(dated, days);
  // An idea with a date set is "Planned for" that day (it leads the list); else the best fits are Suggested.
  const planned = idea.details.ideaDay && days.includes(idea.details.ideaDay) ? idea.details.ideaDay : null;
  const suggested = planned ? [planned] : suggestDays(idea, items, days);
  const mark = planned ? 'Planned for' : 'Suggested';
  const outside = idea.details.ideaDay && !planned ? idea.details.ideaDay : '';
  const [other, setOther] = useState(days.length === 0 || !!outside);
  const [date, setDate] = useState(outside);
  const [clash, setClash] = useState<{ day: string; clash: MoveClash } | null>(null);
  const pick = (day: string) => {
    const found = clashFor?.(day);
    if (found && onResolve) setClash({ day, clash: found });
    else onPick(day);
  };

  const dayNo = (day: string) => days.indexOf(day) + 1;
  const row = (s: (typeof summaries)[number], n: number) => {
    const isSuggested = suggested.includes(s.day);
    const what = [s.places.join(', '), s.count ? `${s.count} ${s.count === 1 ? 'plan' : 'plans'}` : 'Free day'].filter(Boolean).join(' · ');
    return (
      <Pressable
        key={s.day}
        onPress={() => pick(s.day)}
        accessibilityRole="button"
        accessibilityLabel={`Day ${dayNo(s.day)}, ${formatDay(s.day)}${isSuggested ? `, ${mark.toLowerCase()}` : ''}. ${what}`}
        style={({ pressed }) => [
          styles.row,
          n > 0 && { borderTopWidth: 1, borderColor: theme.backgroundSelected },
          isSuggested && { backgroundColor: theme.backgroundElement },
          pressed && { backgroundColor: theme.backgroundSelected },
        ]}>
        <View style={{ flex: 1, gap: 1 }}>
          <ThemedText type="smallBold">
            Day {dayNo(s.day)} · {formatDay(s.day)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {what}
          </ThemedText>
        </View>
        {isSuggested ? (
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {mark}
          </ThemedText>
        ) : null}
      </Pressable>
    );
  };
  // Longer trips: the suggested days also sit above the full list, so they're seen without scrolling.
  const pinned = days.length > 5 ? summaries.filter((s) => suggested.includes(s.day)) : [];

  if (clash && onResolve) {
    const { day, clash: c } = clash;
    const inPoll = c.set.length > 1;
    const choices: { how: 'poll' | 'replace' | 'both'; label: string; note: string }[] = [
      ...(canPoll
        ? [{ how: 'poll' as const, label: inPoll ? 'Add it to the poll' : 'Make it a poll', note: inPoll ? 'It joins the options for everyone to vote on.' : c.kind === 'stay' ? `${idea.title} and ${c.other.title} become options for the same nights.` : `${idea.title} and ${c.other.title} become options to vote on.` }]
        : []),
      { how: 'replace', label: inPoll ? 'Replace the poll' : `Replace ${c.other.title}`, note: inPoll ? 'Its options go back to Ideas.' : `${c.other.title} goes back to Ideas.` },
      { how: 'both', label: 'Keep both', note: 'Move it anyway and sort it out later.' },
    ];
    return (
      <ItemSheet onClose={onClose}>
        <View style={[styles.panel, { backgroundColor: theme.background }]}>
          <View style={{ gap: 2 }}>
            <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
              {c.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {c.detail}
            </ThemedText>
          </View>
          <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>
            {choices.map((o, n) => (
              <Pressable
                key={o.how}
                onPress={() => onResolve(day, o.how, c)}
                accessibilityRole="button"
                accessibilityLabel={`${o.label}. ${o.note}`}
                style={({ pressed }) => [
                  styles.row,
                  n > 0 && { borderTopWidth: 1, borderColor: theme.backgroundSelected },
                  pressed && { backgroundColor: theme.backgroundSelected },
                ]}>
                <View style={{ flex: 1, gap: 1 }}>
                  <ThemedText type="smallBold">{o.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {o.note}
                  </ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setClash(null)} hitSlop={8} accessibilityRole="button" style={styles.other}>
            <ThemedText type="small" themeColor="textSecondary">
              ‹ Pick another day
            </ThemedText>
          </Pressable>
        </View>
      </ItemSheet>
    );
  }

  return (
    <ItemSheet onClose={onClose}>
      <View style={[styles.panel, { backgroundColor: theme.background }]}>
        <View style={{ gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            Which day?
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {note ?? `Moving ${idea.title} to the itinerary${idea.time ? '' : '. Add a time later if you like'}.`}
          </ThemedText>
        </View>

        {summaries.length ? (
          <View style={{ gap: Spacing.two }}>
            {pinned.length ? (
              <>
                <ThemedText type="smallBold">{mark}</ThemedText>
                <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>{pinned.map((s, n) => row(s, n))}</View>
                <ThemedText type="smallBold" style={{ marginTop: Spacing.one }}>
                  All days
                </ThemedText>
              </>
            ) : null}
            <ScrollView style={[styles.list, { borderColor: theme.backgroundSelected }]} nestedScrollEnabled>
              {summaries.map((s, n) => row(s, n))}
            </ScrollView>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            This trip has no dates yet. Pick one and it starts the itinerary.
          </ThemedText>
        )}

        {other ? (
          <View style={{ gap: Spacing.two }}>
            {/* A row: the date field grows sideways (flexBasis 0), which in a column squashed it under the button. */}
            <View style={{ flexDirection: 'row' }}>
              <DateField label={days.length ? 'Another date' : 'Date'} value={date} onChange={setDate} />
            </View>
            <View style={{ alignSelf: 'flex-start' }}>
              <Button label={action} disabled={!isIsoDate(date)} onPress={() => pick(date)} />
            </View>
          </View>
        ) : (
          <Pressable onPress={() => setOther(true)} hitSlop={8} accessibilityRole="button" style={styles.other}>
            <LineIcon name="calendarPlus" color={theme.textSecondary} size={15} />
            <ThemedText type="small" themeColor="textSecondary">
              Another date
            </ThemedText>
          </Pressable>
        )}
      </View>
    </ItemSheet>
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.three, borderRadius: 18, padding: Spacing.four },
  // Long trips scroll inside the list (about seven days showing) so Another date stays in view.
  list: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', maxHeight: 400, flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  other: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2, alignSelf: 'flex-start' },
});

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ItemCost } from '@/lib/budget';
import { addressOfGoogle, addressOfOurs, useAddressSuggestions } from '@/lib/address-search';
import { LIMITS } from '@/lib/limits';
import { shortName } from '@/lib/profile';
import type { NewItem } from '@/lib/store';
import type { ItineraryItem, User } from '@/lib/types';

import { DateField } from './date-field';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Avatar } from './avatar';

/** Phone-width: plan details stack each label above its value. */
export const useNarrow = () => useWindowDimensions().width < 560;

/** A new price for a plan, or null to take it off. */
export type PriceDraft = { amount: number; currency: string; perPerson: boolean } | null;

/** How a flight or stay was paid when not in cash (saved on the plan, not with the private price). */
export type PayDraft = Pick<ItineraryItem['details'], 'paidWith' | 'pointsUsed'>;

/** The ways a plan can be paid besides cash: miles for flights; points or a free night for stays. */
export function payChoices(item: Pick<ItineraryItem, 'category' | 'subtype'>): { label: string; value: '' | 'points' | 'free-night' }[] {
  if (item.category === 'travel' && item.subtype === 'flight') return [{ label: 'Cash', value: '' }, { label: 'Miles', value: 'points' }];
  if (item.category === 'stay') return [{ label: 'Cash', value: '' }, { label: 'Points', value: 'points' }, { label: 'Free night', value: 'free-night' }];
  return [];
}

/** "60,000 miles", "Points", "Free night", or undefined for cash. */
export function payLabel(item: Pick<ItineraryItem, 'category' | 'subtype' | 'details'>): string | undefined {
  const d = item.details;
  if (d.paidWith === 'free-night') return 'Free night';
  if (d.paidWith !== 'points') return undefined;
  const word = item.category === 'travel' ? 'miles' : 'points';
  return d.pointsUsed ? `${d.pointsUsed.toLocaleString('en-US')} ${word}` : `Paid with ${word}`;
}

/**
 * What an opened plan can change in place, without the Edit pop-up. Left out for people who can't
 * change the plan (viewers, and contributors on anything but their own ideas). Each change saves
 * straight away; the trip page shows Undo.
 */
export type InlineEdit = {
  /** Saves the plan with these fields changed. `what` names the change for the Undo toast. */
  save: (input: NewItem, what: string) => void;
  /**
   * Saves or clears the price (planners only: prices are private to them). `price` undefined leaves it as
   * it is; `pay` (paid with points or a free night) saves on the plan in the same change, for one Undo.
   */
  savePrice?: (price: PriceDraft | undefined, what: string, pay?: PayDraft) => void;
  /** Currency for a new price. */
  currency: string;
  /** Everyone on the trip, for "Who's doing this" (planners only, and only with 2+ people). */
  people?: User[];
  /** Budget guests (not on Getmethere), picked per plan beside people (planners only). */
  guests?: PlanGuest[];
  /** Dates and times can change (planners, on plans that are on a day). */
  when?: boolean;
  /** The trip's days, so a date is one tap ("Day 3 · Sun, Apr 4"); other dates still go through a date field. */
  days?: string[];
  /** Ideas: the trip days it'd fit best (same town, lighter days), marked on the date tiles. */
  suggested?: string[];
  /** Opens the full form, for the type, name, place or route. */
  full?: () => void;
};

/** A budget guest as Who's going shows them: their name, who they're with, and whether they're on this plan. */
export type PlanGuest = { id: string; name: string; hostName: string; on: boolean };

/** The fields of a plan as a NewItem, with some changed. */
export const withChanges = (i: ItineraryItem, patch: Partial<NewItem>, details: Partial<ItineraryItem['details']> = {}): NewItem => ({
  category: i.category,
  subtype: i.subtype,
  title: i.title,
  day: i.day,
  time: i.time,
  details: { ...i.details, ...details },
  ...patch,
});

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMin = (m: number) => {
  const c = Math.min(Math.max(Math.round(m), 0), 23 * 60 + 59);
  return `${String(Math.floor(c / 60)).padStart(2, '0')}:${String(c % 60).padStart(2, '0')}`;
};
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const validDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const validTime = (s: string) => /^\d{2}:\d{2}$/.test(s) && toMin(s) < 24 * 60 && Number(s.slice(3, 5)) < 60;

/**
 * A new start for a plan. The plan keeps its length: a 3-night stay moved a day still has 3 nights, and
 * a 2-hour dinner moved to 8pm still ends at 10pm.
 */
export function moveStart(item: ItineraryItem, day: string, time: string): NewItem {
  const d = item.details;
  const shift = item.day ? dayDiff(item.day, day) : 0;
  const endDay = d.endDay ? addDays(d.endDay, shift) : d.endDay;
  const sameDayEnd = !!d.endTime && !!item.time && !!time && (!d.endDay || d.endDay === item.day);
  const endTime = sameDayEnd ? fromMin(toMin(d.endTime!) + toMin(time) - toMin(item.time!)) : d.endTime;
  // Times someone sets themselves are no longer the planner's guess.
  return withChanges(item, { day, time: time || null }, { endDay, endTime, sortAt: undefined, timesTypical: undefined, flightTbd: undefined });
}

/**
 * A new end for a plan, or an error to show. Travel may land up to 26 hours "earlier" in local time
 * (crossing the date line), as in the full form.
 */
export function moveEnd(item: ItineraryItem, endDay: string, endTime: string): NewItem | string {
  const start = item.day ? Date.parse(`${item.day}T${item.time || '00:00'}:00Z`) : null;
  const end = Date.parse(`${endDay || item.day}T${endTime || '23:59'}:00Z`);
  const slack = item.category === 'travel' ? 26 * 3600000 : 0;
  if (start !== null && end + slack < start) return 'That’s before it starts.';
  const multi = !!endDay && endDay !== item.day;
  return withChanges(item, {}, { endDay: multi ? endDay : undefined, endTime: endTime || undefined, timesTypical: undefined, flightTbd: undefined });
}

/**
 * One label/value line of an opened plan that can be changed in place. Tap it and the editor opens right
 * there; it saves when you tap Done, press Enter, tap another line or close the plan. Escape cancels.
 */
export function EditableRow({
  label,
  value,
  placeholder,
  open,
  onOpen,
  children,
}: {
  label: string;
  value?: string;
  /** Shown in grey when there's no value yet, e.g. "Add a price". */
  placeholder: string;
  open: boolean;
  onOpen: () => void;
  /** The editor, shown while open. */
  children: ReactNode;
}) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  const narrow = useNarrow();
  if (open) {
    return (
      <View style={[styles.editing, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onOpen}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}: ${value}. Change it` : placeholder}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title={value ? `Change ${label.toLowerCase()}` : undefined}
      style={({ pressed }) => [styles.row, (hover || pressed) && { backgroundColor: theme.backgroundElement }]}>
      {narrow ? (
        // Phones: the label sits small above its value, so the value gets the full width.
        <View style={styles.value}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.stackLabel}>
            {label}
          </ThemedText>
          <ThemedText type="small" themeColor={value ? undefined : 'textSecondary'}>
            {value || placeholder}
          </ThemedText>
        </View>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
            {label}
          </ThemedText>
          <ThemedText type="small" themeColor={value ? undefined : 'textSecondary'} style={styles.value}>
            {value || placeholder}
          </ThemedText>
        </>
      )}
      <View style={{ opacity: hover || Platform.OS !== 'web' ? 1 : 0.45 }}>
        <LineIcon name={value ? 'pencil' : 'plus'} color={theme.textSecondary} size={13} />
      </View>
    </Pressable>
  );
}

/**
 * A street address on an opened plan. Tapping the address opens directions in Maps (Apple Maps on iPhones,
 * Google Maps elsewhere); the pencil beside it changes it in place, for people who can edit the plan. An
 * address found for the plan's place (not typed for this plan) says it's from OpenStreetMap.
 */
export function AddressRow({
  label,
  value,
  found,
  directions,
  open,
  onOpen,
  children,
}: {
  label: string;
  value: string;
  /** Borrowed from the place's OpenStreetMap details rather than saved on the plan. */
  found?: boolean;
  /** The Maps link the address opens. */
  directions: string;
  open: boolean;
  /** Left out for people who can't change the plan. */
  onOpen?: () => void;
  /** The editor, shown while open. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const [hover, setHover] = useState(false);
  const narrow = useNarrow();
  if (open && onOpen) {
    return (
      <View style={[styles.editing, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {children}
      </View>
    );
  }
  const link = (
    <Pressable
      onPress={() => void Linking.openURL(directions)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}. Get directions in Maps`}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title="Get directions in Maps"
      style={styles.value}>
      <ThemedText type="small" selectable={false} style={{ textDecorationLine: hover ? 'underline' : 'none' }}>
        {value}
        {found ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
            {'  '}OpenStreetMap
          </ThemedText>
        ) : null}
      </ThemedText>
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {narrow ? (
        <View style={styles.value}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.stackLabel}>
            {label}
          </ThemedText>
          {link}
        </View>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
            {label}
          </ThemedText>
          {link}
        </>
      )}
      <Pressable
        onPress={() => void Linking.openURL(directions)}
        accessibilityRole="link"
        accessibilityLabel={`Directions to ${value}`}
        hitSlop={6}
        // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
        title="Directions"
        style={{ opacity: 0.7 }}>
        <LineIcon name="pin" color={theme.textSecondary} size={13} />
      </Pressable>
      {onOpen ? (
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Change ${label.toLowerCase()}`}
          hitSlop={6}
          // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
          title={`Change ${label.toLowerCase()}`}
          style={{ opacity: Platform.OS === 'web' ? 0.6 : 1 }}>
          <LineIcon name="pencil" color={theme.textSecondary} size={13} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Saves a draft once when the editor closes (Done, Enter, another line, the plan closing), unless it was
 * cancelled or nothing changed. Returns the draft, its setter, and finish(save?).
 */
function useDraft<T>(initial: T, commit: (v: T) => string | void, close: () => void) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  // The latest values, for saving as the editor closes (an effect's cleanup sees only the first render's).
  const latest = useRef({ draft: initial, initial, commit, done: false });
  useEffect(() => {
    Object.assign(latest.current, { draft, initial, commit });
  });
  const save = (): true | string => {
    const l = latest.current;
    if (l.done) return true;
    if (JSON.stringify(l.draft) === JSON.stringify(l.initial)) {
      l.done = true;
      return true;
    }
    const problem = l.commit(l.draft);
    if (problem) return problem;
    l.done = true;
    return true;
  };
  // Closing the plan (or opening another line) saves what was typed.
  useEffect(() => {
    const l = latest.current;
    return () => {
      if (l.done || JSON.stringify(l.draft) === JSON.stringify(l.initial)) return;
      l.done = true;
      l.commit(l.draft);
    };
  }, []);
  const finish = (keep: boolean) => {
    if (!keep) latest.current.done = true;
    else {
      // Save what's on screen now (the effect above may not have run since the last keystroke).
      Object.assign(latest.current, { draft });
      const r = save();
      if (r !== true) {
        setError(r);
        return;
      }
    }
    close();
  };
  return { draft, setDraft: (v: T) => (setError(null), setDraft(v)), finish, error };
}

/** Done / Cancel under an editor. */
function EditorFoot({ finish, error }: { finish: (keep: boolean) => void; error: string | null }) {
  return (
    <View style={styles.foot}>
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F', flex: 1 }}>
          {error}
        </ThemedText>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <Pressable onPress={() => finish(false)} hitSlop={8} accessibilityRole="button">
        <ThemedText type="small" themeColor="textSecondary">
          Cancel
        </ThemedText>
      </Pressable>
      <Pressable onPress={() => finish(true)} hitSlop={8} accessibilityRole="button">
        <ThemedText type="smallBold">Done</ThemedText>
      </Pressable>
    </View>
  );
}

/** Escape cancels, Enter saves (web). */
const keys = (finish: (keep: boolean) => void, enter = true) =>
  Platform.OS === 'web'
    ? {
        onKeyPress: (e: { nativeEvent: { key: string; shiftKey?: boolean } }) => {
          if (e.nativeEvent.key === 'Escape') finish(false);
          if (enter && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) finish(true);
        },
      }
    : {};

const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
const TILE = 58;
const GAP = 6;

/**
 * A date picked from the trip's days in one tap: a sideways row of same-size day tiles (weekday, date,
 * month; "Day 3" under it), the picked one scrolled into view, a suggested day marked with a dot. "Other"
 * opens a date field for anything outside the trip; `none` adds a "No date" tile first. `after` keeps only
 * later days (a check-out). Without trip days it's just the date field.
 */
export function DayChoice({
  label,
  value,
  onChange,
  days,
  after,
  none,
  suggested,
  soft,
}: {
  /** The picked day as an accent outline rather than solid (a second-level choice). */
  soft?: boolean;
  label: string;
  value: string;
  onChange: (v: string) => void;
  days?: string[];
  after?: string;
  none?: string;
  /** Days to mark as a good fit (a dot and a note), e.g. the same town's days for an idea. */
  suggested?: string[];
}) {
  const theme = useTheme();
  const all = days ?? [];
  const choices = all.filter((d) => !after || d > after);
  const [other, setOther] = useState(!!value && !choices.includes(value));
  const scroller = useRef<ScrollViewInstance>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [x, setX] = useState(0);
  const overflows = rowWidth > 0 && contentWidth > rowWidth + 4;
  const picked = choices.indexOf(value);
  // Open with the picked day (or the first suggested one) in view.
  const focus = picked >= 0 ? picked : choices.findIndex((d) => suggested?.includes(d));
  useEffect(() => {
    if (focus > 1) scroller.current?.scrollTo({ x: (focus + (none ? 1 : 0) - 1) * (TILE + GAP), animated: false });
    // Only on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!choices.length) return <DateField label={label || 'Date'} value={value} onChange={onChange} min={after || undefined} />;

  const tile = (key: string, on: boolean, onPress: () => void, a11y: string, lines: [string, string, string], dot = false) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.tile,
        soft
          ? { borderColor: on ? Accent : theme.backgroundSelected, borderWidth: on ? 1.5 : undefined, backgroundColor: pressed ? theme.backgroundSelected : theme.background }
          : { borderColor: on ? theme.text : theme.backgroundSelected, backgroundColor: on ? theme.text : pressed ? theme.backgroundSelected : theme.background },
      ]}>
      <ThemedText style={[styles.tileSmall, { color: on ? (soft ? Accent : theme.background) : theme.textSecondary }]}>{lines[0]}</ThemedText>
      <ThemedText style={[styles.tileBig, { color: on ? (soft ? Accent : theme.background) : theme.text }]}>{lines[1]}</ThemedText>
      <ThemedText style={[styles.tileSmall, { color: on ? (soft ? Accent : theme.background) : theme.textSecondary }]}>{lines[2]}</ThemedText>
      {dot ? <View style={[styles.dot, { backgroundColor: on && !soft ? theme.background : Accent }]} /> : null}
    </Pressable>
  );
  // Pages by whole tiles, so a date never ends up cut in half at the edge.
  const arrow = (dir: 1 | -1) => {
    const end = dir < 0 ? x <= 4 : x + rowWidth >= contentWidth - 4;
    const step = Math.max(1, Math.floor(rowWidth / (TILE + GAP)) - 1) * (TILE + GAP);
    return (
      <Pressable
        onPress={() => scroller.current?.scrollTo({ x: Math.max(0, Math.round((x + dir * step) / (TILE + GAP)) * (TILE + GAP)), animated: true })}
        disabled={end}
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'Earlier days' : 'Later days'}
        hitSlop={6}
        style={[styles.arrow, { borderColor: theme.backgroundSelected, backgroundColor: theme.background, opacity: end ? 0.35 : 1 }]}>
        <ThemedText style={{ fontSize: 18, lineHeight: 20, color: theme.text }}>{dir < 0 ? '‹' : '›'}</ThemedText>
      </Pressable>
    );
  };
  const dayNo = (d: string) => all.indexOf(d) + 1;
  const firstSuggested = choices.find((d) => suggested?.includes(d));
  const summary = other
    ? 'Another date'
    : value && picked >= 0
      ? `Day ${dayNo(value)} · ${part(value, { weekday: 'long', month: 'short', day: 'numeric' })}`
      : none && !value
        ? none
        : '';
  return (
    <View style={{ gap: Spacing.one + 2, minWidth: 0, flexBasis: '100%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' }}>
        {label ? <ThemedText type="smallBold">{label}</ThemedText> : null}
        {summary ? (
          <ThemedText type="small" themeColor="textSecondary">
            {summary}
          </ThemedText>
        ) : null}
      </View>
      {/* ‹ tiles › : the arrows sit beside the row, never over a date, and only when there's more to see. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
        {overflows ? arrow(-1) : null}
        <ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          style={{ flex: 1 }}
          onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
          onContentSizeChange={(w) => setContentWidth(w)}
          onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
          contentContainerStyle={{ gap: GAP, paddingBottom: 2 }}>
        {none ? tile('none', !value && !other, () => (setOther(false), onChange('')), none, ['', '–', none.replace(/^No /, 'No ')]) : null}
        {choices.map((d) =>
          tile(
            d,
            !other && d === value,
            () => (setOther(false), onChange(d)),
            `Day ${dayNo(d)}, ${part(d, { weekday: 'long', month: 'long', day: 'numeric' })}${suggested?.includes(d) ? ', suggested' : ''}`,
            [part(d, { weekday: 'short' }), part(d, { day: 'numeric' }), part(d, { month: 'short' })],
            !!suggested?.includes(d),
          ),
        )}
        {tile('other', other, () => setOther(true), 'Another date', ['', '…', 'Other'])}
        </ScrollView>
        {overflows ? arrow(1) : null}
      </View>
      {firstSuggested && !other && value !== firstSuggested ? (
        <Pressable onPress={() => onChange(firstSuggested)} hitSlop={6} accessibilityRole="button" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
          <View style={[styles.dot, { position: 'relative', bottom: 0, backgroundColor: Accent }]} />
          <ThemedText type="small" themeColor="textSecondary">
            Suggested: Day {dayNo(firstSuggested)}, {part(firstSuggested, { weekday: 'short', month: 'short', day: 'numeric' })}
          </ThemedText>
        </Pressable>
      ) : null}
      {other ? (
        <View style={{ flexDirection: 'row' }}>
          <DateField label="Date" value={value} onChange={onChange} min={after || undefined} />
        </View>
      ) : null}
    </View>
  );
}

/** Date and time of a start or an end. */
export function WhenEditor({
  day,
  time,
  dayLabel,
  timeLabel,
  showDay,
  days,
  after,
  commit,
  close,
}: {
  day: string;
  time: string;
  dayLabel: string;
  timeLabel: string;
  /** False for a same-day end (only the time). */
  showDay: boolean;
  /** The trip's days, offered as one-tap choices. */
  days?: string[];
  /** Only days after this one (an end). */
  after?: string;
  commit: (day: string, time: string) => string | void;
  close: () => void;
}) {
  const { draft, setDraft, finish, error } = useDraft({ day, time }, (v) => {
    if (showDay && !validDay(v.day)) return 'Pick a date.';
    if (v.time && !validTime(v.time)) return 'Pick a time, like 14:30.';
    return commit(v.day, v.time);
  }, close);
  return (
    // Enter in a web date or time box saves; Escape cancels.
    <View
      // @ts-expect-error onKeyDown is a web-only View prop.
      onKeyDown={Platform.OS === 'web' ? (e: KeyboardEvent) => (e.key === 'Enter' ? finish(true) : e.key === 'Escape' ? finish(false) : undefined) : undefined}
      style={{ gap: Spacing.two }}>
      <View style={styles.pair}>
        {showDay ? <DayChoice label={dayLabel} value={draft.day} days={days} after={after} onChange={(v) => setDraft({ ...draft, day: v })} /> : null}
        <DateField label={timeLabel} mode="time" value={draft.time} onChange={(v) => setDraft({ ...draft, time: v })} />
      </View>
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

/**
 * The date an idea is meant for (and a stay's check-out). Optional: the idea stays in Ideas either way, and
 * an empty date takes it off.
 */
export function IdeaDateEditor({
  day,
  endDay,
  endLabel,
  days,
  suggested,
  commit,
  close,
}: {
  day: string;
  endDay: string;
  /** The trip's days, offered as one-tap choices. */
  days?: string[];
  suggested?: string[];
  /** "Check-out" for a stay; null hides the end date. */
  endLabel: string | null;
  commit: (day: string, endDay: string) => string | void;
  close: () => void;
}) {
  const { draft, setDraft, finish, error } = useDraft({ day, endDay }, (v) => {
    if (v.day && !validDay(v.day)) return 'Pick a date.';
    if (v.endDay && !validDay(v.endDay)) return 'Pick a check-out date.';
    if (v.endDay && !v.day) return 'Add the first date too.';
    if (v.endDay && v.endDay <= v.day) return 'Check-out is before check-in.';
    return commit(v.day, v.endDay);
  }, close);
  return (
    <View
      // @ts-expect-error onKeyDown is a web-only View prop.
      onKeyDown={Platform.OS === 'web' ? (e: KeyboardEvent) => (e.key === 'Enter' ? finish(true) : e.key === 'Escape' ? finish(false) : undefined) : undefined}
      style={{ gap: Spacing.two }}>
      <View style={styles.pair}>
        <DayChoice
          // A single date sits under the row's own "Date" label; a stay names both ends.
          label={endLabel ? 'Check-in' : ''}
          value={draft.day}
          days={days}
          suggested={suggested}
          none="No date"
          // A new check-in keeps the stay's length where it can; a check-out before it is cleared.
          onChange={(v) => setDraft({ day: v, endDay: v && draft.endDay > v ? draft.endDay : '' })}
        />
        {endLabel && draft.day ? (
          <DayChoice label={endLabel} value={draft.endDay} days={days} after={draft.day} onChange={(v) => setDraft({ ...draft, endDay: v })} />
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        It stays in Ideas. Move it to the itinerary when it&apos;s decided.
      </ThemedText>
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

export type CancelPolicy = { freeCancelUntil?: string; refundable?: boolean; nonRefundable?: boolean };

/** A stay's cancellation as one short line: "Free until Mon, Jan 12", "Free cancellation", "Non-refundable". */
export function cancelLabel(d: CancelPolicy): string | undefined {
  if (d.nonRefundable) return 'Non-refundable';
  if (d.freeCancelUntil && validDay(d.freeCancelUntil)) return `Free until ${part(d.freeCancelUntil, { weekday: 'short', month: 'short', day: 'numeric' })}`;
  if (d.refundable) return 'Free cancellation';
  return undefined;
}

/**
 * A stay's cancellation: free until a date, free (no date), or non-refundable. Price watch only watches
 * stays that can still be cancelled for free (src/lib/price-watch-rules.ts).
 */
export function CancellationEditor({
  value,
  before,
  commit,
  close,
}: {
  value: CancelPolicy;
  /** Check-in: the free cancellation date can't be after it. */
  before?: string;
  commit: (v: CancelPolicy) => string | void;
  close: () => void;
}) {
  const start: 'date' | 'free' | 'none' | '' = value.nonRefundable ? 'none' : value.freeCancelUntil ? 'date' : value.refundable ? 'free' : '';
  const { draft, setDraft, finish, error } = useDraft({ mode: start, day: value.freeCancelUntil ?? '' }, (v) => {
    if (v.mode === 'date' && !validDay(v.day)) return 'Pick the last day to cancel for free.';
    if (v.mode === 'date' && before && v.day > before) return 'That’s after check-in.';
    return commit(
      v.mode === 'date' ? { freeCancelUntil: v.day } : v.mode === 'free' ? { refundable: true } : v.mode === 'none' ? { nonRefundable: true } : {},
    );
  }, close);
  const pick = (mode: typeof start) => setDraft({ ...draft, mode: draft.mode === mode ? '' : mode });
  const theme = useTheme();
  const pill = (mode: typeof start, label: string) => {
    const on = draft.mode === mode;
    return (
      <Pressable
        key={mode}
        onPress={() => pick(mode)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        style={[styles.choice, { borderColor: on ? theme.text : theme.backgroundSelected, backgroundColor: on ? theme.text : 'transparent' }]}>
        <ThemedText type="small" style={{ color: on ? theme.background : theme.text, fontWeight: on ? '600' : '400' }}>
          {label}
        </ThemedText>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 }}>
        {pill('date', 'Free until a date')}
        {pill('free', 'Free, no date')}
        {pill('none', 'Non-refundable')}
      </View>
      {draft.mode === 'date' ? (
        <View style={[styles.pair, { maxWidth: 320 }]}>
          <DateField label="Last day to cancel for free" value={draft.day} max={before} onChange={(day) => setDraft({ ...draft, day })} />
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        While it can be cancelled for free, we check the rate every day and tell you if it drops.
      </ThemedText>
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

/** One line of text (confirmation number) or a few (notes). Empty takes it off. */
export function TextEditor({
  value,
  multiline,
  maxLength,
  placeholder,
  commit,
  close,
}: {
  value: string;
  multiline?: boolean;
  maxLength: number;
  placeholder: string;
  commit: (v: string) => void;
  close: () => void;
}) {
  const theme = useTheme();
  const { draft, setDraft, finish, error } = useDraft(value, (v) => commit(v.trim()), close);
  return (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        autoFocus
        value={draft}
        onChangeText={setDraft}
        multiline={multiline}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        onSubmitEditing={multiline ? undefined : () => finish(true)}
        {...keys(finish, !multiline)}
        style={[styles.input, multiline && styles.multi, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

/**
 * A street address that suggests as you type: our places first, then Google's (addresses and places), the
 * same search as adding a plan. Picking one fills the box with its street address (from OpenStreetMap, so
 * it can be kept); anything typed by hand saves as it is. Empty takes the address off.
 */
export function AddressEditor({
  value,
  near,
  withName,
  placeholder = 'Street address or place',
  commit,
  close,
}: {
  value: string;
  /** The town this end of the plan is in ("Carlsbad"), so places there come first. */
  near?: string;
  /** Put a picked place's name in front of its address (a drive's Departs from), not just the street. */
  withName?: boolean;
  placeholder?: string;
  commit: (v: string) => void;
  close: () => void;
}) {
  const theme = useTheme();
  const { draft, setDraft, finish, error } = useDraft(value, (v) => commit(v.trim()), close);
  // The text a pick put in the box: no list for it until something new is typed.
  const [settled, setSettled] = useState<string | null>(value || null);
  const [finding, setFinding] = useState(false);
  const pickSeq = useRef(0);
  const s = useAddressSuggestions(draft, draft !== settled, near);
  const list = draft.trim().length >= 3 && draft !== settled && (s.ours.length > 0 || s.google.length > 0 || s.moreFromGoogle);

  const pick = (label: string, resolve: () => Promise<string>) => {
    const seq = ++pickSeq.current;
    setSettled(label);
    setDraft(label);
    setFinding(true);
    void resolve()
      .catch(() => label)
      .then((text) => {
        if (pickSeq.current !== seq) return; // Typed again (or picked another) meanwhile.
        setFinding(false);
        setSettled(text);
        setDraft(text);
      });
  };
  const option = ({ pressed }: { pressed: boolean }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null];

  return (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        autoFocus
        value={draft}
        onChangeText={(v) => {
          pickSeq.current++;
          setFinding(false);
          setDraft(v);
        }}
        maxLength={ADDRESS_LIMIT}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        onSubmitEditing={() => finish(true)}
        {...keys(finish)}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      {list ? (
        <View style={[styles.suggest, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          {s.ours.map((p) => (
            <Pressable
              key={`ours:${p.placeKey}`}
              onPress={() => pick(p.name, () => addressOfOurs(p, !!withName))}
              accessibilityLabel={`${p.name}${p.location ? `, ${p.location}` : ''}`}
              style={option}>
              <ThemedText type="small" numberOfLines={1}>
                {p.name}
              </ThemedText>
              {p.location ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.optionDetail}>
                  {p.location}
                </ThemedText>
              ) : null}
            </Pressable>
          ))}
          {s.google.length > 0 && s.ours.length > 0 ? <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} /> : null}
          {s.google.map((g) => (
            <Pressable
              key={`google:${g.placeId}`}
              onPress={() => {
                const token = s.takeSession();
                pick(g.name, () => addressOfGoogle(g, token, !!withName));
              }}
              style={option}>
              <ThemedText type="small" numberOfLines={1}>
                {g.name}
              </ThemedText>
              {g.detail ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.optionDetail}>
                  {g.detail}
                </ThemedText>
              ) : null}
            </Pressable>
          ))}
          {s.moreFromGoogle && s.google.length === 0 ? (
            <Pressable onPress={s.askGoogle} accessibilityRole="button" style={option}>
              <ThemedText type="small" style={{ color: Accent }}>
                Not here? Search Google
              </ThemedText>
            </Pressable>
          ) : null}
          {s.google.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.poweredBy}>
              Suggestions from Google
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {finding ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.optionDetail}>
          Finding the street address…
        </ThemedText>
      ) : null}
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

/**
 * A plan's address as a small second line under the time it goes with ("Departs Fri at 7:00 AM", then where
 * from). Tap the address for directions; the pencil changes it in place. An empty one ("Add departure
 * address") shows only to someone filling in the plan. Lines up with the values above it.
 */
export function AddressSubline({
  label,
  value,
  placeholder,
  found,
  directions,
  open,
  onOpen,
  children,
}: {
  /** What the line is ("Departs from"), for screen readers and the editor's heading. */
  label: string;
  value: string;
  placeholder: string;
  found?: boolean;
  directions: string;
  open: boolean;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const theme = useTheme();
  // Hover belongs to what's shown: saving an address swaps the line without a hover-out.
  const [hoverOn, setHoverOn] = useState<string | null>(null);
  const hover = hoverOn === value;
  const setHover = (on: boolean) => setHoverOn(on ? value : null);
  const narrow = useNarrow();
  if (open && onOpen) {
    return (
      <View style={[styles.editing, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {children}
      </View>
    );
  }
  const indent = narrow ? null : { paddingLeft: 6 + 112 + Spacing.three };
  if (!value) {
    return (
      <Pressable
        onPress={onOpen}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        accessibilityRole="button"
        accessibilityLabel={placeholder}
        style={({ pressed }) => [styles.row, styles.subRow, indent, (hover || pressed) && { backgroundColor: theme.backgroundElement }]}>
        <LineIcon name="pin" color={theme.textSecondary} size={12} />
        <ThemedText type="small" themeColor="textSecondary" style={[styles.value, styles.subText]}>
          {placeholder}
        </ThemedText>
        <View style={{ opacity: hover || Platform.OS !== 'web' ? 1 : 0.45 }}>
          <LineIcon name="plus" color={theme.textSecondary} size={13} />
        </View>
      </Pressable>
    );
  }
  return (
    <View style={[styles.row, styles.subRow, indent]}>
      <Pressable
        onPress={() => void Linking.openURL(directions)}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        accessibilityRole="link"
        accessibilityLabel={`${label}: ${value}. Get directions in Maps`}
        // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
        title="Get directions in Maps"
        style={[styles.value, { flexDirection: 'row', alignItems: 'center', gap: Spacing.two }]}>
        <LineIcon name="pin" color={theme.textSecondary} size={12} />
        <ThemedText type="small" themeColor="textSecondary" selectable={false} style={[styles.subText, { flex: 1, textDecorationLine: hover ? 'underline' : 'none' }]}>
          {value}
          {found ? <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>{'  '}OpenStreetMap</ThemedText> : null}
        </ThemedText>
      </Pressable>
      {onOpen ? (
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Change ${label.toLowerCase()}`}
          hitSlop={6}
          // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
          title={`Change ${label.toLowerCase()}`}
          style={{ opacity: Platform.OS === 'web' ? 0.6 : 1 }}>
          <LineIcon name="pencil" color={theme.textSecondary} size={13} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Amount, and whether it's the total or each person's. An empty amount takes the price off. Flights and
 * stays also say how they were paid: cash, miles/points (with how many, the amount then being taxes and
 * fees) or a free night certificate.
 */
export function PriceEditor({
  cost,
  currency,
  item,
  commit,
  close,
}: {
  cost?: ItemCost;
  currency: string;
  /** The plan, for its "Paid with" choices; left out, only the price shows. */
  item?: Pick<ItineraryItem, 'category' | 'subtype' | 'details'>;
  /** The new price (undefined: unchanged) and how it was paid (undefined: unchanged). */
  commit: (price: PriceDraft | undefined, pay?: PayDraft) => void;
  close: () => void;
}) {
  const theme = useTheme();
  const cur = cost?.currency ?? currency;
  const choices = item ? payChoices(item) : [];
  const startPay = item?.details.paidWith ?? '';
  const startPoints = item?.details.pointsUsed ? String(item.details.pointsUsed) : '';
  const startAmount = cost ? String(cost.amount) : '';
  const startPer = cost?.perPerson ?? false;
  const { draft, setDraft, finish, error } = useDraft(
    { amount: startAmount, perPerson: startPer, paidWith: startPay as '' | 'points' | 'free-night', points: startPoints },
    (v) => {
      const text = v.amount.replace(/[,\s]/g, '');
      const n = Number(text);
      if (text && (!Number.isFinite(n) || n < 0)) return 'Type a number, like 120.';
      const pts = v.paidWith === 'points' ? v.points.replace(/[,\s]/g, '') : '';
      const p = Number(pts);
      if (pts && (!Number.isInteger(p) || p < 0 || p > 100_000_000)) return 'Type the points as a whole number, like 60000.';
      const priceChanged = text !== startAmount.replace(/[,\s]/g, '') || (!!text && v.perPerson !== startPer);
      const price: PriceDraft | undefined = !priceChanged ? undefined : text ? { amount: n, currency: cur, perPerson: v.perPerson } : null;
      const nextPoints = pts ? p : undefined;
      const payChanged = !!choices.length && (v.paidWith !== startPay || (nextPoints ?? 0) !== (item?.details.pointsUsed ?? 0));
      const pay: PayDraft | undefined = payChanged ? { paidWith: v.paidWith || undefined, pointsUsed: nextPoints } : undefined;
      if (price === undefined && !pay) return;
      commit(price, pay);
    },
    close,
  );
  const word = item?.category === 'travel' ? 'miles' : 'points';
  return (
    <View style={{ gap: Spacing.two }}>
      {choices.length ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            Paid with
          </ThemedText>
          <View style={[styles.segment, { borderColor: theme.backgroundSelected, alignSelf: 'flex-start' }]} accessibilityRole="radiogroup">
            {choices.map((o) => (
              <Pressable
                key={o.label}
                onPress={() => setDraft({ ...draft, paidWith: o.value })}
                accessibilityRole="radio"
                accessibilityState={{ checked: draft.paidWith === o.value }}
                style={[styles.segmentOption, draft.paidWith === o.value && { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="small" style={{ fontWeight: draft.paidWith === o.value ? '700' : '400' }}>
                  {o.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {draft.paidWith === 'points' ? (
        <View style={[styles.money, { borderColor: theme.backgroundSelected, backgroundColor: theme.background, flexGrow: 0, flexBasis: 'auto', maxWidth: 320 }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {word === 'miles' ? 'Miles' : 'Points'}
          </ThemedText>
          <TextInput
            value={draft.points}
            onChangeText={(t) => setDraft({ ...draft, points: t })}
            keyboardType="number-pad"
            placeholder="60,000"
            placeholderTextColor={theme.textSecondary}
            onSubmitEditing={() => finish(true)}
            accessibilityLabel={`How many ${word}`}
            {...keys(finish)}
            style={[styles.moneyInput, { color: theme.text }]}
          />
        </View>
      ) : null}
      {draft.paidWith ? (
        <ThemedText type="small" themeColor="textSecondary">
          {draft.paidWith === 'points' ? `Any taxes and fees go in the price below.` : 'Any resort fees or taxes go in the price below.'}
        </ThemedText>
      ) : null}
      <View style={styles.pair}>
        <View style={[styles.money, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {cur}
          </ThemedText>
          <TextInput
            autoFocus={!choices.length}
            value={draft.amount}
            onChangeText={(t) => setDraft({ ...draft, amount: t })}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
            onSubmitEditing={() => finish(true)}
            accessibilityLabel={`Price in ${cur}`}
            {...keys(finish)}
            style={[styles.moneyInput, { color: theme.text }]}
          />
        </View>
        <View style={[styles.segment, { borderColor: theme.backgroundSelected }]} accessibilityRole="radiogroup">
          {[
            { label: 'Total', value: false },
            { label: 'Per person', value: true },
          ].map((o) => (
            <Pressable
              key={o.label}
              onPress={() => setDraft({ ...draft, perPerson: o.value })}
              accessibilityRole="radio"
              accessibilityState={{ checked: draft.perPerson === o.value }}
              style={[styles.segmentOption, draft.perPerson === o.value && { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" style={{ fontWeight: draft.perPerson === o.value ? '700' : '400' }}>
                {o.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>
      <EditorFoot finish={finish} error={error} />
    </View>
  );
}

/** "Everyone", or "Just Ana R., Sam C." for a plan only some of the trip is doing. */
export function whoLabel(item: ItineraryItem, people: User[]): string {
  const who = (item.details.who ?? []).map((id) => people.find((p) => p.id === id)).filter((u): u is User => !!u);
  return who.length ? `Just ${who.map(shortName).join(', ')}` : 'Everyone';
}

/**
 * "Who's going" on one compact line: small faces and names (or "Everyone"), then a small + that opens a
 * short list of everyone on the trip. Tap a name in the list to add or take them off; each tap saves.
 */
/** The Undo toast for a change of who's going. */
const whoMessage = (before: string[], after: string[], people: User[]) => {
  const name = (id: string) => {
    const u = people.find((p) => p.id === id);
    return u ? shortName(u) : 'someone';
  };
  if (!after.length) return 'Everyone’s going';
  const added = after.filter((id) => !before.includes(id));
  const off = before.filter((id) => !after.includes(id));
  if (before.length && added.length === 1 && !off.length) return `Added ${name(added[0])}`;
  if (before.length && off.length === 1 && !added.length) return `Took ${name(off[0])} off`;
  return `${after.length} ${after.length === 1 ? 'person' : 'people'} going`;
};

/**
 * Who's going: a short line of faces, and a + that opens a picker in the plan itself (it never
 * floats past the pop-up's edge). Tap as many people as you like, then Done saves them in one go
 * (one Undo). Nobody picked, or everybody, means Everyone.
 */
export function WhoRow({ item, people, guests = [], save }: { item: ItineraryItem; people: User[]; guests?: PlanGuest[]; save: InlineEdit['save'] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const narrow = useNarrow();
  const who = item.details.who ?? [];
  const picked = who.map((id) => people.find((p) => p.id === id)).filter((u): u is User => !!u);
  return (
    <View style={[styles.row, styles.stacked, !narrow && open && { gap: Spacing.two }]}>
      <View style={[styles.whoTop, narrow && styles.stacked]}>
        <ThemedText type="small" themeColor="textSecondary" style={narrow ? styles.stackLabel : styles.label}>
          Who&apos;s going
        </ThemedText>
        <View style={styles.whoValue}>
          <WhoSummary picked={picked} />
          {guests
            .filter((g) => g.on)
            .map((g) => (
              <View key={g.id} style={styles.face}>
                <GuestDot name={g.name} size={16} />
                <ThemedText type="small">
                  {g.name}{' '}
                  <ThemedText type="small" themeColor="textSecondary">
                    (guest)
                  </ThemedText>
                </ThemedText>
              </View>
            ))}
          {open ? null : (
            <Pressable
              onPress={() => setOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change who's going"
              hitSlop={6}
              // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
              title="Change who's going"
              style={({ pressed }) => [styles.plus, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
              <LineIcon name="plus" color={theme.textSecondary} size={12} />
            </Pressable>
          )}
        </View>
      </View>
      {open ? (
        <WhoPicker
          who={who.filter((id) => people.some((p) => p.id === id))}
          people={people}
          guests={guests}
          commit={(next, guestIds) => {
            // Everyone picked is the same as Everyone.
            const kept = next.length < people.length ? next : [];
            const now = who.filter((id) => people.some((p) => p.id === id));
            const samePeople = kept.length === now.length && kept.every((id) => now.includes(id));
            const before = guests.filter((g) => g.on).map((g) => g.id);
            const sameGuests = guestIds.length === before.length && guestIds.every((id) => before.includes(id));
            if (samePeople && sameGuests) return;
            const changes: Partial<ItineraryItem['details']> = { who: kept.length ? kept : undefined };
            // Guests are saved on the plan once they're changed here; until then they follow their person.
            if (!sameGuests) changes.guests = guestIds;
            const guestNote = sameGuests ? '' : guestMessage(before, guestIds, guests);
            save(withChanges(item, {}, changes), samePeople ? guestNote : whoMessage(who, kept, people));
          }}
          close={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

/** A few people by name; more than that as stacked faces with the first two names and "+N". */
function WhoSummary({ picked }: { picked: User[] }) {
  const theme = useTheme();
  if (!picked.length) return <ThemedText type="small">Everyone</ThemedText>;
  if (picked.length <= 3)
    return (
      <>
        {picked.map((p) => (
          <View key={p.id} style={styles.face}>
            <Avatar user={p} size={16} />
            <ThemedText type="small">{shortName(p)}</ThemedText>
          </View>
        ))}
      </>
    );
  return (
    <View style={styles.face}>
      <View style={{ flexDirection: 'row' }}>
        {picked.slice(0, 5).map((p, i) => (
          <View key={p.id} style={[styles.stackFace, { marginLeft: i ? -5 : 0, borderColor: theme.background }]}>
            <Avatar user={p} size={16} />
          </View>
        ))}
      </View>
      <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
        {picked.slice(0, 2).map(shortName).join(', ')}{' '}
        <ThemedText type="small" themeColor="textSecondary">
          +{picked.length - 2}
        </ThemedText>
      </ThemedText>
    </View>
  );
}

/** Pick many people at once: Everyone / Clear, search on big trips, two columns on wide screens. */
/** The Undo toast for a change of guests on a plan. */
const guestMessage = (before: string[], after: string[], guests: PlanGuest[]) => {
  const name = (id: string) => guests.find((g) => g.id === id)?.name ?? 'a guest';
  const added = after.filter((id) => !before.includes(id));
  const off = before.filter((id) => !after.includes(id));
  if (added.length === 1 && !off.length) return `Added ${name(added[0])}`;
  if (off.length === 1 && !added.length) return `Took ${name(off[0])} off`;
  return `${after.length} ${after.length === 1 ? 'guest' : 'guests'} on this plan`;
};

/** A guest's face: a grey circle with their initial (guests have no photo). */
function GuestDot({ name, size }: { name: string; size: number }) {
  const theme = useTheme();
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.backgroundSelected, alignItems: 'center', justifyContent: 'center' }}>
      <ThemedText style={{ fontSize: Math.round(size * 0.55), lineHeight: size, fontWeight: '700', color: theme.textSecondary }}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </ThemedText>
    </View>
  );
}

function WhoPicker({
  who,
  people,
  guests,
  commit,
  close,
}: {
  who: string[];
  people: User[];
  guests: PlanGuest[];
  commit: (next: string[], guests: string[]) => void;
  close: () => void;
}) {
  const theme = useTheme();
  const narrow = useNarrow();
  const [q, setQ] = useState('');
  // People and guests share one draft (guest ids never look like user ids), so Done saves both at once.
  // Nobody ticked shows as everybody ticked: that's what Everyone means.
  const isGuest = (id: string) => guests.some((g) => g.id === id);
  const {
    draft: all_,
    setDraft: setAll,
    finish,
  } = useDraft(
    [...(who.length ? who : people.map((p) => p.id)), ...guests.filter((g) => g.on).map((g) => g.id)],
    (v) =>
      commit(
        v.filter((id) => !isGuest(id)),
        v.filter(isGuest),
      ),
    close,
  );
  const draft = all_.filter((id) => !isGuest(id));
  const guestDraft = all_.filter(isGuest);
  const setDraft = (next: string[]) => setAll([...next, ...guestDraft]);
  const searchable = people.length > 8;
  const term = q.trim().toLowerCase();
  const listed = term ? people.filter((p) => p.name.toLowerCase().includes(term) || shortName(p).toLowerCase().includes(term)) : people;
  const all = draft.length === people.length;
  const link = (label: string, onPress: () => void, off: boolean) => (
    <Pressable onPress={onPress} disabled={off} hitSlop={6} accessibilityRole="button" style={{ opacity: off ? 0.4 : 1 }}>
      <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: off ? 'none' : 'underline' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
  return (
    <View
      // @ts-expect-error onKeyDown is a web-only View prop.
      onKeyDown={Platform.OS === 'web' ? (e: KeyboardEvent) => (e.key === 'Escape' ? finish(false) : undefined) : undefined}
      style={[styles.picker, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={styles.pickerHead}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          {all ? `Everyone (${people.length})` : `${draft.length} of ${people.length} going`}
        </ThemedText>
        {link('Everyone', () => setDraft(people.map((p) => p.id)), all)}
        {link('Clear', () => setDraft([]), !draft.length)}
      </View>
      {searchable ? (
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search people"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Search people on this trip"
          style={[styles.menuSearch, { color: theme.text, borderColor: theme.backgroundSelected }]}
        />
      ) : null}
      <ScrollView style={styles.menuList} contentContainerStyle={styles.pickGrid}>
        {listed.map((p) => {
          const on = draft.includes(p.id);
          return (
            <Pressable
              key={p.id}
              onPress={() => setDraft(on ? draft.filter((x) => x !== p.id) : [...draft, p.id])}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.menuItem,
                { width: narrow ? '100%' : '50%' },
                (pressed || hovered) && { backgroundColor: theme.backgroundElement },
              ]}>
              <View style={{ opacity: on ? 1 : 0.45 }}>
                <Avatar user={p} size={18} />
              </View>
              <ThemedText type="small" numberOfLines={1} themeColor={on ? undefined : 'textSecondary'} style={{ flex: 1, fontWeight: on ? '600' : '400' }}>
                {shortName(p)}
              </ThemedText>
              <View style={{ width: 14 }}>{on ? <LineIcon name="check" color={theme.text} size={14} /> : null}</View>
            </Pressable>
          );
        })}
        {!listed.length ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ padding: Spacing.two }}>
            No one by that name
          </ThemedText>
        ) : null}
      </ScrollView>
      {guests.length ? (
        <View style={{ gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ paddingHorizontal: 4, fontSize: 12 }}>
            Guests (not on Getmethere)
          </ThemedText>
          <View style={styles.pickGrid}>
            {guests.map((g) => {
              const on = guestDraft.includes(g.id);
              return (
                <Pressable
                  key={g.id}
                  onPress={() => setAll(on ? all_.filter((x) => x !== g.id) : [...all_, g.id])}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${g.name}, guest of ${g.hostName}`}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.menuItem,
                    { width: narrow ? '100%' : '50%' },
                    (pressed || hovered) && { backgroundColor: theme.backgroundElement },
                  ]}>
                  <View style={{ opacity: on ? 1 : 0.45 }}>
                    <GuestDot name={g.name} size={18} />
                  </View>
                  <ThemedText type="small" numberOfLines={1} themeColor={on ? undefined : 'textSecondary'} style={{ flex: 1, fontWeight: on ? '600' : '400' }}>
                    {g.name}{' '}
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '400', fontSize: 12 }}>
                      with {g.hostName}
                    </ThemedText>
                  </ThemedText>
                  <View style={{ width: 14 }}>{on ? <LineIcon name="check" color={theme.text} size={14} /> : null}</View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {!draft.length ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ paddingHorizontal: 4 }}>
          Nobody picked means everyone.
        </ThemedText>
      ) : null}
      <EditorFoot finish={finish} error={null} />
    </View>
  );
}

export const NOTE_LIMIT = LIMITS.itemNotes;
export const CONFIRMATION_LIMIT = LIMITS.confirmation;
export const TITLE_LIMIT = LIMITS.itemTitle;
export const ADDRESS_LIMIT = LIMITS.itemPlace;

const styles = StyleSheet.create({
  choice: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 6, marginHorizontal: -6 },
  label: { width: 112 },
  stackLabel: { fontSize: 12, lineHeight: 16 },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  value: { flex: 1 },
  editing: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.two, marginHorizontal: -6 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  tile: { width: TILE, borderWidth: 1, borderRadius: 12, alignItems: 'center', paddingTop: 6, paddingBottom: 8 },
  tileSmall: { fontSize: 11, lineHeight: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3 },
  tileBig: { fontSize: 18, lineHeight: 23, fontWeight: '700' },
  dot: { position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 3 },
  arrow: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 16 },
  multi: { minHeight: 84, textAlignVertical: 'top' },
  money: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: Spacing.two, paddingLeft: Spacing.three, height: 42, minWidth: 160, flexGrow: 1, flexBasis: 0 },
  moneyInput: { flex: 1, fontSize: 16, height: 40, paddingRight: Spacing.three },
  segment: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 2, height: 42, alignItems: 'center' },
  segmentOption: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  whoTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  whoValue: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: 2 },
  face: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  plus: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stackFace: { borderWidth: 1.5, borderRadius: 10 },
  picker: { borderWidth: 1, borderRadius: 12, padding: Spacing.two, gap: Spacing.two },
  pickerHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: 4 },
  pickGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  menuList: { maxHeight: 6 * 32 },
  menuSearch: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: 6, fontSize: 14 },
  subRow: { paddingVertical: 1, marginTop: -2, gap: Spacing.two },
  subText: { fontSize: 13, lineHeight: 18 },
  suggest: { borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one },
  option: { paddingHorizontal: Spacing.three, paddingVertical: 6, gap: 1 },
  optionDetail: { fontSize: 12 },
  rule: { height: 1, marginVertical: Spacing.one, marginHorizontal: Spacing.three },
  poweredBy: { fontSize: 10, textAlign: 'right', paddingHorizontal: Spacing.three, paddingTop: 2 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 8 },
});

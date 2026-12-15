import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ItemCost } from '@/lib/budget';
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

/**
 * What an opened plan can change in place, without the Edit pop-up. Left out for people who can't
 * change the plan (viewers, and contributors on anything but their own ideas). Each change saves
 * straight away; the trip page shows Undo.
 */
export type InlineEdit = {
  /** Saves the plan with these fields changed. `what` names the change for the Undo toast. */
  save: (input: NewItem, what: string) => void;
  /** Saves or clears the price (planners only: prices are private to them). */
  savePrice?: (price: PriceDraft, what: string) => void;
  /** Currency for a new price. */
  currency: string;
  /** Everyone on the trip, for "Who's doing this" (planners only, and only with 2+ people). */
  people?: User[];
  /** Dates and times can change (planners, on plans that are on a day). */
  when?: boolean;
  /** Opens the full form, for the type, name, place or route. */
  full?: () => void;
};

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
  return withChanges(item, { day, time: time || null }, { endDay, endTime, sortAt: undefined });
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
  return withChanges(item, {}, { endDay: multi ? endDay : undefined, endTime: endTime || undefined });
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

/** Date and time of a start or an end. */
export function WhenEditor({
  day,
  time,
  dayLabel,
  timeLabel,
  showDay,
  commit,
  close,
}: {
  day: string;
  time: string;
  dayLabel: string;
  timeLabel: string;
  /** False for a same-day end (only the time). */
  showDay: boolean;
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
        {showDay ? <DateField label={dayLabel} value={draft.day} onChange={(v) => setDraft({ ...draft, day: v })} /> : null}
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
  commit,
  close,
}: {
  day: string;
  endDay: string;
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
        <DateField label={endLabel ? 'Check-in' : 'Date'} value={draft.day} onChange={(v) => setDraft({ ...draft, day: v })} />
        {endLabel ? <DateField label={endLabel} value={draft.endDay} onChange={(v) => setDraft({ ...draft, endDay: v })} /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        It stays in Ideas. Move it to the itinerary when it&apos;s decided.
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

/** Amount, and whether it's the total or each person's. An empty amount takes the price off. */
export function PriceEditor({
  cost,
  currency,
  commit,
  close,
}: {
  cost?: ItemCost;
  currency: string;
  commit: (price: PriceDraft) => void;
  close: () => void;
}) {
  const theme = useTheme();
  const cur = cost?.currency ?? currency;
  const { draft, setDraft, finish, error } = useDraft(
    { amount: cost ? String(cost.amount) : '', perPerson: cost?.perPerson ?? false },
    (v) => {
      const text = v.amount.replace(/[,\s]/g, '');
      if (!text) return commit(null);
      const n = Number(text);
      if (!Number.isFinite(n) || n < 0) return 'Type a number, like 120.';
      commit({ amount: n, currency: cur, perPerson: v.perPerson });
    },
    close,
  );
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.pair}>
        <View style={[styles.money, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {cur}
          </ThemedText>
          <TextInput
            autoFocus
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
export function WhoRow({ item, people, save }: { item: ItineraryItem; people: User[]; save: InlineEdit['save'] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  // Phones have no room beside the +, so the list drops below it there.
  const narrow = useNarrow();
  const who = item.details.who ?? [];
  // Big trips: the list scrolls after about 7 people, and a search box shows from 9.
  const searchable = people.length > 8;
  const listed = q.trim() ? people.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())) : people;
  const toggle = () => {
    setQ('');
    setOpen(!open);
  };
  const picked = who.map((id) => people.find((p) => p.id === id)).filter((u): u is User => !!u);
  const set = (next: string[], what: string) =>
    // Everyone picked is the same as Everyone.
    save(withChanges(item, {}, { who: next.length && next.length < people.length ? next : undefined }), what);
  const option = (key: string, label: string, on: boolean, onPress: () => void, user?: User) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: on }}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.menuItem, (pressed || hovered) && { backgroundColor: theme.backgroundElement }]}>
      {user ? <Avatar user={user} size={18} /> : <View style={{ width: 18 }} />}
      <ThemedText type="small" style={{ flex: 1, fontWeight: on ? '600' : '400' }}>
        {label}
      </ThemedText>
      <View style={{ width: 14 }}>{on ? <LineIcon name="check" color={theme.text} size={14} /> : null}</View>
    </Pressable>
  );
  return (
    <View style={[styles.row, styles.whoRow, narrow && styles.stacked, open && { zIndex: 10 }]}>
      <ThemedText type="small" themeColor="textSecondary" style={narrow ? styles.stackLabel : styles.label}>
        Who&apos;s going
      </ThemedText>
      <View style={styles.whoValue}>
        {picked.length ? (
          // A long pick shows the first few, then "+N".
          [...picked.slice(0, picked.length > 5 ? 4 : 5)].map((p) => (
            <View key={p.id} style={styles.face}>
              <Avatar user={p} size={16} />
              <ThemedText type="small">{shortName(p)}</ThemedText>
            </View>
          ))
        ) : (
          <ThemedText type="small">Everyone</ThemedText>
        )}
        {picked.length > 5 ? (
          <ThemedText type="small" themeColor="textSecondary">
            +{picked.length - 4}
          </ThemedText>
        ) : null}
        <View>
          <Pressable
            onPress={toggle}
            accessibilityRole="button"
            accessibilityLabel="Change who's going"
            accessibilityState={{ expanded: open }}
            hitSlop={6}
            // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
            title="Change who's going"
            style={({ pressed }) => [styles.plus, { borderColor: theme.backgroundSelected }, (pressed || open) && { backgroundColor: theme.backgroundElement }]}>
            <LineIcon name="plus" color={theme.textSecondary} size={12} />
          </Pressable>
          {open ? (
            <>
              <Pressable style={styles.catcher} onPress={toggle} accessibilityLabel="Close" />
              {/* To the right of the +, centred on it. */}
              <View style={[styles.menu, narrow && styles.menuBelow, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]} accessibilityRole="menu">
                {searchable ? (
                  <TextInput
                    autoFocus
                    value={q}
                    onChangeText={setQ}
                    placeholder="Search people"
                    placeholderTextColor={theme.textSecondary}
                    accessibilityLabel="Search people on this trip"
                    style={[styles.menuSearch, { color: theme.text, borderColor: theme.backgroundSelected }]}
                  />
                ) : null}
                <ScrollView style={styles.menuList}>
                  {q.trim() ? null : option('all', 'Everyone', !picked.length, () => picked.length && set([], 'Everyone’s going'))}
                  {listed.map((p) => {
                    const on = who.includes(p.id);
                    return option(p.id, shortName(p), on, () => set(on ? who.filter((x) => x !== p.id) : [...who, p.id], on ? `Took ${shortName(p)} off` : `Added ${shortName(p)}`), p);
                  })}
                  {!listed.length ? (
                    <ThemedText type="small" themeColor="textSecondary" style={{ padding: Spacing.three }}>
                      No one by that name
                    </ThemedText>
                  ) : null}
                </ScrollView>
              </View>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export const NOTE_LIMIT = LIMITS.itemNotes;
export const CONFIRMATION_LIMIT = LIMITS.confirmation;
export const TITLE_LIMIT = LIMITS.itemTitle;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 6, marginHorizontal: -6 },
  label: { width: 112 },
  stackLabel: { fontSize: 12, lineHeight: 16 },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  value: { flex: 1 },
  editing: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.two, marginHorizontal: -6 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 16 },
  multi: { minHeight: 84, textAlignVertical: 'top' },
  money: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: Spacing.two, paddingLeft: Spacing.three, height: 42, minWidth: 160, flexGrow: 1, flexBasis: 0 },
  moneyInput: { flex: 1, fontSize: 16, height: 40, paddingRight: Spacing.three },
  segment: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 2, height: 42, alignItems: 'center' },
  segmentOption: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  whoRow: { position: 'relative' },
  whoValue: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: 2 },
  face: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  plus: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  catcher: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 },
  menu: { position: 'absolute', top: 10, left: 30, transform: [{ translateY: '-50%' }], minWidth: 200, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 2, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  menuBelow: { top: 26, left: -4, transform: [] },
  menuList: { maxHeight: 7 * 34 },
  menuSearch: { borderWidth: 1, borderRadius: 8, marginHorizontal: Spacing.two, marginTop: Spacing.one, marginBottom: Spacing.one, paddingHorizontal: Spacing.two, paddingVertical: 6, fontSize: 14 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 7 },
});

import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { shortName } from '@/lib/profile';
import { bookingWords, isBookable, isBooked, needsBooking, TODO_TITLE_LIMIT, type TodoDraft, type TodoLine, type TripTodo } from '@/lib/trip-todos';
import type { ItineraryItem, User } from '@/lib/types';

import { Avatar } from './avatar';
import { DateField } from './date-field';
import { useNarrow } from './plan-inline-edit';
import { ThemedText } from './themed-text';
import { SideCard } from './trip-overview';
import { Button } from './ui';

const RED = '#D93F3F';
const small = { fontSize: 12, lineHeight: 16 };

/** "Jess M." (or "You") for a user id on the trip; undefined when they're not on it any more. */
export const personLabel = (people: User[], id: string | undefined, me?: string) => {
  if (!id) return undefined;
  const p = people.find((u) => u.id === id);
  return p ? (p.id === me ? 'You' : shortName(p)) : undefined;
};

/** A small face and short name, or a grey "Anyone" when nobody has it. */
function Person({ people, id, me, none = 'Anyone' }: { people: User[]; id?: string; me?: string; none?: string }) {
  const p = id ? people.find((u) => u.id === id) : undefined;
  if (!p)
    return (
      <ThemedText type="small" themeColor="textSecondary" style={small}>
        {none}
      </ThemedText>
    );
  return (
    <View style={styles.person}>
      <Avatar user={p} size={16} />
      <ThemedText type="small" style={small}>
        {p.id === me ? 'You' : shortName(p)}
      </ThemedText>
    </View>
  );
}

/**
 * Pick who's doing something: one quiet line of small faces and names ("Anyone · You · Jess M."), the
 * picked one in bold accent. No chip bubbles.
 */
export function PersonPick({ people, value, me, onChange }: { people: User[]; value?: string | null; me?: string; onChange: (id: string | null) => void }) {
  const theme = useTheme();
  // You first, then everyone else in the order they're on the trip.
  const order = [...people.filter((p) => p.id === me), ...people.filter((p) => p.id !== me)];
  const opt = (id: string | null, label: string, user?: User) => {
    const on = (value ?? null) === id;
    return (
      <Pressable
        key={id ?? 'anyone'}
        onPress={() => onChange(id)}
        hitSlop={4}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        style={({ pressed }) => [styles.pick, pressed && { backgroundColor: theme.backgroundElement }]}>
        {user ? <Avatar user={user} size={16} /> : null}
        <ThemedText type="small" style={[small, { color: on ? Accent : theme.textSecondary, fontWeight: on ? '700' : '400' }]}>
          {on ? '✓ ' : ''}
          {label}
        </ThemedText>
      </Pressable>
    );
  };
  return (
    <View style={styles.picks} accessibilityRole="radiogroup">
      {opt(null, 'Anyone')}
      {order.map((p) => opt(p.id, p.id === me ? 'You' : shortName(p), p))}
    </View>
  );
}

/** A circle to tick something off. */
function Tick({ done, onPress, label }: { done: boolean; onPress?: () => void; label: string }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done, disabled: !onPress }}
      accessibilityLabel={label}
      style={[
        styles.tick,
        { borderColor: done ? Accent : onPress ? theme.textSecondary : theme.backgroundSelected, backgroundColor: done ? Accent : 'transparent' },
      ]}>
      {done ? <ThemedText style={styles.tickMark}>✓</ThemedText> : null}
    </Pressable>
  );
}

/** What to do, who's doing it and by when: the small form under "+ Add a to-do" and in + Add → To do. */
export function TodoComposer({
  people,
  me,
  initial,
  onSave,
  onCancel,
  onRemove,
  saveLabel = 'Add',
}: {
  people: User[];
  me?: string;
  initial?: TodoDraft;
  onSave: (draft: TodoDraft) => Promise<void> | void;
  onCancel?: () => void;
  onRemove?: () => void;
  saveLabel?: string;
}) {
  const theme = useTheme();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [assignee, setAssignee] = useState<string | null>(initial?.assignee ?? null);
  const [due, setDue] = useState(initial?.due ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!title.trim()) return setError('Say what needs doing.');
    setBusy(true);
    setError(null);
    try {
      await onSave({ title, assignee, due: due || null });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        autoFocus
        value={title}
        onChangeText={(v) => {
          setTitle(v);
          setError(null);
        }}
        maxLength={TODO_TITLE_LIMIT}
        placeholder="What needs doing? e.g. Get travel insurance"
        placeholderTextColor={theme.textSecondary}
        onSubmitEditing={() => void save()}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        accessibilityLabel="What needs doing"
      />
      {people.length > 1 ? (
        <View style={{ gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary" style={small}>
            Who
          </ThemedText>
          <PersonPick people={people} value={assignee} me={me} onChange={setAssignee} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', maxWidth: 240 }}>
        <DateField label="Due (optional)" value={due} onChange={setDue} />
      </View>
      {error ? (
        <ThemedText type="small" style={[small, { color: RED }]}>
          {error}
        </ThemedText>
      ) : null}
      <View style={styles.foot}>
        <Button label={busy ? 'Saving…' : saveLabel} size="sm" disabled={busy} onPress={() => void save()} />
        {onCancel ? <Button label="Cancel" size="sm" variant="tertiary" onPress={onCancel} /> : null}
        <View style={{ flex: 1 }} />
        {onRemove ? (
          <Pressable onPress={onRemove} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" style={[small, { color: RED }]}>
              Remove
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** What the To do list lets each person do with each line. */
export type TodoPowers = {
  /** Add loose to-dos (planners and contributors). */
  canAdd: boolean;
  /** Change or remove a loose to-do (planners: all; contributors: their own). */
  canEdit: (t: TripTodo) => boolean;
  /** Tick a line off or back on (planners, its author, or the person it's for). */
  canTick: (l: TodoLine) => boolean;
};

/**
 * The trip's To do list in one small card: plans still to book ("Book Hotel del · Jess M.") and loose
 * to-dos ("Get travel insurance · Due Mar 3"), each ticked off with a circle. Done ones fold away below.
 * Sits in the side column on wide screens, and at the top of the itinerary on phones.
 */
export function TodoCard({
  lines,
  people,
  me,
  today,
  days,
  powers,
  missingTable,
  onAdd,
  onTick,
  onUpdate,
  onRemove,
  onOpenPlan,
}: {
  lines: TodoLine[];
  people: User[];
  me?: string;
  today: string;
  /** The trip's days, for "Day 3" on plans to book. */
  days: string[];
  powers: TodoPowers;
  /** trip-todos.sql hasn't been run: plans can be To book, but loose to-dos can't be saved. */
  missingTable?: boolean;
  onAdd: (d: TodoDraft) => Promise<void>;
  onTick: (l: TodoLine, done: boolean) => void;
  onUpdate: (t: TripTodo, d: TodoDraft) => Promise<void>;
  onRemove: (t: TripTodo) => void;
  onOpenPlan: (i: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const open = lines.filter((l) => !l.done);
  const done = lines.filter((l) => l.done);
  const group = people.length > 1;

  const row = (l: TodoLine) => {
    if (l.kind === 'todo' && editing === l.id)
      return (
        <View key={l.id} style={[styles.editing, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
          <TodoComposer
            people={people}
            me={me}
            initial={{ title: l.title, assignee: l.assignee ?? null, due: l.due ?? null }}
            saveLabel="Save"
            onSave={async (d) => {
              await onUpdate(l.todo, d);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
            onRemove={() => {
              setEditing(null);
              onRemove(l.todo);
            }}
          />
        </View>
      );
    const overdue = !l.done && !!l.due && l.due < today;
    const planDay = l.kind === 'book' && l.item.day ? `${days.includes(l.item.day) ? `Day ${days.indexOf(l.item.day) + 1} · ` : ''}${formatDay(l.item.day)}` : '';
    const tappable = l.kind === 'book' || powers.canEdit(l.todo);
    const showWho = group && (!!l.assignee || !l.done);
    return (
      <View key={l.id} style={styles.line}>
        <Tick
          done={l.done}
          label={l.kind === 'book' ? `Mark ${l.title} booked` : l.done ? `Not done: ${l.title}` : `Done: ${l.title}`}
          onPress={powers.canTick(l) ? () => onTick(l, !l.done) : undefined}
        />
        <Pressable
          onPress={tappable ? () => (l.kind === 'book' ? onOpenPlan(l.item) : setEditing(l.id)) : undefined}
          disabled={!tappable}
          accessibilityRole={tappable ? 'button' : undefined}
          accessibilityHint={l.kind === 'book' ? 'Opens the plan' : 'Change it'}
          style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <ThemedText
            type="small"
            style={[{ lineHeight: 18 }, l.done && { textDecorationLine: 'line-through', color: theme.textSecondary }]}
            numberOfLines={2}>
            {l.kind === 'book' ? (
              <>
                <ThemedText type="small" themeColor="textSecondary">
                  {bookingWords(l.item).verb}{' '}
                </ThemedText>
                {l.title}
              </>
            ) : (
              l.title
            )}
          </ThemedText>
          {showWho || l.due || planDay ? (
            <View style={styles.meta}>
              {showWho ? <Person people={people} id={l.assignee} me={me} none="Nobody yet" /> : null}
              {planDay ? (
                <ThemedText type="small" themeColor="textSecondary" style={small}>
                  {showWho ? '· ' : ''}
                  {planDay}
                </ThemedText>
              ) : null}
              {l.due ? (
                <ThemedText type="small" style={[small, { color: overdue ? RED : theme.textSecondary, fontWeight: overdue ? '700' : '400' }]}>
                  {showWho || planDay ? '· ' : ''}
                  {overdue ? 'Overdue · ' : 'Due '}
                  {formatDay(l.due)}
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </View>
    );
  };

  return (
    <SideCard id="todos" title={open.length ? `To do (${open.length})` : 'To do'}>
      <View style={{ gap: Spacing.two }}>
        {open.length === 0 && !adding ? (
          <ThemedText type="small" themeColor="textSecondary" style={small}>
            {done.length ? 'All done.' : 'Nothing to do yet. Add things like travel insurance, or mark a plan To book from the plan.'}
          </ThemedText>
        ) : null}
        {open.map(row)}
        {adding ? (
          <View style={[styles.editing, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
            <TodoComposer
              people={people}
              me={me}
              onSave={async (d) => {
                await onAdd(d);
                setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          </View>
        ) : powers.canAdd && !missingTable ? (
          <Pressable onPress={() => setAdding(true)} hitSlop={6} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
            <ThemedText type="small" style={[small, { color: Accent, fontWeight: '700' }]}>
              + Add a to-do
            </ThemedText>
          </Pressable>
        ) : null}
        {done.length ? (
          <Pressable onPress={() => setShowDone(!showDone)} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: showDone }}>
            <ThemedText type="small" themeColor="textSecondary" style={small}>
              {showDone ? '▾' : '▸'} Done ({done.length})
            </ThemedText>
          </Pressable>
        ) : null}
        {showDone ? done.map(row) : null}
      </View>
    </SideCard>
  );
}

/** What an opened plan's Booking line can do. Left out for people who aren't on the trip. */
export type BookingControls = {
  /** Everyone on the trip, to pick who's booking it (group trips). */
  people: User[];
  me?: string;
  /** Planners: put it on the to-do list (who: a person, or null for anyone), or take it off (false). */
  set?: (who: string | null | false) => void;
  /** Planners, or the person booking it: mark it ✓ Booked. */
  markBooked?: (confirmation?: string) => void;
  /** Planners: take ✓ Booked back off (only when there's no confirmation number holding it). */
  unbook?: () => void;
  /** The person booking it isn't a planner: offer a confirmation number box with ✓ Booked. */
  askConfirmation?: boolean;
};

const AMBER = '#B7791F';

/**
 * The booking status on a plan's type line, at the right: "✓ Booked" (a confirmation number counts) or
 * "To book · Sam C." (only for the people on the trip: `toBook` comes from the trip page).
 */
export function BookingTag({ item, toBook }: { item: ItineraryItem; toBook?: string }) {
  const booked = isBooked(item);
  const label = booked ? bookingWords(item).done : needsBooking(item) ? toBook : undefined;
  if (!label) return null;
  return (
    <ThemedText type="small" numberOfLines={1} style={[styles.tag, { color: booked ? Accent : AMBER }]}>
      {label}
    </ThemedText>
  );
}

/**
 * The Booking line on an opened plan. Plans that usually need booking (isBookable) always show it:
 * "✓ Booked", "To book · Jess M." with ✓ Booked, or "Not booked yet" with ✓ Booked and To book for
 * planners. Vague plans show it only once they have a status, or under the pencil ("Mark as to book").
 */
export function BookingRow({ item, controls, showAll }: { item: ItineraryItem; controls: BookingControls; showAll: boolean }) {
  const theme = useTheme();
  const narrow = useNarrow();
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [conf, setConf] = useState('');
  const { people, me, set, markBooked, unbook, askConfirmation } = controls;
  const toBook = needsBooking(item);
  const booked = isBooked(item);
  const group = people.length > 1;
  const words = bookingWords(item);
  const heading = words.verb === 'Reserve' ? 'Reservation' : 'Booking';
  // Actions read as actions ("Mark booked"), so they're never mistaken for the status itself.
  const markLabel = words.verb === 'Reserve' ? 'Mark reserved' : 'Mark booked';

  const label = (text: string) => (
    <ThemedText type="small" themeColor="textSecondary" style={narrow ? styles.stackLabel : styles.label}>
      {text}
    </ThemedText>
  );
  const link = (text: string, onPress: () => void, color: string = Accent) => (
    <Pressable key={text} onPress={onPress} hitSlop={6} accessibilityRole="button">
      <ThemedText type="small" style={[small, { color, fontWeight: '700' }]}>
        {text}
      </ThemedText>
    </Pressable>
  );

  if (booked)
    return (
      <View style={[styles.row, narrow && styles.stack]}>
        {label(heading)}
        <View style={styles.value}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {words.done}
          </ThemedText>
          <View style={{ flex: 1 }} />
          {unbook ? link('Undo', unbook, theme.textSecondary) : null}
        </View>
      </View>
    );

  if (!toBook) {
    // Vague plans stay clean: planners get one quiet opt-in link ("Needs a reservation?") on activities, or
    // under the pencil for anything else.
    if (!isBookable(item)) {
      if (!set || !(showAll || item.category === 'activity')) return null;
      return (
        <View style={{ gap: Spacing.one }}>
          <Pressable
            onPress={() => (group ? setPicking(!picking) : set(null))}
            hitSlop={4}
            accessibilityRole="button"
            style={{ alignSelf: 'flex-start', paddingVertical: 2 }}>
            <ThemedText type="small" themeColor="textSecondary" style={[small, { textDecorationLine: 'underline' }]}>
              {words.ask}
            </ThemedText>
          </Pressable>
          {picking ? (
            <View style={{ gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary" style={small}>
                Who {words.verb === 'Reserve' ? 'reserves' : 'books'} it?
              </ThemedText>
              <PersonPick
                people={people}
                value={undefined}
                me={me}
                onChange={(id) => {
                  setPicking(false);
                  set(id);
                }}
              />
            </View>
          ) : null}
        </View>
      );
    }
    return (
      <View style={{ gap: Spacing.one }}>
        <View style={[styles.row, narrow && styles.stack]}>
          {label(heading)}
          <View style={styles.value}>
            <ThemedText type="small" themeColor="textSecondary">
              {words.not}
            </ThemedText>
            <View style={{ flex: 1 }} />
            {set && markBooked ? link(markLabel, () => markBooked()) : null}
            {set
              ? link(group ? `Who ${words.verb === 'Reserve' ? 'reserves' : 'books'} it?` : 'Add to To do', () => {
                  if (group) setPicking(!picking);
                  else set(null);
                })
              : null}
          </View>
        </View>
        {picking && set ? (
          <PersonPick
            people={people}
            value={undefined}
            me={me}
            onChange={(id) => {
              setPicking(false);
              set(id);
            }}
          />
        ) : null}
      </View>
    );
  }

  const who = item.details.bookBy;
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={[styles.row, narrow && styles.stack]}>
        {label(heading)}
        <View style={styles.value}>
          <ThemedText type="small" style={{ color: AMBER, fontWeight: '700' }}>
            {words.todo}
          </ThemedText>
          {group ? (
            <Pressable
              onPress={set ? () => setPicking(!picking) : undefined}
              disabled={!set}
              hitSlop={4}
              accessibilityRole={set ? 'button' : undefined}
              accessibilityLabel={set ? 'Change who is booking it' : undefined}>
              <Person people={people} id={who} me={me} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }} />
          {markBooked ? link(markLabel, () => (askConfirmation ? setConfirming(true) : markBooked())) : null}
          {set && showAll ? link('Remove', () => set(false), theme.textSecondary) : null}
        </View>
      </View>
      {picking && set ? (
        <PersonPick
          people={people}
          value={who ?? null}
          me={me}
          onChange={(id) => {
            setPicking(false);
            set(id);
          }}
        />
      ) : null}
      {confirming && markBooked ? (
        <View style={{ gap: Spacing.one }}>
          <TextInput
            autoFocus
            value={conf}
            onChangeText={setConf}
            maxLength={60}
            placeholder="Confirmation # (optional)"
            placeholderTextColor={theme.textSecondary}
            onSubmitEditing={() => markBooked(conf)}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          />
          <View style={styles.foot}>
            <Button label={words.verb === 'Reserve' ? 'Mark reserved' : 'Mark booked'} size="sm" onPress={() => markBooked(conf)} />
            <Button label="Cancel" size="sm" variant="tertiary" onPress={() => setConfirming(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  picks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 2 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2, paddingHorizontal: 2, borderRadius: 6 },
  tick: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tickMark: { color: '#fff', fontSize: 11, lineHeight: 13, fontWeight: '800' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4 },
  editing: { borderWidth: 1, borderRadius: 12, padding: Spacing.two },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.two,
    paddingVertical: Platform.OS === 'web' ? 6 : Spacing.one,
    fontSize: 14,
  },
  foot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 6, marginHorizontal: -6 },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: 0 },
  label: { width: 112 },
  stackLabel: { fontSize: 12, lineHeight: 16 },
  value: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, minWidth: 0 },
  tag: { fontSize: 11, lineHeight: 15, fontWeight: '700', flexShrink: 0, maxWidth: '50%' },
});

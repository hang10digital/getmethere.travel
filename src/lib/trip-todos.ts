import { useEffect, useSyncExternalStore } from 'react';

import { formatDay } from './dates';
import { watchChannel } from './live-channels';
import { liveOr } from './live';
import { clip } from './limits';
import { updateItem as showItemNow } from './store';
import { supabase } from './supabase';
import type { TripIssue } from './trip-check';
import type { ItineraryItem } from './types';

/**
 * To-dos on a trip. Two kinds, shown as one list (the To do card in the trip's side column):
 *
 * - a plan marked "To book" (details.toBook, and details.bookBy for who's booking it). It shows
 *   "To book · Jess M." on the plan until someone marks it ✓ Booked, which clears it.
 * - a loose to-do that isn't a plan ("Get travel insurance"), in trip_todos (trip-todos.sql), with an
 *   optional person and due date.
 *
 * Planners do everything; contributors add to-dos and change their own; the person a to-do is for can
 * tick it off whatever their role. Demo mode keeps loose to-dos in memory only.
 */
export type TripTodo = {
  id: string;
  tripId: string;
  title: string;
  /** Who's doing it (user id); missing = anyone. */
  assignee?: string;
  /** YYYY-MM-DD. */
  due?: string;
  doneAt?: string;
  doneBy?: string;
  createdBy: string;
  createdAt: string;
};

export const TODO_TITLE_LIMIT = 160;

/** Booked: marked ✓ Booked, or has a confirmation number. */
export const isBooked = (i: Pick<ItineraryItem, 'details'>) => !!i.details?.confirmation || !!i.details?.hasConfirmation || !!i.details?.booked;
/**
 * Plans that usually need booking, so their opened card always shows a Booking line (✓ Booked, To book, or
 * Not booked yet): stays, flights / trains / buses / ferries, tours, rental cars, insurance and
 * reservations. Vague plans ("Walk around Old Town", a drive, dinner somewhere) only get one once someone
 * marks them To book or adds a confirmation number.
 */
export function isBookable(i: Pick<ItineraryItem, 'category' | 'subtype' | 'details'>): boolean {
  if (i.details?.loungeId) return false;
  if (i.category === 'stay') return true;
  if (i.category === 'travel') return ['flight', 'train', 'bus', 'ferry'].includes(i.subtype);
  if (i.category === 'activity') return i.subtype === 'tour';
  return ['car-rental', 'insurance', 'reservation'].includes(i.subtype);
}

/** Restaurants and bars are reserved, not booked: the words the Booking line, tags and To do list use. */
export function bookingWords(i: Pick<ItineraryItem, 'category' | 'subtype'>) {
  const reserve = i.category === 'activity' && (i.subtype === 'food' || i.subtype === 'nightlife');
  return reserve
    ? { done: '✓ Reserved', todo: 'To reserve', verb: 'Reserve', not: 'No reservation yet', ask: 'Needs a reservation?' }
    : { done: '✓ Booked', todo: 'To book', verb: 'Book', not: 'Not booked yet', ask: 'Needs booking?' };
}

/** Still to book: marked To book and not booked yet. */
export const needsBooking = (i: Pick<ItineraryItem, 'details'>) => !!i.details?.toBook && !isBooked(i);

type Entry = { todos: TripTodo[]; missingTable?: boolean; loaded?: boolean };
const byTrip = new Map<string, Entry>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { todos: [] };

function setTrip(tripId: string, entry: Entry) {
  byTrip.set(tripId, entry);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

type Row = {
  id: string;
  trip_id: string;
  title: string;
  assignee: string | null;
  due: string | null;
  done_at: string | null;
  done_by: string | null;
  created_by: string;
  created_at: string;
};
const fromRow = (r: Row): TripTodo => ({
  id: r.id,
  tripId: r.trip_id,
  title: r.title,
  assignee: r.assignee ?? undefined,
  due: r.due ?? undefined,
  doneAt: r.done_at ?? undefined,
  doneBy: r.done_by ?? undefined,
  createdBy: r.created_by,
  createdAt: r.created_at,
});

const NEEDS_SQL = 'To-dos need a database update first: run trip-todos.sql.';
const friendly = (message: string) => (/trip_todos|set_todo_done|mark_item_booked|schema cache/.test(message) ? NEEDS_SQL : message);

async function load(tripId: string) {
  if (!supabase) return;
  const { data, error } = await supabase
    .from('trip_todos')
    .select('id, trip_id, title, assignee, due, done_at, done_by, created_by, created_at')
    .eq('trip_id', tripId)
    .order('created_at');
  // Before trip-todos.sql has been run the table doesn't exist: no loose to-dos (plans can still be To book).
  if (error) return setTrip(tripId, { todos: [], missingTable: true, loaded: true });
  setTrip(tripId, { todos: (data as Row[]).map(fromRow), loaded: true });
}

/** A trip's loose to-dos, for the people on it (enabled = false for anyone else). Stays live while open. */
export function useTripTodos(tripId: string, enabled: boolean): Entry {
  useEffect(() => {
    if (!enabled || !supabase) return;
    void load(tripId);
    const reload = () => void load(tripId);
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    return liveOr(
      `trip-members:${tripId}`,
      (c) => c.table === 'trip_todos' && reload(),
      () =>
        watchChannel(`todos:${tripId}`, (client) =>
          client
            .channel(`todos:${tripId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_todos', filter: `trip_id=eq.${tripId}` }, reload)
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_todos' }, reload)
            .subscribe(),
        ),
    );
  }, [tripId, enabled]);
  const entry = useSyncExternalStore(
    subscribe,
    () => byTrip.get(tripId) ?? EMPTY,
    () => EMPTY,
  );
  return enabled ? entry : EMPTY;
}

export type TodoDraft = { title: string; assignee?: string | null; due?: string | null };

/** Adds a loose to-do. Shows straight away, then saves. Returns it (for Undo). */
export async function addTodo(tripId: string, userId: string, draft: TodoDraft): Promise<TripTodo> {
  const title = clip(draft.title.trim(), TODO_TITLE_LIMIT);
  if (!title) throw new Error('Say what needs doing.');
  const before = byTrip.get(tripId) ?? EMPTY;
  const temp: TripTodo = {
    id: `tmp-${Date.now()}`,
    tripId,
    title,
    assignee: draft.assignee ?? undefined,
    due: draft.due || undefined,
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };
  setTrip(tripId, { ...before, todos: [...before.todos, temp] });
  if (!supabase) return temp;
  const { data, error } = await supabase
    .from('trip_todos')
    .insert({ trip_id: tripId, title, assignee: draft.assignee || null, due: draft.due || null, created_by: userId })
    .select('id, trip_id, title, assignee, due, done_at, done_by, created_by, created_at')
    .single();
  const now = byTrip.get(tripId) ?? EMPTY;
  if (error) {
    setTrip(tripId, { ...now, todos: now.todos.filter((t) => t.id !== temp.id) });
    throw new Error(friendly(error.message));
  }
  const saved = fromRow(data as Row);
  setTrip(tripId, { ...now, todos: [...now.todos.filter((t) => t.id !== temp.id && t.id !== saved.id), saved] });
  return saved;
}

/** Changes a to-do's words, person or due date. */
export async function updateTodo(todo: TripTodo, patch: Partial<Pick<TripTodo, 'title' | 'assignee' | 'due'>>): Promise<void> {
  const before = byTrip.get(todo.tripId) ?? EMPTY;
  const next = { ...todo, ...patch };
  if (patch.title !== undefined) next.title = clip(patch.title.trim(), TODO_TITLE_LIMIT);
  if (!next.title) throw new Error('Say what needs doing.');
  setTrip(todo.tripId, { ...before, todos: before.todos.map((t) => (t.id === todo.id ? next : t)) });
  if (!supabase) return;
  const { error } = await supabase
    .from('trip_todos')
    .update({ title: next.title, assignee: next.assignee ?? null, due: next.due ?? null })
    .eq('id', todo.id);
  if (error) {
    setTrip(todo.tripId, before);
    throw new Error(friendly(error.message));
  }
}

/** Ticks a to-do off, or back on. */
export async function setTodoDone(todo: TripTodo, userId: string, done: boolean): Promise<void> {
  const before = byTrip.get(todo.tripId) ?? EMPTY;
  const next: TripTodo = { ...todo, doneAt: done ? new Date().toISOString() : undefined, doneBy: done ? userId : undefined };
  setTrip(todo.tripId, { ...before, todos: before.todos.map((t) => (t.id === todo.id ? next : t)) });
  if (!supabase) return;
  const { error } = await supabase.rpc('set_todo_done', { todo: todo.id, done });
  if (error) {
    setTrip(todo.tripId, before);
    throw new Error(friendly(error.message));
  }
}

/** Removes a to-do. Returns it, for Undo. */
export async function removeTodo(todo: TripTodo): Promise<void> {
  const before = byTrip.get(todo.tripId) ?? EMPTY;
  setTrip(todo.tripId, { ...before, todos: before.todos.filter((t) => t.id !== todo.id) });
  if (!supabase) return;
  const { error } = await supabase.from('trip_todos').delete().eq('id', todo.id);
  if (error) {
    setTrip(todo.tripId, before);
    throw new Error(friendly(error.message));
  }
}

/**
 * Marks a To book plan as booked, by the person booking it (who may only be a viewer, so this goes
 * through mark_item_booked rather than a plain update). Planners use the plan's own Undo-able save.
 */
export async function markItemBooked(item: ItineraryItem, confirmation?: string): Promise<void> {
  const details = { ...item.details, toBook: undefined, bookBy: undefined, booked: true, ...(confirmation?.trim() ? { confirmation: confirmation.trim().slice(0, 60) } : {}) };
  const input = { category: item.category, subtype: item.subtype, title: item.title, day: item.day, time: item.time, details };
  showItemNow(item.id, input);
  if (!supabase) return;
  const { error } = await supabase.rpc('mark_item_booked', { item: item.id, confirmation: confirmation?.trim() || null });
  if (error) {
    showItemNow(item.id, { ...input, details: item.details });
    throw new Error(friendly(error.message));
  }
}

/** One line of the To do list: a loose to-do or a plan to book, in the shape the card and Trip check use. */
export type TodoLine =
  | { kind: 'todo'; id: string; title: string; assignee?: string; due?: string; done: boolean; todo: TripTodo }
  | { kind: 'book'; id: string; title: string; assignee?: string; due?: string; done: false; item: ItineraryItem };

/**
 * Everything on the trip's To do list, open first: plans to book (soonest plan first), then loose to-dos
 * by due date (none last), then the order they were added. Done loose to-dos come after, newest first.
 */
export function todoLines(items: ItineraryItem[], todos: TripTodo[]): TodoLine[] {
  const book: TodoLine[] = items
    .filter(needsBooking)
    .map((i) => ({ kind: 'book' as const, id: `book-${i.id}`, title: i.title, assignee: i.details.bookBy, due: undefined, done: false as const, item: i }))
    .sort((a, b) => (a.item.day ?? '9999').localeCompare(b.item.day ?? '9999'));
  const open = todos
    .filter((t) => !t.doneAt)
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.createdAt.localeCompare(b.createdAt))
    .map((t): TodoLine => ({ kind: 'todo', id: t.id, title: t.title, assignee: t.assignee, due: t.due, done: false, todo: t }));
  const done = todos
    .filter((t) => !!t.doneAt)
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
    .map((t): TodoLine => ({ kind: 'todo', id: t.id, title: t.title, assignee: t.assignee, due: t.due, done: true, todo: t }));
  return [...book, ...open, ...done];
}

/**
 * Trip check lines for the To do list: to-dos past their due date (one each), and on group trips the open
 * ones nobody has taken (one line for all of them). Ids change when the set changes, so a new unassigned
 * to-do brings the line back after "It's fine".
 */
export function todoIssues(lines: TodoLine[], { group, today }: { group: boolean; today: string }): TripIssue[] {
  const open = lines.filter((l) => !l.done);
  const out: TripIssue[] = [];
  for (const l of open) {
    if (l.due && l.due < today)
      out.push({
        id: `todo-overdue-${l.id}`,
        kind: 'todo',
        level: 'problem',
        title: `Overdue: ${l.title}`,
        detail: `It was due ${formatDay(l.due)} and isn't ticked off yet.`,
        day: l.due,
        itemIds: [],
        ask: '',
      });
  }
  const nobody = group ? open.filter((l) => !l.assignee) : [];
  if (nobody.length)
    out.push({
      id: `todo-nobody-${nobody.map((l) => l.id).sort().join(',')}`,
      kind: 'todo',
      level: 'tip',
      title: nobody.length === 1 ? `Nobody is on “${nobody[0].title}”` : `${nobody.length} to-dos have nobody on them`,
      detail:
        nobody.length === 1
          ? 'Pick someone in the To do list so it doesn’t fall through the cracks.'
          : `${nobody
              .slice(0, 3)
              .map((l) => (l.kind === 'book' ? `Book ${l.title}` : l.title))
              .join(', ')}${nobody.length > 3 ? ` and ${nobody.length - 3} more` : ''}. Pick someone for each in the To do list.`,
      day: today,
      itemIds: nobody.length === 1 && nobody[0].kind === 'book' ? [nobody[0].item.id] : [],
      ask: '',
    });
  return out;
}

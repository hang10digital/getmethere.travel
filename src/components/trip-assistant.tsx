import { Link } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { micWide, useMic } from '@/components/mic-button';
import { Button, CharCount, Chip, ErrorText, Row } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { flashPlan, unflashPlan } from '@/components/just-changed';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { useTheme } from '@/hooks/use-theme';
import { nearLimit } from '@/lib/limits';
import { ASSISTANT_MESSAGE_MAX, askAssistant, clearAssistant, deleteAssistantMessage, isTripWide, loadAssistant, type AssistantMessage, type PlanChange, type SaveableCard } from '@/lib/ai-assistant';
import { addTripResource, useTripResources, type ResourceKind, type TripSaveable } from '@/lib/trip-resources';
import { areaHeartKey, dayHeartKey } from '@/lib/hearts';
import { ResourceCover } from '@/components/trip-resources-ui';
import { LinearGradient } from 'expo-linear-gradient';
import { AiPlanError, afterSpend, draftInput, draftItems, formatCredits, getAiCredits, type AiCredits, type DraftItem } from '@/lib/ai-trip';
import { addItem, deleteItem, tripCanInvite, updateItem, updateTrip } from '@/lib/api';
import { costLabel, setItemCost, useTripBudget } from '@/lib/budget';
import { addTodo, removeTodo, useTripTodos } from '@/lib/trip-todos';
import { osmDetails, usableAddress } from '@/lib/place-info';
import { isPro } from '@/lib/pro';
import { editedInput, pollId, shiftDate, shiftedInput, splitStay } from '@/lib/assistant-edits';
import { itemInput } from '@/lib/reorder';
import { formatTime } from '@/lib/prefs';
import { AiFeedbackBar } from '@/components/ai-feedback-bar';
import { rateAi } from '@/lib/ai-feedback';
import { ASK_CREDITS, minAskCredits, useAiSettings } from '@/lib/ai-settings';
import { formatDay } from '@/lib/dates';
import { shortName } from '@/lib/profile';
import { useTripCheck } from '@/components/trip-check';
import type { ItineraryItem, Trip, User } from '@/lib/types';
import { TopUpCredits } from './top-up-credits';
import { takeTripAssistantAsk, useTripAssistantAsk } from '@/lib/ask-bubble';
import { canEditTrip, selectItems, selectTrip, useStore } from '@/lib/store';



const STARTERS = [
  'What am I missing?',
  'Fill my free day with something fun',
  'Find a great dinner spot for our first night',
  'Is this too packed?',
];

/** When the latest answer has no follow-ups (older chats, after a reload): ideas they haven't asked yet. */
const MORE = [
  ...STARTERS,
  'Any hidden gems nearby?',
  'Plan a rainy day backup',
  'How do we get between places?',
  'Best breakfast spots near our stay?',
  'What should we book ahead?',
  'Add a special experience',
];

/** The 2–3 prompts under the chat: the latest answer's follow-ups, else ideas not asked yet. */
function nextPrompts(messages: AssistantMessage[]): string[] {
  if (!messages.length) return STARTERS;
  const last = messages[messages.length - 1];
  if (last.role === 'assistant' && last.followups?.length) return last.followups.slice(0, 3);
  const asked = new Set(messages.filter((m) => m.role === 'user').map((m) => m.content.trim().toLowerCase()));
  return MORE.filter((p) => !asked.has(p.toLowerCase())).slice(0, 3);
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The trip's AI assistant: a chat with Claude about this trip. It answers questions and suggests plans as
 * cards that anyone planning the trip adds with one tap. The conversation is shared with everyone planning it.
 */
/** "Move ", or "Change dates " when only the end day changes (extend a stay). */
const changeVerb = (c: PlanChange) => (c.endDay && c.day === c.fromDay && c.time === c.fromTime ? 'Change dates: ' : 'Move ');

type AssistantProps = {
  trip: Trip;
  items: ItineraryItem[];
  user: User;
  people: User[];
  /** A question to send as soon as the chat opens (Trip check's "Fix with assistant"). */
  ask?: string | null;
  onAsked?: () => void;
  /** In the Ask AI panel: no heading of its own (the panel has one). */
  inPanel?: boolean;
};

/** Every plan gets the assistant: it runs on Travel credits, and running out shows a top-up prompt. */
export function TripAssistant(props: AssistantProps) {
  return <AssistantChat {...props} />;
}

/**
 * The trip's assistant in the Ask AI panel, on the trip's own page, for people who can edit the trip (it
 * replaced the trip's ✨ Assistant tab). Same shared chat, suggestions and Apply / Undo changes. Null for
 * anyone else, who get the general Ask AI instead.
 */
export function TripAssistantPanel({ tripId, user }: { tripId: string; user: User }) {
  const trip = useStore(selectTrip(tripId), tripId);
  const items = useStore(selectItems(tripId), tripId);
  const ids = trip ? [trip.ownerId, ...trip.memberIds] : [];
  const people = useStore((st) => ids.map((uid) => st.users.find((u) => u.id === uid)).filter((u): u is User => !!u), ids.join(','));
  // "Fix with assistant" and Ask AI's "Make this change" leave a question for this trip.
  const waiting = useTripAssistantAsk(tripId);
  const [ask, setAsk] = useState<string | null>(null);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => {
      const text = takeTripAssistantAsk(tripId);
      if (text) setAsk(text);
    }, 0);
    return () => clearTimeout(t);
  }, [waiting, tripId]);
  if (!trip || !canEditTrip(trip, user.id)) return null;
  return <AssistantChat key={tripId} trip={trip} items={items} user={user} people={people} ask={ask} onAsked={() => setAsk(null)} inPanel />;
}

/** Whether the signed-in person can use the trip assistant on this trip (the panel shows "This trip"). */
export function useCanAssistTrip(tripId: string | null, userId: string | null): boolean {
  const trip = useStore(selectTrip(tripId ?? ''), tripId ?? '');
  return !!tripId && !!trip && canEditTrip(trip, userId);
}

function AssistantChat({ trip, items, user, people, ask, onAsked, inPanel }: AssistantProps) {
  const theme = useTheme();
  const settings = useAiSettings();
  const [messages, setMessages] = useState<AssistantMessage[] | null>(null);
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const [text, setText] = useState('');
  // Grows with the message (about eight lines), then scrolls.
  const boxRef = useRef<ComponentRef<typeof TextInput>>(null);
  const box = useGrowingInput(boxRef, 44, 200, text);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // Suggestions added in this visit, by message id and index, so the card says "Added" right away.
  const [added, setAdded] = useState<Map<string, 'itinerary' | 'ideas'>>(new Map());
  // Guides, lists, sample days and neighbourhoods already saved to this trip.
  const savedResources = useTripResources(trip.id, true);
  const [saving, setSaving] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  // Changes applied in this visit, with what's needed to undo them.
  const [applied, setApplied] = useState<Record<string, { undo: () => Promise<unknown> }>>({});
  const [applying, setApplying] = useState<string | null>(null);
  // Answers whose changes were made straight away (direct instructions), with every key made, for Undo all.
  const [batches, setBatches] = useState<Record<string, string[]>>({});
  // The answer to a direct instruction, waiting to be made (runAll, just below the chat's other actions).
  const [autoRun, setAutoRun] = useState<AssistantMessage | null>(null);
  // Changes made straight away and then undone here: offered again (with Apply) rather than shown as done.
  const [undone, setUndone] = useState<Set<string>>(new Set());
  // Prices (for Undo of a price edit) and to-dos (to tell which suggested to-dos exist already).
  const money = useTripBudget(trip.id, true);
  const todos = useTripTodos(trip.id, true);
  // Polls need a paid planner on the trip (like invites), or a Professional plan.
  const [polls, setPolls] = useState(true);
  useEffect(() => {
    let live = true;
    if (isPro(user.plan)) return;
    tripCanInvite(trip.id)
      .then((ok) => live && setPolls(ok))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [trip.id, user.plan]);
  const peopleList = () => {
    const ids = [trip.ownerId, ...trip.memberIds];
    return ids.map((id) => {
      const p = id === user.id ? user : people.find((x) => x.id === id);
      return { id, name: p ? shortName(p) : 'Someone' };
    });
  };

  useEffect(() => {
    let live = true;
    loadAssistant(trip.id).then((m) => live && setMessages(m));
    getAiCredits(user.plan)
      .then((c) => live && setCredits(c))
      .catch(() => live && setCredits(null));
    return () => {
      live = false;
    };
  }, [trip.id, user.plan]);

  // What Trip check finds, sent along so the assistant knows the gaps without spending tokens hunting for them.
  const issues = useTripCheck(items);
  const checkLines = () => issues.map((i) => `${i.title}: ${i.detail}`);

  const lastAnswerId = [...(messages ?? [])].reverse().find((x) => x.role === 'assistant')?.id;
  // The question an answer replied to: the user message just before it.
  const questionOf = (m: AssistantMessage) => {
    const all = messages ?? [];
    const i = all.findIndex((x) => x.id === m.id);
    return [...all.slice(0, i)].reverse().find((x) => x.role === 'user')?.content ?? '';
  };
  const feedback = (m: AssistantMessage, rating: 1 | -1, reason?: string, regenerated = false) =>
    void rateAi(user.id, {
      kind: 'assistant',
      rating,
      ref: `${trip.id}:${m.id}`,
      prompt: questionOf(m),
      answer: { reply: m.content, suggestions: m.suggestions.map((s) => s.title), changes: m.changes },
      model: m.model,
      reason,
      regenerated,
    });

  // Try again: a fresh answer to the last question, replacing the one they didn't like.
  const retry = async () => {
    const old = (messages ?? []).find((x) => x.id === lastAnswerId);
    if (!old || busy) return;
    const question = questionOf(old);
    if (!question) return;
    setBusy(true);
    setError(null);
    feedback(old, -1, undefined, true);
    try {
      const res = await askAssistant(trip.id, question, user.id, true, checkLines(), peopleList(), polls);
      setMessages((all) => (all ?? []).map((x) => (x.id === old.id ? res.answer : x)));
      void deleteAssistantMessage(old.id);
      if (credits && res.credits) setCredits(afterSpend(credits, res.credits.left));
    } catch (e) {
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(false);
    }
  };

  const { mic, listening, wide, error: micError, stop: stopMic } = useMic(
    text,
    (t) => {
      setText(t.slice(0, ASSISTANT_MESSAGE_MAX));
      box.grow();
    },
    { disabled: busy },
  );
  const send = async (message = text) => {
    const m = message.trim();
    if (!m || busy) return;
    stopMic();
    setBusy(true);
    setError(null);
    setText('');
    box.reset();
    const pending: AssistantMessage = { id: 'pending', role: 'user', content: m, suggestions: [], changes: [], resources: [], userId: user.id, createdAt: new Date().toISOString() };
    setMessages((all) => [...(all ?? []), pending]);
    try {
      const res = await askAssistant(trip.id, m, user.id, false, checkLines(), peopleList(), polls);
      setMessages((all) => [...(all ?? []).filter((x) => x.id !== 'pending'), res.question, res.answer]);
      // A direct instruction ("add dinner at Bestia on day 3"): make it now, with Undo.
      if (res.answer.applyNow) setAutoRun(res.answer);
      if (credits && res.credits) {
        const left = res.credits.left;
        setCredits(afterSpend(credits, left));
      }
    } catch (e) {
      setMessages((all) => (all ?? []).filter((x) => x.id !== 'pending'));
      setText(m);
      box.grow();
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(false);
    }
  };

  // "Fix with assistant" from Trip check: ask it once the chat has loaded.
  useEffect(() => {
    if (!ask || messages === null || busy) return;
    const t = setTimeout(() => {
      onAsked?.();
      void send(ask);
    }, 0);
    return () => clearTimeout(t);
    // send is recreated each render; this only needs to run when a new question arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, messages === null]);

  /** A suggestion as a plan to save: its poll, and the street address of a named place when OpenStreetMap knows it. */
  const planOf = async (messageId: string, d: DraftItem) => {
    const input = draftInput(d);
    if (d.poll && polls) input.details = { ...input.details, choice: pollId(messageId, d.poll), pollName: d.poll };
    if ((d.category === 'stay' || d.category === 'activity') && !input.details.address && d.location) {
      const name = d.placeName || d.title.replace(/^.*\b(at|in)\s+/i, '');
      const info = await Promise.race([osmDetails(`${name}, ${d.location}`), new Promise<null>((r) => setTimeout(() => r(null), 3000))]).catch(() => null);
      const address = usableAddress(info?.address, d.location.split(',')[0]);
      if (address) input.details = { ...input.details, address };
    }
    return input;
  };

  /** Saves one suggestion and returns how to undo it. A real flight's fare goes in the trip budget. */
  const addOne = async (messageId: string, d: DraftItem, to: 'itinerary' | 'ideas') => {
    const input = await planOf(messageId, d);
    const newId = await addItem(
      trip.id,
      to === 'ideas' ? { ...input, day: null, time: null, details: { ...input.details, ...(input.day ? { ideaDay: input.day } : {}) } } : input,
    );
    const price = d.flight?.price ? { amount: d.flight.price, currency: d.flight.currency } : d.stayPrice ? { amount: d.stayPrice.total, currency: d.stayPrice.currency } : null;
    if (price) await setItemCost(trip.id, newId, { ...price, perPerson: false }).catch(() => undefined);
    flashPlan(trip.id, newId);
    return () => deleteItem(trip.id, newId);
  };

  // To the itinerary (on its day), or to Ideas (no day; a suggested day is kept as the idea's date).
  const add = async (key: string, messageId: string, d: DraftItem, to: 'itinerary' | 'ideas') => {
    setAdding(key);
    setError(null);
    try {
      const undo = await addOne(messageId, d, to);
      setAdded((s) => new Map(s).set(key, to));
      setApplied((a) => ({ ...a, [key]: { undo } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
    }
  };

  /** Makes everything a direct instruction asked for: its new plans, then its changes. Undo all takes it back. */
  const runAll = async (m: AssistantMessage) => {
    setApplying('all');
    const keys: string[] = [];
    try {
      for (const [n, d] of m.suggestions.entries()) {
        const key = `${m.id}:${n}`;
        try {
          const to = d.day ? 'itinerary' : 'ideas';
          const undo = await addOne(m.id, d, to);
          setAdded((s) => new Map(s).set(key, to));
          setApplied((a) => ({ ...a, [key]: { undo } }));
          keys.push(key);
        } catch (e) {
          setError((e as Error).message);
        }
      }
      for (const [n, c] of m.changes.entries()) {
        const key = `${m.id}~${n}`;
        try {
          await applyOne(key, c, m.id);
          keys.push(key);
        } catch (e) {
          setError((e as Error).message);
        }
      }
    } finally {
      setBatches((b) => ({ ...b, [m.id]: keys }));
      setApplying(null);
    }
  };

  useEffect(() => {
    if (!autoRun) return;
    const t = setTimeout(() => {
      setAutoRun(null);
      void runAll(autoRun);
    }, 0);
    return () => clearTimeout(t);
    // runAll is recreated each render; this only needs to run when a new instruction's answer arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  /** Takes back everything an answer made straight away, newest first. */
  const undoAll = async (messageId: string) => {
    const keys = [...(batches[messageId] ?? [])].reverse();
    setApplying('all');
    setError(null);
    try {
      for (const key of keys) {
        const a = applied[key];
        if (!a) continue;
        await a.undo();
        setUndone((u) => new Set(u).add(key));
        setApplied((all) => {
          const next = { ...all };
          delete next[key];
          return next;
        });
        setAdded((s) => {
          const next = new Map(s);
          next.delete(key);
          return next;
        });
      }
      setBatches((b) => ({ ...b, [messageId]: [] }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setApplying(null);
    }
  };

  const saveResource = async (key: string, c: SaveableCard) => {
    setSaving(key);
    setError(null);
    try {
      await addTripResource(trip.id, saveableOf(c));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  const shiftDay = (day: string | undefined, from: string | null, to: string | null) => {
    if (!day || !from || !to) return day;
    const d = new Date(Date.parse(day) + (Date.parse(to) - Date.parse(from)));
    return d.toISOString().slice(0, 10);
  };

  /** Applies one change and remembers how to undo it. */
  const applyOne = async (key: string, c: PlanChange, messageId = '') => {
    const remember = (undo: () => Promise<unknown>) => setApplied((a) => ({ ...a, [key]: { undo } }));
    if (c.action === 'todo' && c.todo) {
      const made = await addTodo(trip.id, user.id, { title: c.todo.title, assignee: c.todo.assignee ?? null, due: c.todo.due ?? null });
      return remember(() => removeTodo(made));
    }
    if (c.action === 'trip' && c.trip) {
      const was = { title: trip.title, plannedStart: trip.plannedStart, plannedEnd: trip.plannedEnd };
      await updateTrip(trip.id, {
        ...(c.trip.title ? { title: c.trip.title } : {}),
        ...(c.trip.start ? { plannedStart: c.trip.start, plannedEnd: c.trip.end ?? c.trip.start } : {}),
      });
      return remember(() => updateTrip(trip.id, { title: was.title, plannedStart: was.plannedStart, plannedEnd: was.plannedEnd }));
    }
    if (c.action === 'shift' && c.days) {
      const days = c.days;
      const dated = items.filter((i) => i.day);
      for (const i of dated) await updateItem(trip.id, i.id, shiftedInput(itemInput(i), days));
      const picked = trip.plannedStart ? { plannedStart: trip.plannedStart, plannedEnd: trip.plannedEnd } : null;
      if (picked) await updateTrip(trip.id, { plannedStart: shiftDate(picked.plannedStart, days), plannedEnd: shiftDate(picked.plannedEnd, days) });
      return remember(async () => {
        for (const i of dated) await updateItem(trip.id, i.id, itemInput(i));
        if (picked) await updateTrip(trip.id, picked);
      });
    }
    const item = items.find((i) => i.id === c.itemId);
    if (!item) return;
    const before = itemInput(item);
    if (c.action === 'remove') {
      await deleteItem(trip.id, item.id);
      return remember(() => addItem(trip.id, before));
    }
    if (c.action === 'replace' && c.with) {
      const next = await planOf(messageId, c.with);
      const split = next.day ? splitStay(item, { category: next.category, day: next.day, endDay: next.details.endDay ?? '' }) : null;
      let copyId: string | null = null;
      if (split) {
        // Keep the old stay for the nights around the new one: before it on the plan itself, after it as a copy.
        const first = split.before ?? split.after!;
        await updateItem(trip.id, item.id, { ...before, day: first[0], details: { ...before.details, endDay: first[1] } });
        if (split.before && split.after) copyId = await addItem(trip.id, { ...before, day: split.after[0], details: { ...before.details, endDay: split.after[1] } });
      } else {
        await deleteItem(trip.id, item.id);
      }
      const newId = await addItem(trip.id, next);
      const price = c.with.flight?.price ? { amount: c.with.flight.price, currency: c.with.flight.currency } : c.with.stayPrice ? { amount: c.with.stayPrice.total, currency: c.with.stayPrice.currency } : null;
      if (price) await setItemCost(trip.id, newId, { ...price, perPerson: false }).catch(() => undefined);
      flashPlan(trip.id, newId);
      return remember(async () => {
        await deleteItem(trip.id, newId);
        if (copyId) await deleteItem(trip.id, copyId);
        if (split) await updateItem(trip.id, item.id, before);
        else await addItem(trip.id, before);
      });
    }
    if (c.action === 'edit') {
      const cost = money.costs.find((x) => x.itemId === item.id);
      await updateItem(trip.id, item.id, editedInput(before, c, item.details.endDay));
      if (c.edit?.price) await setItemCost(trip.id, item.id, c.edit.price);
      flashPlan(trip.id, item.id);
      return remember(async () => {
        await updateItem(trip.id, item.id, before);
        if (c.edit?.price) await setItemCost(trip.id, item.id, cost ? { amount: cost.amount, currency: cost.currency, perPerson: cost.perPerson } : null);
        unflashPlan(item.id);
      });
    }
    // A change that sets its own end day (extend a stay) wins; otherwise the end day moves with the plan.
    const endDay = c.endDay !== undefined && c.endDay !== null ? c.endDay : shiftDay(item.details.endDay, item.day ?? null, c.day);
    await updateItem(trip.id, item.id, { ...before, day: c.day, time: c.time, details: { ...before.details, ...(endDay ? { endDay } : {}) } });
    flashPlan(trip.id, item.id);
    return remember(async () => {
      await updateItem(trip.id, item.id, before);
      unflashPlan(item.id);
    });
  };

  const apply = async (pending: [string, PlanChange][], messageId = '') => {
    setApplying(pending.length > 1 ? 'all' : pending[0][0]);
    setError(null);
    try {
      for (const [key, c] of pending) await applyOne(key, c, messageId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setApplying(null);
    }
  };

  const undo = async (key: string) => {
    const a = applied[key];
    if (!a) return;
    setApplying(key);
    try {
      await a.undo();
      setUndone((u) => new Set(u).add(key));
      setApplied((all) => {
        const next = { ...all };
        delete next[key];
        return next;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setApplying(null);
    }
  };

  /** Takes back one added suggestion. */
  const undoAdd = async (key: string) => {
    await undo(key);
    setAdded((s) => {
      const next = new Map(s);
      next.delete(key);
      return next;
    });
  };

  /** Done already: applied here, or the trip already looks like the change (applied by someone else). */
  const isDone = (key: string, c: PlanChange) => {
    if (applied[key]) return true;
    const madeEarlier = !!c.auto && !undone.has(key);
    if (c.action === 'todo') return todos.todos.some((t) => sameTitle(t.title, c.todo?.title ?? c.title)) || madeEarlier;
    if (c.action === 'trip') return (!c.trip?.title || trip.title === c.trip.title) && (!c.trip?.start || trip.plannedStart === c.trip.start);
    // Moving the whole trip can't be told from the trip itself: one made straight away isn't offered again.
    if (c.action === 'shift') return madeEarlier;
    if (c.action === 'replace') return items.some((i) => sameTitle(i.title, c.with?.title ?? '') && (i.day ?? '') === (c.with?.day ?? ''));
    const item = items.find((i) => i.id === c.itemId);
    if (!item) return c.action === 'remove';
    const placed = (item.day ?? null) === c.day && (item.time?.slice(0, 5) ?? null) === c.time && (!c.endDay || (item.details.endDay ?? null) === c.endDay);
    if (c.action === 'edit') {
      const e = c.edit ?? {};
      return (
        placed &&
        (e.title === undefined || item.title === e.title) &&
        (e.notes === undefined || item.details.notes === e.notes) &&
        (e.confirmation === undefined || item.details.confirmation === e.confirmation) &&
        (e.who === undefined || [...(item.details.who ?? [])].sort().join() === [...e.who].sort().join()) &&
        (e.toBook === undefined || !!item.details.toBook === e.toBook)
      );
    }
    return c.action === 'move' && placed;
  };
  const when = (day: string | null, time: string | null) => [day ? formatDay(day) : 'no day', time ? formatTime(time) : ''].filter(Boolean).join(' ');

  /** One change in words: "Swap Hotel A" · "for Hotel B, Jun 3 to Jun 4". */
  const describe = (c: PlanChange): { verb: string; title: string; detail: string } => {
    const range = (a?: string | null, b?: string | null) => (a ? `${formatDay(a)}${b && b !== a ? ` to ${formatDay(b)}` : ''}` : '');
    switch (c.action) {
      case 'remove':
        return { verb: 'Remove ', title: c.title, detail: when(c.fromDay, c.fromTime) };
      case 'replace':
        return { verb: 'Swap ', title: c.title, detail: `for ${c.with?.title ?? 'a new plan'}${c.with?.day ? `, ${c.with.category === 'stay' ? range(c.with.day, c.with.endDay) : when(c.with.day, c.with.time || null)}` : ''}` };
      case 'todo':
        return {
          verb: 'To do: ',
          title: c.todo?.title ?? c.title,
          detail: [c.todo?.assignee ? `for ${nameOf(c.todo.assignee)}` : 'for anyone', c.todo?.due ? `by ${formatDay(c.todo.due)}` : ''].filter(Boolean).join(', '),
        };
      case 'trip':
        return { verb: c.trip?.title ? 'Rename trip: ' : 'Trip dates: ', title: c.trip?.title ?? range(c.trip?.start, c.trip?.end), detail: c.trip?.title && c.trip.start ? range(c.trip.start, c.trip.end) : '' };
      case 'shift':
        return { verb: 'Move the whole trip ', title: `${Math.abs(c.days ?? 0)} day${Math.abs(c.days ?? 0) === 1 ? '' : 's'} ${(c.days ?? 0) > 0 ? 'later' : 'earlier'}`, detail: 'every plan and the trip dates' };
      case 'edit': {
        const e = c.edit ?? {};
        const bits = [
          e.title ? `name: ${e.title}` : '',
          c.day !== c.fromDay || c.time !== c.fromTime ? `${when(c.fromDay, c.fromTime)} → ${when(c.day, c.time)}` : '',
          c.endDay ? `ends ${formatDay(c.endDay)}` : '',
          e.who ? (e.who.length ? `going: ${e.who.map(nameOf).join(', ')}` : 'everyone going') : '',
          e.price ? `price ${costLabel(e.price)}` : '',
          e.confirmation ? `confirmation ${e.confirmation}` : '',
          e.toBook === true ? `to book${e.bookBy ? ` by ${nameOf(e.bookBy)}` : ''}` : e.toBook === false ? 'booked' : '',
          e.notes ? 'new notes' : '',
        ].filter(Boolean);
        return { verb: 'Edit ', title: c.title, detail: bits.join(', ') };
      }
      default:
        return {
          verb: changeVerb(c),
          title: c.title,
          detail:
            c.endDay && c.day === c.fromDay && c.time === c.fromTime
              ? `ends ${c.fromEndDay ? formatDay(c.fromEndDay) : 'not set'} → ${formatDay(c.endDay)}`
              : `${when(c.fromDay, c.fromTime)} → ${when(c.day, c.time)}${c.endDay && c.endDay !== c.fromEndDay ? `, ends ${formatDay(c.endDay)}` : ''}`,
        };
    }
  };

  const clear = async () => {
    await clearAssistant(trip.id);
    setMessages([]);
  };

  const outOfCredits = upgrade || (credits ? credits.total < minAskCredits(settings) : false);
  const nameOf = (id: string | null) => (id === user.id ? 'You' : (people.find((p) => p.id === id) ? shortName(people.find((p) => p.id === id)!) : 'Someone'));

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.head}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          {inPanel ? null : <ThemedText type="smallBold">✨ Trip assistant</ThemedText>}
          <ThemedText type="small" themeColor="textSecondary">
            {inPanel
              ? `Ask about ${trip.title}, or tell it what to change ("dinner at Bestia on day 3"): it makes the change, with Undo. Everyone planning it sees this chat.`
              : 'Ask anything about this trip, or for ideas to add. Everyone planning it sees this chat.'}
          </ThemedText>
        </View>
        {messages?.length ? (
          <Pressable onPress={clear} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" themeColor="textSecondary">
              Clear chat
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      {messages === null ? <ActivityIndicator color={Accent} /> : null}

      {messages?.map((m) => {
        const mine = m.role === 'user';
        const cards = m.suggestions.length ? draftItems({ title: '', summary: '', items: m.suggestions }, user.id) : [];
        return (
          <View key={m.id} style={{ gap: Spacing.two, alignItems: mine ? 'flex-end' : 'flex-start' }}>
            {mine && m.userId !== user.id ? (
              <ThemedText type="small" themeColor="textSecondary">
                {nameOf(m.userId)}
              </ThemedText>
            ) : null}
            <View style={[styles.bubble, mine ? { backgroundColor: Accent } : { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={mine ? { color: '#ffffff' } : undefined}>{m.content}</ThemedText>
            </View>
            {batches[m.id]?.length ? (
              <View style={[styles.doneBand, { borderColor: Accent }]}>
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700', flexShrink: 1 }}>
                  ✓ Done: {batches[m.id].length === 1 ? '1 change' : `${batches[m.id].length} changes`} made to the trip
                </ThemedText>
                <Pressable onPress={() => undoAll(m.id)} disabled={!!applying} hitSlop={6} accessibilityRole="button" accessibilityLabel="Undo all of these changes">
                  <ThemedText type="small" style={{ fontWeight: '700' }}>
                    {applying === 'all' ? 'Undoing…' : 'Undo all'}
                  </ThemedText>
                </Pressable>
              </View>
            ) : !mine && m.id === lastAnswerId && applying === 'all' && m.applyNow ? (
              <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
                <ActivityIndicator color={Accent} />
                <ThemedText type="small" themeColor="textSecondary">
                  Making the changes…
                </ThemedText>
              </View>
            ) : null}
            {cards.length ? (
              <View style={{ alignSelf: 'stretch', gap: Spacing.two }}>
                {cards.map((item, n) => {
                  const key = `${m.id}:${n}`;
                  const where = added.get(key) ?? (items.some((i) => sameTitle(i.title, item.title)) ? (items.find((i) => sameTitle(i.title, item.title))?.day ? 'itinerary' : 'ideas') : null);
                  const link = (label: string, to: 'itinerary' | 'ideas') => (
                    <Pressable onPress={() => add(key, m.id, m.suggestions[n], to)} disabled={!!adding} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${label}: ${item.title}`}>
                      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                        {label}
                      </ThemedText>
                    </Pressable>
                  );
                  return (
                    <View key={key} style={{ gap: Spacing.one }}>
                      <ItemRow item={item} />
                      <View style={styles.addRow}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {item.day ? formatDay(item.day) : 'Idea, no day yet'}
                        </ThemedText>
                        {where ? (
                          <View style={styles.addLinks}>
                            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                              {where === 'ideas' ? '✓ In Ideas' : '✓ Added'}
                            </ThemedText>
                            {applied[key] && !batches[m.id]?.length ? (
                              <Pressable onPress={() => undoAdd(key)} disabled={!!applying} hitSlop={6} accessibilityRole="button">
                                <ThemedText type="small" themeColor="textSecondary">
                                  {applying === key ? 'Undoing…' : 'Undo'}
                                </ThemedText>
                              </Pressable>
                            ) : null}
                          </View>
                        ) : adding === key ? (
                          <ThemedText type="small" themeColor="textSecondary">
                            Adding…
                          </ThemedText>
                        ) : (
                          <View style={styles.addLinks}>
                            {item.day ? link('+ Itinerary', 'itinerary') : null}
                            {link(item.day ? '+ Ideas' : '+ Add to Ideas', 'ideas')}
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
            {m.resources?.length ? (
              <View style={{ alignSelf: 'stretch', gap: Spacing.two }}>
                {m.resources.map((c, n) => {
                  const key = `${m.id}#${n}`;
                  const thing = saveableOf(c);
                  const saved = savedResources.some((r) => r.kind === thing.kind && r.key === thing.key);
                  return (
                    <ResourceSuggestion
                      key={key}
                      card={c}
                      saved={saved}
                      saving={saving === key}
                      onSave={saving ? undefined : () => saveResource(key, c)}
                    />
                  );
                })}
              </View>
            ) : null}
            {m.changes.length ? (
              <View style={[styles.changes, { borderColor: theme.backgroundSelected }]}>
                <View style={styles.addRow}>
                  <ThemedText type="smallBold">{m.changes.every((c, n) => isDone(`${m.id}~${n}`, c)) && m.changes.some((c) => c.auto) ? 'Changes made' : 'Suggested changes'}</ThemedText>
                  {(() => {
                    const pending = m.changes.map((c, n) => [`${m.id}~${n}`, c] as [string, PlanChange]).filter(([k, c]) => !isDone(k, c) && (isTripWide(c) || items.some((i) => i.id === c.itemId)));
                    return pending.length > 1 ? (
                      <Pressable onPress={() => apply(pending, m.id)} disabled={!!applying} hitSlop={6} accessibilityRole="button">
                        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                          {applying === 'all' ? 'Applying…' : `Apply all ${pending.length}`}
                        </ThemedText>
                      </Pressable>
                    ) : null;
                  })()}
                </View>
                {m.changes.map((c, n) => {
                  const key = `${m.id}~${n}`;
                  const done = isDone(key, c);
                  const gone = !done && !isTripWide(c) && !items.some((i) => i.id === c.itemId);
                  return (
                    <View key={key} style={[styles.change, { borderColor: theme.backgroundSelected }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <ThemedText type="small">
                          <ThemedText type="smallBold">{describe(c).verb}</ThemedText>
                          {describe(c).title}
                        </ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {[describe(c).detail, c.reason].filter(Boolean).join(' · ')}
                        </ThemedText>
                      </View>
                      {gone ? (
                        <ThemedText type="small" themeColor="textSecondary">
                          No longer on the trip
                        </ThemedText>
                      ) : done ? (
                        <View style={{ alignItems: 'flex-end' }}>
                          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                            ✓ Done
                          </ThemedText>
                          {applied[key] && !batches[m.id]?.length ? (
                            <Pressable onPress={() => undo(key)} disabled={!!applying} hitSlop={6} accessibilityRole="button">
                              <ThemedText type="small" themeColor="textSecondary">
                                {applying === key ? 'Undoing…' : 'Undo'}
                              </ThemedText>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : (
                        <Pressable onPress={() => apply([[key, c]], m.id)} disabled={!!applying} style={[styles.applyBtn, { borderColor: Accent }]} accessibilityRole="button" accessibilityLabel={`Apply: ${c.action} ${c.title}`}>
                          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                            {applying === key ? '…' : 'Apply'}
                          </ThemedText>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : null}
            {!mine && !m.id.startsWith('a-') ? (
              <AiFeedbackBar
                key={`fb-${m.id}`}
                onRate={(rating, reason) => feedback(m, rating, reason)}
                onRetry={m.id === lastAnswerId ? retry : undefined}
                retrying={busy}
              />
            ) : null}
          </View>
        );
      })}

      {busy ? (
        <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
          <ActivityIndicator color={Accent} />
          <ThemedText type="small" themeColor="textSecondary">
            Looking over your trip…
          </ThemedText>
        </View>
      ) : null}

      <ErrorText message={error} />

      {outOfCredits ? (
        <TopUpCredits monthly={settings.monthly[user.plan]} what="keep asking about this trip" />
      ) : (
        <>
          {!busy ? (
            <Row>
              {nextPrompts(messages ?? []).map((s) => (
                <Chip key={s} label={s} onPress={() => send(s)} />
              ))}
            </Row>
          ) : null}
          <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }, wide && micWide.box]}>
            <TextInput
              ref={boxRef}
              value={text}
              onChangeText={(t) => {
                setText(t);
                box.grow();
              }}
              onContentSizeChange={box.onContentSizeChange}
              multiline
              maxLength={ASSISTANT_MESSAGE_MAX}
              placeholder={listening ? 'Listening… say your question' : 'Ask, or tell it what to change…'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, height: box.height }, wide && micWide.input]}
              accessibilityLabel="Message the trip assistant"
              onKeyPress={(e) => {
                const ev = e.nativeEvent as { key: string; shiftKey?: boolean };
                if (ev.key === 'Enter' && !ev.shiftKey) {
                  (e as unknown as { preventDefault?: () => void }).preventDefault?.();
                  void send();
                }
              }}
            />
            {mic}
            <Button label="Ask" onPress={() => send()} disabled={busy || !text.trim()} />
          </View>
          <ErrorText message={micError} />
          {nearLimit(text.length, ASSISTANT_MESSAGE_MAX) ? (
            <View style={{ alignSelf: 'flex-end' }}>
              <CharCount value={text} max={ASSISTANT_MESSAGE_MAX} />
            </View>
          ) : null}
          {credits ? (
            <ThemedText type="small" themeColor="textSecondary">
              ✨ {formatCredits(credits.total)} Travel credits · a question uses about {ASK_CREDITS[settings.assistantModel].map(formatCredits).join('–')} ·{' '}
              <Link href="/pricing" style={{ color: Accent }}>
                Get more
              </Link>
            </ThemedText>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  doneBand: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.button,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  bubble: { maxWidth: '85%', borderRadius: 16, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  changes: { alignSelf: 'stretch', borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  change: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth },
  applyBtn: { borderWidth: 1.5, borderRadius: Radius.button, paddingVertical: 4, paddingHorizontal: Spacing.three },
  addRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.one },
  addLinks: { flexDirection: 'row', gap: Spacing.three },
  resource: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.two },
  resourceThumb: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, borderWidth: 1, borderRadius: 14, padding: Spacing.two },
  input: { flex: 1, minHeight: 44, maxHeight: 200, fontSize: 16, lineHeight: 22, padding: Spacing.one },
});

/** What saving a card to the trip stores (same keys as the Save buttons elsewhere). */
function saveableOf(c: SaveableCard): TripSaveable & { kind: ResourceKind } {
  if (c.kind === 'list') return { kind: 'list', key: c.id, name: c.title, location: c.cityKey, photoUrl: c.photo };
  if (c.kind === 'day') return { kind: 'day', key: dayHeartKey(c.cityKey, c.dayId), name: c.title, location: c.cityKey, photoUrl: c.photo };
  if (c.kind === 'area') return { kind: 'area', key: areaHeartKey(c.cityKey, c.areaKey), name: c.name, location: c.cityKey };
  return { kind: 'guide', key: c.areaKey ? `${c.cityKey}|${c.areaKey}` : c.cityKey, name: c.title, location: c.cityKey };
}

const RESOURCE_KICKER: Record<SaveableCard['kind'], string> = { guide: 'GUIDE', list: 'LIST', day: 'SAMPLE DAY', area: 'NEIGHBOURHOOD' };

/** A guide, list, sample day or neighbourhood the assistant suggests saving to the trip. */
function ResourceSuggestion({ card, saved, saving, onSave }: { card: SaveableCard; saved: boolean; saving: boolean; onSave?: () => void }) {
  const theme = useTheme();
  const thing = saveableOf(card);
  const sub = card.kind === 'list' ? `${card.places} places` : card.kind === 'day' ? card.stops.slice(0, 3).join(' → ') : card.kind === 'area' ? card.blurb : card.dek;
  return (
    <View style={[styles.resource, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.resourceThumb}>
        {card.kind === 'guide' ? (
          <LinearGradient colors={['#1d3b4a', '#0E9F8B']} style={StyleSheet.absoluteFill} />
        ) : (
          <ResourceCover kind={card.kind} id={thing.key} name={thing.name} cityKey={card.cityKey} height={56} />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.5 }}>
          {RESOURCE_KICKER[card.kind]}
        </ThemedText>
        <ThemedText type="smallBold" numberOfLines={1}>
          {thing.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {sub}
        </ThemedText>
      </View>
      {saved ? (
        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
          ✓ Saved
        </ThemedText>
      ) : (
        <Pressable onPress={onSave} disabled={!onSave} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Save ${thing.name} to this trip`}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {saving ? 'Saving…' : '+ Save to trip'}
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

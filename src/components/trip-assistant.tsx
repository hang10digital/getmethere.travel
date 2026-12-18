import { Link } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { useMic } from '@/components/mic-button';
import { Button, CharCount, Chip, ErrorText, Row } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { flashPlan, unflashPlan } from '@/components/just-changed';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { useTheme } from '@/hooks/use-theme';
import { nearLimit } from '@/lib/limits';
import { ASSISTANT_MESSAGE_MAX, askAssistant, clearAssistant, deleteAssistantMessage, loadAssistant, type AssistantMessage, type PlanChange, type SaveableCard } from '@/lib/ai-assistant';
import { addTripResource, useTripResources, type ResourceKind, type TripSaveable } from '@/lib/trip-resources';
import { areaHeartKey, dayHeartKey } from '@/lib/hearts';
import { ResourceCover } from '@/components/trip-resources-ui';
import { LinearGradient } from 'expo-linear-gradient';
import { AiPlanError, afterSpend, draftInput, draftItems, formatCredits, getAiCredits, type AiCredits, type DraftItem } from '@/lib/ai-trip';
import { addItem, deleteItem, updateItem } from '@/lib/api';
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
      const res = await askAssistant(trip.id, question, user.id, true, checkLines());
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

  const { mic, listening, error: micError, stop: stopMic } = useMic(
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
      const res = await askAssistant(trip.id, m, user.id, false, checkLines());
      setMessages((all) => [...(all ?? []).filter((x) => x.id !== 'pending'), res.question, res.answer]);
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

  // To the itinerary (on its day), or to Ideas (no day; a suggested day is kept as the idea's date).
  const add = async (key: string, d: DraftItem, to: 'itinerary' | 'ideas') => {
    setAdding(key);
    setError(null);
    try {
      const input = draftInput(d);
      const newId = await addItem(
        trip.id,
        to === 'ideas' ? { ...input, day: null, time: null, details: { ...input.details, ...(input.day ? { ideaDay: input.day } : {}) } } : input,
      );
      setAdded((s) => new Map(s).set(key, to));
      flashPlan(trip.id, newId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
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
  const applyOne = async (key: string, c: PlanChange) => {
    const item = items.find((i) => i.id === c.itemId);
    if (!item) return;
    const before = itemInput(item);
    if (c.action === 'remove') {
      await deleteItem(trip.id, item.id);
      setApplied((a) => ({ ...a, [key]: { undo: () => addItem(trip.id, before) } }));
    } else {
      // A change that sets its own end day (extend a stay) wins; otherwise the end day moves with the plan.
      const endDay = c.endDay !== undefined && c.endDay !== null ? c.endDay : shiftDay(item.details.endDay, item.day ?? null, c.day);
      await updateItem(trip.id, item.id, { ...before, day: c.day, time: c.time, details: { ...before.details, ...(endDay ? { endDay } : {}) } });
      flashPlan(trip.id, item.id);
      setApplied((a) => ({
        ...a,
        [key]: {
          undo: async () => {
            await updateItem(trip.id, item.id, before);
            unflashPlan(item.id);
          },
        },
      }));
    }
  };

  const apply = async (pending: [string, PlanChange][]) => {
    setApplying(pending.length > 1 ? 'all' : pending[0][0]);
    setError(null);
    try {
      for (const [key, c] of pending) await applyOne(key, c);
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

  /** Done already: applied here, or the trip already looks like the change (applied by someone else). */
  const isDone = (key: string, c: PlanChange) => {
    if (applied[key]) return true;
    const item = items.find((i) => i.id === c.itemId);
    if (!item) return c.action === 'remove';
    return (
      c.action === 'move' &&
      (item.day ?? null) === c.day &&
      (item.time?.slice(0, 5) ?? null) === c.time &&
      (!c.endDay || (item.details.endDay ?? null) === c.endDay)
    );
  };
  const when = (day: string | null, time: string | null) => [day ? formatDay(day) : 'no day', time ? formatTime(time) : ''].filter(Boolean).join(' ');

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
              ? `Ask about ${trip.title}, or ask it to change plans: you review each change, with Undo. Everyone planning it sees this chat.`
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
            {cards.length ? (
              <View style={{ alignSelf: 'stretch', gap: Spacing.two }}>
                {cards.map((item, n) => {
                  const key = `${m.id}:${n}`;
                  const where = added.get(key) ?? (items.some((i) => sameTitle(i.title, item.title)) ? (items.find((i) => sameTitle(i.title, item.title))?.day ? 'itinerary' : 'ideas') : null);
                  const link = (label: string, to: 'itinerary' | 'ideas') => (
                    <Pressable onPress={() => add(key, m.suggestions[n], to)} disabled={!!adding} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${label}: ${item.title}`}>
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
                          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                            {where === 'ideas' ? '✓ In Ideas' : '✓ Added'}
                          </ThemedText>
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
                  <ThemedText type="smallBold">Suggested changes</ThemedText>
                  {(() => {
                    const pending = m.changes.map((c, n) => [`${m.id}~${n}`, c] as [string, PlanChange]).filter(([k, c]) => !isDone(k, c) && items.some((i) => i.id === c.itemId));
                    return pending.length > 1 ? (
                      <Pressable onPress={() => apply(pending)} disabled={!!applying} hitSlop={6} accessibilityRole="button">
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
                  const gone = !done && !items.some((i) => i.id === c.itemId);
                  return (
                    <View key={key} style={[styles.change, { borderColor: theme.backgroundSelected }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <ThemedText type="small">
                          <ThemedText type="smallBold">{c.action === 'remove' ? 'Remove ' : changeVerb(c)}</ThemedText>
                          {c.title}
                        </ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {c.action === 'move'
                            ? c.endDay && c.day === c.fromDay && c.time === c.fromTime
                              ? `ends ${c.fromEndDay ? formatDay(c.fromEndDay) : 'not set'} → ${formatDay(c.endDay)}`
                              : `${when(c.fromDay, c.fromTime)} → ${when(c.day, c.time)}${c.endDay && c.endDay !== c.fromEndDay ? `, ends ${formatDay(c.endDay)}` : ''}`
                            : when(c.fromDay, c.fromTime)}
                          {c.reason ? ` · ${c.reason}` : ''}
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
                          {applied[key] ? (
                            <Pressable onPress={() => undo(key)} disabled={!!applying} hitSlop={6} accessibilityRole="button">
                              <ThemedText type="small" themeColor="textSecondary">
                                {applying === key ? 'Undoing…' : 'Undo'}
                              </ThemedText>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : (
                        <Pressable onPress={() => apply([[key, c]])} disabled={!!applying} style={[styles.applyBtn, { borderColor: Accent }]} accessibilityRole="button" accessibilityLabel={`Apply: ${c.action} ${c.title}`}>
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
          <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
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
              placeholder={listening ? 'Listening… say your question' : 'Ask about this trip, or for ideas…'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, height: box.height }]}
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

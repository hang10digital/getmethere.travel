import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, ErrorText, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ASSISTANT_MESSAGE_MAX, askAssistant, clearAssistant, loadAssistant, type AssistantMessage } from '@/lib/ai-assistant';
import { AiPlanError, draftInput, draftItems, formatCredits, getAiCredits, type AiCredits, type DraftItem } from '@/lib/ai-trip';
import { addItem } from '@/lib/api';
import { useAiSettings } from '@/lib/ai-settings';
import { formatDay } from '@/lib/dates';
import type { ItineraryItem, Trip, User } from '@/lib/types';

/** Credits needed to ask (keep in step with MIN_CREDITS in api/trip-assistant.ts). */
const MIN_CREDITS = 200;

const STARTERS = [
  'What am I missing?',
  'Fill my free day with something fun',
  'Find a great dinner spot for our first night',
  'Is this too packed?',
];

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The trip's AI assistant: a chat with Claude about this trip. It answers questions and suggests plans as
 * cards that anyone planning the trip adds with one tap. The conversation is shared with everyone planning it.
 */
export function TripAssistant({ trip, items, user, people }: { trip: Trip; items: ItineraryItem[]; user: User; people: User[] }) {
  const theme = useTheme();
  const settings = useAiSettings();
  const [messages, setMessages] = useState<AssistantMessage[] | null>(null);
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // Suggestions added in this visit, by message id and index, so the card says "Added" right away.
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<string | null>(null);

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

  const send = async (message = text) => {
    const m = message.trim();
    if (!m || busy) return;
    setBusy(true);
    setError(null);
    setText('');
    const pending: AssistantMessage = { id: 'pending', role: 'user', content: m, suggestions: [], userId: user.id, createdAt: new Date().toISOString() };
    setMessages((all) => [...(all ?? []), pending]);
    try {
      const res = await askAssistant(trip.id, m, user.id);
      setMessages((all) => [...(all ?? []).filter((x) => x.id !== 'pending'), res.question, res.answer]);
      if (credits && res.credits) {
        const left = res.credits.left;
        const fromMonthly = Math.min(credits.monthlyLeft, credits.total - left);
        setCredits({ ...credits, monthlyLeft: credits.monthlyLeft - fromMonthly, extra: left - (credits.monthlyLeft - fromMonthly), total: left });
      }
    } catch (e) {
      setMessages((all) => (all ?? []).filter((x) => x.id !== 'pending'));
      setText(m);
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(false);
    }
  };

  const add = async (key: string, d: DraftItem) => {
    setAdding(key);
    setError(null);
    try {
      await addItem(trip.id, draftInput(d));
      setAdded((s) => new Set(s).add(key));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
    }
  };

  const clear = async () => {
    await clearAssistant(trip.id);
    setMessages([]);
  };

  const outOfCredits = upgrade || (credits ? credits.total < MIN_CREDITS : false);
  const nameOf = (id: string | null) => (id === user.id ? 'You' : (people.find((p) => p.id === id)?.name.split(' ')[0] ?? 'Someone'));

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.head}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText type="smallBold">✨ Trip assistant</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Ask anything about this trip, or for ideas to add. Everyone planning it sees this chat.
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
                  const already = added.has(key) || items.some((i) => sameTitle(i.title, item.title) && (i.day ?? null) === (item.day ?? null));
                  return (
                    <View key={key} style={{ gap: Spacing.one }}>
                      <ItemRow item={item} />
                      <View style={styles.addRow}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {item.day ? formatDay(item.day) : 'Idea, no day yet'}
                        </ThemedText>
                        {already ? (
                          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                            ✓ Added
                          </ThemedText>
                        ) : (
                          <Pressable onPress={() => add(key, m.suggestions[n])} disabled={!!adding} hitSlop={6} accessibilityRole="button">
                            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                              {adding === key ? 'Adding…' : '+ Add to trip'}
                            </ThemedText>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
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
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">
            {settings.monthly[user.plan]
              ? `You've used this month's AI credits. They refill on the 1st, or add a credit pack any time.`
              : `You're out of AI credits. Paid plans come with credits every month, or add a credit pack any time.`}
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="See plans and credits" onPress={() => router.push('/pricing')} />
          </View>
        </View>
      ) : (
        <>
          {!messages?.length && !busy ? (
            <Row>
              {STARTERS.map((s) => (
                <Chip key={s} label={s} onPress={() => send(s)} />
              ))}
            </Row>
          ) : null}
          <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              maxLength={ASSISTANT_MESSAGE_MAX}
              placeholder="Ask about this trip, or for ideas…"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text }]}
              accessibilityLabel="Message the trip assistant"
              onKeyPress={(e) => {
                const ev = e.nativeEvent as { key: string; shiftKey?: boolean };
                if (ev.key === 'Enter' && !ev.shiftKey) {
                  (e as unknown as { preventDefault?: () => void }).preventDefault?.();
                  void send();
                }
              }}
            />
            <Button label="Ask" onPress={() => send()} disabled={busy || !text.trim()} />
          </View>
          {credits ? (
            <ThemedText type="small" themeColor="textSecondary">
              ✨ {formatCredits(credits.total)} AI credits · a question uses about 150–800 ·{' '}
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
  addRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.one },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, borderWidth: 1, borderRadius: 14, padding: Spacing.two },
  input: { flex: 1, minHeight: 44, maxHeight: 160, fontSize: 16, padding: Spacing.one },
});

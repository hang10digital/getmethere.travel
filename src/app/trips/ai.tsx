import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, CharCount, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AI_PLANS, AI_PROMPT_MAX, AiPlanError, draftTrip, saveDraft, type DraftItem, type TripDraft } from '@/lib/ai-trip';
import { formatDay } from '@/lib/dates';
import { subtypeOf } from '@/lib/item-types';
import { PlanLimitError } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

const EXAMPLES = [
  '10 days in Japan in April, food and hiking',
  'Long weekend in Lisbon with my wife, great restaurants and views',
  'Two weeks road tripping Iceland in a campervan this summer',
  'Family week in Costa Rica with two kids, beaches and wildlife',
];

const placeLine = (i: DraftItem) => (i.category === 'travel' ? [i.from, i.to].filter(Boolean).join(' → ') : i.location);

export default function PlanWithAiScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const theme = useTheme();
  const [prompt, setPrompt] = useState('');
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [busy, setBusy] = useState<'drafting' | 'saving' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in?next=/trips/ai" />;
  const allowed = AI_PLANS.includes(user.plan);

  const run = async () => {
    if (prompt.trim().length < 5) return setError('Tell me a bit about the trip first: where, how long, what you like.');
    setBusy('drafting');
    setError(null);
    setDraft(null);
    try {
      setDraft(await draftTrip(prompt.trim()));
    } catch (e) {
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!draft) return;
    setBusy('saving');
    setError(null);
    try {
      const id = await saveDraft(draft);
      router.replace(`/trips/${id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.replace('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!allowed || upgrade) {
    return (
      <Screen>
        <ThemedText type="subtitle">✨ Plan a trip with AI</ThemedText>
        <Card style={{ gap: Spacing.two }}>
          <ThemedText>Describe a trip in a sentence and get a full day-by-day plan with flights, places to stay and things to do, ready to edit.</ThemedText>
          <ThemedText themeColor="textSecondary">AI trip drafts come with the Explorer and Planner plans.</ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="See plans" onPress={() => router.push('/pricing')} />
          </View>
        </Card>
      </Screen>
    );
  }

  const days = draft ? [...new Set(draft.items.map((i) => i.day).filter(Boolean))].sort() : [];
  const ideas = draft ? draft.items.filter((i) => !i.day) : [];
  const byTime = (a: DraftItem, b: DraftItem) => (a.time || '99').localeCompare(b.time || '99');

  return (
    <Screen>
      <ThemedText type="subtitle">✨ Plan a trip with AI</ThemedText>
      <ThemedText themeColor="textSecondary">
        Say where, roughly when and what you love. You get a full plan to edit, and nothing is saved until you say so.
      </ThemedText>

      <View style={{ gap: Spacing.one }}>
        <View style={styles.head}>
          <ThemedText type="smallBold">Your trip</ThemedText>
          <CharCount value={prompt} max={AI_PROMPT_MAX} />
        </View>
        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          multiline
          maxLength={AI_PROMPT_MAX}
          placeholder="10 days in Japan in April, leaving from LA. We love food and hiking, not too rushed."
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          accessibilityLabel="Describe your trip"
        />
        {!prompt ? (
          <Row>
            {EXAMPLES.map((e) => (
              <Chip key={e} label={e} onPress={() => setPrompt(e)} />
            ))}
          </Row>
        ) : null}
      </View>

      <ErrorText message={error} />
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
        <Button label={busy === 'drafting' ? 'Planning...' : draft ? 'Try again' : 'Draft my trip'} onPress={run} disabled={!!busy} variant={draft ? 'secondary' : 'primary'} />
        {busy === 'drafting' ? (
          <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
            <ActivityIndicator color={Accent} />
            <ThemedText type="small" themeColor="textSecondary">
              Planning your days. This takes about a minute.
            </ThemedText>
          </View>
        ) : null}
      </View>

      {draft ? (
        <View style={{ gap: Spacing.four }}>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="subtitle" style={{ fontSize: 26 }}>
              {draft.title}
            </ThemedText>
            {draft.summary ? <ThemedText themeColor="textSecondary">{draft.summary}</ThemedText> : null}
            <ThemedText type="small" themeColor="textSecondary">
              {days.length ? `${formatDay(days[0])} to ${formatDay(days[days.length - 1])} · ` : ''}
              {draft.items.length} plans
            </ThemedText>
          </View>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label={busy === 'saving' ? 'Saving...' : 'Save as my trip'} onPress={save} disabled={!!busy} />
          </View>
          {days.map((day, n) => (
            <View key={day} style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Day {n + 1}{' '}
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDay(day)}
                </ThemedText>
              </ThemedText>
              {draft.items
                .filter((i) => i.day === day)
                .sort(byTime)
                .map((i, k) => (
                  <DraftRow key={k} item={i} />
                ))}
            </View>
          ))}
          {ideas.length ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Ideas
              </ThemedText>
              {ideas.map((i, k) => (
                <DraftRow key={k} item={i} />
              ))}
            </View>
          ) : null}
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label={busy === 'saving' ? 'Saving...' : 'Save as my trip'} onPress={save} disabled={!!busy} />
          </View>
        </View>
      ) : null}

      {!draft && !busy ? (
        <ThemedText type="small" themeColor="textSecondary">
          Prefer to start from scratch? <Link href="/trips/new" style={{ color: Accent }}>Make a blank trip</Link>
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function DraftRow({ item }: { item: DraftItem }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const when =
    item.category === 'stay' && item.endDay
      ? `until ${formatDay(item.endDay)}`
      : [item.time, item.endTime].filter(Boolean).join(' – ');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: 22 }}>{sub.icon}</ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">{item.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[placeLine(item), when].filter(Boolean).join(' · ')}
        </ThemedText>
        {item.notes ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontStyle: 'italic' }}>
            {item.notes}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { minHeight: 110, borderWidth: 1, borderRadius: 12, padding: Spacing.three, fontSize: 16, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});

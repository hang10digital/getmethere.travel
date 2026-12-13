import { Link, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, CharCount, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  formatCredits,
  minDraftCredits,
  AI_PLANS,
  AI_PROMPT_MAX,
  AiPlanError,
  deleteDraft,
  draftTrip,
  recentDrafts,
  type SavedDraft,
  getAiCredits,
  draftItems,
  initialDetails,
  mainPlace,
  rememberDetails,
  saveDraft,
  type AiCredits,
  type TripDetails,
  type TripDraft,
} from '@/lib/ai-trip';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { AiTripDetails, detailsSummary } from '@/components/ai-trip-details';
import { ItemRow } from '@/components/item-row';
import { ItemSheet, PhotoDay } from '@/components/itinerary-views';
import { TripCover } from '@/components/trip-cover';
import { useCoverIdeas } from '@/lib/cover-ideas';
import type { ItineraryItem } from '@/lib/types';
import { formatDay } from '@/lib/dates';
import { PlanLimitError } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

const EXAMPLES = [
  '10 days in Japan in April, food and hiking',
  'Long weekend in Lisbon with my wife, great restaurants and views',
  'Two weeks road tripping Iceland in a campervan this summer',
  'Family week in Costa Rica with two kids, beaches and wildlife',
];

type Pane = 'describe' | 'details' | 'recent';

export default function PlanWithAiScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const theme = useTheme();
  const [prompt, setPrompt] = useState('');
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [busy, setBusy] = useState<'drafting' | 'saving' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // undefined while loading; null when credits aren't set up (then the plan decides).
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const plan = user?.plan;
  const settings = useAiSettings();
  const [details, setDetails] = useState<TripDetails>(() => initialDetails(user ?? {}));
  const [openItem, setOpenItem] = useState<ItineraryItem | null>(null);
  const [recent, setRecent] = useState<SavedDraft[]>([]);
  const [pane, setPane] = useState<Pane>('describe');
  const where = draft ? (mainPlace(draft) ?? '') : '';
  const { ideas: covers } = useCoverIdeas(where);
  const coverUrl = covers[0]?.url;

  useEffect(() => {
    if (!plan) return;
    let live = true;
    getAiCredits(plan)
      .then((c) => live && setCredits(c))
      .catch(() => live && setCredits(null));
    return () => {
      live = false;
    };
  }, [plan]);

  useEffect(() => {
    if (!user?.id) return;
    let live = true;
    recentDrafts().then((r) => live && setRecent(r));
    return () => {
      live = false;
    };
  }, [user?.id]);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in?next=/trips/ai" />;
  if (credits === undefined) return null;
  const allowed = credits ? credits.total >= minDraftCredits(settings) : AI_PLANS.includes(user.plan);

  const run = async () => {
    // Places set in Trip details are enough to start from.
    const ask = prompt.trim().length >= 5 ? prompt.trim() : details.destinations.length ? `A trip to ${details.destinations.join(', ')}` : '';
    if (!ask) {
      setPane('describe');
      return setError('Tell me a bit about the trip first: where, how long, what you like.');
    }
    setBusy('drafting');
    setError(null);
    setDraft(null);
    try {
      rememberDetails(details);
      const d = await draftTrip(ask, details);
      setDraft(d);
      if (d.id) setRecent((r) => [{ id: d.id!, prompt: ask, details, draft: d, createdAt: new Date().toISOString() }, ...r].slice(0, 20));
      const left = d.credits?.left;
      if (credits && typeof left === 'number') {
        const fromMonthly = Math.min(credits.monthlyLeft, credits.total - left);
        setCredits({ ...credits, monthlyLeft: credits.monthlyLeft - fromMonthly, extra: left - (credits.monthlyLeft - fromMonthly), total: left });
      }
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
      const id = await saveDraft(draft, coverUrl);
      router.replace(`/trips/${id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.replace('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!allowed || upgrade) {
    const monthly = settings.monthly[user.plan];
    return (
      <Screen>
        <ThemedText type="subtitle">✨ Plan a trip with AI</ThemedText>
        <Card style={{ gap: Spacing.two }}>
          <ThemedText>Describe a trip in a sentence and get a full day-by-day plan with flights, places to stay and things to do, ready to edit.</ThemedText>
          <ThemedText themeColor="textSecondary">
            {credits
              ? monthly
                ? `You've used this month's AI credits. Your ${formatCredits(monthly)} credits refill on the 1st, or add a credit pack any time.`
                : `You're out of AI credits. Paid plans come with credits every month, or add a credit pack any time.`
              : 'AI trip drafts come with the Explorer and Planner plans.'}
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="See plans and credits" onPress={() => router.push('/pricing')} />
          </View>
        </Card>
      </Screen>
    );
  }

  const detailsText = detailsSummary(details);
  const detailCount = detailsText ? detailsText.split(' · ').length : 0;
  const items = draft ? draftItems(draft, user.id) : [];
  const days = [...new Set(items.map((i) => i.day).filter((d): d is string => !!d))].sort();
  const ideas = items.filter((i) => !i.day);
  const byTime = (a: ItineraryItem, b: ItineraryItem) => (a.time || '99').localeCompare(b.time || '99');

  return (
    <Screen>
      <ThemedText type="subtitle">✨ Plan a trip with AI</ThemedText>
      <ThemedText themeColor="textSecondary">
        Say where, roughly when and what you love. You get a full plan to edit, and nothing is saved until you say so.
      </ThemedText>
      {credits ? <CreditsLine credits={credits} used={draft?.credits?.used} perDraft={draftCredits(settings)} /> : null}

      <View style={[styles.tabs, { borderColor: theme.backgroundSelected }]}>
        {(
          [
            ['describe', 'Describe your trip'],
            ['details', detailCount ? `Trip details · ${detailCount}` : 'Trip details'],
            ...(recent.length ? [['recent', `Recent drafts · ${recent.length}`]] : []),
          ] as [Pane, string][]
        ).map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => setPane(value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: pane === value }}
            style={[styles.tab, pane === value && { borderBottomColor: Accent }]}>
            <ThemedText type="small" style={{ fontWeight: '700', color: pane === value ? Accent : theme.textSecondary }}>
              {label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      {pane === 'describe' ? (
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
      ) : null}

      {pane === 'details' ? <AiTripDetails value={details} onChange={setDetails} /> : null}

      {pane === 'recent' ? (
            <View style={{ gap: Spacing.two }}>
              {recent.map((r) => (
                <Card key={r.id} style={{ gap: Spacing.one }}>
                  <View style={styles.head}>
                    <Pressable
                      style={{ flexShrink: 1 }}
                      accessibilityRole="button"
                      onPress={() => {
                        setDraft(r.draft);
                        setPrompt(r.prompt);
                        if (r.details && typeof r.details === 'object' && 'pace' in r.details) setDetails({ ...details, ...r.details });
                        setError(null);
                      }}
                    >
                      <ThemedText type="smallBold">{r.draft.title}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                        {r.prompt}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatDay(r.createdAt.slice(0, 10))} · {r.draft.items.length} plans
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove draft ${r.draft.title}`}
                      onPress={() => {
                        setRecent((all) => all.filter((x) => x.id !== r.id));
                        void deleteDraft(r.id);
                      }}
                    >
                      <ThemedText type="small" themeColor="textSecondary">
                        Remove
                      </ThemedText>
                    </Pressable>
                  </View>
                </Card>
              ))}
              <ThemedText type="small" themeColor="textSecondary">
                Only you see these. We keep your last 20 drafts for 90 days.
              </ThemedText>
            </View>
      ) : null}

      <ErrorText message={error} />
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
        <Button label={busy === 'drafting' ? 'Planning...' : draft ? 'Try again' : 'Draft my trip'} onPress={run} disabled={!!busy} variant={draft ? 'secondary' : 'primary'} />
        {!busy && detailsText ? (
          <Pressable onPress={() => setPane('details')} style={{ flexShrink: 1 }} accessibilityRole="button" accessibilityLabel="Edit trip details">
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              Using: {detailsText} · <ThemedText type="small" style={{ color: Accent }}>Edit</ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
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
          <TripCover trip={{ id: 'draft', coverUrl, coverEmoji: '✨' }} height={260}>
            <View style={styles.heroText}>
              {where ? <ThemedText style={styles.heroWhere}>📍 {where}</ThemedText> : null}
              <ThemedText style={styles.heroTitle}>{draft.title}</ThemedText>
              <ThemedText style={styles.heroWhere}>
                {days.length ? `${formatDay(days[0])} to ${formatDay(days[days.length - 1])} · ` : ''}
                {items.length} plans
              </ThemedText>
            </View>
          </TripCover>
          {draft.summary ? <ThemedText themeColor="textSecondary">{draft.summary}</ThemedText> : null}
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
              <PhotoDay items={items.filter((i) => i.day === day).sort(byTime)} onOpen={setOpenItem} />
            </View>
          ))}
          {ideas.length ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Ideas
              </ThemedText>
              <PhotoDay items={ideas} onOpen={setOpenItem} />
            </View>
          ) : null}
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label={busy === 'saving' ? 'Saving...' : 'Save as my trip'} onPress={save} disabled={!!busy} />
          </View>
        </View>
      ) : null}

      {openItem ? (
        <ItemSheet onClose={() => setOpenItem(null)}>
          <ItemRow item={openItem} defaultOpen />
        </ItemSheet>
      ) : null}

      {!draft && !busy ? (
        <ThemedText type="small" themeColor="textSecondary">
          Prefer to start from scratch? <Link href="/trips/new" style={{ color: Accent }}>Make a blank trip</Link>
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function CreditsLine({ credits, used, perDraft }: { credits: AiCredits; used?: number; perDraft: number }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      ✨ <ThemedText type="smallBold">{formatCredits(credits.total)} AI credits</ThemedText>
      {used ? ` · this draft used ${formatCredits(used)}` : ` · a trip draft uses about ${formatCredits(perDraft)}`}
      {credits.monthlyAllowance ? ` · ${formatCredits(credits.monthlyAllowance)} more on the 1st` : ''} ·{' '}
      <Link href="/pricing" style={{ color: Accent }}>
        Get more
      </Link>
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { minHeight: 110, borderWidth: 1, borderRadius: 12, padding: Spacing.three, fontSize: 16, textAlignVertical: 'top' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroWhere: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
});

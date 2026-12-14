import { Link, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { FindPlannerLink } from '@/components/planner-ui';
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
  afterSpend,
  withDetails,
  deleteDraft,
  draftTrip,
  recentDrafts,
  type SavedDraft,
  getAiCredits,
  draftItems,
  profileDetails,
  mainPlace,
  saveDraft,
  type AiCredits,
  type TripDetails,
  type TripDraft,
} from '@/lib/ai-trip';
import { changeCredits, draftCredits, useAiSettings } from '@/lib/ai-settings';
import { AiTripDetails, detailsSummary } from '@/components/ai-trip-details';
import { ItemRow } from '@/components/item-row';
import { CompactRow, ItemSheet, PhotoDay } from '@/components/itinerary-views';
import { TripPhotosProvider, useTripPhotos } from '@/lib/place-photos';
import { rateAi } from '@/lib/ai-feedback';
import { AiFeedbackBar } from '@/components/ai-feedback-bar';
import { TripCover } from '@/components/trip-cover';
import { useCoverIdeas } from '@/lib/cover-ideas';
import type { ItineraryItem } from '@/lib/types';
import { daysBetween, formatDay } from '@/lib/dates';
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
  const [busy, setBusy] = useState<'drafting' | 'refining' | 'saving' | null>(null);
  const [changed, setChanged] = useState<Set<string>>(new Set());
  // The version before the last change by chat, so Try again can redo that change.
  const [prev, setPrev] = useState<TripDraft | null>(null);
  const [chatText, setChatText] = useState('');
  // Once there is a draft the brief folds into one line, so the chat is where you carry on.
  const [briefOpen, setBriefOpen] = useState(false);
  const wide = useWindowDimensions().width >= 1000;
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // undefined while loading; null when credits aren't set up (then the plan decides).
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const plan = user?.plan;
  const settings = useAiSettings();
  const [details, setDetails] = useState<TripDetails>(() => profileDetails(user ?? {}));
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
    setBriefOpen(false);
    setError(null);
    setDraft(null);
    setPrev(null);
    try {
      const d = await draftTrip(ask, details);
      setDraft(d);
      if (d.id) setRecent((r) => [{ id: d.id!, prompt: ask, details, draft: d, createdAt: new Date().toISOString() }, ...r].slice(0, 20));
      const left = d.credits?.left;
      if (credits && typeof left === 'number') {
        setCredits(afterSpend(credits, left));
      }
    } catch (e) {
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(null);
    }
  };

  // Change the draft by chat: the AI returns the whole trip again with just that change.
  // from: the version to change (Try again redoes a change from the version before it); default the current one.
  const refine = async (message = chatText, from?: TripDraft) => {
    const m = message.trim();
    if (!draft || !m || busy) return;
    setBusy('refining');
    setError(null);
    setChatText('');
    const shown = draft;
    const before = from ? { ...from, id: shown.id } : shown;
    // Show their message straight away.
    setDraft({ ...before, chat: [...(before.chat ?? []), { role: 'user', content: m }], followups: [] });
    try {
      const d = await draftTrip(prompt.trim() || before.title, details, { draft: before, message: m });
      const key = (i: ItineraryItem) => `${i.title}|${i.day ?? ''}|${i.time ?? ''}`;
      const had = new Set(draftItems(before, user.id).map(key));
      const fresh = new Set(draftItems(d, user.id).filter((i) => !had.has(key(i))).map((i) => i.id));
      setDraft(d);
      setPrev(before);
      setChanged(fresh);
      setTimeout(() => setChanged(new Set()), 12000);
      // Recent drafts keep the latest version of this conversation only.
      if (d.id) {
        setRecent((r) => [{ id: d.id!, prompt, details, draft: d, createdAt: new Date().toISOString() }, ...r.filter((x) => x.id !== before.id)].slice(0, 20));
        if (before.id) void deleteDraft(before.id);
      }
      const left = d.credits?.left;
      if (credits && typeof left === 'number') setCredits(afterSpend(credits, left));
    } catch (e) {
      setDraft(shown);
      if (!from) setChatText(m);
      setError((e as Error).message);
      setUpgrade(e instanceof AiPlanError && e.upgrade);
    } finally {
      setBusy(null);
    }
  };

  // 👍 / 👎 on the latest answer: a new draft, or the last change by chat.
  const lastAsk = [...(draft?.chat ?? [])].reverse().find((t) => t.role === 'user')?.content;
  const rateDraft = (rating: 1 | -1, reason?: string, regenerated = false) => {
    if (!draft) return;
    void rateAi(user.id, {
      kind: prev && lastAsk ? 'change' : 'draft',
      rating,
      ref: `${draft.id ?? draft.title}:${draft.chat?.length ?? 0}`,
      prompt: prev && lastAsk ? lastAsk : prompt,
      answer: { reply: draft.chat?.[draft.chat.length - 1]?.content, title: draft.title, items: draft.items.map((i) => `${i.day || 'idea'} ${i.time} ${i.title}`.trim()) },
      model: draft.model,
      reason,
      regenerated,
    });
  };
  const retryDraft = () => {
    if (!draft || busy) return;
    rateDraft(-1, undefined, true);
    if (prev && lastAsk) void refine(lastAsk, prev);
    else void run();
  };

  // Pick a saved draft back up: its plan, its chat and the details it was made with.
  const resume = (r: SavedDraft) => {
    if (busy) return;
    setDraft({ ...r.draft, id: r.id });
    setBriefOpen(false);
    setPrev(null);
    setPrompt(r.prompt);
    if (r.details && typeof r.details === 'object' && 'pace' in r.details) setDetails(withDetails(details, r.details));
    setChatText('');
    setChanged(new Set());
    setError(null);
  };

  // A new chat starts from the profile again: each draft keeps its own details (family trip, solo trip...).
  const newChat = () => {
    setDraft(null);
    setBriefOpen(false);
    setPrev(null);
    setDetails(profileDetails(user));
    setPrompt('');
    setChatText('');
    setChanged(new Set());
    setError(null);
    setPane('describe');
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
                ? `You've used this month's AI credits. You get ${formatCredits(monthly)} more on the 1st, or add a credit pack any time.`
                : `You're out of AI credits. Paid plans come with credits every month, or add a credit pack any time.`
              : 'AI trip drafts come with the Explorer and Planner plans.'}
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="See plans and credits" onPress={() => router.push('/pricing')} />
          </View>
        </Card>
        <FindPlannerLink compact />
      </Screen>
    );
  }

  const detailsText = detailsSummary(details);
  const detailCount = detailsText ? detailsText.split(' · ').length : 0;
  const items = draft ? draftItems(draft, user.id) : [];
  const days = [...new Set(items.map((i) => i.day).filter((d): d is string => !!d))].sort();
  const ideas = items.filter((i) => !i.day);

  return (
    <Screen>
      <ThemedText type="subtitle">✨ Plan a trip with AI</ThemedText>
      <ThemedText themeColor="textSecondary">
        Say where, roughly when and what you love. You get a full plan to edit, and nothing is saved until you say so.
      </ThemedText>
      {draft ? null : <FindPlannerLink compact />}
      {credits ? <CreditsLine credits={credits} used={draft?.credits?.used} perDraft={draftCredits(settings)} /> : null}

      {draft && !briefOpen ? (
        <Card style={{ gap: Spacing.one }}>
          <View style={styles.head}>
            <ThemedText type="smallBold">Your brief</ThemedText>
            <Pressable onPress={() => { setBriefOpen(true); setPane('describe'); }} accessibilityRole="button" accessibilityLabel="Edit brief" hitSlop={6}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>Edit brief</ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small" numberOfLines={2}>{prompt.trim() || `A trip to ${details.destinations.join(', ')}`}</ThemedText>
          {detailsText ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>Using: {detailsText}</ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            To change this plan, use the chat. Edit the brief only to start the plan over.
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.one }}>
            <Button label="New chat" onPress={newChat} disabled={!!busy} variant="secondary" />
          </View>
        </Card>
      ) : (
      <>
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
                      onPress={() => resume(r)}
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

      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label={busy === 'drafting' ? 'Planning...' : draft ? `Redraft whole trip · ~${draftCredits(settings).toLocaleString()} credits` : 'Draft my trip'} onPress={run} disabled={!!busy} variant={draft ? 'secondary' : 'primary'} />
        {draft ? <Button label="Cancel" onPress={() => setBriefOpen(false)} disabled={!!busy} variant="secondary" /> : null}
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

      </>
      )}
      <ErrorText message={error} />

      {draft && recent.length > 1 ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            Your drafts
          </ThemedText>
          <Row>
            {recent.slice(0, 8).map((r) => (
              <Chip key={r.id} label={r.draft.title.length > 32 ? `${r.draft.title.slice(0, 30)}…` : r.draft.title} selected={r.id === draft.id} onPress={() => resume(r)} />
            ))}
          </Row>
        </View>
      ) : null}

      {draft ? (
        <DraftView
          draft={draft}
          items={items}
          days={days}
          ideas={ideas}
          where={where}
          coverUrl={coverUrl}
          changed={changed}
          wide={wide}
          onOpen={setOpenItem}
          save={<Button label={busy === 'saving' ? 'Saving...' : 'Save as my trip'} onPress={save} disabled={!!busy} />}
          chat={
            <DraftChat
              draft={draft}
              text={chatText}
              onText={setChatText}
              onSend={refine}
              busy={busy === 'refining'}
              perChange={changeCredits(settings)}
              feedback={draft.chat?.length ? <AiFeedbackBar key={`${draft.id}:${draft.chat.length}`} onRate={rateDraft} onRetry={retryDraft} retrying={!!busy} /> : null}
            />
          }
        />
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

type DraftLayout = 'cards' | 'photos' | 'list';
const LAYOUTS: { value: DraftLayout; label: string }[] = [
  { value: 'cards', label: 'Cards' },
  { value: 'photos', label: 'Photos' },
  { value: 'list', label: 'List' },
];

/** The draft: cover, days of photo tiles, and the chat that changes it (beside it on wide screens). */
function DraftView({
  draft,
  items,
  days,
  ideas,
  where,
  coverUrl,
  changed,
  wide,
  onOpen,
  save,
  chat,
}: {
  draft: TripDraft;
  items: ItineraryItem[];
  days: string[];
  ideas: ItineraryItem[];
  where: string;
  coverUrl?: string;
  changed: Set<string>;
  wide: boolean;
  onOpen: (i: ItineraryItem) => void;
  save: React.ReactNode;
  chat: React.ReactNode;
}) {
  // One photo per plan, no repeats (the cover counts), as on the trip page.
  const photos = useTripPhotos(items, coverUrl);
  const byTime = (a: ItineraryItem, b: ItineraryItem) => (a.time || '99').localeCompare(b.time || '99');
  // Cards by default (the trip page's expandable rows): compact for long trips. Photos and List on demand.
  const [view, setView] = useState<DraftLayout>('cards');
  const show = (group: ItineraryItem[]) => {
    if (view === 'photos') return <PhotoDay items={group} onOpen={onOpen} highlight={changed} />;
    const ring = (i: ItineraryItem, node: React.ReactNode) => (
      <View key={i.id} style={changed.has(i.id) ? styles.changed : undefined}>
        {node}
      </View>
    );
    if (view === 'list') return <View>{group.map((i) => ring(i, <CompactRow item={i} onPress={() => onOpen(i)} />))}</View>;
    return <View style={{ gap: Spacing.two }}>{group.map((i) => ring(i, <ItemRow item={i} />))}</View>;
  };
  const plan = (
    <View style={{ gap: Spacing.four, flex: wide ? 1 : undefined, minWidth: 0 }}>
      <Row>
        {LAYOUTS.map((l) => (
          <Chip key={l.value} label={l.label} selected={view === l.value} onPress={() => setView(l.value)} />
        ))}
      </Row>
      {days.map((day, n) => (
        <View key={day} style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            Day {n + 1}{' '}
            <ThemedText type="small" themeColor="textSecondary">
              {formatDay(day)}
            </ThemedText>
          </ThemedText>
          {show(items.filter((i) => i.day === day).sort(byTime))}
        </View>
      ))}
      {ideas.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            Ideas
          </ThemedText>
          {show(ideas)}
        </View>
      ) : null}
    </View>
  );
  return (
    <TripPhotosProvider value={photos}>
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
        <DraftStats items={items} days={days} ideas={ideas.length} />
        {draft.summary ? <ThemedText themeColor="textSecondary">{draft.summary}</ThemedText> : null}
        {wide ? (
          <View style={{ flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' }}>
            {plan}
            <View style={[styles.chatCol, Platform.OS === 'web' ? ({ position: 'sticky', top: Spacing.four } as object) : null]}>
              {chat}
              <View style={{ alignSelf: 'flex-start' }}>{save}</View>
            </View>
          </View>
        ) : (
          <>
            <View style={{ alignSelf: 'flex-start' }}>{save}</View>
            {chat}
            {plan}
          </>
        )}
      </View>
    </TripPhotosProvider>
  );
}

/** The draft at a glance: 5 days · 4 nights · 2 flights · 1 stay · 9 things to do · 2 ideas. */
function DraftStats({ items, days, ideas }: { items: ItineraryItem[]; days: string[]; ideas: number }) {
  const theme = useTheme();
  const span = days.length ? daysBetween(days[0], days[days.length - 1]).length : 0;
  const stays = items.filter((i) => i.category === 'stay');
  const nights = stays.reduce((n, s) => n + (s.day && s.details.endDay && s.details.endDay > s.day ? daysBetween(s.day, s.details.endDay).length - 1 : 1), 0);
  const travel = items.filter((i) => i.category === 'travel');
  const flights = travel.filter((i) => i.subtype === 'flight').length;
  const todo = items.filter((i) => i.category === 'activity' && i.day).length;
  const stats: [number, string, string][] = [
    [span, 'day', 'days'],
    [nights, 'night', 'nights'],
    [flights, 'flight', 'flights'],
    [travel.length - flights, 'other journey', 'other journeys'],
    [stays.length, 'stay', 'stays'],
    [todo, 'thing to do', 'things to do'],
    [ideas, 'idea', 'ideas'],
  ];
  return (
    <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
      {stats
        .filter(([n]) => n > 0)
        .map(([n, one, many]) => (
          <View key={one} style={styles.stat}>
            <ThemedText style={styles.statValue}>{n}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {n === 1 ? one : many}
            </ThemedText>
          </View>
        ))}
    </View>
  );
}

/** Chat beside the draft: what the AI said, follow-up chips, and a box to ask for changes. */
function DraftChat({
  draft,
  text,
  onText,
  onSend,
  busy,
  perChange,
  feedback,
}: {
  draft: TripDraft;
  text: string;
  onText: (t: string) => void;
  onSend: (t?: string) => void;
  busy: boolean;
  perChange: number;
  /** 👍 / 👎 and Try again under the latest answer. */
  feedback?: React.ReactNode;
}) {
  const theme = useTheme();
  const chat = draft.chat?.length ? draft.chat : [{ role: 'assistant' as const, content: 'Here’s a first plan. Tell me what to change: a day, a hotel, the pace, anything.' }];
  const followups = draft.followups?.length ? draft.followups : busy ? [] : ['Make it more relaxed', 'Cheaper places to stay', 'Add a special dinner'];
  return (
    <View style={[styles.chat, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">✨ Change this plan</ThemedText>
      <View style={{ gap: Spacing.two }}>
        {chat.slice(-8).map((t, n) => (
          <View
            key={n}
            style={[
              styles.bubble,
              t.role === 'user'
                ? { alignSelf: 'flex-end', backgroundColor: Accent }
                : { alignSelf: 'flex-start', backgroundColor: theme.background },
            ]}
          >
            <ThemedText type="small" style={t.role === 'user' ? { color: '#ffffff' } : undefined}>
              {t.content}
            </ThemedText>
          </View>
        ))}
        {!busy && chat[chat.length - 1]?.role === 'assistant' ? feedback : null}
        {busy ? (
          <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
            <ActivityIndicator color={Accent} />
            <ThemedText type="small" themeColor="textSecondary">
              Updating your plan...
            </ThemedText>
          </View>
        ) : null}
      </View>
      {followups.length ? (
        <Row>
          {followups.map((f) => (
            <Chip key={f} label={f} onPress={() => onSend(f)} />
          ))}
        </Row>
      ) : null}
      <TextInput
        value={text}
        onChangeText={onText}
        multiline
        maxLength={1000}
        editable={!busy}
        placeholder="Swap day 3 for a beach day, find a cheaper hotel..."
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Ask for a change"
        onKeyPress={(e) => {
          const k = e.nativeEvent as { key: string; shiftKey?: boolean };
          if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) {
            (e as unknown as { preventDefault: () => void }).preventDefault();
            onSend();
          }
        }}
        style={[styles.chatInput, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
        <Button label={busy ? 'Updating...' : 'Update plan'} onPress={() => onSend()} disabled={busy || !text.trim()} />
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          About {formatCredits(perChange)} credits a change
        </ThemedText>
      </View>
    </View>
  );
}

function CreditsLine({ credits, used, perDraft }: { credits: AiCredits; used?: number; perDraft: number }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      ✨ <ThemedText type="smallBold">{formatCredits(credits.total)} AI credits</ThemedText>
      {used ? ` · this draft used ${formatCredits(used)}` : ` · a trip draft uses about ${formatCredits(perDraft)}`}
      {credits.rollover ? ` · ${formatCredits(credits.rollover)} from last month expire at the end of this month` : ''}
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
  chatCol: { width: 360, gap: Spacing.three },
  changed: { borderWidth: 2, borderColor: Accent, borderRadius: 14, padding: 2 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, columnGap: Spacing.five, rowGap: Spacing.two },
  stat: { minWidth: 70 },
  statValue: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  chat: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  bubble: { borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, maxWidth: '90%' },
  chatInput: { minHeight: 64, borderWidth: 1, borderRadius: 10, padding: Spacing.two, fontSize: 15, textAlignVertical: 'top' },
  heroTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
});

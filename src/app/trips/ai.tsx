import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { FindPlannerLink } from '@/components/planner-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Row, Screen, Segmented } from '@/components/ui';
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
import { CheckAction, TripCheckCard, useTripCheck } from '@/components/trip-check';
import { fixAllAsk } from '@/lib/trip-check';
import { AiHero, CreditsBadge, DraftButton, DraftingLoader, DraftTips, ExampleCards, HowItWorks, QuietLinks, RecentDraftCards } from '@/components/ai-planner-home';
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Trip check issues they said are fine (staying with friends, a night bus...), for this draft.
  const [ignored, setIgnored] = useState<Set<string>>(new Set());
  const draftPlans = useMemo(() => (draft && user ? draftItems(draft, user.id) : []), [draft, user]);
  const checked = useTripCheck(draftPlans);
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
    setDetailsOpen(false);
    setConfirmDelete(false);
    setIgnored(new Set());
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
    setDetailsOpen(false);
    setConfirmDelete(false);
    setIgnored(new Set());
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
              : 'AI trip drafts come with the Explorer and Jetsetter plans.'}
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
  // Each detail as its own chip: "from SBA", "Adventure", "Outdoors"...
  const chips = detailsText ? detailsText.split(' · ').flatMap((p) => (p.includes(', ') && !p.startsWith('from ') ? p.split(', ') : [p])) : [];
  const items = draft ? draftItems(draft, user.id) : [];
  const days = [...new Set(items.map((i) => i.day).filter((d): d is string => !!d))].sort();
  const ideas = items.filter((i) => !i.day);
  const perDraft = draftCredits(settings);
  const perChange = changeCredits(settings);
  const brief = prompt.trim() || (details.destinations.length ? `A trip to ${details.destinations.join(', ')}` : '');

  const detailsPanel = (
    <View style={[styles.panel, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.head}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>Trip details</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {draft ? 'Change who, when, from where or your style, then update the plan.' : 'Optional. The planner follows these as firm rules.'}
          </ThemedText>
        </View>
        <Pressable onPress={() => setDetailsOpen(false)} accessibilityRole="button" hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>{draft ? 'Close' : 'Done'}</ThemedText>
        </Pressable>
      </View>
      <AiTripDetails value={details} onChange={setDetails} />
      {draft ? (
        <View style={styles.actions}>
          <DraftButton
            label={busy === 'refining' ? 'Updating...' : `Update plan · ~${formatCredits(perChange)} credits`}
            quiet
            disabled={!!busy}
            onPress={() => {
              setDetailsOpen(false);
              void refine(`Update the plan to fit my new trip details: ${detailsSummary(details) || 'no special details'}. Keep everything else that still fits.`);
            }}
          />
          <DraftButton label={`Redraft from scratch · ~${formatCredits(perDraft)}`} quiet disabled={!!busy} onPress={() => { setDetailsOpen(false); void run(); }} />
        </View>
      ) : null}
    </View>
  );

  // The start page, or the brief being edited to start a draft over.
  if (!draft || briefOpen) {
    // Keyed, so switching between the start page and a draft starts at the top.
    return (
      <Screen key="start">
        {draft ? (
          <Pressable onPress={() => setBriefOpen(false)} accessibilityRole="link" style={{ alignSelf: 'flex-start' }} hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>← Back to this draft</ThemedText>
          </Pressable>
        ) : null}
        <AiHero
          prompt={prompt}
          onPrompt={setPrompt}
          max={AI_PROMPT_MAX}
          chips={chips}
          detailsOpen={detailsOpen}
          onDetails={() => setDetailsOpen((o) => !o)}
          detailCount={detailCount}
          editing={!!draft}
          badge={credits ? <CreditsBadge credits={credits} perDraft={perDraft} onDark /> : null}
          action={
            <View style={styles.actions}>
              {draft ? <DraftButton label="Cancel" quiet onPress={() => setBriefOpen(false)} disabled={!!busy} /> : null}
              <DraftButton
                label={busy === 'drafting' ? 'Planning...' : draft ? `Redraft whole trip · ~${formatCredits(perDraft)}` : '✨ Draft my trip'}
                onPress={run}
                disabled={!!busy}
              />
            </View>
          }
        />
        {detailsOpen ? detailsPanel : null}
        <ErrorText message={error} />
        {busy === 'drafting' ? (
          <DraftingLoader brief={brief} />
        ) : draft ? null : (
          <>
            {recent.length ? (
              <RecentDraftCards
                drafts={recent}
                onOpen={resume}
                onRemove={(r) => {
                  setRecent((all) => all.filter((x) => x.id !== r.id));
                  void deleteDraft(r.id);
                }}
              />
            ) : null}
            <ExampleCards selected={prompt} onPick={setPrompt} />
            <HowItWorks />
            <DraftTips />
            <QuietLinks />
          </>
        )}
      </Screen>
    );
  }

  // A draft: back link, header, clear actions, the brief in one line, then the plan with its chat.
  const issues = checked.filter((i) => !ignored.has(i.id));
  const removeDraft = () => {
    if (draft.id) {
      setRecent((all) => all.filter((x) => x.id !== draft.id));
      void deleteDraft(draft.id);
    }
    setConfirmDelete(false);
    newChat();
  };
  return (
    <Screen key="draft">
      <View style={styles.topBar}>
        <Pressable onPress={newChat} disabled={!!busy} accessibilityRole="link" hitSlop={8}>
          <ThemedText style={{ color: Accent, fontWeight: '700' }}>← All drafts</ThemedText>
        </Pressable>
        {credits ? <CreditsBadge credits={credits} used={draft.credits?.used} perDraft={perDraft} /> : null}
      </View>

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
        top={
          <View style={{ gap: Spacing.three }}>
            <View style={styles.actions}>
              <DraftButton label={busy === 'saving' ? 'Saving...' : 'Save as trip'} onPress={save} disabled={!!busy} />
              <DraftButton label={detailsOpen ? 'Hide details' : 'Edit details'} quiet onPress={() => setDetailsOpen((o) => !o)} disabled={!!busy} />
              <DraftButton label="Start over" quiet onPress={() => { setDetailsOpen(false); setBriefOpen(true); }} disabled={!!busy} />
              {confirmDelete ? (
                <View style={[styles.actions, { gap: Spacing.two }]}>
                  <ThemedText type="small">Delete this draft?</ThemedText>
                  <Button label="Delete" variant="danger" onPress={removeDraft} />
                  <Button label="Keep" variant="secondary" onPress={() => setConfirmDelete(false)} />
                </View>
              ) : (
                <Pressable onPress={() => setConfirmDelete(true)} disabled={!!busy} accessibilityRole="button" hitSlop={8} style={{ paddingHorizontal: Spacing.two }}>
                  <ThemedText type="small" style={{ color: '#D93F3F', fontWeight: '700' }}>Delete</ThemedText>
                </Pressable>
              )}
            </View>
            <View style={[styles.brief, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" numberOfLines={2}>
                <ThemedText type="smallBold">Your brief: </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">“{brief}”</ThemedText>
              </ThemedText>
              {chips.length ? (
                <Pressable onPress={() => setDetailsOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Edit trip details" style={styles.briefChips}>
                  {chips.map((c) => (
                    <View key={c} style={[styles.miniChip, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small" style={{ fontSize: 12 }}>{c}</ThemedText>
                    </View>
                  ))}
                </Pressable>
              ) : null}
            </View>
            {busy === 'refining' ? null : (
              <TripCheckCard
                issues={issues}
                busy={!!busy}
                fixAll={{ label: `✨ Fix all with AI · ~${formatCredits(perChange)}`, onPress: () => void refine(fixAllAsk(issues)) }}
                onDismiss={(i) => setIgnored((s) => new Set(s).add(i.id))}
                actions={(i) => <CheckAction label="✨ Fix with AI" disabled={!!busy} onPress={() => void refine(i.ask)} />}
              />
            )}
            {detailsOpen ? detailsPanel : null}
            <ErrorText message={error} />
          </View>
        }
        chat={
          <DraftChat
            draft={draft}
            text={chatText}
            onText={setChatText}
            onSend={refine}
            busy={busy === 'refining'}
            perChange={perChange}
            feedback={draft.chat?.length ? <AiFeedbackBar key={`${draft.id}:${draft.chat.length}`} onRate={rateDraft} onRetry={retryDraft} retrying={!!busy} /> : null}
          />
        }
      />

      {openItem ? (
        <ItemSheet onClose={() => setOpenItem(null)}>
          <ItemRow item={openItem} defaultOpen />
        </ItemSheet>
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
  top,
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
  /** Actions, the brief and the details panel, under the cover. */
  top: React.ReactNode;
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
      <Segmented options={LAYOUTS} value={view} onChange={setView} accessibilityLabel="Layout" />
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
        {top}
        <DraftStats items={items} days={days} ideas={ideas.length} />
        {draft.summary ? <ThemedText themeColor="textSecondary">{draft.summary}</ThemedText> : null}
        {wide ? (
          <View style={{ flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' }}>
            {plan}
            <View style={[styles.chatCol, Platform.OS === 'web' ? ({ position: 'sticky', top: Spacing.four } as object) : null]}>
              {chat}
            </View>
          </View>
        ) : (
          <>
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
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>✨ Change this plan</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Tell me what to change: a day, a hotel, the pace. I update the plan and keep the rest.
        </ThemedText>
      </View>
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
        <Button label={busy ? 'Updating...' : 'Update plan'} onPress={() => onSend()} disabled={busy || !text.trim()} variant="secondary" />
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          About {formatCredits(perChange)} credits a change
        </ThemedText>
      </View>
    </View>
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
  panel: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  brief: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  briefChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  miniChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  heroTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
});

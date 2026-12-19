import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { FindPlannerLink } from '@/components/planner-ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LineIcon } from '@/components/line-icon';
import { useTabBarSpace } from '@/components/main-nav';
import { SheetGrab, useSwipeDown } from '@/components/swipe-sheet';
import { FlyUpSheet } from '@/components/fly-up-sheet';
import { justChangedId } from '@/components/just-changed';
import { ThemedText } from '@/components/themed-text';
import { useMic } from '@/components/mic-button';
import { Button, ErrorText, Screen, Segmented } from '@/components/ui';
import type { LineIconName } from '@/components/line-icon';
import { Accent, Spacing } from '@/constants/theme';
import { useGrowingInput } from '@/hooks/use-growing-input';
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
  draftCosts,
  draftItems,
  profileDetails,
  mainPlace,
  saveDraft,
  type AiCredits,
  type TripDetails,
  type TripDraft,
} from '@/lib/ai-trip';
import type { ItemCost } from '@/lib/budget';
import { changeCredits, draftCredits, useAiSettings } from '@/lib/ai-settings';
import { useMyFamily } from '@/lib/family';
import { AiTripDetails, detailsSummary } from '@/components/ai-trip-details';
import { CheckAction, TripCheckCard, useTripCheck } from '@/components/trip-check';
import { fixAllAsk } from '@/lib/trip-check';
import { AiHero, AiModeTabs, AiTripCards, CreditsBadge, DraftButton, DraftHero, GlassButton, GlassIconButton, DraftingDays, DraftingLoader, DraftTips, ExampleCards, HowItWorks, QuietLinks, RecentDraftCards } from '@/components/ai-planner-home';
import { ItemRow } from '@/components/item-row';
import { CompactRow, DayHeader, dayPlaces, Expander, PhotoDay, SpanMarkerRow } from '@/components/itinerary-views';
import { spanMarkers, type SpanMarker } from '@/lib/essentials';
import { TripPhotosProvider, useTripPhotos } from '@/lib/place-photos';
import { rateAi } from '@/lib/ai-feedback';
import { AiFeedbackBar } from '@/components/ai-feedback-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { curatedCover } from '@/lib/city-photos';
import { TopUpCredits } from '@/components/top-up-credits';
import { useCoverIdeas } from '@/lib/cover-ideas';
import type { ItineraryItem } from '@/lib/types';
import { daysBetween, formatDay } from '@/lib/dates';
import { PlanLimitError } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

export default function PlanWithAiScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const theme = useTheme();
  // ?q= fills the box (the first-run welcome's "Plan Kyoto with AI"); nothing is drafted until they tap.
  // ?route= (a route page or the route builder's ✨ Plan it with AI) starts the brief from that route.
  // ?go=1 (Ask AI's "Plan this trip") starts drafting from ?q= straight away.
  const { q, route, go } = useLocalSearchParams<{ q?: string; route?: string; go?: string }>();
  const [prompt, setPrompt] = useState(() => (q ?? (route ? `A trip along this route: ${route}. ` : '')).slice(0, 500));
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [busy, setBusy] = useState<'drafting' | 'refining' | 'saving' | null>(null);
  // What the last change by chat added, moved or edited (ringed) and removed (named), kept until the next change.
  const [changed, setChanged] = useState<Set<string>>(new Set());
  const [removed, setRemoved] = useState<string[]>([]);
  // The version before the last change by chat, so Try again can redo that change.
  const [prev, setPrev] = useState<TripDraft | null>(null);
  const [chatText, setChatText] = useState('');
  // Once there is a draft the brief folds into one line, so the chat is where you carry on.
  const [briefOpen, setBriefOpen] = useState(false);
  // Below desktop width the chat is a bottom sheet (like Ask AI), opened by the ✨ button in the sticky bar.
  const [chatOpen, setChatOpen] = useState(false);
  // "Your trip is drafted" note after a new draft, for a few seconds.
  const [drafted, setDrafted] = useState(false);
  useEffect(() => {
    if (!drafted) return;
    const t = setTimeout(() => setDrafted(false), 9000);
    return () => clearTimeout(t);
  }, [drafted]);
  const width = useWindowDimensions().width;
  const wide = width >= 1000;
  const phone = width < 640;
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  // undefined while loading; null when credits aren't set up (then the plan decides).
  const [credits, setCredits] = useState<AiCredits | null | undefined>(undefined);
  const plan = user?.plan;
  const settings = useAiSettings();
  const [details, setDetails] = useState<TripDetails>(() => profileDetails(user ?? {}));
  const [recent, setRecent] = useState<SavedDraft[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const myFamily = useMyFamily(user?.id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Trip check issues they said are fine (staying with friends, a night bus...), for this draft.
  const [ignored, setIgnored] = useState<Set<string>>(new Set());
  const draftPlans = useMemo(() => (draft && user ? draftItems(draft, user.id) : []), [draft, user]);
  const checked = useTripCheck(draftPlans);
  const where = draft ? (mainPlace(draft) ?? '') : '';
  const { ideas: covers } = useCoverIdeas(where);
  // The hand-picked city cover first (the same photo as its Recent drafts card), else the best idea found.
  const coverUrl = (where && curatedCover(where.split(',')[0].trim().toLowerCase())?.url) || covers[0]?.url;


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
    setChanged(new Set());
    setRemoved([]);
    try {
      const d = await draftTrip(ask, details);
      setDraft(d);
      // A short note says where the plan is and what the ✨ chat can do (phones and tablets; desktop shows the chat).
      setChatOpen(false);
      setDrafted(!wide);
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
    // Show the change happening in the chat (Fix with AI, Update plan from Trip details...).
    if (!wide) setChatOpen(true);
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
      const kept = new Set(d.items.map((i) => i.title.trim()));
      setRemoved([...new Set(before.items.map((i) => i.title.trim()).filter((t) => t && !kept.has(t)))]);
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
    setChatOpen(false);
    setPrev(null);
    setPrompt(r.prompt);
    if (r.details && typeof r.details === 'object' && 'pace' in r.details) setDetails(withDetails(details, r.details));
    setChatText('');
    setChanged(new Set());
    setRemoved([]);
    setError(null);
    setDetailsOpen(false);
    setConfirmDelete(false);
    setIgnored(new Set());
  };

  // A new chat starts from the profile again: each draft keeps its own details (family trip, solo trip...).
  const newChat = () => {
    setDraft(null);
    setChatOpen(false);
    setBriefOpen(false);
    setPrev(null);
    setDetails(profileDetails(user));
    setPrompt('');
    setChatText('');
    setChanged(new Set());
    setRemoved([]);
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
      const coming = myFamily.list.filter((m) => details.family.includes(m.id));
      const id = await saveDraft(draft, coverUrl, coming, details.friends, prompt);
      router.replace(`/trips/${id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.replace('/pricing?show=trips');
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
        <ThemedText themeColor="textSecondary">Describe a trip in a sentence and get a full day-by-day plan with flights, places to stay and things to do, ready to edit.</ThemedText>
        <TopUpCredits monthly={monthly} what="draft your next trip" />
        <FindPlannerLink compact />
      </Screen>
    );
  }

  const detailsText = detailsSummary(details);
  const detailCount = detailsText ? detailsText.split(' · ').length : 0;
  // Each detail as its own chip: "from SBA", "Adventure", "Outdoors"...
  const chips = detailsText ? detailsText.split(' · ').flatMap((p) => (p.includes(', ') && !p.startsWith('from ') ? p.split(', ') : [p])) : [];
  const items = draft ? draftItems(draft, user.id) : [];
  const costs = draft ? draftCosts(draft) : new Map<string, ItemCost>();
  const days = [...new Set(items.map((i) => i.day).filter((d): d is string => !!d))].sort();
  const ideas = items.filter((i) => !i.day);
  const perDraft = draftCredits(settings);
  const perChange = changeCredits(settings);
  const brief = prompt.trim() || (details.destinations.length ? `A trip to ${details.destinations.join(', ')}` : '');

  const detailsPanel = (
    <View nativeID="ai-trip-details" style={phone ? styles.panelSheet : [styles.panel, { backgroundColor: theme.backgroundElement }]}>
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
      <>
        {go === '1' && !draft && !briefOpen && allowed && prompt.trim().length >= 5 ? <AutoStart onStart={run} /> : null}
        <Screen
          key="start"
          overlay={
            // Phones: the details fly up over the page, so it's clear they opened.
            phone && detailsOpen && busy !== 'drafting' ? (
              <FlyUpSheet onClose={() => setDetailsOpen(false)} label="Trip details">
                {detailsPanel}
              </FlyUpSheet>
            ) : undefined
          }>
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
            tabs={draft ? undefined : <AiModeTabs current="plan" />}
            badge={credits ? <CreditsBadge credits={credits} perDraft={perDraft} onDark /> : null}
            loading={busy === 'drafting' ? <DraftingLoader brief={brief} onHero /> : undefined}
            action={
              <View style={[styles.actions, phone && { flexGrow: 1, flexWrap: 'nowrap' }]}>
                {draft ? <DraftButton label="Cancel" quiet onPress={() => setBriefOpen(false)} disabled={!!busy} /> : null}
                <DraftButton
                  label={busy === 'drafting' ? 'Planning...' : draft ? `Redraft whole trip · ~${formatCredits(perDraft)}` : '✨ Draft my trip'}
                  onPress={run}
                  disabled={!!busy}
                  block={phone}
                />
              </View>
            }
          />
          {detailsOpen && busy !== 'drafting' && !phone ? detailsPanel : null}
          <ErrorText message={error} />
          {busy === 'drafting' ? <DraftingDays /> : null}
          {busy === 'drafting' || draft ? null : (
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
              <AiTripCards />
              <ExampleCards selected={prompt} onPick={setPrompt} />
              <HowItWorks />
              <DraftTips />
              <QuietLinks />
            </>
          )}
        </Screen>
      </>
    );
  }

  // A draft: a photo hero like the start page (title, pitch, numbers, Save as trip first),
  // the brief as a quote card, then the plan with its chat beside it.
  const issues = checked.filter((i) => !ignored.has(i.id));
  const removeDraft = () => {
    if (draft.id) {
      setRecent((all) => all.filter((x) => x.id !== draft.id));
      void deleteDraft(draft.id);
    }
    setConfirmDelete(false);
    newChat();
  };
  const startOver = () => {
    setDetailsOpen(false);
    setChatOpen(false);
    setBriefOpen(true);
  };
  const when = days.length ? `${formatDay(days[0])} to ${formatDay(days[days.length - 1])}` : `${items.length} plans`;
  const meta = [where ? `📍 ${where}` : '', when].filter(Boolean).join('  ·  ');
  const saveLabel = busy === 'saving' ? 'Saving...' : '✓ Save as trip';
  const chatPanel = (sheet: boolean) => (
    <DraftChat
      draft={draft}
      text={chatText}
      onText={setChatText}
      onSend={refine}
      busy={busy === 'refining'}
      perChange={perChange}
      wide={wide}
      onClose={sheet ? () => setChatOpen(false) : undefined}
      onShowChange={
        sheet && changed.size
          ? () => {
              setChatOpen(false);
              // The first ringed plan, in the plan's order (web).
              const first = items.find((i) => changed.has(i.id));
              if (first && Platform.OS === 'web' && typeof document !== 'undefined')
                setTimeout(() => document.getElementById(justChangedId(first.id))?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
            }
          : undefined
      }
      feedback={draft.chat?.length ? <AiFeedbackBar key={`${draft.id}:${draft.chat.length}`} onRate={rateDraft} onRetry={retryDraft} retrying={!!busy} /> : null}
    />
  );
  return (
    <Screen
      key="draft"
      overlay={
        wide ? undefined : (
          <>
            {/* Save from anywhere, and the ✨ chat button beside it (the Ask AI bubble's look). */}
            {drafted && !chatOpen ? (
              <DraftedNote
                onChat={() => {
                  setDrafted(false);
                  setChatOpen(true);
                }}
                onClose={() => setDrafted(false)}
              />
            ) : null}
            {chatOpen ? null : <DraftBar saveLabel={saveLabel} onSave={save} onChat={() => {
                  setDrafted(false);
                  setChatOpen(true);
                }} busy={!!busy} refining={busy === 'refining'} />}
            {chatOpen ? <ChatSheet onClose={() => setChatOpen(false)}>{chatPanel(true)}</ChatSheet> : null}
            {phone && detailsOpen ? (
              <FlyUpSheet onClose={() => setDetailsOpen(false)} label="Trip details">
                {detailsPanel}
              </FlyUpSheet>
            ) : null}
          </>
        )
      }>
      <DraftHero
        title={draft.title}
        where={where}
        meta={meta}
        coverUrl={coverUrl}
        top={<GlassButton label="← All drafts" small onPress={newChat} disabled={!!busy} accessibilityLabel="Back to all drafts" />}
        tools={
          confirmDelete ? null : (
            <>
              <GlassIconButton icon="sliders" label={detailsOpen ? 'Hide trip details' : 'Edit trip details'} on={detailsOpen} onPress={() => setDetailsOpen((o) => !o)} disabled={!!busy} />
              <GlassIconButton icon="refresh" label="Start over with a new brief" onPress={startOver} disabled={!!busy} />
              <GlassIconButton icon="trash" label="Delete this draft" danger onPress={() => setConfirmDelete(true)} disabled={!!busy} />
            </>
          )
        }
        actions={
          confirmDelete ? (
            <>
              <ThemedText style={{ color: '#ffffff', fontWeight: '700' }}>Delete this draft? This can’t be undone.</ThemedText>
              <Button label="Delete" variant="danger" onPress={removeDraft} />
              <GlassButton label="Keep it" onPress={() => setConfirmDelete(false)} />
            </>
          ) : wide ? (
            <DraftButton label={saveLabel} onPress={save} disabled={!!busy} />
          ) : null
        }
      />

      <DraftView
        items={items}
        costs={costs}
        days={days}
        ideas={ideas}
        coverUrl={coverUrl}
        changed={changed}
        removed={removed}
        onClearChanges={() => {
          setChanged(new Set());
          setRemoved([]);
        }}
        wide={wide}
        top={
          <View style={{ gap: Spacing.three }}>
            {detailsOpen && !phone ? detailsPanel : null}
            <ErrorText message={error} />
            {/* Under the photo: where and when, the AI's pitch, then the numbers folded away. */}
            <View style={{ gap: Spacing.two }}>
              {phone ? (
                <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                  {meta}
                </ThemedText>
              ) : null}
              {draft.summary ? <ThemedText style={styles.summary}>{draft.summary}</ThemedText> : null}
            </View>
            <GlanceBox stats={draftStats(items, days)} />
            {/* The brief as one quiet line; Start over (or Edit) brings the box back. */}
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              <ThemedText type="smallBold" themeColor="textSecondary">Your brief: </ThemedText>“{brief}”{'  '}
              <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }} onPress={busy ? undefined : startOver} accessibilityRole="button">
                Edit
              </ThemedText>
            </ThemedText>
            {busy === 'refining' ? null : (
              <TripCheckCard
                issues={issues}
                busy={!!busy}
                fixAll={{ label: `✨ Fix all with AI · ~${formatCredits(perChange)}`, onPress: () => void refine(fixAllAsk(issues)) }}
                onDismiss={(i) => setIgnored((s) => new Set(s).add(i.id))}
                actions={(i) => <CheckAction label="✨ Fix with AI" disabled={!!busy} onPress={() => void refine(i.ask)} />}
              />
            )}
          </View>
        }
        chat={wide ? chatPanel(false) : null}
      />
      {/* Room for the sticky bar, so the last day isn't hidden under it. */}
      {wide ? null : <View style={{ height: 64 }} />}

    </Screen>
  );
}

/** The trip at a glance (3 days, 2 nights, 2 flights...), folded until tapped. */
function GlanceBox({ stats }: { stats: { n: number; label: string }[] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  if (!stats.length) return null;
  return (
    <View style={[styles.glance, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.glanceHead} hitSlop={4}>
        <ThemedText type="smallBold" style={{ flex: 1 }}>
          Trip at a glance
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {open ? '▴' : '▾'}
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={styles.glanceGrid}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.glanceTile, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={{ fontSize: 20, lineHeight: 24, fontWeight: '800' }}>{s.n}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {s.label}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Phones and tablets: Save as trip, always in reach at the bottom, with the ✨ chat button beside it. */
function DraftBar({ saveLabel, onSave, onChat, busy, refining }: { saveLabel: string; onSave: () => void; onChat: () => void; busy: boolean; refining: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderTopColor: theme.backgroundSelected, paddingBottom: Spacing.two + (tabSpace ? 0 : insets.bottom) }]}>
      <View style={{ flex: 1 }}>
        <DraftButton label={saveLabel} onPress={onSave} disabled={busy} block />
      </View>
      <Pressable
        onPress={onChat}
        accessibilityRole="button"
        accessibilityLabel="Change this plan with AI"
        style={({ pressed }) => [styles.chatBubble, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
        {refining ? <ActivityIndicator color="#ffffff" size="small" /> : <ThemedText style={{ fontSize: 22, lineHeight: 26 }}>✨</ThemedText>}
      </Pressable>
    </View>
  );
}

/** Just after a draft: where it is and what the ✨ chat does, above the bar for a few seconds. */
function DraftedNote({ onChat, onClose }: { onChat: () => void; onClose: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: theme.text }]} accessibilityLiveRegion="polite">
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={{ color: theme.background }}>
          ✨ Your trip is drafted below
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.background, opacity: 0.85 }}>
          Chat with AI to change it, swap things or get ideas.{' '}
          <ThemedText type="smallBold" style={{ color: '#7FD8C6' }} onPress={onChat} accessibilityRole="button">
            Open chat
          </ThemedText>
        </ThemedText>
      </View>
      <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
        <LineIcon name="x" color={theme.background} size={16} />
      </Pressable>
    </View>
  );
}

/** The draft's chat as a bottom sheet (the Ask AI bubble's pattern): swipe down, ✕ or tap outside to close. */
function ChatSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const theme = useTheme();
  const swipe = useSwipeDown(onClose);
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <View style={styles.cover}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close the chat" />
      <View ref={swipe} style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: tabSpace ? 0 : insets.bottom }]} accessibilityViewIsModal>
        <SheetGrab onClose={onClose} />
        {children}
      </View>
    </View>
  );
}

type DraftLayout = 'cards' | 'photos' | 'list';
const LAYOUTS: { value: DraftLayout; label: string; icon: LineIconName }[] = [
  { value: 'cards', label: 'Cards', icon: 'grid' },
  { value: 'photos', label: 'Photos', icon: 'image' },
  { value: 'list', label: 'List', icon: 'list' },
];

/** The plan under the hero: the brief and checks, then day by day, with the chat beside it on wide screens. */
function DraftView({
  items,
  costs,
  days,
  ideas,
  coverUrl,
  changed,
  removed,
  onClearChanges,
  wide,
  top,
  chat,
}: {
  items: ItineraryItem[];
  /** Fares of the draft's real flights, by plan id. */
  costs: Map<string, ItemCost>;
  days: string[];
  ideas: ItineraryItem[];
  coverUrl?: string;
  changed: Set<string>;
  /** Plans the last change took out, by name. */
  removed: string[];
  onClearChanges: () => void;
  wide: boolean;
  /** The brief, trip check and details panel, above the plan. */
  top: React.ReactNode;
  chat: React.ReactNode;
}) {
  const theme = useTheme();
  // One photo per plan, no repeats (the cover counts), as on the trip page.
  const photos = useTripPhotos(items, coverUrl);
  const byTime = (a: ItineraryItem, b: ItineraryItem) => (a.time || '99').localeCompare(b.time || '99');
  // Cards by default (the trip page's expandable rows): compact for long trips. Photos and List on demand.
  const [view, setView] = useState<DraftLayout>('cards');
  // Photos and List open a plan in place, as on the trip page: the same card, under what was tapped, one
  // at a time. `openId` is a plan's id, or "day|kind|id" for a Tonight / check-out band.
  const [openId, setOpenId] = useState<string | null>(null);
  const toggleOpen = (key: string) => setOpenId((o) => (o === key ? null : key));
  const openCard = (i: ItineraryItem, from: 'tile' | 'band' | 'row' = 'row') => (
    <ItemRow key={i.id} item={i} cost={costs.get(i.id)} expanded onToggle={() => setOpenId(null)} accent={from !== 'row'} hidePhoto={from === 'tile'} />
  );
  const show = (group: ItineraryItem[]) => {
    if (view === 'photos')
      return <PhotoDay items={group} onOpen={(i) => toggleOpen(i.id)} openId={openId} renderOpen={openCard} highlight={changed} />;
    const ring = (i: ItineraryItem, node: React.ReactNode) =>
      changed.has(i.id) ? (
        <View key={i.id} nativeID={justChangedId(i.id)} style={[styles.changed, { borderColor: Accent }]}>
          <View style={[styles.changedTag, { backgroundColor: Accent }]}>
            <ThemedText style={styles.changedTagText}>✨ Just changed</ThemedText>
          </View>
          {node}
        </View>
      ) : (
        <View key={i.id}>{node}</View>
      );
    if (view === 'list')
      return (
        <View>
          {group.map((i) =>
            ring(i, openId === i.id ? <View style={styles.listOpen}>{openCard(i)}</View> : <CompactRow item={i} onPress={() => toggleOpen(i.id)} />),
          )}
        </View>
      );
    return <View style={{ gap: Spacing.two }}>{group.map((i) => ring(i, <ItemRow item={i} cost={costs.get(i.id)} />))}</View>;
  };
  // Every day from the first to the last, so a day with only a hotel night still shows where you sleep.
  const allDays = days.length ? daysBetween(days[0], days[days.length - 1]) : [];
  // Folded days, as on the trip page (tap a day's header, or Collapse all).
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const toggleDay = (day: string) =>
    setFolded((f) => {
      const next = new Set(f);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  const plan = (
    <View style={{ gap: Spacing.four, flex: wide ? 1 : undefined, minWidth: 0 }}>
      {wide ? top : null}
      <View style={styles.planHead}>
        <ThemedText style={[styles.sectionTitle, { flexShrink: 1 }]} numberOfLines={1}>
          Day by day
        </ThemedText>
        <View style={styles.planTools}>
          {allDays.length > 1 ? (
            <Pressable onPress={() => setFolded(folded.size ? new Set() : new Set(allDays))} hitSlop={8} accessibilityRole="button">
              <ThemedText type="small" themeColor="textSecondary">
                {folded.size ? 'Expand all' : 'Collapse all'}
              </ThemedText>
            </Pressable>
          ) : null}
          <Segmented options={LAYOUTS} value={view} onChange={setView} accessibilityLabel="Layout" small />
        </View>
      </View>
      {changed.size || removed.length ? (
        <View style={[styles.changeNote, { backgroundColor: Accent + '14', borderColor: Accent + '55' }]}>
          <ThemedText type="small" style={{ flex: 1 }}>
            <ThemedText type="smallBold" style={{ color: Accent }}>✨ Your last change: </ThemedText>
            {[
              changed.size ? `${changed.size} ${changed.size === 1 ? 'plan' : 'plans'} added or changed (ringed below)` : '',
              removed.length ? `removed ${removed.slice(0, 3).join(', ')}${removed.length > 3 ? ` and ${removed.length - 3} more` : ''}` : '',
            ]
              .filter(Boolean)
              .join('; ')}
            .
          </ThemedText>
          <Pressable onPress={onClearChanges} accessibilityRole="button" accessibilityLabel="Clear highlights" hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>Clear</ThemedText>
          </Pressable>
        </View>
      ) : null}
      <View>
        {allDays.map((day, n) => {
          const group = items.filter((i) => i.day === day).sort(byTime);
          // As on the trip page: check-outs before the day's plans, "🌙 Tonight · Night 2 of 3" after them.
          const { morning, evening } = spanMarkers(items, day);
          const bands = (ms: SpanMarker[]) =>
            ms.map((m) => {
              const key = `${day}|${m.kind}|${m.item.id}`;
              const band = <SpanMarkerRow key={key} marker={m} onPress={() => toggleOpen(key)} open={openId === key} />;
              if (openId !== key) return band;
              return (
                <Fragment key={key}>
                  {band}
                  <Expander pointAt={24}>{openCard(m.item, 'band')}</Expander>
                </Fragment>
              );
            });
          const fold = folded.has(day);
          const tight = view === 'list' || fold || folded.has(allDays[n - 1]);
          return (
            <View key={day} style={{ gap: Spacing.two, marginTop: n === 0 ? 0 : tight ? Spacing.two : Spacing.four }}>
              <DayHeader index={n} day={day} places={dayPlaces(group, evening)} count={group.length} folded={fold} onToggle={() => toggleDay(day)} />
              {fold ? null : (
                <>
                  {bands(morning)}
                  {group.length ? show(group) : null}
                  {bands(evening)}
                  {!group.length && !morning.length && !evening.length ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      Free day. Nothing planned yet.
                    </ThemedText>
                  ) : null}
                </>
              )}
            </View>
          );
        })}
      </View>
      {ideas.length ? (
        <View style={{ gap: Spacing.two }}>
          <View style={[styles.ideasHead, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={{ fontSize: 24, lineHeight: 30 }}>💡</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.dayTitle}>Ideas</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                For any day, if there’s time. They stay in Ideas when you save.
              </ThemedText>
            </View>
          </View>
          {show(ideas)}
        </View>
      ) : null}
    </View>
  );
  return (
    <TripPhotosProvider value={photos}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: Spacing.five, alignItems: 'flex-start' }}>
          {plan}
          <View style={[styles.chatCol, Platform.OS === 'web' ? ({ position: 'sticky', top: Spacing.four } as object) : null]}>{chat}</View>
        </View>
      ) : (
        <View style={{ gap: Spacing.four }}>
          {top}
          {chat}
          {plan}
        </View>
      )}
    </TripPhotosProvider>
  );
}

/** The draft at a glance, for the hero: 5 days · 4 nights · 2 flights · 2 stays · 9 things to do. */
function draftStats(items: ItineraryItem[], days: string[]) {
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
    [stays.length, 'stay', 'stays'],
    [todo, 'thing to do', 'things to do'],
  ];
  return stats.filter(([n]) => n > 0).map(([n, one, many]) => ({ n, label: n === 1 ? one : many }));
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
  wide,
  onClose,
  onShowChange,
}: {
  wide: boolean;
  /** In a bottom sheet (phones, tablets): a plain header with ✕, and the chat fills the sheet. */
  onClose?: () => void;
  /** After a change in the sheet: close it and scroll to the ringed plan. */
  onShowChange?: () => void;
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
  const canSend = !busy && !!text.trim();
  const { mic, listening, error: micError, stop: stopMic } = useMic(text, (t) => onText(t.slice(0, 1000)), { disabled: busy, size: 34 });
  // Grows with a long change request (typed or spoken), then scrolls.
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const inputBox = useGrowingInput(inputRef, 72, 200, text);
  // The panel stays within the screen: the chat scrolls inside it (newest at the bottom) and the box stays in view.
  const scroller = useRef<ScrollViewInstance>(null);
  const screenH = useWindowDimensions().height;
  const maxHeight = Math.max(440, screenH - (wide ? 140 : 160));
  const sheet = !!onClose;
  return (
    <View style={sheet ? styles.chatSheet : [styles.chat, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, maxHeight }]}>
      {sheet ? (
        <View style={[styles.sheetHead, { borderBottomColor: theme.backgroundSelected }]}>
          <View style={styles.sheetIcon}>
            <ThemedText style={{ fontSize: 14 }}>✨</ThemedText>
          </View>
          <ThemedText type="smallBold" style={{ fontSize: 17, flex: 1 }} numberOfLines={1}>
            Change this plan
          </ThemedText>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close the chat" hitSlop={10} style={styles.sheetClose}>
            <LineIcon name="x" color={theme.text} size={18} />
          </Pressable>
        </View>
      ) : (
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chatHead}>
        <View style={styles.chatAvatarLg}>
          <ThemedText style={{ fontSize: 20, lineHeight: 24 }}>✨</ThemedText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText style={styles.chatTitle}>Change this plan</ThemedText>
          <ThemedText style={styles.chatSub}>Ask for any change. I update the plan and keep the rest.</ThemedText>
        </View>
      </LinearGradient>
      )}
      <ScrollView
        ref={scroller}
        style={{ flexShrink: 1 }}
        contentContainerStyle={styles.chatBody}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}>
        <View style={{ gap: Spacing.two }}>
          {chat.map((t, n) =>
            t.role === 'user' ? (
              <View key={n} style={[styles.bubble, styles.userBubble, { backgroundColor: Accent }]}>
                <ThemedText type="small" style={{ color: '#ffffff' }}>
                  {t.content}
                </ThemedText>
              </View>
            ) : (
              <View key={n} style={styles.aiRow}>
                <View style={[styles.chatAvatar, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText style={{ fontSize: 13, lineHeight: 16 }}>✨</ThemedText>
                </View>
                <View style={[styles.bubble, styles.aiBubble, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="small">{t.content}</ThemedText>
                </View>
              </View>
            ),
          )}
          {!busy && chat[chat.length - 1]?.role === 'assistant' ? <View style={{ paddingLeft: 36 }}>{feedback}</View> : null}
          {!busy && onShowChange ? (
            <Pressable onPress={onShowChange} accessibilityRole="button" style={({ pressed }) => [styles.showChange, { borderColor: Accent, opacity: pressed ? 0.7 : 1 }]}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '800' }}>
                See the change in your plan ↓
              </ThemedText>
            </Pressable>
          ) : null}
          {busy ? (
            <View style={styles.aiRow}>
              <View style={[styles.chatAvatar, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText style={{ fontSize: 13, lineHeight: 16 }}>✨</ThemedText>
              </View>
              <View style={[styles.bubble, styles.aiBubble, { backgroundColor: theme.backgroundElement, flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }]}>
                <ActivityIndicator color={Accent} size="small" />
                <ThemedText type="small" themeColor="textSecondary">
                  Updating your plan...
                </ThemedText>
              </View>
            </View>
          ) : null}
        </View>
        {followups.length ? (
          <View style={{ gap: Spacing.one }}>
            <ThemedText style={[styles.kicker, { color: theme.textSecondary }]}>TRY ASKING</ThemedText>
            <ScrollView
              horizontal={sheet}
              scrollEnabled={sheet}
              showsHorizontalScrollIndicator={false}
              style={sheet ? styles.suggestScroll : undefined}
              contentContainerStyle={[styles.suggests, sheet && styles.suggestRow]}>
              {followups.map((f) => (
                <Pressable
                  key={f}
                  onPress={() => onSend(f)}
                  disabled={busy}
                  accessibilityRole="button"
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.suggest, { borderColor: Accent + '55', backgroundColor: hovered ? Accent + '14' : 'transparent' }]}>
                  <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                    {f}
                  </ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.composerWrap}>
        <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={onText}
            multiline
            maxLength={1000}
            editable={!busy}
            placeholder={listening ? 'Listening… say what to change' : "Swap day 3 for a beach day, find a cheaper hotel..."}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Ask for a change"
            onKeyPress={(e) => {
              const k = e.nativeEvent as { key: string; shiftKey?: boolean };
              if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) {
                (e as unknown as { preventDefault: () => void }).preventDefault();
                stopMic();
                onSend();
              }
            }}
            style={[styles.chatInput, { color: theme.text }, Platform.OS === 'web' && { height: inputBox.height }]}
            onContentSizeChange={inputBox.onContentSizeChange}
          />
          <ErrorText message={micError} />
          <View style={[styles.composerBar, { justifyContent: 'flex-end' }]}>
            {mic}
            <Pressable
              onPress={() => {
                stopMic();
                onSend();
              }}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Update plan"
              style={({ pressed }) => [styles.send, { backgroundColor: canSend ? Accent : theme.backgroundSelected, opacity: pressed ? 0.85 : 1 }]}>
              <ThemedText style={{ color: canSend ? '#ffffff' : theme.textSecondary, fontWeight: '800', fontSize: 14 }}>{busy ? 'Updating...' : 'Update plan ↑'}</ThemedText>
            </Pressable>
          </View>
        </View>
        {/* Small and grey under the box, like Ask AI's footer. */}
        <ThemedText themeColor="textSecondary" style={styles.cost}>
          About {formatCredits(perChange)} credits a change
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  listOpen: { marginVertical: Spacing.two },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatCol: { width: 380, gap: Spacing.three },
  changed: { borderWidth: 2, borderRadius: 16, padding: 3, paddingTop: 14, marginTop: 8 },
  changedTag: { position: 'absolute', top: -11, left: 12, zIndex: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  changedTagText: { color: '#ffffff', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.3 },
  changeNote: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chatSheet: { flexShrink: 1, minHeight: 0 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E3F6F2', alignItems: 'center', justifyContent: 'center' },
  sheetClose: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  summary: { fontSize: 17, lineHeight: 25 },
  glance: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, gap: Spacing.two },
  glanceHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  glanceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  glanceTile: { borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, minWidth: 92 },
  note: { position: 'absolute', left: Spacing.three, right: Spacing.three, bottom: 80, zIndex: 31, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, borderRadius: 16, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 30, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth },
  chatBubble: { width: 52, height: 52, borderRadius: 26, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: -4 }, elevation: 10 },
  chat: {
    borderWidth: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  chatHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, paddingVertical: Spacing.three + 2 },
  chatAvatarLg: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  chatTitle: { color: '#ffffff', fontSize: 18, lineHeight: 22, fontWeight: '800' },
  chatSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, lineHeight: 18 },
  chatBody: { padding: Spacing.three, gap: Spacing.three },
  composerWrap: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, paddingTop: Spacing.one },
  aiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  chatAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bubble: { borderRadius: 16, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, maxWidth: '88%' },
  aiBubble: { borderBottomLeftRadius: 4, flexShrink: 1 },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  showChange: { alignSelf: 'flex-start', marginLeft: 36, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  // In the sheet the suggestions are one swipe row, so the chat and the box get the room.
  suggestScroll: { marginHorizontal: -Spacing.three, flexGrow: 0 },
  suggestRow: { flexWrap: 'nowrap', paddingHorizontal: Spacing.three },
  suggests: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  suggest: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  composer: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  chatInput: {
    minHeight: 72,
    padding: Spacing.three,
    paddingBottom: Spacing.one,
    fontSize: 15,
    lineHeight: 21,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  composerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, padding: Spacing.two, paddingLeft: Spacing.three },
  cost: { fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 6 },
  send: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  panel: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  // Phones: thinner side padding, since the fields sit straight in this card.
  panelSheet: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one, gap: Spacing.three },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  brief: { flexDirection: 'row', borderRadius: 18, padding: Spacing.three, paddingLeft: Spacing.two, gap: Spacing.two },
  quoteMark: { fontSize: 48, lineHeight: 52, fontWeight: '800', width: 32, textAlign: 'center', marginTop: -4 },
  briefHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  briefText: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  briefChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 },
  miniChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  kicker: { fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 1.2 },
  planHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.two },
  sectionTitle: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
  planTools: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  ideasHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.two, paddingHorizontal: Spacing.three },
  dayTitle: { fontSize: 18, lineHeight: 24, fontWeight: '800' },
});

/** Starts the first draft once, when the page was opened to plan straight away (Ask AI's "Plan this trip"). */
function AutoStart({ onStart }: { onStart: () => void }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setTimeout(onStart, 0);
    // Once per page visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

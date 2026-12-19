import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useBarTight } from '@/components/bar-tight';
import { LineIcon } from '@/components/line-icon';
import { micWide, useMic } from '@/components/mic-button';
import { ErrorText } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { useTheme } from '@/hooks/use-theme';
import { askInBubble, clearPageAi, closeAskBubble, openPageAi, setPageAi, useAskBubbleOpen, useBubblePageMode, usePageAi } from '@/lib/ask-bubble';
import { AiPlanError, afterSpend, latestAiCredits, onCreditsChange, shortCredits, type AiCredits } from '@/lib/ai-trip';
import { AI_JUDGE_MAX, AI_QUESTION_MAX, askDiscoverAi, judgeDiscoverAi, type AiField, type AiJudge, type AiPick, type DiscoverPage } from '@/lib/discover-ai';
import { askToJoin } from '@/lib/join-prompt';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

type Snapshot = { values: Record<string, string[] | string>; sort: string };
type Shown = {
  question: string;
  fits: boolean;
  answer: string;
  filters: Record<string, string[] | string>;
  sort: string;
  before: Snapshot;
  used: number;
  judged: boolean;
  empty?: boolean;
};
type Verdict<T> = {
  ids: Set<string>;
  label: string;
  picks: AiPick[];
  items: T[];
};

/**
 * The ✨ AI search on a Discover page. The page passes its filters (as AiFields that read and write its own
 * state) and its sorts. A question is first turned into those filters (free), so the page's normal results
 * narrow down; then, when the page passes `judge`, what the filters found is checked by a stronger model,
 * which keeps only what really fits and picks the best few (Travel credits, only when something fits).
 * Undo puts back what was there before.
 */
export function useAiSearch<S extends string, T = never>({
  page,
  fields,
  sorts,
  sort,
  setSort,
  judge,
}: {
  page: DiscoverPage;
  fields: AiField[];
  sorts: { value: S; label: string }[];
  sort: S;
  setSort: (s: S) => void;
  judge?: AiJudge<T>;
}) {
  const [question, setQuestion] = useState('');
  const [phase, setPhase] = useState<'filters' | 'judging' | null>(null);
  const [checking, setChecking] = useState(0);
  const [error, setError] = useState<{
    message: string;
    upgrade: boolean;
  } | null>(null);
  const [result, setResult] = useState<Shown | null>(null);
  // What really fits ("Beach destinations"): the page shows only these, picks first. Removable like a filter chip.
  const [verdict, setVerdict] = useState<Verdict<T> | null>(null);
  // Earlier turns of the same search, oldest first: a follow-up ("only ones in Europe") refines it.
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([]);

  const snapshot = (): Snapshot => ({
    values: Object.fromEntries(fields.map((f) => [f.key, f.get()])),
    sort,
  });
  const restore = (s: Snapshot) => {
    for (const f of fields) {
      const v = s.values[f.key];
      if (f.kind === 'text') f.set(typeof v === 'string' ? v : '');
      else f.set(Array.isArray(v) ? v : []);
    }
    setSort(s.sort as S);
  };
  const credited = (c?: { left: number }) => {
    const now = latestAiCredits();
    if (now && c) afterSpend(now, c.left);
  };

  const ask = async (q: string) => {
    const m = q.trim().slice(0, AI_QUESTION_MAX);
    if (!m || phase) return;
    setQuestion(m);
    setPhase('filters');
    setError(null);
    const past = result ? [...history, { question: result.question, answer: result.answer }] : history;
    const earlier = past.map((t) => t.question);
    // What the search found so far: a follow-up that only changes plain filters narrows it for free.
    const prior = verdict;
    try {
      const res = await askDiscoverAi({
        page,
        question: m,
        earlier,
        fields,
        sorts,
      });
      setHistory(past);
      // A follow-up question undoes to what was there before the first one.
      const before = result?.before ?? snapshot();
      setVerdict(null);
      if (!res.fits || !judge) {
        if (res.fits) apply(res.filters, res.sort);
        setResult({
          question: m,
          fits: res.fits,
          answer: res.answer,
          filters: res.filters,
          sort: res.sort,
          before,
          used: 0,
          judged: false,
        });
        return;
      }
      // A fresh question starts from a clean page: what it didn't ask for is cleared.
      apply(res.filters, res.sort);
      const shown: Shown = {
        question: m,
        fits: true,
        answer: res.answer,
        filters: res.filters,
        sort: res.sort,
        before,
        used: 0,
        judged: false,
      };
      setResult(shown);

      setChecking(0);
      setPhase('judging');
      const values = Object.fromEntries(fields.map((f) => [f.key, res.filters[f.key] ?? (f.kind === 'text' ? '' : [])]));
      const items = (await judge.load(values, res.sort || sort)).slice(0, AI_JUDGE_MAX);
      if (!items.length) {
        setResult({
          ...shown,
          answer: `No ${judge.noun} match those filters yet, so nothing to check and no credits used.`,
          judged: true,
          empty: true,
        });
        return;
      }
      if (earlier.length && !res.needsCheck) {
        // "Only ones in Europe": the new filters did the work. Keep what was already checked and still
        // shows (or, when nothing was checked yet, just the filters). No second check, no credits.
        if (!prior) {
          setResult({ ...shown, judged: true });
          return;
        }
        const kept = items.filter((i) => prior.ids.has(judge.id(i)));
        const keptIds = new Set(kept.map(judge.id));
        const picks = prior.picks.filter((p) => keptIds.has(p.id));
        const pickIds = new Set(picks.map((p) => p.id));
        const ordered = [...picks.map((p) => kept.find((i) => judge.id(i) === p.id)!), ...kept.filter((i) => !pickIds.has(judge.id(i)))];
        setVerdict({
          ids: keptIds,
          label: res.answer.slice(0, 40) || prior.label,
          picks,
          items: ordered,
        });
        setResult({
          ...shown,
          answer: kept.length ? `${res.answer}: ${kept.length} ${kept.length === 1 ? judge.noun.replace(/s$/, '') : judge.noun}.` : `None of the ${judge.noun} I found fit that too.`,
          judged: true,
        });
        return;
      }
      setChecking(items.length);
      const v = await judgeDiscoverAi({
        page,
        question: m,
        earlier,
        criteria: res.criteria,
        label: res.answer.slice(0, 40),
        noun: judge.noun,
        applied: appliedText(fields, res.filters),
        candidates: items.map((i) => ({
          id: judge.id(i),
          label: judge.label(i),
        })),
      });
      const byId = new Map(items.map((i) => [judge.id(i), i]));
      const pickIds = new Set(v.picks.map((p) => p.id));
      const ordered = [...v.picks.map((p) => byId.get(p.id)), ...v.matches.filter((id) => !pickIds.has(id)).map((id) => byId.get(id))].filter((i): i is T => i !== undefined);
      setVerdict({
        ids: new Set(v.matches),
        label: v.matchLabel,
        picks: v.picks,
        items: ordered,
      });
      setResult({
        ...shown,
        answer: v.answer || shown.answer,
        used: v.credits?.used ?? 0,
        judged: true,
      });
      credited(v.credits);
    } catch (e) {
      setError({
        message: (e as Error).message,
        upgrade: e instanceof AiPlanError && e.upgrade,
      });
    } finally {
      setPhase(null);
    }
  };

  const apply = (filters: Record<string, string[] | string>, newSort: string) => {
    for (const f of fields) {
      const v = filters[f.key];
      if (f.kind === 'text') f.set(typeof v === 'string' ? v : '');
      else f.set(Array.isArray(v) ? v : typeof v === 'string' ? [v] : []);
    }
    if (newSort && sorts.some((s) => s.value === newSort)) setSort(newSort as S);
  };

  const whys = new Map((verdict?.picks ?? []).map((p) => [p.id, p.why]));
  return {
    page,
    question,
    setQuestion,
    busy: !!phase,
    phase,
    /** How many results the judge is reading. */
    checking,
    noun: judge?.noun ?? 'results',
    error,
    result,
    fields,
    sorts,
    sort,
    ask,
    /** The best few, in the AI's order, with why. */
    picks: verdict?.picks ?? [],
    whyOf: (id: string) => whys.get(id),
    /** Only these ids fit the question; null shows the page's normal results. */
    matches: verdict?.ids ?? null,
    /** The items that fit, picks first, for pages that load results a page at a time. */
    matchedItems: verdict?.items ?? null,
    matchLabel: verdict?.label ?? '',
    clearMatches: () => setVerdict(null),
    /** Earlier turns of this search (the panel shows them as a chat). */
    history,
    /** Clears the answer, picks and matches; the filters it set stay. The next question starts a new search. */
    dismiss: () => {
      setResult(null);
      setVerdict(null);
      setHistory([]);
    },
    /** Puts the page back as it was before the search's first question, and starts over. */
    undo: () => {
      if (result) restore(result.before);
      setResult(null);
      setVerdict(null);
      setHistory([]);
    },
  };
}

/** "Month: August · Good for: Beach", for the judge to know what the filters already did. */
function appliedText(fields: AiField[], filters: Record<string, string[] | string>) {
  return fields
    .map((f) => {
      const v = filters[f.key];
      if (!v || !v.length) return '';
      if (f.kind === 'text') return `${f.label}: ${v}`;
      const vals = (Array.isArray(v) ? v : [v]).map((x) => f.options.find((o) => o.value === x)?.label ?? x);
      return `${f.label}: ${vals.join(', ')}`;
    })
    .filter(Boolean)
    .join(' · ');
}

export type AiSearch<T = any> = ReturnType<typeof useAiSearch<string, T>>;

/** The latest Travel credit balance, kept in step with the top nav pill. */
function useCredits() {
  const [c, setC] = useState<AiCredits | null>(latestAiCredits());
  useEffect(() => onCreditsChange(setC), []);
  return c;
}

/** The panel tab's name on each page. */
const PAGE_TAB: Record<DiscoverPage, string> = {
  cities: '🏙 Cities',
  trips: '🧳 Trips',
  lists: '📋 Lists',
  days: '🗓 Sample days',
  routes: '🧭 Routes',
  flights: '✈ Flight deals',
  hotels: '🏨 Hotels',
  flightpoints: '✈ Award flights',
  hotelpoints: '🏨 Points hotels',
  saved: '♥ Your saves',
  countries: '🌍 Countries',
  events: '🎉 Events',
};

/** What the Ask AI panel needs from the page's AI search (lib/ask-bubble's page tab). */
type PageAiHandle = { ai: AiSearch; placeholder: string; ideas: string[] };

/**
 * The page's own search (`renderOff`, given the ✨ Ask AI button to place inside it). The button opens the
 * Ask AI panel on this page's tab, where a question sets the filters here (see PageAiPanel). While the page is
 * on screen it is offered to the panel. Signed out, the button shows a lock and asks them to join.
 */
export function AiSearchBar({ ai, renderOff, placeholder, ideas }: { ai: AiSearch; renderOff: (toggle: React.ReactNode) => React.ReactNode; placeholder: string; ideas: string[] }) {
  const signedIn = useStore(selectCurrentUser) != null;
  const locked = useStore(selectAuthReady) && !signedIn;
  const focused = useIsFocused();
  const open = useAskBubbleOpen();
  const pageMode = useBubblePageMode();
  const [key] = useState(() => Symbol('page-ai'));
  // Offered to the panel on every change (the search's state lives here), taken back when the page goes.
  useEffect(() => {
    if (focused)
      setPageAi({
        key,
        label: PAGE_TAB[ai.page],
        handle: { ai, placeholder, ideas } satisfies PageAiHandle,
      });
    else clearPageAi(key);
  });
  useEffect(() => () => clearPageAi(key), [key]);

  const on = open && pageMode;
  const press = () => {
    if (locked) return askToJoin({ reason: 'ask', resume: openPageAi });
    if (on) closeAskBubble();
    else openPageAi();
  };
  // Inline, so the page can put its search and the switch on the filter line (FilterBar's `search`).
  return <>{renderOff(<AiToggle on={on} locked={locked} onPress={press} />)}</>;
}

function BusyLine({ ai }: { ai: AiSearch }) {
  return (
    <View style={styles.busyRow}>
      <ActivityIndicator color={Accent} size="small" />
      <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
        {ai.phase === 'judging' ? `Checking which ${ai.checking ? `of ${ai.checking} ` : ''}${ai.noun} really fit…` : `Setting the filters for “${ai.question}”…`}
      </ThemedText>
    </View>
  );
}

/**
 * The page's tab in the Ask AI panel: a question box, example questions, and the answer with the filters it set
 * (chips, Undo). The results themselves change on the page. `covers`: the panel is over the page (phone sheet,
 * large popup), so it offers a button to close and see them.
 */
export function PageAiPanel({ covers }: { covers: boolean }) {
  const theme = useTheme();
  const info = usePageAi();
  const credits = useCredits();
  const [text, setText] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const box = useGrowingInput(input, 44, 160, text);
  const write = (t: string) => {
    setText(t.slice(0, AI_QUESTION_MAX));
    box.grow();
  };
  const { mic, listening, wide, error: micError, stop: stopMic } = useMic(text, write, { disabled: info ? (info.handle as PageAiHandle).ai.busy : false, size: 36 });
  if (!info) return null;
  const { ai, placeholder, ideas } = info.handle as PageAiHandle;
  const send = (q = text) => {
    if (!q.trim() || ai.busy) return;
    stopMic();
    void ai.ask(q);
    setText('');
    box.reset();
  };
  const r = ai.result;
  return (
    <View style={{ gap: Spacing.three }}>
      {!r && !ai.busy ? (
        <ThemedText type="small" themeColor="textSecondary">
          {`Ask in your own words. I'll set this page's filters and pick the best ${ai.noun} for you, right here on the page.`}
        </ThemedText>
      ) : null}
      {r || ai.history.length ? (
        <Pressable
          onPress={() => {
            ai.undo();
            setText('');
            box.reset();
          }}
          disabled={ai.busy}
          accessibilityRole="button"
          hitSlop={8}
          style={{ alignSelf: 'flex-end' }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            ＋ New search
          </ThemedText>
        </Pressable>
      ) : null}
      {/* The search so far: each follow-up refines it. */}
      {ai.history.map((t, i) => (
        <View key={i} style={{ gap: Spacing.one }}>
          <View style={[styles.asked, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="small">{t.question}</ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            ✨ {t.answer}
          </ThemedText>
        </View>
      ))}
      {r || ai.busy ? (
        <View style={[styles.asked, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small">{ai.busy ? ai.question : r?.question}</ThemedText>
        </View>
      ) : null}
      {ai.busy ? <BusyLine ai={ai} /> : null}
      {ai.error ? (
        <View style={styles.errorRow}>
          <ThemedText type="small" style={{ color: '#D93F3F', flexShrink: 1 }}>
            {ai.error.message}
          </ThemedText>
          {ai.error.upgrade ? <TextLink label="Get Travel credits" onPress={() => router.push('/pricing?show=credits')} /> : null}
        </View>
      ) : null}
      <AiAnswer ai={ai} inPanel />
      {covers && r && !ai.busy && r.fits && !r.empty && ai.matches?.size !== 0 ? (
        <Pressable onPress={closeAskBubble} accessibilityRole="button" style={styles.seeBtn}>
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            See the {ai.noun} on the page
          </ThemedText>
        </Pressable>
      ) : null}
      <View style={[styles.field, styles.panelField, { borderColor: Accent, backgroundColor: theme.backgroundElement }, wide && micWide.box]}>
        <TextInput
          ref={input}
          multiline
          value={text}
          onChangeText={write}
          onContentSizeChange={box.onContentSizeChange}
          onKeyPress={(e) => {
            const k = e.nativeEvent as unknown as {
              key: string;
              shiftKey?: boolean;
              preventDefault?: () => void;
            };
            if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) {
              (e as unknown as { preventDefault: () => void }).preventDefault();
              send();
            }
          }}
          maxLength={AI_QUESTION_MAX}
          editable={!ai.busy}
          placeholder={listening ? 'Listening… say what you want' : r ? 'Narrow it down, or change it…' : placeholder}
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, styles.panelInput, { color: theme.text, height: box.height }, wide && micWide.input]}
          accessibilityLabel={`Ask AI to search ${info.label.replace(/^\S+\s/, '')}`}
        />
        {ai.busy ? null : mic}
        {ai.busy ? (
          <View style={styles.send}>
            <ActivityIndicator color="#ffffff" size="small" />
          </View>
        ) : (
          <Pressable onPress={() => send()} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Search with AI" style={[styles.send, { opacity: text.trim() ? 1 : 0.45 }]}>
            <LineIcon name="arrowUp" color="#ffffff" size={18} />
          </Pressable>
        )}
      </View>
      <ErrorText message={micError} />
      {!r && !ai.busy ? (
        <View style={styles.ideas}>
          {ideas.map((i) => (
            <Pressable
              key={i}
              onPress={() => send(i)}
              accessibilityRole="button"
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.idea, { borderColor: hovered ? Accent : theme.backgroundSelected }]}>
              <ThemedText type="small" numberOfLines={1}>
                {i}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {r ? 'Follow-ups refine this search. Narrowing by a filter is free.' : 'Free unless it finds something.'}
        {credits ? ` ${shortCredits(credits.total)} left.` : ''}
      </ThemedText>
    </View>
  );
}

/** The ✨ Ask AI button: a small pill, green while the panel is open on this page's tab. */
function AiToggle({ on, locked, onPress }: { on: boolean; locked: boolean; onPress: () => void }) {
  const theme = useTheme();
  // On a crowded phone filter line, just the ✨.
  const iconOnly = useBarTight() > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: on }}
      accessibilityLabel={locked ? 'AI search: sign up free to use it' : on ? 'Close AI search' : 'Search with AI'}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.toggle,
        iconOnly && { paddingHorizontal: 10 },
        on
          ? { backgroundColor: Accent, borderColor: Accent }
          : {
              backgroundColor: theme.background,
              borderColor: hovered ? Accent : theme.backgroundSelected,
            },
      ]}>
      {/* Icon only, the ✨ says what it is; a lone lock wouldn't (tapping still asks them to join). */}
      {locked && !iconOnly ? <LineIcon name="lock" color={theme.textSecondary} size={12} /> : <ThemedText style={{ fontSize: 13 }}>✨</ThemedText>}
      {iconOnly ? null : (
        <ThemedText type="smallBold" style={{ color: on ? '#ffffff' : theme.text, fontSize: 13 }}>
          Ask AI
        </ThemedText>
      )}
    </Pressable>
  );
}

/** Puts the switch inside a page's own pill-shaped search box, on the right. */
export function WithToggle({ toggle, children }: { toggle: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.withToggle}>
      {children}
      <View style={styles.inside} pointerEvents="box-none">
        {toggle}
      </View>
    </View>
  );
}

/**
 * Under the filter bar: the AI's one-line answer, the filters it set as chips you can remove, Undo, and Ask AI
 * for more. When the page couldn't answer the question, a short answer and "Open in Ask AI".
 */
export function AiAnswer({ ai, inPanel }: { ai: AiSearch; inPanel?: boolean }) {
  const theme = useTheme();
  const r = ai.result;
  // While it's still checking, say so here too: the panel may be closed (or cover the page on phones).
  if (ai.busy) return inPanel ? null : <BusyLine ai={ai} />;
  if (!r) return null;
  // The check found nothing that fits: Ask AI can still answer from its own knowledge.
  const none = !!r.empty || (!!ai.matches && ai.matches.size === 0);
  const chips: { key: string; label: string; remove?: () => void }[] = [];
  if (ai.matches && ai.matches.size)
    chips.push({
      key: 'matches',
      label: `✨ ${ai.matchLabel}`,
      remove: ai.clearMatches,
    });
  // On the page the filter bar already shows the filters: only the panel lists them as chips.
  for (const f of inPanel ? ai.fields : []) {
    if (!(f.key in r.filters)) continue;
    if (f.kind === 'text') {
      const v = f.get();
      if (v.trim())
        chips.push({
          key: f.key,
          label: `${f.label}: ${v}`,
          remove: () => f.set(''),
        });
    } else {
      for (const v of f.get()) {
        const label = f.options.find((o) => o.value === v)?.label ?? v;
        chips.push({
          key: `${f.key}:${v}`,
          label: `${f.label}: ${label}`,
          remove: () => f.set(f.get().filter((x) => x !== v)),
        });
      }
    }
  }
  if (inPanel && r.sort) {
    const s = ai.sorts.find((x) => x.value === ai.sort);
    if (s && ai.sort === r.sort) chips.push({ key: 'sort', label: `Sort: ${s.label}` });
  }
  return (
    <View style={[styles.answer, { backgroundColor: theme.backgroundElement, borderLeftColor: Accent }]} accessibilityLiveRegion="polite">
      <View style={styles.answerHead}>
        <ThemedText style={{ fontSize: 15 }}>✨</ThemedText>
        <ThemedText style={{ flex: 1, fontSize: 15, lineHeight: 22 }} numberOfLines={inPanel ? undefined : 2}>
          {r.answer}
        </ThemedText>
        <Pressable onPress={ai.dismiss} hitSlop={8} accessibilityRole="button" accessibilityLabel="Hide the AI answer">
          <LineIcon name="x" color={theme.textSecondary} size={16} />
        </Pressable>
      </View>
      {r.fits && chips.length ? (
        <View style={styles.chips}>
          {chips.map((c) => (
            <Pressable
              key={c.key}
              onPress={c.remove}
              disabled={!c.remove}
              accessibilityRole="button"
              accessibilityLabel={c.remove ? `Remove ${c.label}` : c.label}
              style={[
                styles.chip,
                {
                  borderColor: theme.backgroundSelected,
                  backgroundColor: theme.background,
                },
              ]}>
              <ThemedText type="small" numberOfLines={1}>
                {c.label}
              </ThemedText>
              {c.remove ? <LineIcon name="x" color={theme.textSecondary} size={12} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={styles.answerFoot}>
        {r.fits ? <TextLink label="Undo" onPress={ai.undo} /> : null}
        {inPanel ? <TextLink label={r.fits && !none ? 'Ask more in Ask AI' : 'Open in Ask AI'} strong={!r.fits || none} onPress={() => askInBubble(r.question)} /> : null}
        {!inPanel && r.fits ? <TextLink label="Refine in the AI panel" onPress={openPageAi} /> : null}
        {inPanel && (r.judged || r.used) ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 'auto' }}>
            {r.used ? `${r.used} Travel credits` : 'No credits used'}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** "✨ AI picks for …": the AI's top picks, pinned above the page's results. */
export function AiPicksHead({ ai, noun }: { ai: AiSearch; noun: string }) {
  if (!ai.picks.length || !ai.result) return null;
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        ✨ Top {noun} for “{ai.history.length ? ai.matchLabel || ai.result.question : ai.result.question}”
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Picked by AI. Everything else that fits is below.
      </ThemedText>
    </View>
  );
}

/** The AI's reason, over a pinned card that has no note line of its own. */
export function PickWhy({ why }: { why: string }) {
  return (
    <ThemedText type="small" numberOfLines={1} style={{ color: Accent, fontWeight: '600' }}>
      ✨ {why}
    </ThemedText>
  );
}

function TextLink({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button">
      <ThemedText type={strong ? 'smallBold' : 'small'} style={{ color: Accent }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1.5,
    borderRadius: 999,
    padding: 5,
    paddingLeft: Spacing.three,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  send: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    // The same height as the filter chips it sits between.
    height: 36,
  },
  withToggle: { position: 'relative', justifyContent: 'center' },
  inside: {
    position: 'absolute',
    right: 8,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  ideas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  idea: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  busyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  asked: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  panelField: { minWidth: 0, alignItems: 'flex-end', borderRadius: 22 },
  panelInput: { paddingVertical: 10, textAlignVertical: 'top' },
  seeBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Accent,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  errorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
  answer: {
    borderRadius: 14,
    borderLeftWidth: 3,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  answerHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  answerFoot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
});

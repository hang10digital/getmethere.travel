import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { askHref } from '@/lib/ai-ask';
import { AiPlanError, afterSpend, latestAiCredits, onCreditsChange, shortCredits, type AiCredits } from '@/lib/ai-trip';
import { AI_JUDGE_MAX, AI_QUESTION_MAX, askDiscoverAi, judgeDiscoverAi, type AiField, type AiJudge, type AiPick, type DiscoverPage } from '@/lib/discover-ai';
import { askToJoin } from '@/lib/join-prompt';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

type Snapshot = { values: Record<string, string[] | string>; sort: string };
type Shown = { question: string; fits: boolean; answer: string; filters: Record<string, string[] | string>; sort: string; before: Snapshot; used: number; judged: boolean; empty?: boolean };
type Verdict<T> = { ids: Set<string>; label: string; picks: AiPick[]; items: T[] };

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
  const [on, setOn] = useState(false);
  const [question, setQuestion] = useState('');
  const [phase, setPhase] = useState<'filters' | 'judging' | null>(null);
  const [checking, setChecking] = useState(0);
  const [error, setError] = useState<{ message: string; upgrade: boolean } | null>(null);
  const [result, setResult] = useState<Shown | null>(null);
  // What really fits ("Beach destinations"): the page shows only these, picks first. Removable like a filter chip.
  const [verdict, setVerdict] = useState<Verdict<T> | null>(null);

  const snapshot = (): Snapshot => ({ values: Object.fromEntries(fields.map((f) => [f.key, f.get()])), sort });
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
    try {
      const res = await askDiscoverAi({ page, question: m, fields, sorts });
      // A follow-up question undoes to what was there before the first one.
      const before = result?.before ?? snapshot();
      setVerdict(null);
      if (!res.fits || !judge) {
        if (res.fits) apply(res.filters, res.sort);
        setResult({ question: m, fits: res.fits, answer: res.answer, filters: res.filters, sort: res.sort, before, used: 0, judged: false });
        return;
      }
      // A fresh question starts from a clean page: what it didn't ask for is cleared.
      apply(res.filters, res.sort);
      const shown: Shown = { question: m, fits: true, answer: res.answer, filters: res.filters, sort: res.sort, before, used: 0, judged: false };
      setResult(shown);

      setChecking(0);
      setPhase('judging');
      const values = Object.fromEntries(fields.map((f) => [f.key, res.filters[f.key] ?? (f.kind === 'text' ? '' : [])]));
      const items = (await judge.load(values, res.sort || sort)).slice(0, AI_JUDGE_MAX);
      if (!items.length) {
        setResult({ ...shown, answer: `No ${judge.noun} match those filters yet, so nothing to check and no credits used.`, judged: true, empty: true });
        return;
      }
      setChecking(items.length);
      const v = await judgeDiscoverAi({ page, question: m, noun: judge.noun, applied: appliedText(fields, res.filters), candidates: items.map((i) => ({ id: judge.id(i), label: judge.label(i) })) });
      const byId = new Map(items.map((i) => [judge.id(i), i]));
      const pickIds = new Set(v.picks.map((p) => p.id));
      const ordered = [...v.picks.map((p) => byId.get(p.id)), ...v.matches.filter((id) => !pickIds.has(id)).map((id) => byId.get(id))].filter((i): i is T => i !== undefined);
      setVerdict({ ids: new Set(v.matches), label: v.matchLabel, picks: v.picks, items: ordered });
      setResult({ ...shown, answer: v.answer || shown.answer, used: v.credits?.used ?? 0, judged: true });
      credited(v.credits);
    } catch (e) {
      setError({ message: (e as Error).message, upgrade: e instanceof AiPlanError && e.upgrade });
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
    on,
    setOn,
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
    /** Clears the answer, picks and matches; the filters it set stay. */
    dismiss: () => {
      setResult(null);
      setVerdict(null);
    },
    undo: () => {
      if (result) restore(result.before);
      setResult(null);
      setVerdict(null);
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

/**
 * The search bar with its ✨ AI switch. Off, it shows the page's own search (`renderOff`, given the switch to
 * place inside it); on, a question box. Signed out, the switch shows a lock and asks them to join.
 */
export function AiSearchBar({
  ai,
  renderOff,
  placeholder,
  ideas,
  extra,
}: {
  ai: AiSearch;
  renderOff: (toggle: React.ReactNode) => React.ReactNode;
  placeholder: string;
  ideas: string[];
  /** A button kept beside the question box (Create alert on Flights). */
  extra?: React.ReactNode;
}) {
  const theme = useTheme();
  const signedIn = useStore(selectCurrentUser) != null;
  const locked = useStore(selectAuthReady) && !signedIn;
  const credits = useCredits();
  const turnOn = () => {
    if (locked) return askToJoin({ reason: 'ask', resume: () => ai.setOn(true) });
    ai.setOn(true);
  };

  const toggle = <AiToggle on={ai.on} locked={locked} onPress={() => (ai.on ? ai.setOn(false) : turnOn())} />;
  if (!ai.on) return <>{renderOff(toggle)}</>;

  const send = () => ai.ask(ai.question);
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.fieldRow}>
        <View style={[styles.field, { flex: 1, borderColor: Accent, backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={{ fontSize: 16 }}>✨</ThemedText>
          <TextInput
            autoFocus
            value={ai.question}
            onChangeText={ai.setQuestion}
            onSubmitEditing={send}
            returnKeyType="search"
            maxLength={AI_QUESTION_MAX}
            editable={!ai.busy}
            placeholder={placeholder}
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text }]}
            accessibilityLabel="Ask AI to search this page"
          />
          {ai.busy ? (
            <View style={styles.send}>
              <ActivityIndicator color="#ffffff" size="small" />
            </View>
          ) : (
            <Pressable onPress={send} disabled={!ai.question.trim()} accessibilityRole="button" accessibilityLabel="Search with AI" style={[styles.send, { opacity: ai.question.trim() ? 1 : 0.45 }]}>
              <LineIcon name="arrowUp" color="#ffffff" size={18} />
            </Pressable>
          )}
          {toggle}
        </View>
        {extra}
      </View>
      {!ai.result && !ai.busy ? (
        <View style={styles.ideas}>
          {ideas.map((i) => (
            <Pressable
              key={i}
              onPress={() => ai.ask(i)}
              accessibilityRole="button"
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.idea, { borderColor: hovered ? Accent : theme.backgroundSelected }]}>
              <ThemedText type="small" numberOfLines={1}>
                {i}
              </ThemedText>
            </Pressable>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={styles.cost}>
            Free unless it finds something{credits ? ` · ${shortCredits(credits.total)} left` : ''}
          </ThemedText>
        </View>
      ) : null}
      {ai.busy ? (
        <ThemedText type="small" themeColor="textSecondary">
          {ai.phase === 'judging' ? `Checking which ${ai.checking ? `of ${ai.checking} ` : ''}${ai.noun} really fit…` : `Setting the filters for “${ai.question}”…`}
        </ThemedText>
      ) : null}
      {ai.error ? (
        <View style={styles.errorRow}>
          <ThemedText type="small" style={{ color: '#D93F3F', flexShrink: 1 }}>
            {ai.error.message}
          </ThemedText>
          {ai.error.upgrade ? <TextLink label="Get Travel credits" onPress={() => router.push('/pricing?show=credits')} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** The ✨ AI switch: a small pill, green when on. */
function AiToggle({ on, locked, onPress }: { on: boolean; locked: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={locked ? 'AI search: sign up free to use it' : on ? 'Turn off AI search' : 'Search with AI'}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.toggle,
        on ? { backgroundColor: Accent, borderColor: Accent } : { backgroundColor: theme.background, borderColor: hovered ? Accent : theme.backgroundSelected },
      ]}>
      {locked ? <LineIcon name="lock" color={theme.textSecondary} size={12} /> : <ThemedText style={{ fontSize: 13 }}>✨</ThemedText>}
      <ThemedText type="smallBold" style={{ color: on ? '#ffffff' : theme.text, fontSize: 13 }}>
        {on ? 'AI on' : 'Ask AI'}
      </ThemedText>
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
export function AiAnswer({ ai }: { ai: AiSearch }) {
  const theme = useTheme();
  const r = ai.result;
  // While it's still checking, the line under the search box says so; the answer comes once it's done.
  if (!r || ai.busy) return null;
  // The check found nothing that fits: Ask AI can still answer from its own knowledge.
  const none = !!r.empty || (!!ai.matches && ai.matches.size === 0);
  const chips: { key: string; label: string; remove?: () => void }[] = [];
  if (ai.matches && ai.matches.size) chips.push({ key: 'matches', label: `✨ ${ai.matchLabel}`, remove: ai.clearMatches });
  for (const f of ai.fields) {
    if (!(f.key in r.filters)) continue;
    if (f.kind === 'text') {
      const v = f.get();
      if (v.trim()) chips.push({ key: f.key, label: `${f.label}: ${v}`, remove: () => f.set('') });
    } else {
      for (const v of f.get()) {
        const label = f.options.find((o) => o.value === v)?.label ?? v;
        chips.push({ key: `${f.key}:${v}`, label: `${f.label}: ${label}`, remove: () => f.set(f.get().filter((x) => x !== v)) });
      }
    }
  }
  if (r.sort) {
    const s = ai.sorts.find((x) => x.value === ai.sort);
    if (s && ai.sort === r.sort) chips.push({ key: 'sort', label: `Sort: ${s.label}` });
  }
  return (
    <View style={[styles.answer, { backgroundColor: theme.backgroundElement, borderLeftColor: Accent }]} accessibilityLiveRegion="polite">
      <View style={styles.answerHead}>
        <ThemedText style={{ fontSize: 15 }}>✨</ThemedText>
        <ThemedText style={{ flex: 1, fontSize: 15, lineHeight: 22 }}>{r.answer}</ThemedText>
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
              style={[styles.chip, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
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
        <TextLink label={r.fits && !none ? 'Ask more in Ask AI →' : 'Open in Ask AI →'} strong={!r.fits || none} onPress={() => router.push(askHref(r.question) as Href)} />
        {r.judged || r.used ? (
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
        ✨ Top {noun} for “{ai.result.question}”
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
  fieldRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  field: { minWidth: 260, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1.5, borderRadius: 999, padding: 5, paddingLeft: Spacing.three },
  input: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 8, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  send: { width: 36, height: 36, borderRadius: 18, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, height: 32 },
  withToggle: { position: 'relative', justifyContent: 'center' },
  inside: { position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  idea: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  cost: { fontSize: 12, marginLeft: 'auto' },
  errorRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  answer: { borderRadius: 14, borderLeftWidth: 3, padding: Spacing.three, gap: Spacing.two },
  answerHead: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, maxWidth: '100%' },
  answerFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
});

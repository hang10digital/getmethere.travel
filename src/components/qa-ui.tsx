/**
 * Traveller Q&A pieces: the "Ask travellers" section on city, neighbourhood and place pages, question rows,
 * the ask sheet, answers with votes, who-wrote-it credibility marks and the report sheet. See src/lib/qa.ts.
 */
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Danger, Radius, Spacing } from '@/constants/theme';
import { useBadgeReport } from '@/hooks/use-badge-report';
import { useTheme } from '@/hooks/use-theme';
import { askToJoin } from '@/lib/join-prompt';
import { ago } from '@/lib/notifications';
import {
  aboutHref,
  answerQuestion,
  askQuestion,
  QaError,
  qaReasonText,
  questionHref,
  questionsHref,
  removePost,
  reportPost,
  useCanPost,
  useQuestions,
  voteAnswer,
  type QaAbout,
  type QaAnswer,
  type QaFull,
  type QaQuestion,
  type QaReportReason,
} from '@/lib/qa';
import { QA_LIMITS, qaProblem } from '@/lib/qa-rules';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { RankEmblem, rankColors } from './badge-ui';
import { CitySection } from './city-ui';
import { ItemSheet } from './itinerary-views';
import { LineIcon } from './line-icon';
import { LookLink } from './look-group';
import { ThemedText } from './themed-text';
import { Button, CharCount, Chip, ErrorText } from './ui';

export const QA_TAGLINE = 'Answered by people who’ve been. Verified members only, which keeps it bot-free.';

// ── The section on city, neighbourhood and place pages ───────────────────────────────────────────────

/**
 * "Ask travellers": the newest few questions here (on a city page, all of the city's, neighbourhoods and
 * places included), an Ask button, and View all to Explore → Questions for the city.
 */
export function AskTravellers({ about, limit = 3 }: { about: QaAbout; limit?: number }) {
  const [version, setVersion] = useState(0);
  const [asking, setAsking] = useState(false);
  const user = useStore(selectCurrentUser);
  const query = about.kind === 'city' ? { city: about.cityKey, limit } : { about: { kind: about.kind, key: about.key }, limit };
  const { list, total, loading, error } = useQuestions(query, version);
  const open = () => (user ? setAsking(true) : askToJoin({ reason: 'qanda', resume: () => setAsking(true) }));
  return (
    <CitySection
      title={`Ask travellers about ${about.name}`}
      note={QA_TAGLINE}
      more={total > list.length || about.kind === 'city' ? { href: questionsHref(about.cityKey) as Href, label: total > list.length ? `View all ${total}` : 'All questions' } : undefined}>
      <View style={{ gap: Spacing.three, width: '100%' }}>
        {loading && !list.length ? <ActivityIndicator color={Accent} style={{ alignSelf: 'flex-start' }} /> : null}
        {error ? <ThemedText type="small" themeColor="textSecondary">{error}</ThemedText> : null}
        {list.length ? (
          <QuestionList list={list} showAbout={about.kind === 'city'} />
        ) : !loading && !error ? (
          <ThemedText type="small" themeColor="textSecondary">
            No questions yet. Be the first to ask about {about.name}.
          </ThemedText>
        ) : null}
        <View style={{ alignItems: 'flex-start' }}>
          <Button label="Ask a question" icon="+" variant="secondary" onPress={open} />
        </View>
      </View>
      {asking ? (
        <AskSheet
          about={about}
          onClose={() => setAsking(false)}
          onAsked={(id) => {
            setAsking(false);
            setVersion((v) => v + 1);
            router.push(questionHref(id) as Href);
          }}
        />
      ) : null}
    </CitySection>
  );
}

/**
 * Questions as rows with a hairline between them. `shade`: every other row gets a light band instead, so
 * long lists are easy to scan (Mark, 2026-12-17). `tag`: a small label on a row ("You've been").
 */
export function QuestionList({ list, showAbout, showCity, shade, tag }: { list: QaQuestion[]; showAbout?: boolean; showCity?: boolean; shade?: boolean; tag?: (q: QaQuestion) => string | null }) {
  const theme = useTheme();
  return (
    <View style={{ width: '100%' }}>
      {list.map((q, i) => (
        <View
          key={q.id}
          style={
            shade
              ? [styles.band, i % 2 === 1 && { backgroundColor: theme.backgroundElement }]
              : i
                ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }
                : undefined
          }>
          <QuestionRow q={q} showAbout={showAbout} showCity={showCity} tag={tag?.(q) ?? null} />
        </View>
      ))}
    </View>
  );
}

/** One question: the question, what it's about, how many answers, and the best answer's first lines. */
export function QuestionRow({ q, showAbout, showCity, tag }: { q: QaQuestion; showAbout?: boolean; showCity?: boolean; tag?: string | null }) {
  const theme = useTheme();
  const top = q.topAnswer;
  const topAuthor = useStore(selectUser(top?.userId ?? ''), top?.userId ?? '');
  const where = [showAbout || showCity ? (q.aboutKind === 'city' ? (showCity ? q.cityName : null) : q.aboutName) : null, showCity && q.aboutKind !== 'city' ? q.cityName : null]
    .filter(Boolean)
    .join(', ');
  return (
    <LookLink href={questionHref(q.id) as Href} look={{ kind: 'question', id: q.id, body: q.body, where: [where || q.cityName, q.answers ? `${q.answers} ${q.answers === 1 ? 'answer' : 'answers'}` : 'No answers yet', ago(q.createdAt)].filter(Boolean).join(' · ') }}>
      <Pressable accessibilityRole="link" style={styles.qRow}>
        <View style={[styles.qIcon, { backgroundColor: `${Accent}14` }]}>
          <ThemedText style={{ color: Accent, fontWeight: '800', fontSize: 15, lineHeight: 18 }}>Q</ThemedText>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <ThemedText type="smallBold" style={{ fontSize: 15, lineHeight: 21 }}>
            {q.body}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }} numberOfLines={1}>
            {tag ? <ThemedText type="small" style={{ fontSize: 13, color: Accent, fontWeight: '600' }}>{tag} · </ThemedText> : null}
            {[where, q.answers ? `${q.answers} ${q.answers === 1 ? 'answer' : 'answers'}` : 'No answers yet', ago(q.createdAt)].filter(Boolean).join(' · ')}
          </ThemedText>
          {top ? (
            <View style={[styles.topAnswer, { borderLeftColor: theme.backgroundSelected }]}>
              <ThemedText type="small" numberOfLines={2} style={{ lineHeight: 20 }}>
                <ThemedText type="smallBold">{topAuthor?.name?.split(' ')[0] ?? 'A traveller'}: </ThemedText>
                {top.body}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </Pressable>
    </LookLink>
  );
}

// ── Asking ───────────────────────────────────────────────────────────────────────────────────────────

/** The ask form in a sheet. Checks who may ask first, so people on Free see why before typing. */
export function AskSheet({ about, onClose, onAsked, start = '' }: { about: QaAbout; onClose: () => void; onAsked: (id: string) => void; start?: string }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const { can } = useCanPost('ask', { city: about.cityKey }, !!user);
  const [text, setText] = useState(start.slice(0, QA_LIMITS.question));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = can?.reason ?? null;

  const send = async () => {
    const problem = qaProblem('ask', text);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      const { id } = await askQuestion(about, text.trim());
      onAsked(id);
    } catch (e) {
      setError(e instanceof QaError || e instanceof Error ? e.message : 'Couldn’t post that. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 560, backgroundColor: theme.background }}>
      <View style={{ gap: Spacing.three }}>
        <View style={{ gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            Ask travellers about {about.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {about.kind === 'city' ? 'People who’ve been answer.' : `In ${about.cityName}. People who’ve been answer.`} You’ll get a 🔔 when someone does.
          </ThemedText>
        </View>
        {!can ? (
          <ActivityIndicator color={Accent} style={{ alignSelf: 'flex-start' }} />
        ) : blocked === 'paid' ? (
          <MembersOnly what="ask" />
        ) : blocked ? (
          <ThemedText type="small">{qaReasonText(blocked, about.cityName)}</ThemedText>
        ) : (
          <>
            <TextInput
              value={text}
              onChangeText={setText}
              maxLength={QA_LIMITS.question}
              multiline
              autoFocus
              placeholder={about.kind === 'place' ? `e.g. Is it worth booking ${about.name} ahead?` : `e.g. Is ${about.name} walkable at night?`}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
            />
            <View style={styles.formFoot}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, flexShrink: 1 }}>
                No links or contact details. Posts are checked before they go up.
              </ThemedText>
              <CharCount value={text} max={QA_LIMITS.question} />
            </View>
            <ErrorText message={error} />
            <View style={styles.actions}>
              <Button label={busy ? 'Checking…' : 'Post question'} onPress={send} disabled={busy || text.trim().length < QA_LIMITS.min} />
              <Button label="Cancel" variant="tertiary" onPress={onClose} />
            </View>
          </>
        )}
      </View>
    </ItemSheet>
  );
}

/** Why only members can post, with the way to plans. */
export function MembersOnly({ what, cityName }: { what: 'ask' | 'answer'; cityName?: string }) {
  return (
    <View style={[styles.members, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}40` }]}>
      <ThemedText type="smallBold">Verified members only, which keeps it bot-free</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {what === 'ask'
          ? 'Asking is on the Traveller plan and up. Anyone can read the answers.'
          : `Answering is on the Traveller plan and up, or free for people who live in ${cityName ?? 'this city'} or have a past trip there in their account.`}
      </ThemedText>
      <View style={{ alignItems: 'flex-start', marginTop: Spacing.one }}>
        <Button label="See plans" size="sm" onPress={() => router.push('/pricing')} />
      </View>
    </View>
  );
}

// ── Who wrote it ─────────────────────────────────────────────────────────────────────────────────────

/**
 * Avatar, name and quiet marks that say how much to trust an answer: their rank (only if they show it,
 * Settings → Profile), "Member" for paid plans, whether they live there, and how many trips they've taken to this city.
 */
export function AuthorLine({ userId, cityName, trips, createdAt, rank }: { userId: string; cityName: string; trips?: number; createdAt: string; rank?: boolean }) {
  const author = useStore(selectUser(userId), userId);
  const name = author?.name ?? 'A traveller';
  const member = !!author?.plan && author.plan !== 'free';
  // Lives here (free members can answer about their home city too).
  const local = !!author?.homeCity && author.homeCity.split(',')[0].trim().toLowerCase() === cityName.trim().toLowerCase();
  return (
    <View style={styles.author}>
      <Link href={`/people/${userId}` as Href} asChild>
        <Pressable accessibilityLabel={`${name}’s profile`}>
          <Avatar user={{ id: userId, name, avatarUrl: author?.avatarUrl }} size={32} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={styles.marks}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </ThemedText>
          {rank && author?.showRank ? <RankMark userId={userId} /> : null}
          {member ? (
            <View style={[styles.mark, { borderColor: `${Accent}55`, backgroundColor: `${Accent}12` }]}>
              <LineIcon name="check" color={Accent} size={11} />
              <ThemedText style={[styles.markText, { color: Accent }]}>Member</ThemedText>
            </View>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
          {[local ? `Lives in ${cityName}` : null, trips ? `Been to ${cityName}${trips > 1 ? ` · ${trips} trips` : ''}` : null, ago(createdAt)].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </View>
  );
}

/** Their rank shield and name ("Nomad 37"), worked out from their public trips like on their profile. */
function RankMark({ userId }: { userId: string }) {
  const { report } = useBadgeReport(userId);
  if (!report) return null;
  const r = report.rank;
  const [a, b] = rankColors(r.tier);
  return (
    <View style={[styles.mark, { borderColor: `${a}66`, backgroundColor: `${a}14`, paddingLeft: 2 }]} accessibilityLabel={`${r.name}, level ${r.level}`}>
      <RankEmblem level={r.level} tier={r.tier} size={14} />
      <ThemedText style={[styles.markText, { color: b }]}>{r.name}</ThemedText>
    </View>
  );
}

// ── Answers ──────────────────────────────────────────────────────────────────────────────────────────

/** One answer: who, their marks, the words, ▲ score ▼, and Report or Remove. Voted down to -3 folds away. */
export function AnswerRow({ answer, cityName, onChanged }: { answer: QaAnswer; cityName: string; onChanged: () => void }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const mine = user?.id === answer.userId;
  const [vote, setVote] = useState<1 | -1 | null>(answer.myVote ?? null);
  const [score, setScore] = useState(answer.score);
  const [open, setOpen] = useState(answer.score > -3);
  const [reporting, setReporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cast = async (v: 1 | -1) => {
    if (!user) return askToJoin({ reason: 'vote' });
    const next = vote === v ? null : v;
    const before = { vote, score };
    setVote(next);
    setScore(score - (vote ?? 0) + (next ?? 0));
    try {
      const s = await voteAnswer(answer.id, next);
      if (s !== null) setScore(s);
      setError(null);
    } catch (e) {
      setVote(before.vote);
      setScore(before.score);
      setError(e instanceof Error ? e.message : 'That vote didn’t save.');
    }
  };

  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} hitSlop={6} style={{ paddingVertical: Spacing.two }}>
        <ThemedText type="small" themeColor="textSecondary">
          An answer people voted down. Show it
        </ThemedText>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: Spacing.two, paddingVertical: Spacing.three }}>
      <AuthorLine userId={answer.userId} cityName={cityName} trips={answer.trips} createdAt={answer.createdAt} rank />
      {answer.held || answer.status === 'hidden' ? (
        <ThemedText type="small" style={[styles.heldNote, { backgroundColor: theme.backgroundElement }]}>
          {answer.status === 'hidden' ? 'Hidden after reports. Only you can see it.' : 'Only you can see this for now. It shows to everyone once your account is a week old and has a trip.'}
        </ThemedText>
      ) : null}
      <ThemedText style={{ lineHeight: 23 }}>{answer.body}</ThemedText>
      <View style={styles.answerFoot}>
        <View style={[styles.votePill, { backgroundColor: theme.backgroundElement }]}>
          <Pressable onPress={() => void cast(1)} disabled={mine} accessibilityLabel="Helpful" hitSlop={6} style={styles.voteBtn}>
            <LineIcon name="up" color={vote === 1 ? Accent : theme.textSecondary} fill={vote === 1 ? Accent : undefined} size={15} />
          </Pressable>
          <ThemedText type="smallBold" style={{ minWidth: 18, textAlign: 'center', color: vote === 1 ? Accent : vote === -1 ? Danger : theme.text }}>
            {score}
          </ThemedText>
          <Pressable onPress={() => void cast(-1)} disabled={mine} accessibilityLabel="Not helpful" hitSlop={6} style={styles.voteBtn}>
            <LineIcon name="down" color={vote === -1 ? Danger : theme.textSecondary} fill={vote === -1 ? Danger : undefined} size={15} />
          </Pressable>
        </View>
        {mine ? (
          <QuietLink label="Remove" onPress={() => void removePost('answer', answer.id).then(onChanged, (e: Error) => setError(e.message))} />
        ) : user ? (
          <QuietLink label="Report" onPress={() => setReporting(true)} />
        ) : null}
      </View>
      <ErrorText message={error} />
      {reporting ? <ReportSheet kind="answer" id={answer.id} onClose={() => setReporting(false)} onHidden={onChanged} /> : null}
    </View>
  );
}

export function QuietLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, textDecorationLine: 'underline' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

// ── Reporting ────────────────────────────────────────────────────────────────────────────────────────

const REASONS: { value: QaReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam or an ad' },
  { value: 'harassment', label: 'Rude or hateful' },
  { value: 'scam', label: 'A scam' },
  { value: 'inappropriate', label: 'Not appropriate' },
  { value: 'other', label: 'Something else' },
];

export function ReportSheet({ kind, id, onClose, onHidden }: { kind: 'question' | 'answer'; id: string; onClose: () => void; onHidden?: () => void }) {
  const theme = useTheme();
  const [reason, setReason] = useState<QaReportReason | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    if (!reason) return;
    setBusy(true);
    setError(null);
    try {
      const r = await reportPost(kind, id, reason);
      setDone(true);
      if (r === 'hidden') onHidden?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t send.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 460, backgroundColor: theme.background }}>
      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          {done ? 'Thanks for telling us' : `Report this ${kind}`}
        </ThemedText>
        {done ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              When a few travellers report the same post, it’s hidden straight away.
            </ThemedText>
            <View style={{ alignItems: 'flex-start' }}>
              <Button label="Done" onPress={onClose} />
            </View>
          </>
        ) : (
          <>
            <View style={styles.chips}>
              {REASONS.map((r) => (
                <Chip key={r.value} label={r.label} selected={reason === r.value} onPress={() => setReason(r.value)} />
              ))}
            </View>
            <ErrorText message={error} />
            <View style={styles.actions}>
              <Button label={busy ? 'Sending…' : 'Report'} onPress={send} disabled={busy || !reason} />
              <Button label="Cancel" variant="tertiary" onPress={onClose} />
            </View>
          </>
        )}
      </View>
    </ItemSheet>
  );
}

/** Link to what a question is about, for its page. */
export const aboutLink = (q: QaQuestion) => aboutHref(q) as Href;

/** Your answer: the box when you may answer, the members note when you can't, or a sign-in prompt. `compact` = quick look. */
export function AnswerBox({ q, onAnswered, compact }: { q: Pick<QaFull, 'id' | 'cityName'>; onAnswered: () => void; compact?: boolean }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const { can, refresh } = useCanPost('answer', { question: q.id }, !!user);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <View style={[styles.answerBox, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Been to {q.cityName}? Help this traveller out.</ThemedText>
        <View style={{ alignItems: 'flex-start' }}>
          <Button label="Answer" variant="secondary" onPress={() => askToJoin({ reason: 'qanda' })} />
        </View>
      </View>
    );
  }
  if (!can || can.reason === 'answered') return null;
  if (can.reason === 'paid_or_been') return <MembersOnly what="answer" cityName={q.cityName} />;
  if (can.reason) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {qaReasonText(can.reason, q.cityName)}
      </ThemedText>
    );
  }

  const send = async () => {
    const problem = qaProblem('answer', text);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await answerQuestion(q.id, text.trim());
      setText('');
      refresh();
      onAnswered();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t post that.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="subtitle" style={styles.answerH2}>
        Your answer
      </ThemedText>
      <TextInput
        value={text}
        onChangeText={setText}
        maxLength={QA_LIMITS.answer}
        multiline
        placeholder={can.trips ? `What did you find on your trip to ${q.cityName}?` : 'Share what you know'}
        placeholderTextColor={theme.textSecondary}
        style={[styles.answerInput, compact && { minHeight: 90 }, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={styles.answerBoxFoot}>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, flexShrink: 1 }}>
          No links or contact details. Answers are checked before they go up.
        </ThemedText>
        <CharCount value={text} max={QA_LIMITS.answer} />
      </View>
      <ErrorText message={error} />
      <View style={{ alignItems: 'flex-start' }}>
        <Button label={busy ? 'Checking…' : 'Post answer'} onPress={send} disabled={busy || text.trim().length < QA_LIMITS.min} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  answerH2: { fontSize: 20, lineHeight: 26 },
  answerBox: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  answerInput: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 120, fontSize: 16, textAlignVertical: 'top' },
  answerBoxFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, marginTop: -Spacing.one },
  band: { paddingHorizontal: Spacing.three, borderRadius: 12 },
  qRow: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.three, alignItems: 'flex-start' },
  qIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  topAnswer: { borderLeftWidth: 2, paddingLeft: Spacing.two, marginTop: 2 },
  input: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 96, fontSize: 16, textAlignVertical: 'top' },
  formFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, marginTop: -Spacing.one },
  actions: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  members: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4 },
  author: { flexDirection: 'row', gap: Spacing.two + 2, alignItems: 'center' },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 6, paddingVertical: 1 },
  markText: { fontSize: 11, lineHeight: 15, fontWeight: '700' },
  heldNote: { borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: 4, fontSize: 13 },
  answerFoot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  votePill: { flexDirection: 'row', alignItems: 'center', borderRadius: Radius.pill, paddingHorizontal: 2, paddingVertical: 1 },
  voteBtn: { width: 30, height: 28, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});

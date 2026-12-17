import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { AnswerRow, AuthorLine, MembersOnly, QA_TAGLINE, QuestionList, QuietLink, ReportSheet } from '@/components/qa-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, CharCount, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { askToJoin } from '@/lib/join-prompt';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { aboutHref, answerQuestion, loadQuestion, qaReasonText, questionsHref, removePost, useCanPost, useQuestions, type QaFull } from '@/lib/qa';
import { QA_LIMITS, qaProblem } from '@/lib/qa-rules';
import { selectCurrentUser, useStore } from '@/lib/store';

/**
 * One traveller question (/questions/<id>): the question, answers best first with who wrote them (rank if
 * they show it, Member, been to the city), the answer box for those allowed, and more questions about the
 * same city. Anyone can read it, signed in or not; api/question-page.ts gives search engines its text.
 */
export default function QuestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const [version, setVersion] = useState(0);
  const [q, setQ] = useState<QaFull | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  useLoad(
    () =>
      loadQuestion(String(id ?? '')).then(setQ, (e: Error) => {
        setError(e.message);
        setQ(null);
      }),
    `qa:${id}:${version}:${user?.id ?? ''}`,
  );
  usePageTitle(q ? q.body.slice(0, 60) : 'Question');
  usePageMeta(
    q
      ? {
          title: `${q.body.slice(0, 90)} · ${q.aboutName}`,
          description: q.answerList[0]?.body.slice(0, 160) ?? `A traveller’s question about ${q.aboutName}${q.aboutName !== q.cityName ? `, ${q.cityName}` : ''}. Answer it if you’ve been.`,
        }
      : null,
  );
  const more = useQuestions(q ? { city: q.cityKey, limit: 6 } : null, version);
  const reload = () => setVersion((v) => v + 1);

  if (q === undefined) {
    return (
      <Screen>
        <ActivityIndicator color={Accent} style={{ marginTop: Spacing.five }} />
      </Screen>
    );
  }
  if (!q) {
    return (
      <Screen>
        <View style={{ gap: Spacing.three, paddingTop: Spacing.four }}>
          <ThemedText type="subtitle">{error ?? 'This question isn’t here any more.'}</ThemedText>
          <Link href="/world/questions">
            <ThemedText style={{ color: Accent }}>See other questions →</ThemedText>
          </Link>
        </View>
      </Screen>
    );
  }

  const mine = user?.id === q.userId;
  const others = more.list.filter((x) => x.id !== q.id).slice(0, 5);
  return (
    <Screen>
      <View style={{ gap: Spacing.four, paddingBottom: Spacing.five, maxWidth: 760, width: '100%' }}>
        <BackLink parent={{ label: `${q.cityName} questions`, href: questionsHref(q.cityKey) as Href }} />
        <View style={{ gap: Spacing.three }}>
          <Link href={aboutHref(q) as Href}>
            <ThemedText type="small" style={styles.kicker}>
              {q.aboutKind === 'city' ? q.cityName : `${q.aboutName}, ${q.cityName}`} ›
            </ThemedText>
          </Link>
          <ThemedText type="title" style={styles.title}>
            {q.body}
          </ThemedText>
          <AuthorLine userId={q.userId} cityName={q.cityName} trips={q.askerTrips} createdAt={q.createdAt} rank />
          {q.status === 'hidden' || q.held ? (
            <ThemedText type="small" style={[styles.note, { backgroundColor: theme.backgroundElement }]}>
              {q.status === 'hidden' ? 'Hidden after reports. Only you can see it.' : 'Only you can see this for now. It shows to everyone once your account is a week old and has a trip.'}
            </ThemedText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: Spacing.three }}>
            {mine ? (
              <QuietLink label="Remove question" onPress={() => void removePost('question', q.id).then(() => router.replace(questionsHref(q.cityKey) as Href))} />
            ) : user ? (
              <QuietLink label="Report" onPress={() => setReporting(true)} />
            ) : null}
          </View>
        </View>

        <View style={{ gap: Spacing.one }}>
          <ThemedText type="subtitle" style={styles.h2}>
            {q.answerList.length ? `${q.answerList.length} ${q.answerList.length === 1 ? 'answer' : 'answers'}` : 'No answers yet'}
          </ThemedText>
          <View>
            {q.answerList.map((a, i) => (
              <View key={a.id} style={i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected } : undefined}>
                <AnswerRow answer={a} cityName={q.cityName} onChanged={reload} />
              </View>
            ))}
          </View>
        </View>

        <AnswerBox q={q} onAnswered={reload} />

        {others.length ? (
          <View style={{ gap: Spacing.one }}>
            <View style={styles.headRow}>
              <ThemedText type="subtitle" style={styles.h2}>
                More about {q.cityName}
              </ThemedText>
              <Link href={questionsHref(q.cityKey) as Href}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  View all →
                </ThemedText>
              </Link>
            </View>
            <QuestionList list={others} showAbout />
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {QA_TAGLINE}
        </ThemedText>
      </View>
      {reporting ? <ReportSheet kind="question" id={q.id} onClose={() => setReporting(false)} onHidden={() => router.replace(questionsHref(q.cityKey) as Href)} /> : null}
    </Screen>
  );
}

/** Your answer: the box when you may answer, the members note when you can't, or a sign-in prompt. */
function AnswerBox({ q, onAnswered }: { q: QaFull; onAnswered: () => void }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const { can, refresh } = useCanPost('answer', { question: q.id }, !!user);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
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
      <ThemedText type="subtitle" style={styles.h2}>
        Your answer
      </ThemedText>
      <TextInput
        value={text}
        onChangeText={setText}
        maxLength={QA_LIMITS.answer}
        multiline
        placeholder={can.trips ? `What did you find on your trip to ${q.cityName}?` : 'Share what you know'}
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={styles.foot}>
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
  kicker: { color: Accent, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 36 },
  h2: { fontSize: 20, lineHeight: 26 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  note: { borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: 4 },
  box: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 120, fontSize: 16, textAlignVertical: 'top' },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, marginTop: -Spacing.one },
});

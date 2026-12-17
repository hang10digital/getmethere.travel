import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { airportByCode, loungeById, loungeDetails, loungeRules } from '@/lib/lounges';
import { loadQuestion, type QaFull } from '@/lib/qa';

import { LoungePhoto, useLoungeCardPhoto } from './lounge-card';
import { AnswerRow, AuthorLine } from './qa-ui';
import { ThemedText } from './themed-text';

/**
 * Quick looks for cards that aren't Ask AI cards (look-group.tsx): a traveller question with its answers, and
 * an airport lounge. Both read-only peeks; View details opens the page to answer, vote or see everything.
 */

/** A question, who asked it, and its answers, best first. */
export function QuestionLook({ card }: { card: { id: string; body: string; where: string } }) {
  const theme = useTheme();
  const [q, setQ] = useState<QaFull | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useLoad(async () => setQ(await loadQuestion(card.id).catch(() => null)), `look-question:${card.id}:${version}`);
  return (
    <>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle" style={{ fontSize: 21, lineHeight: 28 }}>
          {card.body}
        </ThemedText>
        {card.where ? (
          <ThemedText type="small" themeColor="textSecondary">
            {card.where}
          </ThemedText>
        ) : null}
        {q ? <AuthorLine userId={q.userId} cityName={q.cityName} trips={q.askerTrips} createdAt={q.createdAt} /> : null}
      </View>
      {q === undefined ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading answers…
        </ThemedText>
      ) : !q || !q.answerList.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No answers yet. View details to answer it.
        </ThemedText>
      ) : (
        <View>
          <ThemedText type="smallBold" style={{ marginBottom: Spacing.one }}>
            {q.answerList.length} {q.answerList.length === 1 ? 'answer' : 'answers'}
          </ThemedText>
          {q.answerList.map((a, i) => (
            <View key={a.id} style={i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected } : undefined}>
              <AnswerRow answer={a} cityName={q.cityName} onChanged={() => setVersion((v) => v + 1)} />
            </View>
          ))}
        </View>
      )}
    </>
  );
}

/** A lounge: photo, what and where it is, hours, who gets in and what's there. */
export function LoungeLook({ id }: { id: string; photo?: string }) {
  const lounge = loungeById(id);
  if (!lounge) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        This lounge isn’t in our list any more.
      </ThemedText>
    );
  }
  return <LoungeBody lounge={lounge} />;
}

function LoungeBody({ lounge }: { lounge: NonNullable<ReturnType<typeof loungeById>> }) {
  const theme = useTheme();
  const photo = useLoungeCardPhoto(lounge);
  const d = loungeDetails(lounge);
  const airport = airportByCode(lounge.airport);
  const rules = loungeRules(lounge);
  return (
    <>
      <LoungePhoto lounge={lounge} url={photo.url} height={200} />
      {photo.stock ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, marginTop: -Spacing.two }}>
          Stock photo · {photo.stock.credit}
        </ThemedText>
      ) : null}
      <View style={{ gap: 2 }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          {lounge.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[d.kindLabel, `${airport?.city ?? lounge.airport} (${lounge.airport})`, lounge.terminal].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      <ThemedText type="small" style={{ lineHeight: 20 }}>
        {lounge.highlight ? `${d.about} ${lounge.highlight}` : d.about}
      </ThemedText>
      <View style={[styles.facts, { borderTopColor: theme.backgroundSelected }]}>
        {lounge.where ? <Fact label="Where" value={lounge.where} /> : null}
        <Fact label="Hours" value={d.hours} />
        {rules.length ? <Fact label="Who gets in" value={rules.join('\n')} /> : null}
        <Fact label="Guests" value={d.guests} />
      </View>
      {d.amenities.length ? (
        <View style={styles.chips}>
          {d.amenities.map((a) => (
            <View key={a} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" style={{ fontSize: 13 }}>
                {a}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      {d.tip ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ lineHeight: 20 }}>
          💡 {d.tip}
        </ThemedText>
      ) : null}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={{ flex: 1, lineHeight: 20 }}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: Spacing.two, paddingTop: Spacing.two, borderTopWidth: 1 },
  fact: { flexDirection: 'row', gap: Spacing.three },
  factLabel: { width: 96 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
});

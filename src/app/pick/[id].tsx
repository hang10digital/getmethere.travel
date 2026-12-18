import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Image } from '@/components/image';
import { LineIcon } from '@/components/line-icon';
import { heading, ThemedText } from '@/components/themed-text';
import { TravelLoading } from '@/components/travel-loading';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { askToJoin } from '@/lib/join-prompt';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { loadSharePoll, voteSharePoll, type SharePoll } from '@/lib/share-polls';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * "Help us pick" (/pick/<id>): a poll from someone's trip, opened from a story or a message. It shows only
 * the question and the options, never the rest of the trip. Anyone can look; voting asks for a free account
 * (the sign-up sheet, and the vote goes in once they're back). After voting you see how everyone voted.
 */
export default function PickScreen() {
  const { id, voted } = useLocalSearchParams<{ id: string; voted?: string }>();
  const theme = useTheme();
  const wide = useWindowDimensions().width >= 700;
  const me = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [poll, setPoll] = useState<SharePoll | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const asker = poll?.askedBy ? `${poll.askedBy} asks` : 'Help us pick';
  usePageTitle(poll ? poll.question : 'Help us pick');
  usePageMeta(poll ? { title: `${asker}: ${poll.question}`, description: `${poll.options.map((o) => o.title).join(' or ')}? Vote on getmethere.travel.` } : null);

  useEffect(() => {
    if (!authReady || !id) return;
    let live = true;
    loadSharePoll(id, me?.id)
      .then((p) => live && setPoll(p))
      .catch((e: Error) => {
        if (!live) return;
        setError(e.message);
        setPoll(null);
      });
    return () => {
      live = false;
    };
  }, [id, me?.id, authReady, voted]);

  const vote = async (key: string) => {
    if (!poll) return;
    const option = poll.options.find((o) => o.key === key);
    if (!me) {
      return askToJoin({
        reason: 'vote',
        name: option?.title,
        resume: () => void vote(key),
        persist: { kind: 'poll-vote', pollId: poll.id, option: key },
      });
    }
    setBusy(key);
    setError(null);
    try {
      await voteSharePoll(poll.id, key, me.id);
      setPoll(await loadSharePoll(poll.id, me.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (poll === undefined) {
    return (
      <Screen>
        <TravelLoading />
      </Screen>
    );
  }
  if (!poll) {
    return (
      <Screen>
        <View style={{ gap: Spacing.three, alignItems: 'flex-start' }}>
          <ThemedText type="subtitle">This poll isn’t here</ThemedText>
          <ThemedText themeColor="textSecondary">It may have been taken down. Plan your own trip with friends instead, free.</ThemedText>
          <ErrorText message={error} />
          <Button label="Start planning" onPress={() => router.push('/')} />
        </View>
      </Screen>
    );
  }

  const showResults = !!poll.mine || poll.onTrip || poll.decided;
  const max = Math.max(1, ...Object.values(poll.counts));
  return (
    <Screen>
      <View style={styles.wrap}>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" style={styles.kicker}>
            {poll.askedBy ? `${poll.askedBy.toUpperCase()} NEEDS YOUR HELP` : 'HELP US PICK'}
          </ThemedText>
          <ThemedText {...heading(1)} type="title" style={{ fontSize: wide ? 40 : 30, lineHeight: wide ? 46 : 36 }}>
            {poll.question}
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            {poll.decided
              ? 'They’ve picked one already. Here’s how the votes went.'
              : poll.mine
                ? 'Thanks for voting! You can change your vote any time.'
                : `Tap the one you’d pick. ${poll.total ? `${poll.total} ${poll.total === 1 ? 'friend has' : 'friends have'} voted.` : 'Be the first to vote.'}`}
          </ThemedText>
        </View>

        <View style={[styles.options, wide && { flexDirection: 'row' }]}>
          {poll.options.map((o, k) => {
            const n = poll.counts[o.key] ?? 0;
            const mine = poll.mine === o.key;
            return (
              <Pressable
                key={o.key}
                onPress={() => !poll.decided && vote(o.key)}
                disabled={!!busy || poll.decided}
                accessibilityRole="button"
                accessibilityState={{ selected: mine }}
                accessibilityLabel={`Vote for ${o.title}`}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                  styles.option,
                  { borderColor: mine ? Accent : theme.backgroundSelected, backgroundColor: theme.background },
                  wide && { flex: 1 },
                  (pressed || hovered) && !poll.decided && { borderColor: Accent },
                ]}>
                <View style={styles.photo}>
                  {o.photo ? (
                    <Image source={{ uri: o.photo }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={o.title} />
                  ) : (
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: `${Accent}22` }]} />
                  )}
                  <View style={styles.letter}>
                    <ThemedText style={styles.letterText}>{String.fromCharCode(65 + k)}</ThemedText>
                  </View>
                  {mine ? (
                    <View style={styles.mine}>
                      <LineIcon name="check" color="#fff" size={14} />
                      <ThemedText type="small" style={{ color: '#fff', fontWeight: '700' }}>
                        Your pick
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
                <View style={{ padding: Spacing.three, gap: Spacing.two }}>
                  <View style={{ gap: 2 }}>
                    <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
                      {o.title}
                    </ThemedText>
                    {o.sub ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {o.sub}
                      </ThemedText>
                    ) : null}
                  </View>
                  {showResults ? (
                    <View style={{ gap: 4 }}>
                      <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
                        <View style={[styles.barFill, { width: `${(n / max) * 100}%`, backgroundColor: mine ? Accent : `${Accent}88` }]} />
                      </View>
                      <ThemedText type="small" themeColor="textSecondary">
                        {n} {n === 1 ? 'vote' : 'votes'}
                      </ThemedText>
                    </View>
                  ) : !poll.decided ? (
                    <View style={[styles.voteChip, { borderColor: Accent }]}>
                      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                        {busy === o.key ? 'Voting…' : 'Vote for this'}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <ErrorText message={error} />

        <View style={[styles.cta, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}33` }]}>
          <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
            <ThemedText type="smallBold">Planning a trip with friends?</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Put every plan in one place, vote on the hard choices together and share the route when it’s booked. Free.
            </ThemedText>
          </View>
          {poll.tripId ? (
            <Button
              label={poll.onTrip ? 'Back to the trip' : `See ${poll.tripTitle ? `“${poll.tripTitle}”` : 'the trip'}`}
              variant="secondary"
              onPress={() => router.push(`/trips/${poll.tripId}`)}
            />
          ) : null}
          {!poll.onTrip ? <Button label={me ? 'Plan a trip' : 'Start planning, free'} onPress={() => router.push(me ? '/trips/new' : '/sign-in?create=1')} /> : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.four, width: '100%', maxWidth: 900, alignSelf: 'center' },
  kicker: { color: Accent, fontWeight: '800', letterSpacing: 2 },
  options: { gap: Spacing.three },
  option: { borderWidth: 2, borderRadius: 18, overflow: 'hidden' },
  photo: { height: 200, position: 'relative' },
  letter: { position: 'absolute', top: 12, left: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  letterText: { color: '#fff', fontWeight: '800', fontSize: 20, lineHeight: 24 },
  mine: { position: 'absolute', top: 14, right: 12, flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: Accent, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  voteChip: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  cta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
});

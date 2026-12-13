import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { BadgeChip, TrackCard } from '@/components/badge-ui';
import { useUserLists } from '@/components/list-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText, Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadItemsFor, loadMyTrips, loadProfile } from '@/lib/api';
import { BADGE_GROUPS, badgeReport, type BadgeTrack, METAL_NAMES, socialOf } from '@/lib/badges';
import { formatShortDistance, usePrefs } from '@/lib/prefs';
import { canSeeProfile } from '@/lib/profile';
import { followGraph, friendStatus, selectCurrentUser, selectFollowEdges, selectFriendships, selectMyTrips, selectUser, useStore, type State } from '@/lib/store';

type Filter = 'all' | 'earned' | 'progress' | 'new';
/** Earned: a level reached. In progress: started, with a level still to go. Not started: nothing yet. */
const matches = (t: BadgeTrack, f: Filter) =>
  f === 'all' || (f === 'earned' ? !!t.top : f === 'progress' ? !!t.next && t.value > 0 : t.value <= 0 && !t.top);

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'earned', label: 'Earned' },
  { value: 'progress', label: 'In progress' },
  { value: 'new', label: 'Not started' },
];

/**
 * Every badge for a traveller, by group: each track's level, what the next one needs, and tap for every
 * level. The same trips as their profile count: all of yours on your own, public ones for anyone else.
 */
export default function BadgesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const self = me?.id === id;
  const user = useStore(selectUser(id), id);
  const friendships = useStore(selectFriendships);
  const mine = useStore(selectMyTrips);
  const theirs = useStore((s: State) => s.trips.filter((t) => (t.ownerId === id || t.memberIds.includes(id)) && t.visibility === 'public'), id);
  const trips = self ? mine : theirs;
  const tripIds = trips.map((t) => t.id).join(',');
  const items = useStore((s: State) => s.items.filter((i) => tripIds.includes(i.tripId)), tripIds);
  const { error } = useLoad(() => Promise.all([loadProfile(id), loadFollows(id), self ? loadMyTrips() : null]), `${id}:${self}`);
  const edges = useStore(selectFollowEdges);
  const followers = followGraph(edges, id).followers.length;
  const { lists } = useUserLists(id);
  useLoad(() => loadItemsFor(trips.map((t) => t.id)), tripIds);
  const [filter, setFilter] = useState<Filter>('all');
  usePrefs(); // miles or km

  if (!user) return <Screen>{error ? <ErrorText message={error} /> : null}</Screen>;
  const isFriend = friendStatus(friendships, me?.id ?? null, user.id) === 'friends';
  if (!canSeeProfile(user, me?.id ?? null, isFriend)) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">{user.name.split(' ')[0]}&apos;s badges are private.</ThemedText>
      </Screen>
    );
  }

  const report = badgeReport(user, trips, items, formatShortDistance, socialOf(user.id, trips, followers, lists));
  const first = user.name.split(' ')[0];
  const recent = report.recent.filter((b) => b.earnedOn).slice(0, 6);
  const counts = [4, 3, 2, 1, 0].map((m) => ({ m, n: report.earned.filter((b) => b.metal === m).length })).filter((c) => c.n);

  return (
    <Screen>
      <Pressable onPress={() => router.push(self ? '/account' : `/people/${id}`)} style={styles.head}>
        <Avatar user={user} size={44} />
        <View style={{ flexShrink: 1 }}>
          <ThemedText type="subtitle" style={styles.title}>
            {self ? 'Your badges' : `${first}’s badges`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {report.earned.length} of {report.total} earned
            {counts.length ? `  ·  ${counts.map((c) => `${c.n} ${METAL_NAMES[c.m].toLowerCase()}`).join(', ')}` : ''}
          </ThemedText>
        </View>
      </Pressable>

      {recent.length ? (
        <View style={styles.section}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
            Recently earned
          </ThemedText>
          <Grid minWidth={104} max={6} min={3} gap={Spacing.two} rowGap={Spacing.three}>
            {recent.map((b) => (
              <BadgeChip key={b.key} badge={b} />
            ))}
          </Grid>
        </View>
      ) : null}

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Chip key={f.value} label={f.label} selected={f.value === filter} onPress={() => setFilter(f.value)} />
        ))}
      </View>

      {BADGE_GROUPS.map((g) => {
        const tracks = report.tracks.filter((t) => t.group === g.id && matches(t, filter));
        if (!tracks.length) return null;
        const earned = report.tracks.filter((t) => t.group === g.id).flatMap((t) => t.badges);
        return (
          <View key={g.id} style={styles.section}>
            <View style={styles.groupHead}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
                {g.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {earned.filter((b) => b.earned).length} of {earned.length}
              </ThemedText>
            </View>
            <Grid minWidth={300} max={3} gap={Spacing.three} rowGap={Spacing.three}>
              {tracks.map((t) => (
                <TrackCard key={t.id} track={t} />
              ))}
            </Grid>
          </View>
        );
      })}

      <ThemedText type="small" themeColor="textSecondary" style={styles.footnote}>
        {[
          'Travel badges come from trips that have ended, plus countries added to the profile; Community badges from public trips, lists and followers. Tap a badge to see every level.',
          self ? 'Others see badges from your public trips only.' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  title: { fontSize: 26, lineHeight: 32 },
  section: { gap: Spacing.two + 4, marginTop: Spacing.two },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filters: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap', marginTop: Spacing.two },
  footnote: { fontSize: 12, lineHeight: 17, marginTop: Spacing.two },
});

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { BadgeChip, RankCard, TrackCard } from '@/components/badge-ui';
import { BackLink } from '@/components/hero-top';
import { useUserLists } from '@/components/list-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadItemsFor, loadMyTrips, loadProfile } from '@/lib/api';
import { BADGE_GROUPS, badgeReport, type BadgeTrack, METAL_NAMES, socialOf } from '@/lib/badges';
import { formatShortDistance, usePrefs } from '@/lib/prefs';
import { canSeeProfile, profilePath } from '@/lib/profile';
import { followGraph, friendStatus, selectCurrentUser, selectFollowEdges, selectFriendships, selectMyTripsAll, selectUser, useStore, type State } from '@/lib/store';

type Filter = 'all' | 'earned' | 'progress' | 'new';
/** Earned: every level done. In progress: started, with a level still to go. Not started: nothing yet. */
const matches = (t: BadgeTrack, f: Filter) =>
  f === 'all' || (f === 'earned' ? !t.next : f === 'progress' ? !!t.next && (t.value > 0 || !!t.top) : t.value <= 0 && !t.top);

/** Cards shown per section before "Show all". */
const PER_SECTION = 6;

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
  const mine = useStore(selectMyTripsAll);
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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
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

  const report = badgeReport(user, trips, items, formatShortDistance, socialOf(user.id, trips, followers, lists, items));
  const first = user.name.split(' ')[0];
  const recent = report.recent.filter((b) => b.earnedOn).slice(0, 6);
  const counts = [4, 3, 2, 1, 0].map((m) => ({ m, n: report.earned.filter((b) => b.metal === m).length })).filter((c) => c.n);

  return (
    <Screen>
      <BackLink parent={{ label: self ? 'Your profile' : `${first}’s profile`, href: self ? '/account' : `/people/${id}` }} same={[profilePath(user), `/people/${id}`, '/account']} />
      <Pressable onPress={() => router.push(self ? '/account' : `/people/${id}`)} style={styles.head}>
        <Avatar user={user} size={44} />
        <View style={{ flexShrink: 1 }}>
          <ThemedText type="subtitle" style={styles.title}>
            {self ? 'Your badges' : `${first}’s badges`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {report.badgesEarned} of {report.total} badges · {report.earned.length} levels
            {counts.length ? `  ·  ${counts.map((c) => `${c.n} ${METAL_NAMES[c.m].toLowerCase()}`).join(', ')}` : ''}
          </ThemedText>
        </View>
      </Pressable>

      <RankCard report={report} />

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
          <Chip key={f.value} label={`${f.label} ${report.tracks.filter((t) => matches(t, f.value)).length}`} selected={f.value === filter} onPress={() => setFilter(f.value)} />
        ))}
      </View>

      {BADGE_GROUPS.map((g) => {
        const tracks = report.tracks.filter((t) => t.group === g.id && matches(t, filter));
        if (!tracks.length) return null;
        const all = report.tracks.filter((t) => t.group === g.id);
        const levels = all.flatMap((t) => t.badges);
        const done = all.filter((t) => !t.next).length;
        const showAll = !!openGroups[g.id];
        const shown = showAll ? tracks : tracks.slice(0, PER_SECTION);
        return (
          <View key={g.id} style={styles.section}>
            <View style={styles.groupHead}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
                {g.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {done} of {all.length} complete · {levels.filter((b) => b.earned).length} of {levels.length} levels
              </ThemedText>
            </View>
            <Grid minWidth={300} max={3} gap={Spacing.three} rowGap={Spacing.three}>
              {shown.map((t) => (
                <TrackCard key={t.id} track={t} />
              ))}
            </Grid>
            {tracks.length > PER_SECTION ? (
              <Pressable
                onPress={() => setOpenGroups((o) => ({ ...o, [g.id]: !showAll }))}
                hitSlop={6}
                accessibilityRole="button"
                style={{ alignSelf: 'flex-start' }}>
                <ThemedText type="small" style={{ color: Accent }}>
                  {showAll ? 'Show fewer' : `Show all ${tracks.length}`}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        );
      })}

      <ThemedText type="small" themeColor="textSecondary" style={styles.footnote}>
        {[
          'Travel badges come from trips that have ended, plus countries added to the profile; Community badges from public trips, lists, followers and plans added to friends’ trips. Things you’ve done are spotted from the names of your plans. Road and rail distances are about: the straight line between stops plus a fifth. Tap a card to see every level. Earned means every level done.',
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

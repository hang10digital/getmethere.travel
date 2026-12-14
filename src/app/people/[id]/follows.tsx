import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { PersonRow } from '@/components/person-row';
import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadProfile } from '@/lib/api';
import { followGraph, selectCurrentUser, selectFollowEdges, selectUser, useStore, type State } from '@/lib/store';

type Tab = 'followers' | 'following' | 'friends';
const TABS: { value: Tab; label: string }[] = [
  { value: 'followers', label: 'Followers' },
  { value: 'following', label: 'Following' },
  { value: 'friends', label: 'Friends' },
];
const EMPTY: Record<Tab, (name: string, me: boolean) => string> = {
  followers: (n, me) => (me ? 'Nobody follows you yet. Share a public trip to get noticed.' : `Nobody follows ${n} yet.`),
  following: (n, me) => (me ? "You don't follow anyone yet." : `${n} doesn't follow anyone yet.`),
  friends: (n, me) => (me ? 'Friends are people you follow who follow you back.' : `${n} has no friends here yet.`),
};

/** Someone's followers, the people they follow, and friends (people who follow each other). */
export default function FollowsScreen() {
  const { id, tab: tabParam } = useLocalSearchParams<{ id: string; tab?: string }>();
  const tab: Tab = tabParam === 'following' || tabParam === 'friends' ? tabParam : 'followers';
  const me = useStore(selectCurrentUser);
  const user = useStore(selectUser(id), id);
  const edges = useStore(selectFollowEdges);
  const graph = followGraph(edges, id);
  const ids = graph[tab];
  const people = useStore((s: State) => s.users.filter((u) => ids.includes(u.id)), ids.join(','));
  const { error } = useLoad(() => Promise.all([loadProfile(id), loadFollows(id)]), id);
  const [followError, setFollowError] = useState<string | null>(null);
  const first = user?.name.split(' ')[0] ?? 'This traveller';
  const mine = me?.id === id;

  return (
    <Screen>
      {user ? (
        <Pressable onPress={() => router.push(mine ? '/account' : `/people/${id}`)} style={styles.head}>
          <Avatar user={user} size={44} />
          <ThemedText type="subtitle" style={{ fontSize: 26, lineHeight: 32 }}>
            {user.name}
          </ThemedText>
        </Pressable>
      ) : null}
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Chip
            key={t.value}
            label={`${t.label} ${graph[t.value].length}`}
            selected={t.value === tab}
            onPress={() => router.setParams({ tab: t.value })}
          />
        ))}
      </View>
      <ErrorText message={error ?? followError} />
      {people.length ? (
        <View>
          {people.map((p) => (
            <PersonRow key={p.id} person={p} onError={setFollowError} />
          ))}
        </View>
      ) : (
        <ThemedText themeColor="textSecondary">{EMPTY[tab](first, mine)}</ThemedText>
      )}
      <Pressable onPress={() => router.push('/people?tab=find')} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent }}>
          Find more travellers to follow
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});

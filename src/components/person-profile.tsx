import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FollowButton } from './follow-button';
import { FriendButton } from './friend-button';
import { MessageButton, PersonSafetyMenu } from './messages-ui';
import { ShareProfile } from './profile-share';
import { ProfileTeaser, ProfileView } from './profile-view';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadFollows, loadProfile } from '@/lib/api';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { canSeeProfile } from '@/lib/profile';
import { friendStatus, selectCurrentUser, selectFriendships, selectUser, useStore, type State } from '@/lib/store';

/**
 * Someone's profile as others see it (used by /people/<id> and /u/<handle>): the full showcase when their
 * privacy setting lets you see it, otherwise just their name and picture. Public trips they made or joined.
 */
export function PersonProfile({ id }: { id: string }) {
  const user = useStore(selectUser(id), id);
  const me = useStore(selectCurrentUser);
  usePageTitle(user?.name);
  usePageMeta(
    user
      ? {
          title: `${user.name} · Traveller`,
          description: user.bio || `${user.name}'s trips, places and travel map${user.homeCity ? `, from ${user.homeCity}` : ''}, on getmethere.travel.`,
          image: user.avatarUrl,
          type: 'website',
          jsonLd: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: user.name, ...(user.avatarUrl ? { image: user.avatarUrl } : {}) } },
        }
      : null,
  );
  const friendships = useStore(selectFriendships);
  const trips = useStore(
    (s: State) =>
      s.trips
        .filter((t) => (t.ownerId === id || t.memberIds.includes(id)) && t.visibility === 'public')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    id,
  );
  const { loading, error } = useLoad(() => Promise.all([loadProfile(id), loadFollows(id)]), id);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!user) {
    return loading ? null : <ThemedText themeColor="textSecondary">We couldn&apos;t find this traveller.</ThemedText>;
  }
  const actions = (
    <>
      <MessageButton userId={user.id} onError={setActionError} />
      <FollowButton userId={user.id} onError={setActionError} />
      <FriendButton userId={user.id} onError={setActionError} />
    </>
  );
  const isFriend = friendStatus(friendships, me?.id ?? null, user.id) === 'friends';
  const visible = canSeeProfile(user, me?.id ?? null, isFriend);
  const self = me?.id === user.id;
  return (
    <>
      {self ? <SelfViewBar /> : null}
      <ErrorText message={error ?? actionError} />
      {visible ? (
        <ProfileView
          user={user}
          trips={trips}
          // Your own link shows exactly what others see: no private trips, no prompts.
          own={false}
          actions={
            self ? (
              <ShareProfile user={user} own icon />
            ) : (
              <>
                {actions}
                <ShareProfile user={user} icon />
                <PersonSafetyMenu person={user} />
              </>
            )
          }
        />
      ) : (
        <ProfileTeaser user={user} signedIn={!!me} actions={actions} />
      )}
    </>
  );
}

/** Shown when you open your own profile link: says what you're looking at and takes you back. */
function SelfViewBar() {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
        You&apos;re seeing your profile the way others do.
      </ThemedText>
      <View style={styles.barLinks}>
        <Link href="/settings/profile" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Edit profile
            </ThemedText>
          </Pressable>
        </Link>
        <Link href="/account" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              ← Back to your profile
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  barLinks: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
});

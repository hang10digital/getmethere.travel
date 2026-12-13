import { useState } from 'react';

import { FollowButton } from './follow-button';
import { FriendButton } from './friend-button';
import { ShareProfile } from './profile-share';
import { ProfileTeaser, ProfileView } from './profile-view';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadProfile } from '@/lib/api';
import { canSeeProfile } from '@/lib/profile';
import { friendStatus, selectCurrentUser, selectFriendships, selectUser, useStore, type State } from '@/lib/store';

/**
 * Someone's profile as others see it (used by /people/<id> and /u/<handle>): the full showcase when their
 * privacy setting lets you see it, otherwise just their name and picture. Public trips they made or joined.
 */
export function PersonProfile({ id }: { id: string }) {
  const user = useStore(selectUser(id), id);
  const me = useStore(selectCurrentUser);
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
      <FollowButton userId={user.id} onError={setActionError} />
      <FriendButton userId={user.id} onError={setActionError} />
    </>
  );
  const isFriend = friendStatus(friendships, me?.id ?? null, user.id) === 'friends';
  const visible = canSeeProfile(user, me?.id ?? null, isFriend);
  return (
    <>
      <ErrorText message={error ?? actionError} />
      {visible ? (
        <ProfileView
          user={user}
          trips={trips}
          own={me?.id === user.id}
          actions={
            <>
              {actions}
              <ShareProfile user={user} own={me?.id === user.id} />
            </>
          }
        />
      ) : (
        <ProfileTeaser user={user} signedIn={!!me} actions={actions} />
      )}
    </>
  );
}

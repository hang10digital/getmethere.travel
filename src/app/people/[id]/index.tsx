import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FollowButton } from '@/components/follow-button';
import { FriendButton } from '@/components/friend-button';
import { ProfileView } from '@/components/profile-view';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadProfile } from '@/lib/api';
import { selectUser, useStore, type State } from '@/lib/store';

/** Someone's public traveller profile. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useStore(selectUser(id), id);
  const trips = useStore(
    (s: State) =>
      s.trips.filter((t) => t.ownerId === id && t.visibility === 'public').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    id,
  );
  const { loading, error } = useLoad(() => Promise.all([loadProfile(id), loadFollows(id)]), id);
  const [followError, setFollowError] = useState<string | null>(null);

  return (
    <Screen>
      <ErrorText message={error ?? followError} />
      {user ? (
        <ProfileView user={user} trips={trips} actions={
            <>
              <FollowButton userId={user.id} onError={setFollowError} />
              <FriendButton userId={user.id} onError={setFollowError} />
            </>
          } />
      ) : loading ? null : (
        <ThemedText themeColor="textSecondary">We couldn&apos;t find this traveller.</ThemedText>
      )}
    </Screen>
  );
}

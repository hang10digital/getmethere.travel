import { useLocalSearchParams } from 'expo-router';

import { ProfileView } from '@/components/profile-view';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { loadProfile } from '@/lib/api';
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
  const { loading, error } = useLoad(() => loadProfile(id), id);

  return (
    <Screen>
      <ErrorText message={error} />
      {user ? (
        <ProfileView user={user} trips={trips} />
      ) : loading ? null : (
        <ThemedText themeColor="textSecondary">We couldn&apos;t find this traveller.</ThemedText>
      )}
    </Screen>
  );
}

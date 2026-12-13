import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { PersonProfile } from '@/components/person-profile';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { findUserByHandle } from '@/lib/api';

/** getmethere.travel/u/<handle>: the short link people share (Instagram bio, messages). */
export default function HandleScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const [id, setId] = useState<string | null>(null);
  const { loading } = useLoad(() => findUserByHandle(handle ?? '').then(setId), handle ?? '');
  return (
    <Screen>
      {id ? (
        <PersonProfile id={id} />
      ) : loading ? null : (
        <ThemedText themeColor="textSecondary">Nobody has the handle @{handle} yet.</ThemedText>
      )}
    </Screen>
  );
}

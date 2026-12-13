import { useLocalSearchParams } from 'expo-router';

import { PersonProfile } from '@/components/person-profile';
import { Screen } from '@/components/ui';

/** Someone's traveller profile. People with a handle also have the shorter /u/<handle>. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen>
      <PersonProfile id={id} />
    </Screen>
  );
}

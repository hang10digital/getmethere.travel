import { useLocalSearchParams } from 'expo-router';

import { NewTripForm } from '@/components/new-trip-form';

// ?to=San%20Diego (from a guide's "Start a trip") fills in the destination and a title.
// ?client=<id> (Clients page, a trip request) starts it for one of a planner's clients.
export default function NewTripScreen() {
  const { to, client } = useLocalSearchParams<{ to?: string; client?: string }>();
  return <NewTripForm to={to} client={client} />;
}

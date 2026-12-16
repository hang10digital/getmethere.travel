import { Redirect, useLocalSearchParams } from 'expo-router';

/** Other travellers' trips moved to Explore → Trips (/world/trips). Old links keep their filters. */
export default function DiscoverTripsRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/world/trips', params }} />;
}

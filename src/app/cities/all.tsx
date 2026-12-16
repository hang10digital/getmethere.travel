import { Redirect, useLocalSearchParams } from 'expo-router';

/** All cities moved to Discover → World → Cities; old links keep their filters. */
export default function AllCitiesRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/world/cities', params }} />;
}

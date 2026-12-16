import { Redirect, useLocalSearchParams } from 'expo-router';

/** Lists moved from Discover → Trips to Discover → World. */
export default function ListsRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/world/lists', params }} />;
}

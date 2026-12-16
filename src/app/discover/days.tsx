import { Redirect, useLocalSearchParams } from 'expo-router';

/** Sample days moved from Discover → Trips to Discover → World. */
export default function DaysRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/world/days', params }} />;
}

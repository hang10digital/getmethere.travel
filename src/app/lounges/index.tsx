import { Redirect, useLocalSearchParams } from 'expo-router';

/** The lounges index moved under Flights → Lounges; old links land there. */
export default function LoungesRedirect() {
  const { airport } = useLocalSearchParams<{ airport?: string }>();
  return <Redirect href={airport ? { pathname: '/flights/lounges', params: { airport } } : '/flights/lounges'} />;
}

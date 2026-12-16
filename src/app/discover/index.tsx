import { Redirect } from 'expo-router';

/** Discover is gone from the navigation: other travellers' trips live in Explore → Trips. */
export default function DiscoverRedirect() {
  return <Redirect href="/world/trips" />;
}

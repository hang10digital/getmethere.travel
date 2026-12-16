import { Redirect } from 'expo-router';

/** All news is in Discover → Resources → News. */
export default function NewsIndex() {
  return <Redirect href="/resources?show=news" />;
}

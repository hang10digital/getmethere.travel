import { Redirect } from 'expo-router';

/** The how-tos now live in Discover → Resources; old /how-to links land there. */
export default function HowtoIndex() {
  return <Redirect href="/resources?show=howtos" />;
}

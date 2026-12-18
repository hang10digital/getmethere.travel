import { Redirect } from 'expo-router';

/** Short address for the cookies page (app stores and emails link here). */
export default function CookiesRedirect() {
  return <Redirect href="/legal/cookies" />;
}

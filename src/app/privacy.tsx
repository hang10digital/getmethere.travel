import { Redirect } from 'expo-router';

/** Short address for the privacy page (app stores and emails link here). */
export default function PrivacyRedirect() {
  return <Redirect href="/legal/privacy" />;
}

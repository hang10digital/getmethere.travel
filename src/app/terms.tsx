import { Redirect } from 'expo-router';

/** Short address for the terms page (app stores and emails link here). */
export default function TermsRedirect() {
  return <Redirect href="/legal/terms" />;
}

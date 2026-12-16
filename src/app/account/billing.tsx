import { Redirect } from 'expo-router';

/** Plan & billing now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function BillingRedirect() {
  return <Redirect href="/settings/account" />;
}

import { Redirect } from 'expo-router';

/** Fare and flight alerts now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function AlertsRedirect() {
  return <Redirect href="/settings/notifications" />;
}

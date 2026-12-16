import { Redirect } from 'expo-router';

/** Your family now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function FamilyRedirect() {
  return <Redirect href="/settings/travel" />;
}

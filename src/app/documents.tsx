import { Redirect } from 'expo-router';

/** Travel documents now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function DocumentsRedirect() {
  return <Redirect href="/settings/travel" />;
}

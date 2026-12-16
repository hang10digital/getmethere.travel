import { Redirect } from 'expo-router';

/** Edit profile now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function EditProfileRedirect() {
  return <Redirect href="/settings/profile" />;
}

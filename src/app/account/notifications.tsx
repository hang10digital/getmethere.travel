import { Redirect } from 'expo-router';

/** Notifications and emails now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function NotificationsRedirect() {
  return <Redirect href="/settings/notifications" />;
}

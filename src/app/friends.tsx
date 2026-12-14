import { Redirect } from 'expo-router';

/** Travel friends now live in People (its first tab). Old links, emails and bookmarks land there. */
export default function FriendsRedirect() {
  return <Redirect href="/people?tab=friends" />;
}

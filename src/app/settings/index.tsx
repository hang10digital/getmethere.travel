import { Redirect } from 'expo-router';

/** Settings opens on its first tab, Profile. */
export default function SettingsIndex() {
  return <Redirect href="/settings/profile" />;
}

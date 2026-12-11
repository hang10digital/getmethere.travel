import { Redirect } from 'expo-router';

/** Saved is now the Liked part of My Travel. Old links land there. */
export default function SavedScreen() {
  return <Redirect href="/trips" />;
}

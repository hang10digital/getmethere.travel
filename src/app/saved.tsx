import { Redirect } from 'expo-router';

/** Saved is now the Saved tab of My travel. Old links land there. */
export default function SavedScreen() {
  return <Redirect href={{ pathname: '/trips', params: { tab: 'saved' } }} />;
}

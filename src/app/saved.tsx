import { Redirect } from 'expo-router';

/** Saved is now the Saved section of My travel. Old links land there, scrolled to it. */
export default function SavedScreen() {
  return <Redirect href={{ pathname: '/trips', params: { tab: 'saved' } }} />;
}

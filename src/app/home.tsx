import { Redirect } from 'expo-router';

/** Home used to live here; it is the front page (/) now. Old links and bookmarks land there. */
export default function OldHome() {
  return <Redirect href="/" />;
}

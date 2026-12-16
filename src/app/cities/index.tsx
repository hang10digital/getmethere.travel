import { Redirect } from 'expo-router';

/** Discover → Cities is now Discover → World; old links land on its Home. */
export default function CitiesRedirect() {
  return <Redirect href="/world" />;
}

import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

/** Stats now lead the owner's page for each business; old links land there. */
export default function BusinessStatsRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/business/${id}` as Href} />;
}

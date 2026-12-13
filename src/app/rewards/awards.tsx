import { Redirect } from 'expo-router';

/** Points deals moved to Explore → Flights → Points. Old links still land there. */
export default function AwardDealsRedirect() {
  return <Redirect href="/flights/points" />;
}

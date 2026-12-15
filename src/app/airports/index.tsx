import { Redirect } from 'expo-router';

/** The airports index moved under Flights → Airports; old links land there. */
export default function AirportsRedirect() {
  return <Redirect href="/flights/airports" />;
}

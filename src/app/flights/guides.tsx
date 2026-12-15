import { Redirect } from 'expo-router';

/** Flights → Guides was split into Airports, Airlines, Points and Tips; old links land on Tips. */
export default function FlightGuidesRedirect() {
  return <Redirect href="/flights/rewards" />;
}

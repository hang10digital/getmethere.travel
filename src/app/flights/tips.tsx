import { Redirect } from 'expo-router';

/** The flights Tips tab became Rewards; old links land there. */
export default function FlightsTipsRedirect() {
  return <Redirect href="/flights/rewards" />;
}

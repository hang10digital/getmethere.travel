import { Redirect } from 'expo-router';

/** The airlines index moved under Flights → Airlines; old links land there. */
export default function AirlinesRedirect() {
  return <Redirect href="/flights/airlines" />;
}

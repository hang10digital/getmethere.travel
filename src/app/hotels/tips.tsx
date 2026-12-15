import { Redirect } from 'expo-router';

/** The hotels Tips tab became Rewards; old links land there. */
export default function HotelsTipsRedirect() {
  return <Redirect href="/rewards/hotels" />;
}

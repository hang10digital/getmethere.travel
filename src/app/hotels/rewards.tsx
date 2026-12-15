import { Redirect } from 'expo-router';

/** The Rewards tab moved to Explore → Rewards. Old links still land there. */
export default function RewardsRedirect() {
  return <Redirect href="/rewards/hotels" />;
}

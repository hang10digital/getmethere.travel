import { useLocalSearchParams } from 'expo-router';

import { CityTripsScreen } from '@/components/city-trips-screen';

/** Every public trip with a plan in one neighbourhood. */
export default function AreaTripsScreen() {
  const { area } = useLocalSearchParams<{ area: string }>();
  return <CityTripsScreen areaKey={area} />;
}

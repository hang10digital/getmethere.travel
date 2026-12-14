import { useLocalSearchParams } from 'expo-router';

import { StaysScreen } from '@/components/stays-screen';

/** "All hotels in Gaslamp": the city's stays page, filtered to one neighbourhood. */
export default function AreaStaysScreen() {
  const { area } = useLocalSearchParams<{ area: string }>();
  return <StaysScreen areaKey={area} />;
}

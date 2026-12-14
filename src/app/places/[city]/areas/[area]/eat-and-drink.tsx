import { useLocalSearchParams } from 'expo-router';

import { ThingsScreen } from '@/components/things-screen';

/** One neighbourhood's eat and drink page: the city page's filters and cards, for just the places in it. */
export default function AreaEatAndDrinkScreen() {
  const { area } = useLocalSearchParams<{ area: string }>();
  return <ThingsScreen view="eat" areaKey={area} />;
}

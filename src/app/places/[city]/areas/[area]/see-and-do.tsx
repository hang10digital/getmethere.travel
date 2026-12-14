import { useLocalSearchParams } from 'expo-router';

import { ThingsScreen } from '@/components/things-screen';

/** One neighbourhood's see and do page: the city page's filters and cards, for just the places in it. */
export default function AreaSeeAndDoScreen() {
  const { area } = useLocalSearchParams<{ area: string }>();
  return <ThingsScreen view="do" areaKey={area} />;
}

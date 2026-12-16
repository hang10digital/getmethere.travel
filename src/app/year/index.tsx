import { Redirect } from 'expo-router';

import { selectMyTripsAll, useStore } from '@/lib/store';
import { defaultYear } from '@/lib/year-in-travel';

/** /year opens the year that makes sense now: this one in December, otherwise usually last year. */
export default function YearIndex() {
  const trips = useStore(selectMyTripsAll);
  return <Redirect href={`/year/${defaultYear(trips)}`} />;
}

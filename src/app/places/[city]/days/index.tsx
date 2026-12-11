import { CityMissing, DayPreview, SubpageHead, useCity } from '@/components/city-ui';
import { CardGrid } from '@/components/place-card';
import { Screen } from '@/components/ui';

/** Every day travellers planned in a city, fullest first. */
export default function SampleDaysScreen() {
  const { city, loading, error } = useCity();
  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }
  return (
    <Screen>
      <SubpageHead city={city} title={`Days in ${city.name}`} note="Real days from travellers' itineraries. Open one to see it hour by hour." />
      <CardGrid wide={2}>
        {city.days.map((d) => (
          <DayPreview key={d.id} day={d} />
        ))}
      </CardGrid>
    </Screen>
  );
}

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { DealCard } from '@/components/deal-card';
import { CardGrid } from '@/components/place-card';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { hotelSearchUrl, openPartner } from '@/lib/affiliate';
import type { AirportHotel } from '@/lib/airport-details-data';
import type { AirportInfo } from '@/lib/airport-guide';
import { publicStaysNamed } from '@/lib/api';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { stayBooking } from '@/lib/place-booking';

type Hotel = { name: string; note: string; trips: number };

/** Hotel names that say they're at the airport, so a stay in the city centre doesn't show up here. */
const AIRPORTISH = /\b(airport|aeropuerto|aeroport|flughafen|aeroporto)\b/i;

/**
 * Hotels in the airport or joined to it (hand-written for the full guides), plus airport hotels our
 * travellers have stayed at in this city, each with See prices. `useAirportHotels` finds them; the page
 * shows the section only when there's at least one.
 */
export function useAirportHotels(a: AirportInfo, own: AirportHotel[] | undefined): Hotel[] | null {
  const [found, setFound] = useState<Hotel[] | null>(null);
  const ownKey = (own ?? []).map((h) => h.name).join('|');
  useEffect(() => {
    let live = true;
    (async () => {
      const list: Hotel[] = (own ?? []).map((h) => ({ name: h.name, note: h.note, trips: 0 }));
      const seen = new Set(list.map((h) => h.name.toLowerCase()));
      const town = a.city.toLowerCase();
      const items = await publicStaysNamed(['airport']).catch(() => []);
      const counts = new Map<string, Hotel>();
      for (const i of items) {
        const where = (i.details.location ?? '').split(',')[0].trim().toLowerCase();
        if (!AIRPORTISH.test(i.title) || (where && where !== town && !i.title.toLowerCase().includes(town))) continue;
        if (!where && !i.title.toLowerCase().includes(town)) continue;
        const key = i.title.toLowerCase();
        if (seen.has(key)) {
          const mine = list.find((h) => h.name.toLowerCase() === key);
          if (mine) mine.trips += 1;
          continue;
        }
        const h = counts.get(key) ?? { name: i.title, note: `Near ${a.name}`, trips: 0 };
        h.trips += 1;
        counts.set(key, h);
      }
      const more = [...counts.values()].sort((x, y) => y.trips - x.trips).slice(0, Math.max(0, 6 - list.length));
      if (live) setFound([...list, ...more]);
    })();
    return () => {
      live = false;
    };
    // `own` is fixed per airport; ownKey stands in for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.code, a.city, ownKey]);
  return found;
}

export function AirportHotels({ a, hotels }: { a: AirportInfo; hotels: Hotel[] }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <CardGrid>
        {hotels.map((h) => (
          <AirportHotelCard key={h.name} a={a} h={h} />
        ))}
      </CardGrid>
      <View style={{ flexDirection: 'row' }}>
        <Button
          size="sm"
          variant="secondary"
          label={`More hotels near ${a.code} ↗`}
          onPress={() => openPartner(hotelSearchUrl(undefined, `${a.name}, ${a.city}`), 'hotels')}
        />
      </View>
    </View>
  );
}

function AirportHotelCard({ a, h }: { a: AirportInfo; h: Hotel }) {
  const where = [a.city, a.country].filter(Boolean).join(', ');
  const key = placeKeyOf(h.name, a.city);
  const booking = stayBooking({ name: h.name, where, placeKey: key });
  const cityKey = cityKeyOf(a.city) ?? a.city.toLowerCase();
  return (
    <DealCard
      id={key}
      photoOf={h.name}
      place={{ title: h.name, location: a.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={`${a.code} · ${a.city}`}
      title={h.name}
      facts={[h.note, h.trips ? `In ${h.trips} ${h.trips === 1 ? 'trip' : 'trips'}` : undefined]}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      tripTitle={`${a.city} trip`}
      items={[{ category: 'stay', subtype: 'hotel', title: h.name, day: null, time: null, details: { location: where } }]}
      heart={{ kind: 'place', key, name: h.name, category: 'stay', subtype: 'hotel', location: a.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKey), place: placeId(h.name), name: h.name, cat: 'stay', sub: 'hotel', where: a.city },
      }}
    />
  );
}

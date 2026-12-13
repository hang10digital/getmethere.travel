import { Link } from 'expo-router';

import { Accent } from '@/constants/theme';
import { flightSearchUrl, openPartner } from '@/lib/affiliate';
import { awardIdeaFor } from '@/lib/award-ideas';
import { airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { cityOf, flightDealItems, money, percentOff, type FlightDeal } from '@/lib/deals';
import { regionNameOf, resolvePlace } from '@/lib/geo';
import { fareKey, type TripSaveable } from '@/lib/trip-resources';

import { DealCard } from './deal-card';
import { ThemedText } from './themed-text';

/**
 * A fare as a card: where to, price, airline and stops, dates, and See flights (Explore → Flights, airport
 * pages). With `points`, a fare that also makes a good award trip gets one quiet line that leads to Points.
 */
export function FlightDealCard({ deal: d, dream, points }: { deal: FlightDeal; dream: boolean; points?: boolean }) {
  const idea = points ? awardIdeaFor(resolvePlace(d.from)?.keys, resolvePlace(d.to)?.keys) : undefined;
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  const when = d.return ? `${formatDay(d.depart)} to ${formatDay(d.return)}` : formatDay(d.depart);
  return (
    <DealCard
      id={d.id}
      photoOf={cityOf(d)}
      photoFallback={wherePhoto(d)}
      kicker={[`${d.from} → ${d.to}`, d.country].filter(Boolean).join(' · ')}
      title={d.toCity}
      price={money(d.price)}
      priceNote={`${d.return ? 'round trip' : 'one way'}${d.cabin === 'Economy' ? '' : `, ${d.cabin.toLowerCase()}`}`}
      off={percentOff(d.price, d.usual)}
      badge={dream ? '★ Dream list' : undefined}
      facts={[`${d.airline} · ${stops}`, `${d.live ? '' : 'e.g. '}${when}`]}
      logo={d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined}
      extra={
        idea ? (
          <Link href="/flights/points">
            <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
              {`${idea.cabin} class on points too →`}
            </ThemedText>
          </Link>
        ) : undefined
      }
      book={
        d.live
          ? { label: 'See flights', onPress: () => openPartner(d.link ?? flightSearchUrl(d.from, d.to, d.depart, d.return || undefined), 'flights') }
          : undefined
      }
      tripTitle={`${cityOf(d)} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

/** A fare to save to a trip: a snapshot of it now, since live prices change. */
export function flightSave(d: FlightDeal): TripSaveable {
  return {
    kind: 'flight',
    key: fareKey(d),
    name: `${d.fromCity} → ${cityOf(d)}`,
    location: cityOf(d),
    fare: { ...d, seenAt: new Date().toISOString() },
  };
}

/** A second name to find a photo by, for cities whose bare name is ambiguous: "Austin, Texas". */
function wherePhoto(d: FlightDeal): string {
  const region = resolvePlace(d.to)?.keys.find((k) => k.startsWith('r:'));
  const regionName = region ? regionNameOf(region.slice(2)) : undefined;
  return `${cityOf(d)}, ${regionName ?? d.country}`;
}

import { DealCard } from '@/components/deal-card';
import { ThemedText } from '@/components/themed-text';
import { Accent } from '@/constants/theme';
import { openPartner } from '@/lib/affiliate';
import { hotelDealItems, hotelStatus, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { stayBooking } from '@/lib/place-booking';
import type { Wallet } from '@/lib/wallet';

/** A hotel we like, as a photo card with your status on its chain and a booking link. Hotels → Browse and Hotels → Home. */
export function HotelDealCard({ deal: d, wallet, dream, hasCityPage }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean; hasCityPage: boolean }) {
  const chain = hotelStatus(wallet, d.name);
  const booking = stayBooking({ name: d.name, where: `${d.city}, ${d.country}`, placeKey: placeKeyOf(d.name, d.city) });
  return (
    <DealCard
      id={d.id}
      photoOf={d.name}
      place={{ title: d.name, location: d.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={`${d.city}, ${d.country}${chain && !chain.status ? ` · ${chain.program.name}` : ''}`}
      title={d.name}
      badge={dream ? '★ Dream list' : undefined}
      facts={d.note}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      extra={
        chain?.status ? (
          <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
            You earn {chain.program.name} points here
          </ThemedText>
        ) : null
      }
      tripTitle={`${d.city} trip`}
      items={hotelDealItems(d)}
      heart={{ kind: 'place', key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay', subtype: 'hotel', location: d.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKeyOf(d.city) ?? d.city), place: placeId(d.name), name: d.name, cat: 'stay', sub: 'hotel', where: d.city },
      }}
      more={hasCityPage ? { href: `/places/${citySlug(cityKeyOf(d.city) ?? d.city)}/stays`, label: `All hotels in ${d.city}` } : undefined}
    />
  );
}

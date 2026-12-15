import { Link } from 'expo-router';

import { flightLounges, loungesFor } from '@/lib/lounges';
import { selectMyWallet, useStore } from '@/lib/store';
import type { ItineraryItem } from '@/lib/types';
import { walletSize } from '@/lib/wallet';

import { ThemedText } from './themed-text';

/**
 * One quiet line about lounges at a flight's departure airport ("2 lounges you can use at SAN ›"),
 * linking to the airport's lounge list. Shows nothing for airports we don't cover yet.
 */
export function FlightLounges({ item }: { item: ItineraryItem }) {
  const wallet = useStore(selectMyWallet);
  const info = flightLounges(item);
  if (!info?.from) return null;
  const hasWallet = !!wallet && walletSize(wallet) > 0;
  const found = loungesFor(info.from.code, hasWallet ? wallet : null, info.flight);
  if (!found || !found.lounges.length) return null;
  const yours = found.lounges.filter((l) => l.access.yours);
  const code = info.from.code;

  const label = yours.length
    ? `${yours.length} ${yours.length === 1 ? 'lounge' : 'lounges'} you can use at ${code}`
    : `${found.lounges.length} ${found.lounges.length === 1 ? 'lounge' : 'lounges'} at ${code}`;

  return (
    <Link href={{ pathname: '/flights/lounges', params: { airport: code } }}>
      <ThemedText type="small" themeColor="textSecondary">
        🛋️ {label}
        {' '}›
      </ThemedText>
    </Link>
  );
}

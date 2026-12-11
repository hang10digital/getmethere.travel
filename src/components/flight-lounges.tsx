import { Link } from 'expo-router';
import { View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { flightLounges, loungesFor } from '@/lib/lounges';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import type { ItineraryItem } from '@/lib/types';
import { walletSize } from '@/lib/wallet';

import { ThemedText } from './themed-text';

/**
 * Lounges at a flight's departure airport, with the ones your cards and status get you into first.
 * Quiet text, like the rest of the expanded card. Shows nothing for airports we don't cover yet.
 */
export function FlightLounges({ item }: { item: ItineraryItem }) {
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  const info = flightLounges(item);
  if (!info?.from) return null;
  const hasWallet = !!wallet && walletSize(wallet) > 0;
  const found = loungesFor(info.from.code, hasWallet ? wallet : null, info.flight);
  if (!found || !found.lounges.length) return null;
  const yours = found.lounges.filter((l) => l.access.yours);
  const code = info.from.code;

  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="small" themeColor="textSecondary">
        Lounges at {code}
      </ThemedText>
      {yours.length > 0 ? (
        yours.slice(0, 3).map(({ lounge, access }) => (
          <Link key={lounge.id} href={`/lounges/${lounge.id}`}>
            <ThemedText type="small">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                ✓{' '}
              </ThemedText>
              <ThemedText type="small" style={{ textDecorationLine: 'underline' }}>
                {lounge.name}
              </ThemedText>{' '}
              · {lounge.terminal}
              <ThemedText type="small" themeColor="textSecondary">
                {' '}
                · {access.yours}
                {access.condition ? `, ${access.condition}` : ''}
              </ThemedText>
            </ThemedText>
          </Link>
        ))
      ) : (
        <ThemedText type="small">
          {found.lounges.length} {found.lounges.length === 1 ? 'lounge' : 'lounges'}
          <ThemedText type="small" themeColor="textSecondary">
            {hasWallet ? ', none with your cards or status on this flight' : ''}
          </ThemedText>
        </ThemedText>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
        <Link href={{ pathname: '/lounges', params: { airport: code } }}>
          <ThemedText type="small" style={{ color: Accent }}>
            All lounges at {code} →
          </ThemedText>
        </Link>
        {user && !hasWallet ? (
          <Link href="/wallet">
            <ThemedText type="small" style={{ color: Accent }}>
              Add your cards to see which you can use →
            </ThemedText>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

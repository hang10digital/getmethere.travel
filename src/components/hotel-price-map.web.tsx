import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { useScheme } from '@/lib/color-scheme';
import { stay22MapUrl } from '@/lib/affiliate';

/**
 * Stay22's map of hotels and rentals around a place, with live prices from Booking.com, Expedia,
 * Vrbo and others. Bookings through it earn a commission under our Stay22 ID. Quiet: our accent
 * colour, no settings, language or currency pickers, and the map style follows light or dark mode.
 */
export function HotelPriceMap({ place, checkIn, checkOut, height = 460 }: { place: string; checkIn?: string; checkOut?: string; height?: number }) {
  const scheme = useScheme();
  const src = stay22MapUrl(place, { checkIn, checkOut, dark: scheme === 'dark' });
  if (!src) return null;
  return (
    <View style={[styles.frame, { height }]}>
      {createElement('iframe', {
        src,
        title: `Hotel prices in ${place}`,
        loading: 'lazy',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', height: 460, borderRadius: 18, overflow: 'hidden', backgroundColor: '#e8eef0' },
});

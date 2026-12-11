import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { airlineCode, airlineLogoUrl } from '@/lib/airlines';
import { subtypeOf } from '@/lib/item-types';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

/** An item's icon: the airline's logo for flights, otherwise its type's emoji. */
export function ItemIcon({ item, size = 22 }: { item: ItineraryItem; size?: number }) {
  const code = airlineCode(item);
  const [failed, setFailed] = useState<string | null>(null);
  if (code && failed !== code) {
    return (
      <View style={[styles.logo, { width: size * 1.45, height: size * 1.45, borderRadius: size }]}>
        <Image
          source={{ uri: airlineLogoUrl(code) }}
          style={{ width: size * 1.15, height: size * 1.15 }}
          contentFit="contain"
          accessibilityLabel={item.details.airline ?? code}
          onError={() => setFailed(code)}
        />
      </View>
    );
  }
  return <ThemedText style={{ fontSize: size, lineHeight: size * 1.3 }}>{subtypeOf(item.category, item.subtype).icon}</ThemedText>;
}

const styles = StyleSheet.create({
  logo: { backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});

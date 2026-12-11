import { Pressable, View } from 'react-native';

import { ThemedText } from './themed-text';

const GOLD = '#F2B01E';

/** Five stars. Pass `onChange` to let people tap a rating. */
export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: onChange ? 4 : 1 }} accessibilityLabel={`${Math.round(value)} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <ThemedText key={n} style={{ fontSize: size, lineHeight: size * 1.2, color: n <= Math.round(value) ? GOLD : '#C9CED3' }}>
            ★
          </ThemedText>
        );
        return onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${n} stars`}>
            {star}
          </Pressable>
        ) : (
          star
        );
      })}
    </View>
  );
}

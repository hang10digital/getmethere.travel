import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/** The quiet "Move to itinerary" action on an idea. `light` for over a photo. */
export function MoveToItinerary({ onPress, light, label = 'Move to itinerary' }: { onPress: () => void; light?: boolean; label?: string }) {
  const theme = useTheme();
  const color = light ? '#11181C' : theme.text;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel="Move to itinerary"
      style={({ pressed }) => [
        styles.move,
        light ? styles.moveLight : { borderColor: theme.backgroundSelected, backgroundColor: theme.background },
        pressed && { opacity: 0.75 },
      ]}>
      <LineIcon name="calendarPlus" color={color} size={14} />
      <ThemedText type="small" style={{ color, fontWeight: '600', fontSize: 13 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  move: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  moveLight: { borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.92)' },
});

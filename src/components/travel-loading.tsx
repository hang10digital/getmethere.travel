import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

const TRACK = 200;

/**
 * A calm loading state: a little plane glides along a dotted route between two pins.
 * Shown while a page is still finding out what it is showing, so nothing flashes "not found".
 */
export function TravelLoading({ label = 'Getting there…' }: { label?: string }) {
  const theme = useTheme();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [t]);
  const x = t.interpolate({ inputRange: [0, 1], outputRange: [0, TRACK - 24] });
  const lift = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -10, 0] });
  const fade = t.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] });
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={[styles.track, { width: TRACK }]}>
        <View style={[styles.pin, { backgroundColor: Accent }]} />
        <View style={[styles.dots, { borderColor: theme.textSecondary }]} />
        <View style={[styles.pin, { backgroundColor: Accent, marginLeft: 'auto' }]} />
        <Animated.Text style={[styles.plane, { opacity: fade, transform: [{ translateX: x }, { translateY: lift }] }]}>✈️</Animated.Text>
      </View>
      <ThemedText themeColor="textSecondary" type="small">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, paddingVertical: 96 },
  track: { height: 40, flexDirection: 'row', alignItems: 'center' },
  pin: { width: 10, height: 10, borderRadius: 5 },
  dots: { flex: 1, borderTopWidth: 2, borderStyle: 'dotted', marginHorizontal: 6, opacity: 0.4 },
  plane: { position: 'absolute', left: 0, top: 4, fontSize: 22 },
});

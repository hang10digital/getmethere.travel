import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from './themed-text';

/**
 * A small dark label that appears while the pointer rests on something (web), for quiet icons that
 * carry no words: "Saved by 4 travellers", "Best in the morning". Screen readers get the same words.
 * Phones have no hover, so the label is only ever extra: nothing depends on seeing it.
 */
export function HoverHint({
  label,
  children,
  below,
  align = 'left',
  style,
}: {
  label: string;
  children: React.ReactNode;
  /** Show the label under the icon instead of above it (e.g. at the top of a photo). */
  below?: boolean;
  align?: 'left' | 'right';
  style?: StyleProp<ViewStyle>;
}) {
  const [on, setOn] = useState(false);
  if (Platform.OS !== 'web') {
    return (
      <View style={style} accessible accessibilityLabel={label}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      onHoverIn={() => setOn(true)}
      onHoverOut={() => setOn(false)}
      accessible
      accessibilityLabel={label}
      // Not a button: it only shows words, so it shouldn't take a tap or the keyboard focus.
      focusable={false}
      style={[style, on && { zIndex: 20 }]}>
      {children}
      {on ? (
        <View
          pointerEvents="none"
          style={[styles.bubble, below ? { top: '100%', marginTop: 6 } : { bottom: '100%', marginBottom: 6 }, align === 'right' ? { right: 0 } : { left: 0 }]}>
          <ThemedText style={styles.text}>{label}</ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: { position: 'absolute', backgroundColor: 'rgba(20,20,20,0.92)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, width: 'max-content' as never, maxWidth: 240 },
  text: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '500' },
});

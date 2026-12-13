import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from './themed-text';

/**
 * A small dark label that appears while the pointer rests on something (web), for quiet icons that
 * carry no words: "Saved by 4 travellers", "Best in the morning". Screen readers get the same words.
 * Phones have no hover, so the label is only ever extra: nothing depends on seeing it.
 * The label is drawn on the page itself (a portal), so a neighbouring card or a clipped photo can't cover it.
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
  const [box, setBox] = useState<DOMRect | null>(null);
  const ref = useRef<HTMLElement | null>(null);
  // A scroll would leave the label behind, so hide it.
  useEffect(() => {
    if (!box) return;
    const hide = () => setBox(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [box]);
  if (Platform.OS !== 'web') {
    return (
      <View style={style} accessible accessibilityLabel={label}>
        {children}
      </View>
    );
  }
  const show = () => {
    const el = ref.current;
    if (el?.getBoundingClientRect) setBox(el.getBoundingClientRect());
  };
  const edge = 8;
  const width = typeof window !== 'undefined' ? window.innerWidth : 0;
  return (
    // A plain view with pointer events, so hovering a button inside it (save, copy) still shows the label.
    <View
      ref={ref as never}
      {...({ onPointerEnter: show, onPointerLeave: () => setBox(null) } as object)}
      accessibilityLabel={label}
      style={style}>
      {children}
      {box && typeof document !== 'undefined'
        ? createPortal(
            <View
              pointerEvents="none"
              style={[
                styles.bubble,
                below ? { top: box.bottom + 6 } : { bottom: window.innerHeight - box.top + 6 },
                // Line up with the icon's left (or right) edge, kept inside the window.
                align === 'right' ? { right: Math.max(edge, width - box.right) } : { left: Math.max(edge, Math.min(box.left, width - 280 - edge)) },
              ]}>
              <ThemedText style={styles.text}>{label}</ThemedText>
            </View>,
            document.body,
          )
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { position: 'fixed' as never, zIndex: 10000, backgroundColor: 'rgba(20,20,20,0.92)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, width: 'max-content' as never, maxWidth: 280 },
  text: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '500' },
});

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

/**
 * A small ⓘ that explains a line ("Live flight prices": how many a month, what happens after).
 * Unlike HoverHint it works without a mouse: hovering shows it on a computer, and a tap opens it
 * (and a tap anywhere else closes it) on phones and touch screens. In the app a tap shows it in a small card.
 */
export function InfoHint({ label, size = 15 }: { label: string; size?: number }) {
  const [box, setBox] = useState<DOMRect | null>(null);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLElement | null>(null);

  // On the web: a scroll would leave the label behind, and a tap anywhere else closes it.
  useEffect(() => {
    if (Platform.OS !== 'web' || !box) return;
    const hide = () => {
      setBox(null);
      setPinned(false);
    };
    const away = (e: PointerEvent) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      hide();
    };
    window.addEventListener('scroll', hide, true);
    document.addEventListener('pointerdown', away, true);
    return () => {
      window.removeEventListener('scroll', hide, true);
      document.removeEventListener('pointerdown', away, true);
    };
  }, [box]);

  const icon = (
    <ThemedText themeColor="textSecondary" style={{ fontSize: size, lineHeight: size + 4, opacity: 0.75 }}>
      ⓘ
    </ThemedText>
  );

  if (Platform.OS !== 'web') {
    return (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} onPress={() => setPinned(true)}>
          {icon}
        </Pressable>
        <Modal transparent visible={pinned} animationType="fade" onRequestClose={() => setPinned(false)}>
          <Pressable style={styles.scrim} onPress={() => setPinned(false)}>
            <View style={[styles.bubble, styles.card]}>
              <ThemedText style={styles.text}>{label}</ThemedText>
            </View>
          </Pressable>
        </Modal>
      </>
    );
  }

  const measure = () => ref.current?.getBoundingClientRect?.() ?? null;
  const edge = 8;
  const width = typeof window !== 'undefined' ? window.innerWidth : 0;
  const mouse = (e: unknown) => (e as { nativeEvent?: { pointerType?: string } }).nativeEvent?.pointerType === 'mouse';
  return (
    <View
      ref={ref as never}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...({
        tabIndex: 0,
        onPointerEnter: (e: unknown) => mouse(e) && setBox(measure()),
        onPointerLeave: (e: unknown) => mouse(e) && !pinned && setBox(null),
        onFocus: () => setBox(measure()),
        onBlur: () => !pinned && setBox(null),
        onClick: () => {
          if (pinned) {
            setPinned(false);
            setBox(null);
          } else {
            setPinned(true);
            setBox(measure());
          }
        },
      } as object)}
      style={styles.hit}>
      {icon}
      {box && typeof document !== 'undefined'
        ? createPortal(
            <View
              pointerEvents="none"
              style={[
                styles.bubble,
                { bottom: window.innerHeight - box.top + 6 },
                { left: Math.max(edge, Math.min(box.left - 12, width - 260 - edge)) },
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
  hit: { cursor: 'pointer' as never, paddingHorizontal: 2, alignSelf: 'flex-start' },
  bubble: { position: 'fixed' as never, zIndex: 10000, backgroundColor: 'rgba(20,20,20,0.94)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, width: 'max-content' as never, maxWidth: 260 },
  card: { position: 'relative' as never, maxWidth: 300, width: undefined },
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.2)' },
  text: { color: '#ffffff', fontSize: 13, lineHeight: 18, fontWeight: '500' },
});

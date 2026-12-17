import { useCallback, useEffect, useMemo, useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * Swipe down to close, for every sheet that slides up from the bottom on phones (Mark, 2026-12-16).
 * `const swipe = useSwipeDown(onClose)` then `ref={swipe}` on the sheet's own box (a View, Pressable or
 * ScrollView). The sheet follows the finger down, closes past a quarter of its height (or a quick flick),
 * and springs back otherwise. A drag that starts inside a list that isn't scrolled to its top scrolls the
 * list as usual, and sideways drags (chip rows) are left alone. Tapping outside still closes it too.
 * Web works on the whole sheet; the phone apps use the grab bar (SheetGrab with `onClose`).
 */
export function useSwipeDown(onClose: () => void, enabled = true) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const detach = useRef<(() => void) | null>(null);
  return useCallback(
    (inst: unknown) => {
      detach.current?.();
      detach.current = null;
      if (Platform.OS !== 'web' || !enabled || !inst) return;
      const node = domNode(inst);
      if (node) detach.current = attach(node, () => close.current());
    },
    [enabled],
  );
}

function domNode(inst: unknown): HTMLElement | null {
  if (typeof HTMLElement !== 'undefined' && inst instanceof HTMLElement) return inst;
  const s = inst as { getScrollableNode?: () => unknown };
  const n = s?.getScrollableNode?.();
  return typeof HTMLElement !== 'undefined' && n instanceof HTMLElement ? n : null;
}

function attach(node: HTMLElement, onClose: () => void) {
  let startX = 0;
  let startY = 0;
  let startT = 0;
  let dy = 0;
  let decided = false;
  let dragging = false;
  let blocked = false;
  let closing = false;
  node.style.overscrollBehavior = 'contain';

  // Anything between the finger and the sheet (or the sheet itself) that is scrolled down, or a slider.
  const busy = (t: EventTarget | null) => {
    for (let el = t as HTMLElement | null; el; el = el.parentElement) {
      if (el.scrollTop > 0) return true;
      if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range') return true;
      if (el === node) break;
    }
    return false;
  };
  const move = (y: number, ms: number) => {
    node.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : 'none';
    node.style.transform = y ? `translateY(${y}px)` : '';
  };

  const onStart = (e: TouchEvent) => {
    if (closing || e.touches.length !== 1) {
      blocked = true;
      return;
    }
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startT = Date.now();
    dy = 0;
    decided = false;
    dragging = false;
    blocked = busy(e.target);
  };
  const onMove = (e: TouchEvent) => {
    if (blocked || closing) return;
    const t = e.touches[0];
    const y = t.clientY - startY;
    const x = t.clientX - startX;
    if (!decided) {
      if (Math.abs(y) < 6 && Math.abs(x) < 6) return;
      decided = true;
      dragging = y > 0 && Math.abs(y) > Math.abs(x) * 1.2;
    }
    if (!dragging) return;
    if (e.cancelable) e.preventDefault();
    dy = Math.max(0, y);
    move(dy, 0);
  };
  const onEnd = () => {
    if (!dragging || closing) return;
    dragging = false;
    const h = node.getBoundingClientRect().height || 400;
    const speed = dy / Math.max(1, Date.now() - startT);
    if (dy > Math.min(140, h * 0.25) || (speed > 0.6 && dy > 30)) {
      closing = true;
      move(h + 40, 180);
      setTimeout(() => {
        onClose();
        // In case the sheet stays mounted (a hidden Modal), it opens in place next time.
        setTimeout(() => {
          closing = false;
          move(0, 0);
        }, 400);
      }, 170);
    } else move(0, 200);
  };

  node.addEventListener('touchstart', onStart, { passive: true });
  node.addEventListener('touchmove', onMove, { passive: false });
  node.addEventListener('touchend', onEnd);
  node.addEventListener('touchcancel', onEnd);
  return () => {
    node.removeEventListener('touchstart', onStart);
    node.removeEventListener('touchmove', onMove);
    node.removeEventListener('touchend', onEnd);
    node.removeEventListener('touchcancel', onEnd);
  };
}

/**
 * The small grab bar at the top of a bottom sheet, the sign that it swipes down. `onClose` makes the bar
 * itself draggable in the phone apps (web drags the whole sheet through useSwipeDown). `light` for a bar
 * over the dark backdrop rather than on the sheet.
 */
export function SheetGrab({ onClose, light, style }: { onClose?: () => void; light?: boolean; style?: ViewStyle }) {
  const theme = useTheme();
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 60 || g.vy > 0.6) onClose?.();
        },
      }),
    [onClose],
  );
  return (
    <View style={[styles.hit, style]} {...(Platform.OS !== 'web' && onClose ? pan.panHandlers : null)} accessibilityElementsHidden importantForAccessibility="no">
      <View style={[styles.bar, { backgroundColor: light ? 'rgba(255,255,255,0.75)' : theme.backgroundSelected }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { alignSelf: 'stretch', alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  bar: { width: 40, height: 5, borderRadius: 3 },
});

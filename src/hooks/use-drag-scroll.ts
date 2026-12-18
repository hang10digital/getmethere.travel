import { useEffect, type RefObject } from 'react';
import { Platform, type ScrollViewInstance } from 'react-native';

/**
 * Lets a mouse drag a sideways ScrollView, like a finger does on a phone (web only; touch and trackpad
 * already scroll). Dragging past a few pixels moves the row, snapping is paused while it moves and comes
 * back on release so the row settles on a card edge, and the click that ends a drag is swallowed so a
 * card is never opened by accident.
 */
export function useDragScroll(ref: RefObject<ScrollViewInstance | null>, enabled = true) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled) return;
    const node = (ref.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!node) return;
    let startX = 0;
    let startLeft = 0;
    let down = false;
    let moved = false;
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = node.scrollLeft;
    };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) {
        moved = true;
        node.style.scrollSnapType = 'none';
        node.style.cursor = 'grabbing';
        node.style.userSelect = 'none';
      }
      node.scrollLeft = startLeft - dx;
      e.preventDefault();
    };
    const end = () => {
      if (!down) return;
      down = false;
      if (moved) {
        node.style.scrollSnapType = '';
        node.style.cursor = '';
        node.style.userSelect = '';
      }
    };
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    // Stop the browser's own drag of images and links, which would fight the row.
    const onDragStart = (e: Event) => e.preventDefault();
    node.addEventListener('mousedown', onDown);
    node.addEventListener('click', onClick, true);
    node.addEventListener('dragstart', onDragStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', end);
    return () => {
      node.removeEventListener('mousedown', onDown);
      node.removeEventListener('click', onClick, true);
      node.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', end);
    };
  }, [ref, enabled]);
}

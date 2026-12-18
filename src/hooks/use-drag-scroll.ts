import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Lets a mouse drag any sideways-scrolling row (card rows, chip rows, tab rows), like a finger does on a
 * phone. Web only; touch and trackpad already scroll. Installed once at the root: on mouse-down it finds
 * the nearest sideways-scrollable parent. Dragging past a few pixels moves the row, snapping is paused
 * while it moves and comes back on release so the row settles on a card edge, and the click that ends a
 * drag is swallowed so a card is never opened by accident.
 */
export function useDragScroll() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let node: HTMLElement | null = null;
    let startX = 0;
    let startLeft = 0;
    let moved = false;
    const scrollable = (from: EventTarget | null): HTMLElement | null => {
      let el = from instanceof HTMLElement ? from : null;
      while (el && el !== document.body) {
        const ox = getComputedStyle(el).overflowX;
        if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 2) return el;
        el = el.parentElement;
      }
      return null;
    };
    let downX = 0;
    let wasDrag = false;
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      downX = e.clientX;
      wasDrag = false;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
      node = scrollable(e.target);
      moved = false;
      if (node) {
        startX = e.clientX;
        startLeft = node.scrollLeft;
      }
    };
    const onMove = (e: MouseEvent) => {
      if (!node) return;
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
    const end = (e: MouseEvent) => {
      wasDrag = Math.abs(e.clientX - downX) > 5;
      if (node && moved) {
        node.style.scrollSnapType = '';
        node.style.cursor = '';
        node.style.userSelect = '';
      }
      node = null;
    };
    const onClick = (e: MouseEvent) => {
      // A mouse press that travelled sideways was a drag (a row, or the Home slider), not a click.
      if (wasDrag || moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
        wasDrag = false;
      }
    };
    // Stop the browser's own drag of images and links, which would fight the row.
    const onDragStart = (e: Event) => {
      if (scrollable(e.target) || (e.target as HTMLElement).closest?.('[aria-label="Featured"]')) e.preventDefault();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('click', onClick, true);
    document.addEventListener('dragstart', onDragStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', end);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', end);
    };
  }, []);
}

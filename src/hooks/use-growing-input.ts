import { useLayoutEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Platform, TextInput, type TextInputContentSizeChangeEvent } from 'react-native';

/**
 * A question box (pass its ref) that starts small and grows with what's in it, up to `max` px, then scrolls.
 * Pass the box's text as `value`: on web the box is measured from the textarea itself every time the text
 * changes, typed or not (voice, live words while talking, idea chips). `grow()` measures again by hand (e.g.
 * after the box changes width). Native uses onContentSizeChange.
 *
 * Measuring after a setTimeout alone wasn't enough: text set from a voice answer is drawn by React later than
 * a key press, so the box was measured before the new words were in it and stayed one line (Dec 2026).
 */
export function useGrowingInput(ref: RefObject<ComponentRef<typeof TextInput> | null>, min: number, max: number, value?: string) {
  const [height, setHeight] = useState(min);
  const fit = (h: number) => Math.min(max, Math.max(min, Math.ceil(h)));
  const measure = () => {
    const el = ref.current as unknown as HTMLTextAreaElement | null;
    if (!el || typeof el.scrollHeight !== 'number' || !el.style) return;
    if (!el.value) return setHeight(min);
    // A textarea's scrollHeight never drops below its current height, so measure it at its smallest
    // (otherwise the box stays tall after a long question is sent or deleted).
    const was = el.style.height;
    el.style.height = `${min}px`;
    const h = el.scrollHeight;
    el.style.height = was;
    setHeight(fit(h));
  };
  const measureRef = useRef(measure);
  useLayoutEffect(() => {
    measureRef.current = measure;
  });
  // Right after the new text is in the page, before it's painted: no one-line flash, no inner scroll.
  useLayoutEffect(() => {
    if (Platform.OS === 'web' && value !== undefined) measureRef.current();
  }, [value]);
  const grow = () => {
    if (Platform.OS !== 'web') return;
    setTimeout(measure, 0);
  };
  const onContentSizeChange =
    Platform.OS === 'web' ? undefined : (e: TextInputContentSizeChangeEvent) => setHeight(fit(e.nativeEvent.contentSize.height));
  return { height, grow, reset: () => setHeight(min), onContentSizeChange };
}

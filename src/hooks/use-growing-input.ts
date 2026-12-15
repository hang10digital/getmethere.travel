import { useState, type ComponentRef, type RefObject } from 'react';
import { Platform, TextInput, type TextInputContentSizeChangeEvent } from 'react-native';

/**
 * A question box (pass its ref) that starts small and grows with what's in it, up to `max` px, then scrolls.
 * Call `grow()` after every change to the text, typed or not (voice input, idea chips): on web the box is
 * measured from the textarea itself, so text set from code grows it too. Native uses onContentSizeChange.
 */
export function useGrowingInput(ref: RefObject<ComponentRef<typeof TextInput> | null>, min: number, max: number) {
  const [height, setHeight] = useState(min);
  const fit = (h: number) => Math.min(max, Math.max(min, Math.ceil(h)));
  const grow = () => {
    if (Platform.OS !== 'web') return;
    // After the new text is drawn. A textarea's scrollHeight never drops below its current height, so
    // measure it at its smallest (otherwise the box stays tall after a long question is sent or deleted).
    setTimeout(() => {
      const el = ref.current as unknown as HTMLTextAreaElement | null;
      if (!el || typeof el.scrollHeight !== 'number' || !el.style) return;
      if (!el.value) return setHeight(min);
      const was = el.style.height;
      el.style.height = `${min}px`;
      const h = el.scrollHeight;
      el.style.height = was;
      setHeight(fit(h));
    }, 0);
  };
  const onContentSizeChange =
    Platform.OS === 'web' ? undefined : (e: TextInputContentSizeChangeEvent) => setHeight(fit(e.nativeEvent.contentSize.height));
  return { height, grow, reset: () => setHeight(min), onContentSizeChange };
}

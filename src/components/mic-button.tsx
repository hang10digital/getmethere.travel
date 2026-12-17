import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { useTheme } from '@/hooks/use-theme';
import { dictationSupported, useDictation } from '@/lib/dictation';

/**
 * The one mic for every Ask AI / AI planner box: tap, talk, and the words land in the box as they're heard
 * (free, no credits). Shows only where the browser can turn speech into text. `onText` gets the whole new
 * text for the box. Put `mic` beside the input and show `error` (if any) under it; call `stop()` when sending.
 */
export function useMic(text: string, onText: (t: string) => void, opts: { disabled?: boolean; size?: number } = {}) {
  const theme = useTheme();
  const [canTalk] = useState(dictationSupported);
  const dictation = useDictation(onText);
  const size = opts.size ?? 40;
  const mic = canTalk ? (
    <Pressable
      onPress={() => (dictation.listening ? dictation.stop() : dictation.start(text))}
      disabled={opts.disabled}
      accessibilityRole="button"
      accessibilityLabel={dictation.listening ? 'Stop listening' : 'Ask by voice'}
      hitSlop={6}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: dictation.listening ? '#E5484D' : hovered ? theme.backgroundSelected : 'transparent' },
      ]}>
      <LineIcon name="mic" color={dictation.listening ? '#ffffff' : theme.textSecondary} size={size > 34 ? 20 : 18} />
    </Pressable>
  ) : null;
  return { mic, listening: dictation.listening, error: dictation.error, stop: dictation.stop };
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
});

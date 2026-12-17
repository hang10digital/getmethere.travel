import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { useTheme } from '@/hooks/use-theme';
import { dictationSupported, useDictation } from '@/lib/dictation';
import { voiceAvailable, useVoice } from '@/lib/voice';

const RED = '#E5484D';

/**
 * The one mic for every Ask AI / AI planner box. Two ways it can work:
 *  - Voice (signed in, lib/voice.ts): like Claude's app. Tap, talk (pauses are fine), tap again; the clip
 *    is written out by a speech model in a second or so and lands in the box. A ring shows it hears you.
 *    Counts against the plan's free voice questions, then Travel credits.
 *  - Browser dictation (lib/dictation.ts): free, words appear as they're heard. Used when signed out, when
 *    no speech service is set up, or once the month's voice questions and credits are gone.
 * Shows only where one of them works. `onText` gets the whole new text for the box. Put `mic` beside the
 * input and show `error` (if any) under it; call `stop()` when sending (a clip still recording is dropped).
 */
export function useMic(text: string, onText: (t: string) => void, opts: { disabled?: boolean; size?: number } = {}) {
  const theme = useTheme();
  const [canDictate] = useState(dictationSupported);
  const [server, setServer] = useState(false);
  useEffect(() => {
    let live = true;
    voiceAvailable().then((ok) => live && setServer(ok));
    return () => {
      live = false;
    };
  }, []);
  const dictation = useDictation(onText);
  const voice = useVoice(onText, () => setServer(false));
  const size = opts.size ?? 40;

  const recording = server ? voice.state === 'recording' : dictation.listening;
  const working = server && voice.state === 'transcribing';
  const press = () => {
    if (server) {
      if (voice.state === 'recording') voice.stop();
      else if (voice.state === 'idle') void voice.start(text);
    } else if (dictation.listening) dictation.stop();
    else dictation.start(text);
  };

  const mic =
    server || canDictate ? (
      <Pressable
        onPress={press}
        disabled={opts.disabled || working}
        accessibilityRole="button"
        accessibilityLabel={working ? 'Writing out what you said' : recording ? 'Stop and use what I said' : 'Ask by voice'}
        hitSlop={6}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.btn,
          { width: size, height: size, borderRadius: size / 2 },
          { backgroundColor: recording ? RED : hovered ? theme.backgroundSelected : 'transparent' },
        ]}>
        {recording && server ? (
          // Grows with your voice, so it's clear the mic hears you.
          <View
            pointerEvents="none"
            style={[styles.ring, { borderRadius: size, borderColor: RED, transform: [{ scale: 1.05 + voice.level * 0.45 }], opacity: 0.25 + voice.level * 0.5 }]}
          />
        ) : null}
        {working ? (
          <ActivityIndicator size="small" color={theme.textSecondary} />
        ) : recording && server ? (
          <View style={[styles.stop, { width: size > 34 ? 14 : 12, height: size > 34 ? 14 : 12 }]} />
        ) : (
          <LineIcon name="mic" color={recording ? '#ffffff' : theme.textSecondary} size={size > 34 ? 20 : 18} />
        )}
      </Pressable>
    ) : null;

  return {
    mic,
    /** True while the mic is taking in speech (for "Listening…" placeholders). */
    listening: recording,
    /** True while a voice clip is being written out. */
    transcribing: working,
    error: server ? voice.error : (dictation.error ?? voice.error),
    stop: () => (server ? voice.cancel() : dictation.stop()),
  };
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 3 },
  stop: { backgroundColor: '#ffffff', borderRadius: 3 },
});

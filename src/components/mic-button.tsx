import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { useTheme } from '@/hooks/use-theme';
import { dictationSupported, useDictation } from '@/lib/dictation';
import { voiceAvailable, useVoice, type VoiceMeter } from '@/lib/voice';

const RED = '#E5484D';

/**
 * The one mic for every Ask AI / AI planner box. Two ways it can work:
 *  - Voice (signed in, lib/voice.ts): like Claude's app. Tap, talk (pauses are fine), tap again. Words show
 *    up in the box every few seconds while you talk, and a moving sound bar beside the stop button shows it
 *    hears you; when you stop, the whole clip is written out again (more accurate) and replaces them.
 *    Counts against the plan's free voice questions, then Travel credits.
 *  - Browser dictation (lib/dictation.ts): free, words appear as they're heard. Used when signed out, when
 *    no speech service is set up, or once the month's voice questions and credits are gone.
 * Shows only where one of them works. `onText` gets the whole new text for the box. Put `mic` beside the
 * input and show `error` (if any) under it; call `stop()` when sending (a clip still recording is dropped).
 *
 * While a voice clip records, `wide` is true and `mic` becomes a full row (✕ to throw it away, the sound bar
 * across the width, stop), like Claude's app: add `micWide.box` to the box and `micWide.input` to the
 * input, so the words sit across the whole box on top and the bar wraps onto its own line with Send.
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
  // What was in the box when recording began: ✕ puts it back (dropping the words said since).
  const before = useRef('');

  const recording = server ? voice.state === 'recording' : dictation.listening;
  const working = server && voice.state === 'transcribing';
  const press = () => {
    if (server) {
      if (voice.state === 'recording') voice.stop();
      else if (voice.state === 'idle') {
        before.current = text;
        void voice.start(text);
      }
    } else if (dictation.listening) dictation.stop();
    else dictation.start(text);
  };

  const label = working ? 'Writing out what you said' : recording ? 'Stop and use what I said' : 'Ask by voice';
  const discard = () => {
    voice.cancel();
    onText(before.current);
  };
  const wide = recording && server;
  const mic = wide ? (
      // Recording: ✕, a sound bar across the box that moves with your voice, then stop (like Claude's app).
      <View style={styles.live}>
        <Pressable
          onPress={discard}
          accessibilityRole="button"
          accessibilityLabel="Cancel recording"
          hitSlop={6}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.btn, { width: size - 4, height: size - 4, borderRadius: size, backgroundColor: hovered ? theme.backgroundSelected : theme.backgroundElement }]}>
          <LineIcon name="x" color={theme.text} size={size > 34 ? 18 : 16} />
        </Pressable>
        <SoundBar meter={voice.meter} height={size - 14} color={theme.text} />
        <Pressable
          onPress={press}
          disabled={opts.disabled}
          accessibilityRole="button"
          accessibilityLabel={label}
          hitSlop={6}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.btn, { width: size - 6, height: size - 6, borderRadius: size, backgroundColor: RED, opacity: hovered ? 0.85 : 1 }]}>
          <View style={[styles.stop, { width: size > 34 ? 13 : 11, height: size > 34 ? 13 : 11 }]} />
        </Pressable>
      </View>
    ) : server || canDictate ? (
      <Pressable
        onPress={press}
        disabled={opts.disabled || working}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={6}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.btn,
          { width: size, height: size, borderRadius: size / 2 },
          { backgroundColor: recording ? RED : hovered ? theme.backgroundSelected : 'transparent' },
        ]}>
        {working ? (
          <ActivityIndicator size="small" color={theme.textSecondary} />
        ) : (
          <LineIcon name="mic" color={recording ? '#ffffff' : theme.textSecondary} size={size > 34 ? 20 : 18} />
        )}
      </Pressable>
    ) : null;

  return {
    mic,
    /** True while the mic is taking in speech (for "Listening…" placeholders). */
    listening: recording,
    /** True while `mic` is the full-width recording row (see `micWide`). */
    wide,
    /** True while a voice clip is being written out. */
    transcribing: working,
    error: server ? voice.error : (dictation.error ?? voice.error),
    stop: () => (server ? voice.cancel() : dictation.stop()),
  };
}

/** How often a new bar comes in from the right, and the most kept (enough for a wide desktop box). */
const STEP_MS = 90;
const KEEP = 160;
/** One bar plus the gap after it. */
const BAR_W = 5;

/**
 * The moving sound bar: recent loudness as bars that scroll in from the right across the space it's given,
 * so it's clear the mic hears you (and goes flat when it doesn't). Redraws on its own from the meter, not
 * the box around it.
 */
function SoundBar({ meter, height, color }: { meter: VoiceMeter; height: number; color: string }) {
  const [bars, setBars] = useState<number[]>(() => Array(KEEP).fill(0));
  const [count, setCount] = useState(18);
  useEffect(() => {
    let peak = 0;
    const off = meter.subscribe((v) => {
      if (v > peak) peak = v;
    });
    const tick = setInterval(() => {
      const v = Math.max(peak, meter.get() * 0.6);
      peak = 0;
      setBars((b) => [...b.slice(1), v]);
    }, STEP_MS);
    return () => {
      off();
      clearInterval(tick);
    };
  }, [meter]);
  return (
    <View
      onLayout={(e) => setCount(Math.max(6, Math.min(KEEP, Math.floor(e.nativeEvent.layout.width / BAR_W))))}
      style={[styles.bars, { height }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {bars.slice(-count).map((v, i) => (
        <View key={i} style={[styles.bar, { backgroundColor: color, height: Math.max(3, Math.round(Math.min(1, v * 1.4) * height)), opacity: v > 0.04 ? 0.9 : 0.35 }]} />
      ))}
    </View>
  );
}

/** Styles for a box while the mic is `wide`: the input takes the whole first line, the recording row wraps. */
export const micWide: { box: ViewStyle; input: ViewStyle } = {
  box: { flexWrap: 'wrap', alignItems: 'center' },
  input: { flexBasis: '100%', flexGrow: 1, flexShrink: 0, width: '100%', minHeight: 66 },
};

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  live: { flex: 1, minWidth: 150, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bars: { flex: 1, minWidth: 0, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
  bar: { width: 3, borderRadius: 2 },
  stop: { backgroundColor: '#ffffff', borderRadius: 3 },
});

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import type { ReelSlide } from '@/lib/trip-recap';

import { ThemedText } from './themed-text';

/** The tap zones cover the photo: no focus box around them (arrow keys move on the web). */
const noRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

/** How long each photo stays up. */
const SLIDE_MS = 4000;

/**
 * The recap's photo reel, played full screen like a story: each photo slowly zooms for a few seconds with
 * its name and day, bars at the top show where you are, tap the right side for the next, the left for the
 * one before, and hold (or Pause) to stop. It ends on `end` (the trip's numbers and a Share button).
 */
export function PhotoReel({ slides, start = 0, title, end, onClose }: { slides: ReelSlide[]; start?: number; title: string; end: ReactNode; onClose: () => void }) {
  const [at, setAt] = useState(start);
  const [paused, setPaused] = useState(false);
  const [{ progress, zoom, fade }] = useState(() => ({ progress: new Animated.Value(0), zoom: new Animated.Value(1), fade: new Animated.Value(0) }));
  const done = at >= slides.length;
  // Where the current photo's timer was when paused, so Play carries on instead of starting over.
  const left = useRef(SLIDE_MS);

  useEffect(() => {
    left.current = SLIDE_MS;
    progress.setValue(0);
    zoom.setValue(1);
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [at, progress, zoom, fade]);

  useEffect(() => {
    if (done || paused) return;
    const ms = left.current;
    const run = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(zoom, { toValue: 1.12, duration: ms, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    const started = Date.now();
    run.start(({ finished }) => {
      if (finished) setAt((n) => n + 1);
    });
    return () => {
      run.stop();
      left.current = Math.max(0, ms - (Date.now() - started));
    };
  }, [at, paused, done, progress, zoom]);

  // Keyboard on the web: arrows to move, space to pause, Escape to close.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setAt((n) => Math.min(slides.length, n + 1));
      else if (e.key === 'ArrowLeft') setAt((n) => Math.max(0, n - 1));
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length, onClose]);

  const slide = slides[Math.min(at, slides.length - 1)];
  // The next photo loads hidden, so moving on doesn't flash.
  const next = slides[at + 1];

  return (
    <Modal animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.stage} accessibilityLabel={`${title} photo reel`}>
        {done ? (
          <View style={styles.end}>{end}</View>
        ) : (
          <>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: zoom }] }]}>
              <Image source={{ uri: slide.url }} style={{ width: '100%', height: '100%' }} contentFit="cover" accessibilityLabel={slide.title} />
            </Animated.View>
            {next ? <Image source={{ uri: next.url }} style={styles.preload} /> : null}
            <View style={styles.shade} pointerEvents="none" />
            <View style={styles.caption} pointerEvents="none">
              <ThemedText type="smallBold" style={styles.kicker}>
                {slide.caption}
              </ThemedText>
              <ThemedText style={styles.slideTitle} numberOfLines={2}>
                {slide.title}
              </ThemedText>
            </View>
            {/* Tap zones: back on the left third, next on the rest; holding pauses. */}
            <View style={styles.zones}>
              <Pressable
                style={[{ flex: 1 }, noRing]}
                onPress={() => setAt((n) => Math.max(0, n - 1))}
                onLongPress={() => setPaused(true)}
                onPressOut={() => paused && setPaused(false)}
                accessibilityLabel="Previous photo"
              />
              <Pressable
                style={[{ flex: 2 }, noRing]}
                onPress={() => setAt((n) => n + 1)}
                onLongPress={() => setPaused(true)}
                onPressOut={() => paused && setPaused(false)}
                accessibilityLabel="Next photo"
              />
            </View>
          </>
        )}

        <View style={styles.top}>
          <View style={styles.bars}>
            {slides.map((s, i) => (
              <View key={s.key} style={styles.bar}>
                {i < at ? (
                  <View style={[styles.fill, { width: '100%' }]} />
                ) : i === at ? (
                  <Animated.View style={[styles.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
                ) : null}
              </View>
            ))}
          </View>
          <View style={styles.topRow}>
            <ThemedText type="smallBold" style={{ color: '#fff', flex: 1 }} numberOfLines={1}>
              {title}
            </ThemedText>
            {!done ? (
              <Pressable onPress={() => setPaused((p) => !p)} hitSlop={10} accessibilityRole="button" accessibilityLabel={paused ? 'Play' : 'Pause'}>
                <ThemedText type="smallBold" style={styles.control}>
                  {paused ? '▶ Play' : '❚❚ Pause'}
                </ThemedText>
              </Pressable>
            ) : (
              <Pressable onPress={() => setAt(0)} hitSlop={10} accessibilityRole="button">
                <ThemedText type="smallBold" style={styles.control}>
                  ↻ Watch again
                </ThemedText>
              </Pressable>
            )}
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <ThemedText type="smallBold" style={styles.control}>
                ✕
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  preload: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%', backgroundColor: 'transparent', ...(Platform.OS === 'web' ? ({ backgroundImage: 'linear-gradient(transparent, rgba(0,0,0,0.75))' } as object) : { backgroundColor: 'rgba(0,0,0,0.3)' }) },
  caption: { position: 'absolute', left: Spacing.four, right: Spacing.four, bottom: Spacing.six, gap: Spacing.one, maxWidth: 720 },
  kicker: { color: Accent, textTransform: 'uppercase', letterSpacing: 1.5 },
  slideTitle: { color: '#fff', fontSize: 30, lineHeight: 36, fontWeight: '800' },
  zones: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', top: 70 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, padding: Spacing.three, gap: Spacing.two },
  bars: { flexDirection: 'row', gap: 4, maxWidth: 900, width: '100%', alignSelf: 'center' },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  fill: { height: 3, backgroundColor: '#fff' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, maxWidth: 900, width: '100%', alignSelf: 'center' },
  control: { color: '#fff' },
  end: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
});

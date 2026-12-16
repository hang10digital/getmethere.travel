import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import type { ReelSlide } from '@/lib/trip-recap';

import { ThemedText } from './themed-text';

/** The tap zones cover the screen: no focus box around them (arrow keys move on the web). */
const noRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

/** How long each screen stays up unless it says otherwise. */
const SLIDE_MS = 4000;

/** One screen of a story: an optional photo behind it (slowly zooming) and what's on it. */
export type StorySlide = {
  key: string;
  photo?: string;
  /** A colour behind screens without a photo. */
  tint?: string;
  /** Darken the photo more, for screens with a lot of text. */
  dim?: boolean;
  body: ReactNode;
  ms?: number;
};

/**
 * A story played full screen, like Instagram or Spotify Wrapped: each screen for a few seconds, bars at
 * the top show where you are, tap the right side for the next and the left for the one before, hold (or
 * Pause) to stop, arrow keys and space on a computer. Ends on `end`. `frame` keeps it phone-shaped on a
 * big screen (9:16 in the middle) instead of filling the window.
 */
export function StoryPlayer({
  slides,
  start = 0,
  title,
  end,
  frame,
  onClose,
}: {
  slides: StorySlide[];
  start?: number;
  title: string;
  end: ReactNode;
  frame?: boolean;
  onClose: () => void;
}) {
  const [at, setAt] = useState(start);
  const [paused, setPaused] = useState(false);
  const [{ progress, zoom, fade }] = useState(() => ({ progress: new Animated.Value(0), zoom: new Animated.Value(1), fade: new Animated.Value(0) }));
  const done = at >= slides.length;
  const slide = slides[Math.min(at, slides.length - 1)];
  const slideMs = slide?.ms ?? SLIDE_MS;
  // Where the current screen's timer was when paused, so Play carries on instead of starting over.
  const left = useRef(slideMs);
  const { width, height } = useWindowDimensions();
  const native = Platform.OS !== 'web';

  useEffect(() => {
    left.current = slideMs;
    progress.setValue(0);
    zoom.setValue(1);
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: native }).start();
  }, [at, slideMs, progress, zoom, fade, native]);

  useEffect(() => {
    if (done || paused) return;
    const ms = left.current;
    const run = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(zoom, { toValue: 1.12, duration: ms, easing: Easing.linear, useNativeDriver: native }),
    ]);
    const started = Date.now();
    run.start(({ finished }) => {
      if (finished) setAt((n) => n + 1);
    });
    return () => {
      run.stop();
      left.current = Math.max(0, ms - (Date.now() - started));
    };
  }, [at, paused, done, progress, zoom, native]);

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

  // The next photo loads hidden, so moving on doesn't flash.
  const next = slides[at + 1]?.photo;
  const stageW = frame ? Math.min(width, Math.round((height * 9) / 16)) : width;

  return (
    <Modal animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.backdrop}>
        <View style={[styles.stage, { width: stageW, backgroundColor: slide?.tint ?? '#000' }]} accessibilityLabel={title}>
          {done ? (
            <View style={styles.end}>{end}</View>
          ) : (
            <>
              {slide.photo ? (
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: zoom }] }]}>
                  <Image source={{ uri: slide.photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                </Animated.View>
              ) : null}
              {next ? <Image source={{ uri: next }} style={styles.preload} /> : null}
              {slide.photo ? <View style={[styles.shade, slide.dim && styles.shadeDim]} pointerEvents="none" /> : null}
              <Animated.View
                style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}
                pointerEvents="box-none">
                {slide.body}
              </Animated.View>
              {/* Tap zones: back on the left third, next on the rest; holding pauses. */}
              <View style={styles.zones}>
                <Pressable
                  style={[{ flex: 1 }, noRing]}
                  onPress={() => setAt((n) => Math.max(0, n - 1))}
                  onLongPress={() => setPaused(true)}
                  onPressOut={() => paused && setPaused(false)}
                  accessibilityLabel="Back"
                />
                <Pressable
                  style={[{ flex: 2 }, noRing]}
                  onPress={() => setAt((n) => n + 1)}
                  onLongPress={() => setPaused(true)}
                  onPressOut={() => paused && setPaused(false)}
                  accessibilityLabel="Next"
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
      </View>
    </Modal>
  );
}

/**
 * The recap's photo reel: each photo of the trip with its name and day, ending on `end` (the trip's
 * numbers and a Share button).
 */
export function PhotoReel({ slides, start = 0, title, end, onClose }: { slides: ReelSlide[]; start?: number; title: string; end: ReactNode; onClose: () => void }) {
  return (
    <StoryPlayer
      title={title}
      start={start}
      end={end}
      onClose={onClose}
      slides={slides.map((s) => ({
        key: s.key,
        photo: s.url,
        body: (
          <View style={styles.caption} pointerEvents="none">
            <ThemedText type="smallBold" style={styles.kicker}>
              {s.caption}
            </ThemedText>
            <ThemedText style={styles.slideTitle} numberOfLines={2}>
              {s.title}
            </ThemedText>
          </View>
        ),
      }))}
    />
  );
}

const shadeWeb = (stops: string) => (Platform.OS === 'web' ? ({ backgroundImage: stops } as object) : {});

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000', alignItems: 'center' },
  stage: { flex: 1, overflow: 'hidden' },
  preload: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Platform.OS === 'web' ? 'transparent' : 'rgba(0,0,0,0.3)',
    ...shadeWeb('linear-gradient(rgba(0,0,0,0.35), transparent 22%, transparent 50%, rgba(0,0,0,0.75))'),
  },
  shadeDim: { backgroundColor: 'rgba(8,14,16,0.55)' },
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

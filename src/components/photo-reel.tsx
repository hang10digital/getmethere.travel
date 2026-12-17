import { Image as ExpoImage } from 'expo-image';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, PixelRatio, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { sizedPhotoUrl } from '@/lib/photo-size';
import type { ReelSlide } from '@/lib/trip-recap';

import { ThemedText } from './themed-text';

/** The tap zones cover the screen: no focus box around them (arrow keys move on the web). */
const noRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

/** How long each screen stays up unless it says otherwise. */
const SLIDE_MS = 4000;
/** The longest a screen waits for its photo before it starts anyway (a slow connection still moves on). */
const WAIT_MS = 3500;
/** Photos fetched ahead of the one showing. */
const AHEAD = 2;

/** Downloads and decodes a photo before its screen comes up; resolves false when it won't load. */
function preload(url: string): Promise<boolean> {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const img = new window.Image();
    img.src = url;
    return img.decode().then(
      () => true,
      () => img.complete && img.naturalWidth > 0,
    );
  }
  return ExpoImage.prefetch(url).catch(() => false);
}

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
  const stageW = frame ? Math.min(width, Math.round((height * 9) / 16)) : width;

  // The list can still grow while playing (the trip's photos arrive one by one, and new ones can land before
  // the screen showing): stay on the same screen instead of jumping to whatever now sits at this number.
  const shownKey = useRef<string | undefined>(slides[start]?.key);
  const lastSlides = useRef(slides);
  useLayoutEffect(() => {
    const changed = lastSlides.current !== slides;
    lastSlides.current = slides;
    const i = changed && shownKey.current ? slides.findIndex((s) => s.key === shownKey.current) : -1;
    if (i >= 0 && i !== at) setAt(i);
    else shownKey.current = slides[at]?.key;
  }, [slides, at]);

  // Photos at the size they are drawn (the same URL the stage asks for, so the preloaded copy is used),
  // fetched a couple of screens ahead. A screen's timer waits for its photo, so nothing pops in or skips.
  const sized = (u: string) => (Platform.OS === 'web' ? sizedPhotoUrl(u, Math.ceil(stageW * Math.min(2, PixelRatio.get() || 1))) : u);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const asked = useRef(new Set<string>());
  useEffect(() => {
    for (const s of slides.slice(at, at + 1 + AHEAD)) {
      if (!s.photo) continue;
      const u = sized(s.photo);
      if (asked.current.has(u)) continue;
      asked.current.add(u);
      void preload(u).then((ok) => setLoaded((m) => ({ ...m, [u]: ok })));
    }
    // sized only depends on the stage width.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides, at, stageW]);
  const photo = slide?.photo ? sized(slide.photo) : undefined;
  const [waited, setWaited] = useState<string | null>(null);
  useEffect(() => {
    if (!photo || photo in loaded) return;
    const t = setTimeout(() => setWaited(photo), WAIT_MS);
    return () => clearTimeout(t);
  }, [photo, loaded]);
  const ready = done || !photo || photo in loaded || waited === photo;
  // A photo that won't load: the screen shows its words on black rather than a blank or the last photo.
  const showPhoto = !!photo && loaded[photo] !== false;

  useEffect(() => {
    left.current = slideMs;
    progress.setValue(0);
    zoom.setValue(1);
    fade.setValue(0);
  }, [at, slideMs, progress, zoom, fade]);

  useEffect(() => {
    if (!ready) return;
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: native }).start();
  }, [at, ready, fade, native]);

  useEffect(() => {
    if (done || paused || !ready) return;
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
  }, [at, paused, done, ready, progress, zoom, native]);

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


  return (
    <Modal animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.backdrop}>
        <View style={[styles.stage, { width: stageW, backgroundColor: slide?.tint ?? '#000' }]} accessibilityLabel={title}>
          {done ? (
            <View style={styles.end}>{end}</View>
          ) : (
            <>
              {showPhoto && ready ? (
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: zoom }] }]}>
                  {/* Already sized: plain expo-image so it asks for exactly the preloaded URL. */}
                  <ExpoImage source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={0} />
                </Animated.View>
              ) : null}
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

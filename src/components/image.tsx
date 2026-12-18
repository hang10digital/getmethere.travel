import { Image as ExpoImage, type ImageProps } from 'expo-image';
import { forwardRef, useState } from 'react';
import { PixelRatio, StyleSheet, type LayoutChangeEvent } from 'react-native';

import { sizedPhotoUrl } from '@/lib/photo-size';

/**
 * expo-image's Image, but a photo from Unsplash, Pexels or Wikimedia is asked for at the size it is drawn (on the
 * web and in the apps), not the 1600px+ original. If that smaller copy fails, the original is shown instead. A page of cards used to pull ~25 full-size photos at once,
 * so many sat blank for seconds (their credit showing over grey). Use this everywhere instead of expo-image.
 *
 * Give it `alt` (what the photo shows) for search engines and screen readers. Photos load lazily on the web
 * (expo-image's default), so ones below the fold wait until they're scrolled near.
 *
 * With a number width in the style the size is known at once; otherwise the photo waits one layout pass to
 * measure its box (a few ms), so it is downloaded once at the right size.
 */
export const Image = forwardRef<ExpoImage, ImageProps>(function Image(given, ref) {
  const { source, style, onLayout } = given;
  const uri = typeof source === 'string' ? source : source && !Array.isArray(source) && typeof source === 'object' && 'uri' in source ? source.uri : undefined;
  // Every photo gets alt text (search engines and screen readers): the caller's, else one read from a
  // Wikimedia Commons file name ("Golden_Gate_Bridge_at_sunset.jpg"), else empty (decorative).
  const alt = given.alt ?? given.accessibilityLabel ?? altFromUrl(uri) ?? '';
  // expo-image writes `alt` on the web from accessibilityLabel, so set both.
  const props = { ...given, alt, accessibilityLabel: alt };
  const resizable = !!uri && sizedPhotoUrl(uri, 400) !== uri;
  const flat = StyleSheet.flatten(style as never) as { width?: unknown; height?: unknown } | undefined;
  const fixed = typeof flat?.width === 'number' ? flat.width : null;
  const [measured, setMeasured] = useState<number | null>(null);
  // The smaller copy failed (a Wikimedia original narrower than the size asked for): show the photo as given.
  const [fellBack, setFellBack] = useState<string | null>(null);
  if (!resizable || !uri || fellBack === uri) return <ExpoImage ref={ref} {...props} />;
  const cssWidth = fixed ?? measured;
  const layout = (e: LayoutChangeEvent) => {
    onLayout?.(e);
    const w = e.nativeEvent.layout.width;
    // Only grow: a box that shrinks keeps the bigger photo it already has.
    if (w > 0 && (measured === null || w > measured)) setMeasured(w);
  };
  const sized = cssWidth ? sizedPhotoUrl(uri, Math.ceil(cssWidth * Math.min(2, PixelRatio.get() || 1))) : null;
  const nextSource = sized ? (typeof source === 'string' ? sized : { ...(source as object), uri: sized }) : null;
  const failed: ImageProps['onError'] = (e) => {
    if (sized && sized !== uri) setFellBack(uri);
    else props.onError?.(e);
  };
  return <ExpoImage ref={ref} {...props} source={nextSource} onLayout={fixed ? onLayout : layout} onError={failed} />;
});

/** "…/thumb/a/ab/Golden_Gate_Bridge_at_sunset.jpg/960px-Golden_Gate_Bridge_at_sunset.jpg" → "Golden Gate Bridge at sunset". */
export function altFromUrl(uri: string | undefined): string | undefined {
  if (!uri || !/wikimedia\.org|wikipedia\.org/.test(uri)) return undefined;
  const parts = uri.split('?')[0].split('/');
  let file = parts[parts.length - 1];
  // Thumbnails end in "960px-<file>"; the file itself is the segment before.
  if (/^\d+px-/.test(file)) file = parts[parts.length - 2] ?? file.replace(/^\d+px-/, '');
  if (file.startsWith('Special:FilePath')) file = parts[parts.length - 1];
  let name: string;
  try {
    name = decodeURIComponent(file);
  } catch {
    name = file;
  }
  name = name
    .replace(/^File:/i, '')
    .replace(/\.(jpe?g|png|webp|gif|svg|tiff?)$/i, '')
    .replace(/[_+]+/g, ' ')
    .replace(/\s*\((cropped|edited|retouched)[^)]*\)/gi, '')
    .replace(/\b(DSC|IMG|DSCN|P\d{3,})[ _-]?\d+\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  // A camera file number ("IMG 2041") or a bare code says nothing about the photo.
  return name.length >= 4 && /[a-z]{3}/i.test(name) ? name : undefined;
}

export type { ImageProps };

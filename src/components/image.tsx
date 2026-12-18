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
  // expo-image's web build only puts accessibilityLabel on the photo's <img alt>, not `alt`: pass both as it.
  const label = given.accessibilityLabel ?? given.alt;
  const props: ImageProps = label ? { ...given, accessibilityLabel: label } : given;
  const { source, style, onLayout } = props;
  const uri = typeof source === 'string' ? source : source && !Array.isArray(source) && typeof source === 'object' && 'uri' in source ? source.uri : undefined;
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

export type { ImageProps };

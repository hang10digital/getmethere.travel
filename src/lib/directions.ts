import { Platform } from 'react-native';

/** True on iPhones, iPads and the iOS app: there, directions open in Apple Maps. */
function onApple(): boolean {
  if (Platform.OS === 'ios') return true;
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  // iPadOS reports itself as a Mac, but with a touch screen.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1);
}

/**
 * A link that opens turn-by-turn directions to an address (from your current spot, or from `from`):
 * Apple Maps on iPhones and iPads, Google Maps everywhere else (the web link opens the app on Android).
 */
export function directionsUrl(to: string, from?: string): string {
  if (onApple()) return `https://maps.apple.com/?daddr=${encodeURIComponent(to)}${from ? `&saddr=${encodeURIComponent(from)}` : ''}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}${from ? `&origin=${encodeURIComponent(from)}` : ''}`;
}

import { Platform, Share } from 'react-native';

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://getmetheretravel1.vercel.app';

/** Full URL for a path on this site, e.g. "/join/abc" → "https://…/join/abc". */
export function siteUrl(path: string): string {
  const origin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : SITE_URL;
  return `${origin}${path}`;
}

/** Copies text to the clipboard. Returns false if the browser wouldn't allow it. */
export async function copyText(text: string): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/** Opens the phone's share sheet (Messages, WhatsApp, email…) where there is one. */
export function canNativeShare(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function nativeShare(title: string, message: string, url: string) {
  if (Platform.OS === 'web') {
    await navigator.share({ title, text: message, url }).catch(() => {});
    return;
  }
  await Share.share({ title, message: `${message} ${url}` });
}

import { Platform } from 'react-native';

/**
 * An invite link someone opened while signed out. Kept on this device so the invite still counts after they
 * create an account, even when the email confirmation link opens in a new tab that has lost the /invite page.
 */
const KEY = 'getmethere-pending-invite';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const storage = () => (Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage : null);

export function rememberInvite(code: string) {
  try {
    storage()?.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // Private mode or storage full: the invite page still works, they just tap once more.
  }
}

export function pendingInvite(): string | null {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    if (!code || !at || Date.now() - at > MAX_AGE) {
      forgetInvite();
      return null;
    }
    return code;
  } catch {
    return null;
  }
}

export function forgetInvite() {
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}

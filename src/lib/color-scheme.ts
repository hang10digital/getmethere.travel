import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type Scheme = 'light' | 'dark';

const KEY = 'getmethere-theme';
const listeners = new Set<() => void>();

function read(): Scheme {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  }
  return 'light';
}

let current: Scheme = read();
applyToPage(current);

/** Lets native date pickers and scrollbars match the site's theme on the web. */
function applyToPage(scheme: Scheme) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.style.colorScheme = scheme;
}

/** Switches the whole site between light and dark, and remembers the choice in this browser. */
export function setScheme(scheme: Scheme) {
  current = scheme;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(KEY, scheme);
  applyToPage(scheme);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The site's theme. Light unless the person picked dark with the header switch. */
export function useScheme(): Scheme {
  return useSyncExternalStore(subscribe, () => current, () => 'light');
}

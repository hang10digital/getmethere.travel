import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { cleanPrefs, getChosenPrefs, getPrefs, PREFS_KEY, setCurrentPrefs, type Prefs } from './prefs-core';

/**
 * Display preferences: how times, dates, distances and money are shown. Defaults come from the browser's
 * locale, so signed-out visitors get what they expect. Signed-in people can change them in their profile
 * (stored in profiles.preferences, see preferences.sql); the choice is also cached on this device.
 * The pure parts (types, defaults, formatters) live in prefs-core.ts so API functions can use them.
 */
export * from './prefs-core';

let version = 0;
const listeners = new Set<() => void>();

function publish(next: Partial<Prefs>) {
  setCurrentPrefs(next);
  version += 1;
  const json = JSON.stringify(next);
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PREFS_KEY, json);
  } else {
    void AsyncStorage.setItem(PREFS_KEY, json).catch(() => undefined);
  }
  listeners.forEach((l) => l());
}

if (Platform.OS !== 'web') {
  void AsyncStorage.getItem(PREFS_KEY)
    .then((v) => {
      if (v && version === 0) publish(cleanPrefs(JSON.parse(v)));
    })
    .catch(() => undefined);
}


/** Sets preferences on this device. Pass null to go back to the locale's defaults. */
export function setPrefs(next: Partial<Prefs> | null) {
  publish(next ? cleanPrefs({ ...getChosenPrefs(), ...next }) : {});
}

/** Adopts what a signed-in person saved on their profile (does nothing if it's what we already have). */
export function adoptProfilePrefs(raw: unknown) {
  const next = cleanPrefs(raw);
  if (!Object.keys(next).length || JSON.stringify(next) === JSON.stringify(getChosenPrefs())) return;
  publish(next);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const usePrefs = (): Prefs =>
  useSyncExternalStore(
    subscribe,
    () => getPrefs(),
    () => getPrefs(),
  );

/** Changes whenever preferences do. The root layout remounts pages on it, so everything redraws. */
export const usePrefsVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );


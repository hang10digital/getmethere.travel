import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/**
 * What the round + in the phone bottom tabs does. Normally New trip; a page can take it over while it's
 * on screen (Mark, 2026-12-16: on a trip page the + adds a plan, so the page has no + Add row of its own).
 */
export type TabPlus = { label: string; onPress: () => void };

let current: { owner: object; label: string } | null = null;
let press: (() => void) | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Take over the + while mounted; `plus` null gives it back. The latest press handler is always used. */
export function useTabPlus(plus: TabPlus | null) {
  const [owner] = useState(() => ({}));
  const onPress = plus?.onPress;
  const handler = useRef(onPress);
  useEffect(() => {
    handler.current = onPress;
  });
  // A screen that stays mounted behind the next one (stack navigation) must give the + back, or it keeps
  // adding plans to a trip you've left until the page is reloaded (Mark, 2026-12-17).
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const label = focused ? (plus?.label ?? null) : null;
  useEffect(() => {
    if (label === null) return;
    current = { owner, label };
    press = () => handler.current?.();
    emit();
    return () => {
      if (current?.owner !== owner) return;
      current = null;
      press = null;
      emit();
    };
  }, [label, owner]);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Hands the bottom-tab + to `onPress` while drawn: for pages that only know what to add after loading. */
export function TabPlusTaker({ label, onPress }: TabPlus) {
  useTabPlus({ label, onPress });
  return null;
}

/** The bottom tabs: the page's + (label and press) if one has taken it over. */
export function useTabPlusOverride(): TabPlus | null {
  const label = useSyncExternalStore(subscribe, () => current?.label ?? null, () => null);
  return label === null ? null : { label, onPress: () => press?.() };
}

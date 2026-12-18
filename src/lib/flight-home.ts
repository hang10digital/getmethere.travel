import { useEffect, useRef, useState } from 'react';

import { resolvePlace } from './geo';
import { selectCurrentUser, useStore } from './store';
import './geo-now';

/**
 * The traveller's home airport as a From value ("San Diego (SAN)"), from their profile: the home
 * airport, else the home city. Empty when they're signed out or haven't set one.
 */
export function useHomeFrom(): string {
  const user = useStore(selectCurrentUser);
  const home = user?.homeAirport?.trim() || user?.homeCity?.trim() || '';
  if (!home) return '';
  return resolvePlace(home)?.label ?? home.toUpperCase();
}

/** The home airport's IATA code, when the profile has one we know. */
export function useHomeCode(): string | undefined {
  const user = useStore(selectCurrentUser);
  const home = user?.homeAirport?.trim() || user?.homeCity?.trim();
  const p = home ? resolvePlace(home) : undefined;
  return p?.keys.find((k) => k.startsWith('a:'))?.slice(2);
}

/**
 * A From field that starts on the link's ?from=, else the traveller's home airport. The profile can load
 * a moment after the page, so home fills in then, unless they've already typed or cleared the field.
 */
export function useFromField(param?: string): [string, (v: string) => void] {
  const home = useHomeFrom();
  const [from, setFrom] = useState(param ?? home);
  const touched = useRef(param !== undefined || !!home);
  useEffect(() => {
    if (!touched.current && home) {
      touched.current = true;
      setFrom(home);
    }
  }, [home]);
  const set = (v: string) => {
    touched.current = true;
    setFrom(v);
  };
  return [from, set];
}

/**
 * Records that the signed-in person has the app open, once per hour, for the admin dashboard's active
 * users (touch_activity in supabase/migrations/20261214000000_business_dashboard.sql). Fire and forget:
 * a failure (for example the SQL not run yet) never affects the app.
 */
import { AppState, Platform } from 'react-native';

import { supabase } from './supabase';

let lastHour = '';
let signedIn = false;
let watching = false;

const hourKey = () => new Date().toISOString().slice(0, 13);

function touch() {
  if (!supabase || !signedIn) return;
  const hour = hourKey();
  if (hour === lastHour) return;
  lastHour = hour;
  supabase.rpc('touch_activity').then(
    () => undefined,
    () => undefined,
  );
}

/** Call whenever the signed-in user is known (null when signed out). */
export function markActive(userId: string | null) {
  signedIn = !!userId;
  if (!userId) {
    lastHour = '';
    return;
  }
  touch();
  if (watching) return;
  watching = true;
  // Count the next hour too while the app stays open, and again when it comes back to the front.
  setInterval(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || document.visibilityState === 'visible') touch();
  }, 5 * 60 * 1000);
  AppState.addEventListener('change', (state) => state === 'active' && touch());
}

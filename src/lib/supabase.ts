import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * True when Supabase keys are set. Without them, or with EXPO_PUBLIC_DEMO_MODE=true,
 * the app runs on built-in demo data (src/lib/store.ts).
 */
export const isSupabaseConfigured = !!url && !!anonKey && process.env.EXPO_PUBLIC_DEMO_MODE !== 'true';

const UUIDS = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/**
 * "Link only" trips are readable only by a request that names them (scraper-lockdown.sql): a script can't
 * list them, but opening the link works. So every database call carries the ids it mentions (in the URL,
 * or in a small RPC body) in an x-trip-links header. Ids that aren't trips are simply ignored.
 */
export function withTripLinks(input: RequestInfo | URL, init?: RequestInit): [RequestInfo | URL, RequestInit | undefined] {
  const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  let text = '';
  try {
    text = decodeURIComponent(href);
  } catch {
    text = href;
  }
  if (typeof init?.body === 'string' && init.body.length <= 20000 && href.includes('/rest/v1/rpc/')) text += ` ${init.body}`;
  const ids = [...new Set((text.match(UUIDS) ?? []).map((m) => m.toLowerCase()))].slice(0, 100);
  if (!ids.length) return [input, init];
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.set('x-trip-links', ids.join(','));
  return [input, { ...init, headers }];
}

const linkedFetch: typeof fetch = (input, init) => fetch(...withTripLinks(input, init));

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      global: { fetch: linkedFetch },
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

/** The bits of a saved sign-in we need to keep someone signed in while it can't be refreshed. */
export type StoredSignIn = { id: string; email: string; joined?: string };

/**
 * The sign-in still saved on this device, if any. Supabase keeps it there until the refresh token is truly
 * rejected (or you sign out), so a saved sign-in with no live session means the refresh only failed for now:
 * a phone waking up with no network yet, or a tab the phone froze and reloaded. Not a sign-out.
 */
export async function storedSignIn(): Promise<StoredSignIn | null> {
  if (!supabase) return null;
  const key = (supabase.auth as unknown as { storageKey?: string }).storageKey;
  if (!key) return null;
  try {
    const raw = Platform.OS === 'web' ? (typeof localStorage === 'undefined' ? null : localStorage.getItem(key)) : await AsyncStorage.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { refresh_token?: string; user?: { id?: string; email?: string; created_at?: string } };
    if (!saved?.refresh_token || !saved.user?.id) return null;
    return { id: saved.user.id, email: saved.user.email ?? '', joined: saved.user.created_at };
  } catch {
    return null;
  }
}

/** What to show when we still think you're signed in but couldn't get a fresh sign-in token to send. */
export const SIGN_IN_TROUBLE = 'We couldn’t confirm your sign-in just now. Check your connection and try again.';

/**
 * The live session to send with calls to our own /api routes. Use this instead of supabase.auth.getSession()
 * for those calls. After a phone wakes up, the first token refresh can fail (no network yet) and Supabase then
 * hands back no session for a while (it caches the failure for 60s), even though the saved sign-in is still
 * there and the app still shows you signed in. Sending no token made the API answer "Sign in to …". When
 * someone taps to do something, that's worth a real retry: drop the cached failure and refresh now, with a
 * couple of quick retries while the network comes back. Null when signed out, or when it still can't refresh.
 */
export async function liveSession(): Promise<Session | null> {
  if (!supabase) return null;
  const first = (await supabase.auth.getSession()).data.session;
  if (first) return first;
  if (!(await storedSignIn())) return null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1500 * attempt));
    // auth-js keeps the last failed refresh for 60s and answers from it; this is a fresh tap, so try for real.
    (supabase.auth as unknown as { lastRefreshFailure: unknown }).lastRefreshFailure = null;
    const session = (await supabase.auth.getSession()).data.session;
    if (session) return session;
    if (!(await storedSignIn())) return null; // the refresh token was really rejected: signed out
  }
  return null;
}

/**
 * A brand-new session, for when our /api answered "sign in" to a token liveSession() gave us (the token had
 * expired or been replaced, e.g. after the phone slept or another tab refreshed it). Forces a refresh instead
 * of trusting the saved one. Null when signed out or the refresh still fails.
 */
export async function freshSession(): Promise<Session | null> {
  if (!supabase || !(await storedSignIn())) return null;
  (supabase.auth as unknown as { lastRefreshFailure: unknown }).lastRefreshFailure = null;
  try {
    const { data } = await supabase.auth.refreshSession();
    if (data.session) return data.session;
  } catch {
    // Fall through to the slower retries.
  }
  return liveSession();
}

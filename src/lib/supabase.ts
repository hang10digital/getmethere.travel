import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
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

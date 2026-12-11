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

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

import 'react-native-url-polyfill/auto';
import 'expo-sqlite/localStorage/install';
import { Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Expo SQLite installs a persistent localStorage-compatible store on native.
// On web, the browser's localStorage is used. URL session detection is web-only;
// native verification/recovery links are exchanged by App.tsx through Linking.
export const supabase: SupabaseClient | null =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          storage: typeof localStorage !== 'undefined' ? localStorage : undefined,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === 'web',
          flowType: 'pkce',
        },
      })
    : null;

export const isSupabaseConfigured = Boolean(supabase);

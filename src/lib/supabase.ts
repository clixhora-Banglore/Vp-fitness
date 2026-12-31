import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * Detect when someone accidentally copies the Supabase Dashboard URL instead
 * of the Project API URL (https://<ref>.supabase.co).
 */
export const isDashboardUrlError = Boolean(
  rawSupabaseUrl && rawSupabaseUrl.includes('supabase.com/dashboard')
);

const isValidHttpUrl = Boolean(
  rawSupabaseUrl &&
    /^https?:\/\/.+/.test(rawSupabaseUrl) &&
    !isDashboardUrlError
);

export const isSupabaseConfigured = Boolean(isValidHttpUrl && supabaseAnonKey);

/**
 * Browser-safe Supabase client using ONLY the public anon/publishable key.
 * The service-role key is NEVER imported or exposed in frontend code.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

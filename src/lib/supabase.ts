import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnvValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  // Strip accidental wrapping quotes pasted into hosting dashboards (e.g. Vercel)
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const rawSupabaseUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
const supabaseAnonKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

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

export const supabaseConfigDiagnostics = {
  hasUrl: Boolean(rawSupabaseUrl),
  urlValidFormat: isValidHttpUrl,
  isDashboardUrl: isDashboardUrlError,
  hasAnonKey: Boolean(supabaseAnonKey),
  anonKeyPresentLength: supabaseAnonKey.length,
};

if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.warn('[VP Fitness] Supabase client is not configured at build time:', {
    VITE_SUPABASE_URL_exists: supabaseConfigDiagnostics.hasUrl,
    VITE_SUPABASE_URL_valid_format: supabaseConfigDiagnostics.urlValidFormat,
    VITE_SUPABASE_URL_is_dashboard_url: supabaseConfigDiagnostics.isDashboardUrl,
    VITE_SUPABASE_ANON_KEY_exists: supabaseConfigDiagnostics.hasAnonKey,
  });
}

/**
 * Browser-safe Supabase client using ONLY the public anon/publishable key.
 * The service-role key is NEVER imported or exposed in frontend code.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

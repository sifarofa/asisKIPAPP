import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

/**
 * Konfigurasi koneksi Supabase.
 * Catatan keamanan:
 * - Hanya gunakan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (public anon key).
 * - Autentikasi pengguna memakai Supabase Auth (email & password), bukan password SSO KIPApp.
 */
export const SUPABASE_CONFIG = {
  url: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '',
  anonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '',
};

export const isSupabaseConfigured = Boolean(
  SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.anonKey &&
    SUPABASE_CONFIG.url.startsWith('http')
);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

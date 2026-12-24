import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-anon-public-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const STORAGE_BUCKET = 'shopee-videos';
export const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB (Supabase Free Tier)
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB per video

/**
 * Membuat akun login operator di Supabase Auth tanpa mengeluarkan (logout) sesi Admin.
 */
export async function createOperatorAuthUser(email, password) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }
  const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await tempClient.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    if (error.message?.toLowerCase().includes('already registered')) {
      return { alreadyExists: true };
    }
    throw error;
  }

  return { alreadyExists: false, user: data.user };
}


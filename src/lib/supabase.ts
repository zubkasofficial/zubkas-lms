import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabaseUrl = (url ?? '') as string;
export const supabaseAnonKey = (anonKey ?? '') as string;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null;

// A throwaway client that never stores or shares a session, so signing a new
// user up through it cannot disturb the admin's login in the main client.
export type SecondaryClient = SupabaseClient;

export function createSecondaryClient(): SecondaryClient {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  return createClient(url as string, anonKey as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

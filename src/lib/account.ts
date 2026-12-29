import { supabase, createSecondaryClient } from '@/lib/supabase';

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export async function updateLoginEmail(email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.updateUser({ email });
  if (error) throw new Error(error.message);
}

export async function updateLoginPassword(password: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}

export async function verifyCurrentPassword(
  email: string,
  password: string,
): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const client = createSecondaryClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  return !error;
}



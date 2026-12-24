import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseUrl, supabaseAnonKey, createSecondaryClient } from '@/lib/supabase';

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

export async function hasLoginPin(): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in.');
  const { data, error } = await supabase
    .from('user_pins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function setLoginPin(pin: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('set_login_pin', { p_pin: pin });
  if (error) throw new Error(error.message);
}

async function requestPinSession(pin: string): Promise<Session> {
  if (!supabaseUrl || !supabaseAnonKey) throw new Error('Supabase is not configured.');
  let response: Response;
  try {
    response = await fetch(`${supabaseUrl}/functions/v1/verify-pin`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pin }),
    });
  } catch {
    throw new Error('Could not reach the sign-in service. Check your internet connection and try again.');
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const payload = (body ?? {}) as { session?: Session; error?: string };
  if (!response.ok || !payload.session) {
    throw new Error(payload.error || `Sign-in failed (${response.status}).`);
  }
  return payload.session;
}

export async function signInWithPinSession(pin: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  try {
    const session = await requestPinSession(pin);
    const { error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

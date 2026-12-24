import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { signInWithPinSession } from '@/lib/account';
import type { Profile, Role } from '@/lib/types';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: Role | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithPin: (email: string, pin: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function fallbackRole(user: User | null): Role {
  const metaRole = user?.app_metadata?.role;
  return metaRole === 'admin' ? 'admin' : 'student';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    const userId = session.user.id;
    let active = true;

    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, role, full_name, created_at')
        .eq('id', userId)
        .maybeSingle();
      if (!active) return;
      if (!error && data) setProfile(data as Profile);
      else setProfile(null);
    })();

    return () => {
      active = false;
    };
  }, [session?.user.id, session?.user]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? fallbackRole(session?.user ?? null),
      loading,
      async signIn(email, password) {
        if (!supabase) return { error: 'Supabase is not configured.' };
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        return { error: signInError ? signInError.message : null };
      },
      async signInWithPin(email, pin) {
        return signInWithPinSession(email, pin);
      },
      async signOut() {
        if (!supabase) return;
        await supabase.auth.signOut();
        setProfile(null);
      },
    }),
    [session, profile, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

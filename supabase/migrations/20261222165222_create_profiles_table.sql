/*
# Create profiles table for LMS role-based access

1. New Tables
- `profiles` — one row per signed-up user, extending the built-in auth user.
  - `id` (uuid, primary key, references auth.users, defaults to the authenticated user)
  - `role` (text, either 'admin' or 'student', defaults to 'student')
  - `full_name` (text, optional display name)
  - `created_at` (timestamp, defaults to now)

2. Modified Tables
- None. The built-in `auth.users` table is left untouched; a database trigger
  creates a matching `profiles` row automatically whenever a new user signs up.

3. Security
- Enable RLS on `profiles`.
- Grant SELECT, INSERT, UPDATE to `authenticated` only (no `anon`: this app requires sign-in).
- Owner-scoped policies: each signed-in user can read and update only their own profile row.
- The auto-create trigger runs as a SECURITY DEFINER function restricted to a fixed
  search_path; EXECUTE is revoked from the public so only the auth system can call it.

4. Important Notes
- New users default to the 'student' role. Promoting someone to 'admin' is an
  operator action done from the Supabase dashboard (edit the profile row's role).
- No data is dropped or deleted in this migration; it is safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
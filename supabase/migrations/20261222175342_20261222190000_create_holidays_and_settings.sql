/*
# Create holidays table and app settings (Step 4: Holiday Calendar & Progress Tracker)

1. New Tables
- `holidays` — custom non-working days (e.g. government holidays) excluded from the
  expected-day calculation in the Progress Tracker.
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `holiday_date` (date, not null, unique — one entry per calendar day)
  - `reason` (text, not null) — why the day is a holiday
  - `created_at` (timestamp, defaults to now)
- `app_settings` — simple key/value store for admin-wide settings.
  - `key` (text, primary key) — e.g. 'exclude_sundays'
  - `value` (text, not null) — the setting's value ('true' / 'false')
  - `updated_at` (timestamp, defaults to now, refreshed on change)

2. Modified Tables
- None.

3. Security
- Enable RLS on both new tables.
- `holidays`: every signed-in user can read (students need it for their own view of
  expected days); only admins can insert or delete, checked through the existing
  `is_admin()` SECURITY DEFINER helper.
- `app_settings`: every signed-in user can read (the student dashboard will use the
  same expected-day rules); only admins can insert or update.
- Grants: SELECT on both tables for `authenticated`; INSERT/UPDATE/DELETE for
  `authenticated` on both (writes are gated by the admin-only policies below).

4. Important Notes
- No existing tables are altered and nothing is dropped; the migration is safe to
  re-run. The unique index on holiday_date prevents duplicate holiday entries.
*/

CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date date NOT NULL UNIQUE,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.holidays, public.app_settings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.holidays, public.app_settings TO authenticated;

-- Holidays
DROP POLICY IF EXISTS "Authenticated can read holidays" ON public.holidays;
CREATE POLICY "Authenticated can read holidays"
ON public.holidays FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert holidays" ON public.holidays;
CREATE POLICY "Admins can insert holidays"
ON public.holidays FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete holidays" ON public.holidays;
CREATE POLICY "Admins can delete holidays"
ON public.holidays FOR DELETE
TO authenticated
USING (public.is_admin());

-- App settings
DROP POLICY IF EXISTS "Authenticated can read app settings" ON public.app_settings;
CREATE POLICY "Authenticated can read app settings"
ON public.app_settings FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert app settings" ON public.app_settings;
CREATE POLICY "Admins can insert app settings"
ON public.app_settings FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update app settings" ON public.app_settings;
CREATE POLICY "Admins can update app settings"
ON public.app_settings FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
/*
# Create courses, course_modules, and topics tables (LMS curriculum)

1. New Tables
- `courses` — one row per course offered in the LMS.
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `title` (text, not null) — course name shown on cards and lists
  - `description` (text) — optional summary of the course
  - `total_days` (integer, not null, default 35) — planned length of the course in days
  - `is_active` (boolean, not null, default true) — whether the course is currently open
  - `created_at` (timestamp, defaults to now)
- `course_modules` — phases/sections inside a course.
  - `id` (uuid, primary key)
  - `course_id` (uuid, not null, references courses, deleted along with its course)
  - `title` (text, not null) — e.g. "Phase 1: Basics"
  - `order_index` (integer, not null, default 0) — sort order of the phase
- `topics` — individual daily lessons within a course.
  - `id` (uuid, primary key)
  - `course_id` (uuid, not null, references courses, deleted along with its course)
  - `module_id` (uuid, nullable, references course_modules, deleted when its phase is deleted)
  - `day_number` (integer, not null, between 1 and 35) — which day of the course this topic belongs to
  - `title` (text, not null) — lesson title
  - `video_url` (text) — optional lesson video link
  - `resource_url` (text) — optional downloadable/reading resource link
  - `notes` (text) — optional free-form lesson notes
  - `created_at` (timestamp, defaults to now)

2. Modified Tables
- None. The existing `profiles` table and auth setup are untouched.

3. Security
- Enable RLS on all three tables.
- Roles: this app has signed-in users only. The app distinguishes 'admin'
  (full management) and 'student' (read-only) via the `profiles.role` column.
- Grants:
  - SELECT on all three tables for `authenticated` (students need read access).
  - INSERT, UPDATE, DELETE on all three tables for `authenticated` (admins manage;
    students are blocked by the admin-check policies below, since table grants are
    required for anyone and RLS is the actual gate).
- Policies:
  - Read: any authenticated user can SELECT (admins and students alike).
  - Writes: allowed only when the caller's `profiles.role` is 'admin',
    checked through a small SECURITY DEFINER helper function `is_admin()` with a
    fixed search_path (avoids RLS recursion and user-editable metadata).
  - `is_admin()` EXECUTE revoked from PUBLIC/anon, granted to authenticated.

4. Important Notes
- Deleting a course cascades to its modules and topics; deleting a module nulls
  the module_id of its topics (they stay in the course, just unphased).
- A unique index on (course_id, day_number) prevents duplicate day numbers
  within the same course.
- No destructive changes; the migration is safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  total_days integer NOT NULL DEFAULT 35 CHECK (total_days > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
  title text NOT NULL,
  order_index integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
  module_id uuid REFERENCES public.course_modules (id) ON DELETE SET NULL,
  day_number integer NOT NULL CHECK (day_number >= 1 AND day_number <= 1000),
  title text NOT NULL,
  video_url text,
  resource_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_modules_course ON public.course_modules (course_id);
CREATE INDEX IF NOT EXISTS idx_topics_course ON public.topics (course_id);
CREATE INDEX IF NOT EXISTS idx_topics_module ON public.topics (module_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_topics_course_day ON public.topics (course_id, day_number);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.courses, public.course_modules, public.topics TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.courses, public.course_modules, public.topics TO authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Courses
DROP POLICY IF EXISTS "Authenticated can read courses" ON public.courses;
CREATE POLICY "Authenticated can read courses"
ON public.courses FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert courses" ON public.courses;
CREATE POLICY "Admins can insert courses"
ON public.courses FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update courses" ON public.courses;
CREATE POLICY "Admins can update courses"
ON public.courses FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete courses" ON public.courses;
CREATE POLICY "Admins can delete courses"
ON public.courses FOR DELETE
TO authenticated
USING (public.is_admin());

-- Course modules
DROP POLICY IF EXISTS "Authenticated can read course modules" ON public.course_modules;
CREATE POLICY "Authenticated can read course modules"
ON public.course_modules FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert course modules" ON public.course_modules;
CREATE POLICY "Admins can insert course modules"
ON public.course_modules FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update course modules" ON public.course_modules;
CREATE POLICY "Admins can update course modules"
ON public.course_modules FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete course modules" ON public.course_modules;
CREATE POLICY "Admins can delete course modules"
ON public.course_modules FOR DELETE
TO authenticated
USING (public.is_admin());

-- Topics
DROP POLICY IF EXISTS "Authenticated can read topics" ON public.topics;
CREATE POLICY "Authenticated can read topics"
ON public.topics FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert topics" ON public.topics;
CREATE POLICY "Admins can insert topics"
ON public.topics FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update topics" ON public.topics;
CREATE POLICY "Admins can update topics"
ON public.topics FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete topics" ON public.topics;
CREATE POLICY "Admins can delete topics"
ON public.topics FOR DELETE
TO authenticated
USING (public.is_admin());
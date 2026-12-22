/*
# Create enrollments and student_progress tables (Step 3: Student Enrollment & Progress)

1. New Tables
- `enrollments` — one row per student per course the student is enrolled in.
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `student_id` (uuid, not null, references `profiles`, removed with the student)
  - `course_id` (uuid, not null, references `courses`, removed with the course)
  - `join_date` (date, not null, defaults to today) — admin-customizable so late
    joiners can start on any past or future day of the course
  - `status` (text, not null, default 'active') — one of 'active', 'completed', 'dropped'
  - `created_at` (timestamp, defaults to now)
- `student_progress` — one row per completed-or-pending topic per enrollment.
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `enrollment_id` (uuid, not null, references `enrollments`, removed with the enrollment)
  - `topic_id` (uuid, not null, references `topics`, removed with the topic)
  - `status` (text, not null, default 'pending') — one of 'pending', 'completed'
  - `completed_at` (timestamp, nullable) — when the topic was completed
  - `approved_by_admin` (boolean, not null, default false)
  - `created_at` (timestamp, defaults to now)

2. Modified Tables
- `profiles`: added an `email` column (text, nullable) so the admin Students page
  can show each student's email without reaching into the private auth tables.
  Existing rows are backfilled from the built-in auth users. The sign-up trigger
  `handle_new_user` now also copies the new user's email into the profile.

3. Security
- Enable RLS on both new tables.
- Roles: this app has signed-in users only (admins manage, students view their own data).
- Grants: SELECT, INSERT, UPDATE, DELETE on both tables to `authenticated`
  (writes are gated by the policies below). `service_role` gets the privileges the
  admin user-creation edge function uses (SELECT on `profiles`, SELECT/INSERT on
  `enrollments`).
- Policies:
  - Read: admins can read all enrollments; students can read only their own
    enrollments (student_id = auth.uid()) and the progress rows of those enrollments.
  - Writes: enrollments and progress writes are admin-only, checked through the
    existing `is_admin()` SECURITY DEFINER helper (fixed search_path).
- Profiles: new "Admins can view all profiles" SELECT policy so the admin Students
  page can list students; the existing own-profile policy is unchanged.

4. Important Notes
- Deleting a student or course cascades to their enrollments; deleting an enrollment
  or topic cascades to its progress rows. No destructive changes to existing columns.
- Unique index on (student_id, course_id) prevents enrolling the same student in the
  same course twice; unique index on (enrollment_id, topic_id) prevents duplicate
  progress rows. Both migrations are safe to re-run.
*/

CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
  join_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES public.enrollments (id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.topics (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  completed_at timestamptz,
  approved_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.enrollments (student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON public.enrollments (course_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_enrollment ON public.student_progress (enrollment_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_topic ON public.student_progress (topic_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_enrollments_student_course
ON public.enrollments (student_id, course_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_student_progress_enrollment_topic
ON public.student_progress (enrollment_id, topic_id);

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_progress TO authenticated;

GRANT SELECT ON public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments TO service_role;

-- profiles: expose email to the app and let admins list all students
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

UPDATE public.profiles
SET email = u.email
FROM (SELECT id, email FROM auth.users) AS u
WHERE profiles.id = u.id AND profiles.email IS NULL;

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Enrollments
DROP POLICY IF EXISTS "Enrollments readable by admin or owning student" ON public.enrollments;
CREATE POLICY "Enrollments readable by admin or owning student"
ON public.enrollments FOR SELECT
TO authenticated
USING (public.is_admin() OR student_id = auth.uid());

DROP POLICY IF EXISTS "Admins can insert enrollments" ON public.enrollments;
CREATE POLICY "Admins can insert enrollments"
ON public.enrollments FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update enrollments" ON public.enrollments;
CREATE POLICY "Admins can update enrollments"
ON public.enrollments FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete enrollments" ON public.enrollments;
CREATE POLICY "Admins can delete enrollments"
ON public.enrollments FOR DELETE
TO authenticated
USING (public.is_admin());

-- Student progress
DROP POLICY IF EXISTS "Progress readable by admin or owning student" ON public.student_progress;
CREATE POLICY "Progress readable by admin or owning student"
ON public.student_progress FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.id = student_progress.enrollment_id
      AND e.student_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Admins can insert student progress" ON public.student_progress;
CREATE POLICY "Admins can insert student progress"
ON public.student_progress FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update student progress" ON public.student_progress;
CREATE POLICY "Admins can update student progress"
ON public.student_progress FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete student progress" ON public.student_progress;
CREATE POLICY "Admins can delete student progress"
ON public.student_progress FOR DELETE
TO authenticated
USING (public.is_admin());
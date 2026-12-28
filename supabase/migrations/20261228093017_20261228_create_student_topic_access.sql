/*
# Per-student topic access control (student_topic_access)

1. New Tables
- `student_topic_access` — one row per (student, topic) pair recording whether
  the student may open that topic.
  - `id` (uuid, primary key, defaults to a generated uuid)
  - `student_id` (uuid, not null, references auth.users, deleted along with the user)
  - `topic_id` (uuid, not null, references topics, deleted along with the topic)
  - `is_enabled` (boolean, not null, default true) — true = student can open the
    topic; false = locked by admin.
  - `created_at` (timestamp, defaults to now)
  - UNIQUE (student_id, topic_id) — one access row per student per topic, which
    also lets clients upsert on this pair.

2. Modified Tables
- None.

3. Security
- RLS enabled.
- Grants: SELECT, INSERT, UPDATE, DELETE for `authenticated` (admins write;
  students are limited by the policies below).
- Policies:
  - Read: admins see all rows; students see only their own rows.
  - Writes (insert/update/delete): admins only, checked through the existing
    `is_admin()` SECURITY DEFINER helper.

4. Important Notes
- Deleting a user or topic cascades to its access rows; no orphan rows.
- Absence of a row means the topic is locked for that student (default-deny).
*/

CREATE TABLE IF NOT EXISTS public.student_topic_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.topics (id) ON DELETE CASCADE,
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_student_topic_access UNIQUE (student_id, topic_id)
);

ALTER TABLE public.student_topic_access ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_topic_access TO authenticated;

-- Read: admins see everything, students only their own rows.
DROP POLICY IF EXISTS "Admins can read student topic access" ON public.student_topic_access;
CREATE POLICY "Admins can read student topic access"
ON public.student_topic_access FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Students can read own topic access" ON public.student_topic_access;
CREATE POLICY "Students can read own topic access"
ON public.student_topic_access FOR SELECT
TO authenticated
USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Admins can insert student topic access" ON public.student_topic_access;
CREATE POLICY "Admins can insert student topic access"
ON public.student_topic_access FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update student topic access" ON public.student_topic_access;
CREATE POLICY "Admins can update student topic access"
ON public.student_topic_access FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete student topic access" ON public.student_topic_access;
CREATE POLICY "Admins can delete student topic access"
ON public.student_topic_access FOR DELETE
TO authenticated
USING (public.is_admin());

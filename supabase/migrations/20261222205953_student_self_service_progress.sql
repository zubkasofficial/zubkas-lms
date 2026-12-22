/*
# Allow students to manage their own topic progress

1. Modified Tables
- `student_progress`: no structural changes. Only the row-level security policies change.

2. Security changes
- Previously, only admins could INSERT or UPDATE rows in `student_progress`, which
  meant a signed-in student could not use "Mark as Completed" in the Student Portal.
- Added two new policies alongside the existing admin ones:
  - "Students can insert own progress": a signed-in user may create a progress row
    only for an enrollment whose `student_id` is their own (auth.uid()).
  - "Students can update own progress": a signed-in user may change a progress row
    only when the parent enrollment belongs to them, and the updated row must still
    point at one of their own enrollments.
- Read access is unchanged: students could already read progress for their own
  enrollments, and admins can read everything.
- No new grants needed: `authenticated` already holds INSERT/UPDATE privileges on
  this table; the policies were the only gate.

3. Important Notes
- The enrollment-membership EXISTS subquery prevents a student from touching any
  other student's progress rows, and prevents attaching a progress row to someone
  else's enrollment.
- Existing rows and the admin-only policies are untouched; this migration is safe
  to re-run (policy names are dropped first, then recreated).
*/

DROP POLICY IF EXISTS "Students can insert own progress" ON public.student_progress;
CREATE POLICY "Students can insert own progress"
ON public.student_progress FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.id = student_progress.enrollment_id
      AND e.student_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Students can update own progress" ON public.student_progress;
CREATE POLICY "Students can update own progress"
ON public.student_progress FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.id = student_progress.enrollment_id
      AND e.student_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.id = student_progress.enrollment_id
      AND e.student_id = auth.uid()
  )
);
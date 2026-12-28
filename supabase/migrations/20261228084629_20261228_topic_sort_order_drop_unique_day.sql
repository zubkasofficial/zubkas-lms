-- Allow multiple topics on the same day and give topics an explicit sort order.

-- Drop the unique constraint that prevented two topics sharing a day in a course.
DROP INDEX IF EXISTS public.uq_topics_course_day;

-- Internal ordering for topics, and for topics within the same day.
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_topics_course_day_sort
  ON public.topics (course_id, day_number, sort_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.topics TO authenticated;

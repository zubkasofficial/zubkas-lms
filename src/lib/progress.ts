import { supabase } from '@/lib/supabase';
import type { EnrollmentStatus } from '@/lib/types';

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export interface Holiday {
  id: string;
  holiday_date: string;
  reason: string;
  created_at: string;
}

export async function fetchHolidays(): Promise<Holiday[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('holidays')
    .select('*')
    .order('holiday_date', { ascending: false });

  throwIfError(error);
  return data ?? [];
}

export async function createHoliday(
  holidayDate: string,
  reason: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('holidays')
    .insert({ holiday_date: holidayDate, reason });
  if (error) {
    if (error.code === '23505') {
      throw new Error('That date is already marked as a holiday.');
    }
    throw new Error(error.message);
  }
}

export async function deleteHoliday(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase.from('holidays').delete().eq('id', id);
  throwIfError(error);
}

export const EXCLUDE_SUNDAYS_KEY = 'exclude_sundays';

export async function fetchExcludeSundays(): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', EXCLUDE_SUNDAYS_KEY)
    .maybeSingle();

  throwIfError(error);
  if (!data) return true;
  return (data as { value: string }).value === 'true';
}

export async function setExcludeSundays(enabled: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('app_settings')
    .upsert(
      { key: EXCLUDE_SUNDAYS_KEY, value: enabled ? 'true' : 'false' },
      { onConflict: 'key' },
    );
  throwIfError(error);
}

export interface StudentProgressRow {
  enrollment_id: string;
  student_id: string;
  student_name: string | null;
  student_email: string | null;
  course_id: string;
  course_title: string | null;
  join_date: string;
  status: EnrollmentStatus;
  total_topics: number;
  completed_topics: number;
}

interface EnrollmentRaw {
  id: string;
  student_id: string;
  course_id: string;
  join_date: string;
  status: EnrollmentStatus;
  profiles: { full_name: string | null; email: string | null } | null;
  courses: { title: string } | null;
}

export async function fetchStudentProgressRows(): Promise<StudentProgressRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('enrollments')
    .select(
      'id, student_id, course_id, join_date, status, profiles(full_name, email), courses(title)',
    );
  throwIfError(error);

  const enrollments = (data ?? []) as unknown as EnrollmentRaw[];

  const { data: topicsData, error: topicsError } = await supabase
    .from('topics')
    .select('course_id');
  throwIfError(topicsError);

  const topicTotals = new Map<string, number>();
  for (const t of (topicsData ?? []) as { course_id: string }[]) {
    topicTotals.set(t.course_id, (topicTotals.get(t.course_id) ?? 0) + 1);
  }

  const { data: progressData, error: progressError } = await supabase
    .from('student_progress')
    .select('enrollment_id, status');
  throwIfError(progressError);

  const completedCounts = new Map<string, number>();
  for (const p of (progressData ?? []) as {
    enrollment_id: string;
    status: string;
  }[]) {
    if (p.status === 'completed') {
      completedCounts.set(
        p.enrollment_id,
        (completedCounts.get(p.enrollment_id) ?? 0) + 1,
      );
    }
  }

  return enrollments.map((e) => ({
    enrollment_id: e.id,
    student_id: e.student_id,
    student_name: e.profiles?.full_name ?? null,
    student_email: e.profiles?.email ?? null,
    course_id: e.course_id,
    course_title: e.courses?.title ?? null,
    join_date: e.join_date,
    status: e.status,
    total_topics: topicTotals.get(e.course_id) ?? 0,
    completed_topics: completedCounts.get(e.id) ?? 0,
  }));
}

export interface TopicProgress {
  topic_id: string;
  day_number: number;
  title: string;
  module_id: string | null;
  video_url: string | null;
  bunny_url: string | null;
  vimeo_url: string | null;
  youtube_url: string | null;
  resource_url: string | null;
  notes: string | null;
  status: 'pending' | 'completed' | null;
}

export async function fetchCourseTopicProgress(
  courseId: string,
  enrollmentId: string,
): Promise<TopicProgress[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: topicsData, error: topicsError } = await supabase
    .from('topics')
    .select(
      'id, day_number, title, module_id, video_url, bunny_url, vimeo_url, youtube_url, resource_url, notes',
    )
    .eq('course_id', courseId)
    .order('day_number', { ascending: true })
    .order('sort_order', { ascending: true });
  throwIfError(topicsError);

  const { data: progressData, error: progressError } = await supabase
    .from('student_progress')
    .select('topic_id, status')
    .eq('enrollment_id', enrollmentId);
  throwIfError(progressError);

  const statusByTopic = new Map<string, 'pending' | 'completed'>();
  for (const p of (progressData ?? []) as {
    topic_id: string;
    status: string;
  }[]) {
    if (p.status === 'completed' || p.status === 'pending') {
      statusByTopic.set(p.topic_id, p.status);
    }
  }

  return ((topicsData ?? []) as {
    id: string;
    day_number: number;
    title: string;
    module_id: string | null;
    video_url: string | null;
    bunny_url: string | null;
    vimeo_url: string | null;
    youtube_url: string | null;
    resource_url: string | null;
    notes: string | null;
  }[]).map((t) => ({
    topic_id: t.id,
    day_number: t.day_number,
    title: t.title,
    module_id: t.module_id,
    video_url: t.video_url,
    bunny_url: t.bunny_url,
    vimeo_url: t.vimeo_url,
    youtube_url: t.youtube_url,
    resource_url: t.resource_url,
    notes: t.notes,
    status: statusByTopic.get(t.id) ?? null,
  }));
}

/** Topic ids the student is allowed to open (is_enabled = true rows only). */
export async function fetchEnabledTopicIds(studentId: string): Promise<Set<string>> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('student_topic_access')
    .select('topic_id')
    .eq('student_id', studentId)
    .eq('is_enabled', true);
  throwIfError(error);

  return new Set(((data ?? []) as { topic_id: string }[]).map((r) => r.topic_id));
}

export async function setTopicProgress(
  enrollmentId: string,
  topicId: string,
  status: 'pending' | 'completed',
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: existing, error: fetchError } = await supabase
    .from('student_progress')
    .select('id')
    .eq('enrollment_id', enrollmentId)
    .eq('topic_id', topicId)
    .maybeSingle();
  throwIfError(fetchError);

  const completedAt = status === 'completed' ? new Date().toISOString() : null;

  if (existing) {
    const { error } = await supabase
      .from('student_progress')
      .update({ status, completed_at: completedAt })
      .eq('id', (existing as { id: string }).id);
    throwIfError(error);
  } else {
    const { error } = await supabase
      .from('student_progress')
      .insert({ enrollment_id: enrollmentId, topic_id: topicId, status, completed_at: completedAt });
    throwIfError(error);
  }
}

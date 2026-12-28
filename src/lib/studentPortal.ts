import { supabase } from '@/lib/supabase';
import {
  fetchCourseTopicProgress,
  setTopicProgress,
  fetchEnabledTopicIds,
  type TopicProgress,
} from '@/lib/progress';
import { fetchModules } from '@/lib/courses';
import type { CourseModule } from '@/lib/types';

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export interface MyEnrollment {
  enrollment_id: string;
  course_id: string;
  course_title: string;
  course_description: string | null;
  join_date: string;
  status: 'active' | 'completed' | 'dropped';
  total_topics: number;
  completed_topics: number;
}

interface RawEnrollment {
  id: string;
  course_id: string;
  join_date: string;
  status: MyEnrollment['status'];
  courses: {
    title: string;
    description: string | null;
    topics: { count: number }[] | null;
  } | null;
}

export async function fetchMyEnrollments(userId: string): Promise<MyEnrollment[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('enrollments')
    .select('id, course_id, join_date, status, courses(title, description, topics(count))')
    .eq('student_id', userId)
    .order('created_at', { ascending: true });

  throwIfError(error);

  return (data ?? []).map((row) => {
    const r = row as unknown as RawEnrollment;
    return {
      enrollment_id: r.id,
      course_id: r.course_id,
      course_title: r.courses?.title ?? 'Untitled course',
      course_description: r.courses?.description ?? null,
      join_date: r.join_date,
      status: r.status,
      total_topics: r.courses?.topics?.[0]?.count ?? 0,
      completed_topics: 0,
    };
  });
}

export async function fetchMyCompletedCounts(
  enrollmentIds: string[],
): Promise<Map<string, number>> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const counts = new Map<string, number>();
  if (enrollmentIds.length === 0) return counts;

  const { data, error } = await supabase
    .from('student_progress')
    .select('enrollment_id, status')
    .in('enrollment_id', enrollmentIds);
  throwIfError(error);

  for (const p of (data ?? []) as { enrollment_id: string; status: string }[]) {
    if (p.status === 'completed') {
      counts.set(p.enrollment_id, (counts.get(p.enrollment_id) ?? 0) + 1);
    }
  }
  return counts;
}

export interface MyCourseDetail {
  enrollmentId: string;
  modules: CourseModule[];
  topics: TopicProgress[];
}

export async function fetchMyCourseDetail(
  courseId: string,
  enrollmentId: string,
): Promise<MyCourseDetail> {
  const [modules, topics] = await Promise.all([
    fetchModules(courseId),
    fetchCourseTopicProgress(courseId, enrollmentId),
  ]);
  return { enrollmentId, modules, topics };
}

export { setTopicProgress, fetchEnabledTopicIds };

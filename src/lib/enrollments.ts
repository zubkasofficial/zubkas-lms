import { supabase, createSecondaryClient } from '@/lib/supabase';
import type { EnrollmentStatus, EnrollmentWithDetails } from '@/lib/types';

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

interface RawEnrollmentRow {
  id: string;
  student_id: string;
  course_id: string;
  join_date: string;
  status: EnrollmentStatus;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
  courses: { title: string } | null;
}

export async function fetchEnrollments(): Promise<EnrollmentWithDetails[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('enrollments')
    .select(
      'id, student_id, course_id, join_date, status, created_at, profiles(full_name, email), courses(title)',
    )
    .order('created_at', { ascending: false });

  throwIfError(error);

  return (data ?? []).map((row) => {
    const r = row as unknown as RawEnrollmentRow;
    return {
      id: r.id,
      student_id: r.student_id,
      course_id: r.course_id,
      join_date: r.join_date,
      status: r.status,
      created_at: r.created_at,
      student_name: r.profiles?.full_name ?? null,
      student_email: r.profiles?.email ?? null,
      course_title: r.courses?.title ?? null,
    };
  });
}

export interface CreateEnrollmentInput {
  student_id: string;
  course_id: string;
  join_date: string;
  status: EnrollmentStatus;
}

export async function createEnrollment(
  input: CreateEnrollmentInput,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase.from('enrollments').insert(input);
  if (error) {
    if (error.code === '23505') {
      throw new Error('This student is already enrolled in this course.');
    }
    throw new Error(error.message);
  }
}

export async function updateEnrollment(
  id: string,
  input: Pick<CreateEnrollmentInput, 'join_date' | 'status'>,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('enrollments')
    .update(input)
    .eq('id', id);
  throwIfError(error);
}

export async function deleteEnrollment(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('enrollments')
    .delete()
    .eq('id', id);
  throwIfError(error);
}

export interface StudentTopicAccessRow {
  student_id: string;
  topic_id: string;
  is_enabled: boolean;
}

/** Existing per-student access rows for one topic. */
export async function fetchTopicAccess(
  topicId: string,
): Promise<StudentTopicAccessRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('student_topic_access')
    .select('student_id, topic_id, is_enabled')
    .eq('topic_id', topicId);

  throwIfError(error);
  return (data ?? []) as StudentTopicAccessRow[];
}

/** Save per-student access for one topic: upsert each (student, topic) row. */
export async function saveTopicAccess(
  topicId: string,
  selections: { student_id: string; is_enabled: boolean }[],
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (selections.length === 0) return;

  const { error } = await supabase
    .from('student_topic_access')
    .upsert(
      selections.map((s) => ({
        student_id: s.student_id,
        topic_id: topicId,
        is_enabled: s.is_enabled,
      })),
      { onConflict: 'student_id,topic_id' },
    );
  throwIfError(error);
}

export interface CreateStudentPayload {
  full_name: string;
  email: string;
  password: string;
}

export async function createStudentAccount(
  payload: CreateStudentPayload,
): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  // Sign the student up through a throwaway client so the admin's session in
  // the main client is untouched.
  const secondary = createSecondaryClient();
  const { data, error } = await secondary.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: { full_name: payload.full_name },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    if (error.status === 422 || /already registered/i.test(error.message)) {
      throw new Error('A user with this email already exists.');
    }
    throw new Error(error.message);
  }
  if (!data.user) {
    throw new Error('Could not create the student account. Please try again.');
  }

  return data.user.id;
}

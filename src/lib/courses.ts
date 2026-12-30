import { supabase } from '@/lib/supabase';
import type { Course, CourseModule, CourseWithStats, Topic } from '@/lib/types';

export interface TopicInput {
  day_number: number;
  module_id: string | null;
  title: string;
  video_url: string | null;
  bunny_url: string | null;
  vimeo_url: string | null;
  youtube_url: string | null;
  resource_url: string | null;
  notes: string | null;
}

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function fetchCourses(): Promise<CourseWithStats[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('courses')
    .select('*, topics(count)')
    .order('created_at', { ascending: false });

  throwIfError(error);

  return (data ?? []).map((row) => {
    const { topics, ...course } = row as Course & {
      topics: { count: number }[] | null;
    };
    return { ...course, topic_count: topics?.[0]?.count ?? 0 };
  });
}

export async function createCourse(
  input: Pick<Course, 'title' | 'description' | 'total_days' | 'is_active'>,
): Promise<Course> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('courses')
    .insert(input)
    .select()
    .single();

  throwIfError(error);
  return data;
}

export async function updateCourse(
  id: string,
  input: Pick<Course, 'title' | 'description' | 'total_days' | 'is_active'>,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('courses')
    .update(input)
    .eq('id', id);
  throwIfError(error);
}

export async function deleteCourse(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase.from('courses').delete().eq('id', id);
  throwIfError(error);
}

export async function fetchModules(courseId: string): Promise<CourseModule[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('course_modules')
    .select('*')
    .eq('course_id', courseId)
    .order('order_index', { ascending: true });

  throwIfError(error);
  return data ?? [];
}

/** Persist new sequential phase positions (0, 1, 2, …) row by row. */
export async function reorderModules(
  _courseId: string,
  orderedIds: string[],
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  await Promise.all(
    orderedIds.map((id, index) =>
      supabase!.from('course_modules').update({ order_index: index }).eq('id', id),
    ),
  ).then((results) => {
    for (const { error } of results) throwIfError(error);
  });
}

export interface TopicOrderEntry {
  id: string;
  day_number: number;
  sort_order: number;
}

/**
 * Persist day numbers and within-day ordering for topics, row by row.
 * Pass every topic of the course so renumbering after a phase reorder sticks.
 */
export async function updateTopicOrdering(
  _courseId: string,
  entries: TopicOrderEntry[],
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (entries.length === 0) return;

  await Promise.all(
    entries.map((e) =>
      supabase!
        .from('topics')
        .update({ day_number: e.day_number, sort_order: e.sort_order })
        .eq('id', e.id),
    ),
  ).then((results) => {
    for (const { error } of results) throwIfError(error);
  });
}

export async function createModule(
  courseId: string,
  title: string,
  orderIndex: number,
): Promise<CourseModule> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('course_modules')
    .insert({ course_id: courseId, title, order_index: orderIndex })
    .select()
    .single();

  throwIfError(error);
  return data;
}

export async function updateModule(
  id: string,
  title: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('course_modules')
    .update({ title })
    .eq('id', id);
  throwIfError(error);
}

export async function deleteModule(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('course_modules')
    .delete()
    .eq('id', id);
  throwIfError(error);
}

export async function fetchTopics(courseId: string): Promise<Topic[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('topics')
    .select('*')
    .eq('course_id', courseId)
    .order('day_number', { ascending: true })
    .order('sort_order', { ascending: true });

  throwIfError(error);
  return data ?? [];
}

export async function createTopic(
  courseId: string,
  input: TopicInput,
  sortOrder = 0,
): Promise<Topic> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('topics')
    .insert({ course_id: courseId, ...input, sort_order: sortOrder })
    .select()
    .single();

  throwIfError(error);
  return data;
}

export async function updateTopic(
  id: string,
  input: TopicInput,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('topics')
    .update(input)
    .eq('id', id);
  throwIfError(error);
}

export async function deleteTopic(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase.from('topics').delete().eq('id', id);
  throwIfError(error);
}

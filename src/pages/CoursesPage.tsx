import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, CheckCircle2, Pencil, Plus, Tags } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import CourseFormModal, {
  CourseCardSkeleton,
  EmptyCourses,
  type CourseFormValues,
} from '@/components/CourseFormModal';
import CurriculumManager from '@/components/CurriculumManager';
import {
  fetchCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} from '@/lib/courses';
import type { CourseWithStats } from '@/lib/types';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export default function CoursesPage() {
  const { role } = useAuth();
  const toast = useToast();
  const isAdmin = role === 'admin';

  const [courses, setCourses] = useState<CourseWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseWithStats | null>(null);
  const [saving, setSaving] = useState(false);
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCourses(await fetchCourses());
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditingCourse(null);
    setModalOpen(true);
  }

  function openEdit(course: CourseWithStats) {
    setEditingCourse(course);
    setModalOpen(true);
  }

  async function handleSubmit(values: CourseFormValues) {
    setSaving(true);
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, values);
        toast.success('Course updated.');
      } else {
        await createCourse(values);
        toast.success('Course created.');
      }
      setModalOpen(false);
      setEditingCourse(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(course: CourseWithStats) {
    if (
      !window.confirm(
        `Delete "${course.title}"? All its phases and topics will be removed too.`,
      )
    )
      return;
    try {
      await deleteCourse(course.id);
      toast.success('Course deleted.');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const openCourse = courses.find((c) => c.id === openCourseId) ?? null;

  if (openCourse) {
    return (
      <CurriculumManager
        course={openCourse}
        onBack={() => {
          setOpenCourseId(null);
          void load();
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Courses
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {isAdmin
              ? 'Manage your course catalog and curriculum.'
              : 'Browse the available courses.'}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            New Course
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <CourseCardSkeleton />
          <CourseCardSkeleton />
          <CourseCardSkeleton />
        </div>
      ) : courses.length === 0 ? (
        <EmptyCourses />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    course.is_active
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {course.is_active && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {course.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <h2 className="mt-4 text-base font-bold text-gray-900">
                {course.title}
              </h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-gray-500 line-clamp-2">
                {course.description || 'No description yet.'}
              </p>

              <div className="mt-4 flex items-center gap-4 text-xs font-medium text-gray-500">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
                  {course.total_days} days
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Tags className="h-3.5 w-3.5 text-brand-600" />
                  {course.topic_count} topics
                </span>
              </div>

              {isAdmin && (
                <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
                  <button
                    onClick={() => setOpenCourseId(course.id)}
                    className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
                  >
                    Manage Curriculum
                  </button>
                  <button
                    onClick={() => openEdit(course)}
                    className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50 hover:text-gray-700"
                    aria-label={`Edit ${course.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(course)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CourseFormModal
        open={modalOpen}
        editing={
          editingCourse
            ? {
                title: editingCourse.title,
                description: editingCourse.description ?? '',
                total_days: editingCourse.total_days,
                is_active: editingCourse.is_active,
              }
            : null
        }
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditingCourse(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

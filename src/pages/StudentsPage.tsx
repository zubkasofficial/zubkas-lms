import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import AddStudentModal, {
  type AddStudentFormValues,
} from '@/components/AddStudentModal';
import EditEnrollmentModal, {
  type EditEnrollmentFormValues,
} from '@/components/EditEnrollmentModal';
import { fetchCourses } from '@/lib/courses';
import {
  fetchEnrollments,
  createStudentAccount,
  createEnrollment,
  updateEnrollment,
  deleteEnrollment,
} from '@/lib/enrollments';
import type { Course, EnrollmentStatus, EnrollmentWithDetails } from '@/lib/types';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const statusStyles: Record<EnrollmentStatus, string> = {
  active: 'bg-green-50 text-green-700',
  completed: 'bg-blue-50 text-blue-700',
  dropped: 'bg-gray-100 text-gray-500',
};

export default function StudentsPage() {
  const toast = useToast();

  const [enrollments, setEnrollments] = useState<EnrollmentWithDetails[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');

  const [addOpen, setAddOpen] = useState(false);
  const [savingAdd, setSavingAdd] = useState(false);

  const [editing, setEditing] = useState<EnrollmentWithDetails | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const load = useCallback(async () => {
    try {
      const [enrolls, crs] = await Promise.all([
        fetchEnrollments(),
        fetchCourses(),
      ]);
      setEnrollments(enrolls);
      setCourses(crs);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (courseFilter !== 'all' && e.course_id !== courseFilter) return false;
      if (!q) return true;
      const name = (e.student_name ?? '').toLowerCase();
      const email = (e.student_email ?? '').toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [enrollments, search, courseFilter]);

  async function handleAdd(values: AddStudentFormValues) {
    setSavingAdd(true);
    try {
      const userId = await createStudentAccount({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      });
      await createEnrollment({
        student_id: userId,
        course_id: values.course_id,
        join_date: values.join_date,
        status: 'active',
      });
      toast.success(`Student added and enrolled.`);
      setAddOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingAdd(false);
    }
  }

  async function handleEditSubmit(values: EditEnrollmentFormValues) {
    if (!editing) return;
    setSavingEdit(true);
    try {
      await updateEnrollment(editing.id, values);
      toast.success('Enrollment updated.');
      setEditOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(enrollment: EnrollmentWithDetails) {
    const name = enrollment.student_name?.trim() || enrollment.student_email || 'this student';
    if (
      !window.confirm(
        `Remove ${name}'s enrollment in "${enrollment.course_title ?? 'this course'}"? Their progress for this course will be removed too.`,
      )
    )
      return;
    try {
      await deleteEnrollment(enrollment.id);
      toast.success('Enrollment removed.');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Students
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Enroll students and manage their course participation.
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add & Enroll Student
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 sm:w-56"
        >
          <option value="all">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-white shadow-sm ring-1 ring-gray-200"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          {enrollments.length === 0 ? (
            <>
              <UserPlus className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-500">
                No students enrolled yet. Use “Add & Enroll Student” to create the
                first student account and enroll them in a course.
              </p>
            </>
          ) : (
            <>
              <Users className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-500">
                No students match your search or filter.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50/60">
                <tr>
                  {['Student', 'Course', 'Join Date', 'Status', 'Actions'].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((e) => (
                  <tr key={e.id} className="transition hover:bg-gray-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                          <GraduationCap className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-800">
                            {e.student_name?.trim() || 'Unnamed student'}
                          </p>
                          <p className="truncate text-xs text-gray-400">
                            {e.student_email || 'No email on file'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-700">
                        {e.course_title ?? '—'}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                        <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
                        {formatDate(e.join_date)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[e.status]}`}
                      >
                        {e.status.charAt(0).toUpperCase() + e.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditing(e);
                            setEditOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                          aria-label={`Edit enrollment for ${e.student_name ?? 'student'}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(e)}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-brand-700"
                          aria-label={`Remove enrollment for ${e.student_name ?? 'student'}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddStudentModal
        open={addOpen}
        courses={courses.map((c) => ({ id: c.id, title: c.title }))}
        saving={savingAdd}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
      />

      <EditEnrollmentModal
        open={editOpen}
        initial={
          editing
            ? { join_date: editing.join_date, status: editing.status }
            : null
        }
        saving={savingEdit}
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}

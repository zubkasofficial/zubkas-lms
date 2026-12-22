import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, CalendarDays, Hash, Pencil, Plus } from 'lucide-react';
import Modal from '@/components/Modal';

export interface CourseFormValues {
  title: string;
  description: string;
  total_days: number;
  is_active: boolean;
}

interface CourseFormModalProps {
  open: boolean;
  editing: CourseFormValues | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: CourseFormValues) => void;
}

export default function CourseFormModal({
  open,
  editing,
  saving,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [totalDays, setTotalDays] = useState(35);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setTitle(editing?.title ?? '');
    setDescription(editing?.description ?? '');
    setTotalDays(editing?.total_days ?? 35);
    setIsActive(editing?.is_active ?? true);
  }, [open, editing]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      title: title.trim(),
      description: description.trim() || null as unknown as string,
      total_days: totalDays,
      is_active: isActive,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Course' : 'Create Course'}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="course-title" className="block text-sm font-medium text-gray-700">
            Title
          </label>
          <input
            id="course-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Full Stack Web Development"
            className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="course-description"
            className="block text-sm font-medium text-gray-700"
          >
            Description
          </label>
          <textarea
            id="course-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this course covers…"
            className="mt-1.5 block w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="course-days"
            className="flex items-center gap-1.5 text-sm font-medium text-gray-700"
          >
            <CalendarDays className="h-4 w-4 text-gray-400" />
            Total days
          </label>
          <input
            id="course-days"
            type="number"
            min={1}
            max={365}
            required
            value={totalDays}
            onChange={(e) => setTotalDays(Number(e.target.value))}
            className="mt-1.5 block w-32 rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
          <span>
            <span className="block text-sm font-medium text-gray-700">
              Active course
            </span>
            <span className="block text-xs text-gray-500">
              Students can enroll in active courses.
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            onClick={() => setIsActive((v) => !v)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              isActive ? 'bg-brand-600' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                isActive ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </label>

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create course'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function EmptyCourses() {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
      <Hash className="mx-auto h-8 w-8 text-gray-300" />
      <p className="mt-3 text-sm font-medium text-gray-500">
        No courses yet. Create your first course to get started.
      </p>
    </div>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <div className="h-5 w-2/3 rounded bg-gray-200" />
      <div className="mt-3 h-3.5 w-full rounded bg-gray-100" />
      <div className="mt-2 h-3.5 w-1/2 rounded bg-gray-100" />
      <div className="mt-5 flex gap-3">
        <div className="h-9 w-24 rounded-lg bg-gray-200" />
        <div className="h-9 w-24 rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

export function CoursesIcon() {
  return <BookOpen className="h-5 w-5" />;
}

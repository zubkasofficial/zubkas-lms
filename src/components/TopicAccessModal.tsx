import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '@/components/Modal';
import {
  fetchEnrollments,
  fetchTopicAccess,
  saveTopicAccess,
} from '@/lib/enrollments';
import type { Topic } from '@/lib/types';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

interface TopicAccessModalProps {
  open: boolean;
  topic: Topic | null;
  courseId: string;
  saving?: boolean;
  onClose: () => void;
}

export default function TopicAccessModal({
  open,
  topic,
  courseId,
  onClose,
}: TopicAccessModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [students, setStudents] = useState<
    { student_id: string; name: string; email: string | null }[]
  >([]);
  const [selections, setSelections] = useState<Map<string, boolean>>(new Map());

  useEffect(() => {
    if (!open || !topic) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    (async () => {
      const [enrollments, access] = await Promise.all([
        fetchEnrollments(),
        fetchTopicAccess(topic.id),
      ]);
      if (cancelled) return;
      const courseStudents = enrollments
        .filter((e) => e.course_id === courseId)
        .map((e) => ({
          student_id: e.student_id,
          name: e.student_name ?? e.student_email ?? 'Unnamed student',
          email: e.student_email,
        }));
      setStudents(courseStudents);
      const accessMap = new Map(
        access.map((a) => [a.student_id, a.is_enabled]),
      );
      setSelections(
        new Map(courseStudents.map((s) => [s.student_id, accessMap.get(s.student_id) === true])),
      );
    })()
      .catch((err) => {
        if (!cancelled) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, topic, courseId]);

  if (!topic) return null;

  function toggle(studentId: string) {
    setSelections((cur) => {
      const next = new Map(cur);
      next.set(studentId, !(next.get(studentId) ?? false));
      return next;
    });
  }

  async function handleSave() {
    if (!topic) return;
    setSaving(true);
    try {
      await saveTopicAccess(
        topic.id,
        [...selections].map(([student_id, is_enabled]) => ({
          student_id,
          is_enabled,
        })),
      );
      onClose();
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Student access — ${topic.title}`}>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading students…
        </div>
      ) : loadError ? (
        <p className="py-6 text-center text-sm font-medium text-brand-700">{loadError}</p>
      ) : students.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          No students are enrolled in this course yet.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
          className="space-y-4"
        >
          <p className="text-sm text-gray-500">
            Tick the students who can open this topic. Unticked students see it
            locked.
          </p>
          {saveError && (
            <p className="text-xs font-medium text-brand-700">{saveError}</p>
          )}
          <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto rounded-xl ring-1 ring-gray-200">
            {students.map((s) => (
              <li key={s.student_id}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={selections.get(s.student_id) ?? false}
                    onChange={() => toggle(s.student_id)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-800">
                      {s.name}
                    </span>
                    {s.email && (
                      <span className="block truncate text-xs text-gray-400">{s.email}</span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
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
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save access'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

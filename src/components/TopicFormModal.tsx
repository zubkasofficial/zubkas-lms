import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/Modal';
import type { CourseModule, Topic } from '@/lib/types';

export interface TopicFormValues {
  day_number: number;
  module_id: string | null;
  title: string;
  video_url: string;
  resource_url: string;
  notes: string;
}

interface TopicFormModalProps {
  open: boolean;
  editing: Topic | null;
  modules: CourseModule[];
  totalDays: number;
  takenDays: number[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: TopicFormValues) => void;
}

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20';
const labelClass = 'block text-sm font-medium text-gray-700';

export default function TopicFormModal({
  open,
  editing,
  modules,
  totalDays,
  takenDays,
  saving,
  onClose,
  onSubmit,
}: TopicFormModalProps) {
  const [dayNumber, setDayNumber] = useState(1);
  const [moduleId, setModuleId] = useState('');
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [dayError, setDayError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDayNumber(editing?.day_number ?? nextFreeDay(takenDays));
    setModuleId(editing?.module_id ?? '');
    setTitle(editing?.title ?? '');
    setVideoUrl(editing?.video_url ?? '');
    setResourceUrl(editing?.resource_url ?? '');
    setNotes(editing?.notes ?? '');
    setDayError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  function nextFreeDay(taken: number[]): number {
    const used = new Set(taken);
    for (let d = 1; d <= totalDays; d++) {
      if (!used.has(d)) return d;
    }
    return 1;
  }

  function validateDay(value: number): string | null {
    if (!Number.isInteger(value) || value < 1 || value > totalDays) {
      return `Day number must be between 1 and ${totalDays}.`;
    }
    if (takenDays.includes(value) && value !== editing?.day_number) {
      return `Day ${value} already has a topic in this course.`;
    }
    return null;
  }

  function handleDayChange(value: number) {
    setDayNumber(value);
    setDayError(validateDay(value));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const error = validateDay(dayNumber);
    if (error) {
      setDayError(error);
      return;
    }
    onSubmit({
      day_number: dayNumber,
      module_id: moduleId || null,
      title: title.trim(),
      video_url: videoUrl.trim() || null as unknown as string,
      resource_url: resourceUrl.trim() || null as unknown as string,
      notes: notes.trim() || null as unknown as string,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Topic' : 'Add Topic'}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="topic-day" className={labelClass}>
              Day number (1–{totalDays})
            </label>
            <input
              id="topic-day"
              type="number"
              min={1}
              max={totalDays}
              required
              value={dayNumber}
              onChange={(e) => handleDayChange(Number(e.target.value))}
              className={`${inputClass} ${dayError ? 'border-brand-500' : ''}`}
            />
            {dayError && (
              <p className="mt-1.5 text-xs font-medium text-brand-700">{dayError}</p>
            )}
          </div>
          <div>
            <label htmlFor="topic-module" className={labelClass}>
              Phase
            </label>
            <select
              id="topic-module"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className={inputClass}
            >
              <option value="">No phase (standalone)</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="topic-title" className={labelClass}>
            Title
          </label>
          <input
            id="topic-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Introduction to HTML"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="topic-video" className={labelClass}>
            Video URL
          </label>
          <input
            id="topic-video"
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://…"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="topic-resource" className={labelClass}>
            Resource URL
          </label>
          <input
            id="topic-resource"
            type="url"
            value={resourceUrl}
            onChange={(e) => setResourceUrl(e.target.value)}
            placeholder="https://…"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="topic-notes" className={labelClass}>
            Notes
          </label>
          <textarea
            id="topic-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Lesson notes, exercises, references…"
            className={`${inputClass} resize-none`}
          />
        </div>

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
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add topic'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

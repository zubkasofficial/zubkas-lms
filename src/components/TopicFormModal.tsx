import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/Modal';
import { extractUrl, classifyVideoUrl } from '@/lib/videoEmbed';
import type { CourseModule, Topic } from '@/lib/types';

export interface TopicFormValues {
  day_number: number;
  module_id: string | null;
  title: string;
  video_url: string;
  bunny_url: string;
  vimeo_url: string;
  youtube_url: string;
  resource_url: string;
  notes: string;
}

interface TopicFormModalProps {
  open: boolean;
  editing: Topic | null;
  modules: CourseModule[];
  totalDays: number;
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
  saving,
  onClose,
  onSubmit,
}: TopicFormModalProps) {
  const [dayNumber, setDayNumber] = useState(1);
  const [moduleId, setModuleId] = useState('');
  const [title, setTitle] = useState('');
  const [bunnyUrl, setBunnyUrl] = useState('');
  const [vimeoUrl, setVimeoUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [notes, setNotes] = useState('');
  // Legacy generic video URL that has no matching source field; preserved on save.
  const [legacyVideoUrl, setLegacyVideoUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    setDayNumber(editing?.day_number ?? 1);
    setModuleId(editing?.module_id ?? '');
    setTitle(editing?.title ?? '');
    setBunnyUrl(editing?.bunny_url ?? '');
    setVimeoUrl(editing?.vimeo_url ?? '');
    setYoutubeUrl(editing?.youtube_url ?? '');
    const legacy = extractUrl(editing?.video_url ?? '');
    const kind = classifyVideoUrl(legacy);
    if (kind === 'bunny') setBunnyUrl(legacy);
    else if (kind === 'vimeo') setVimeoUrl(legacy);
    else if (kind === 'youtube') setYoutubeUrl(legacy);
    setLegacyVideoUrl(kind === 'generic' ? legacy : '');
    setResourceUrl(editing?.resource_url ?? '');
    setNotes(editing?.notes ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      day_number: dayNumber,
      module_id: moduleId || null,
      title: title.trim(),
      video_url: legacyVideoUrl || (null as unknown as string),
      bunny_url: extractUrl(bunnyUrl) || (null as unknown as string),
      vimeo_url: extractUrl(vimeoUrl) || (null as unknown as string),
      youtube_url: extractUrl(youtubeUrl) || (null as unknown as string),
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
              onChange={(e) => setDayNumber(Number(e.target.value))}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-gray-400">
              Multiple topics can share the same day.
            </p>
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

        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700">
            Videos{' '}
            <span className="font-normal text-gray-400">
              — optional, add any one, two, or all three
            </span>
          </p>
          <div>
            <label htmlFor="topic-bunny" className={labelClass}>
              Bunny.net Stream URL / Embed
            </label>
            <input
              id="topic-bunny"
              type="text"
              value={bunnyUrl}
              onChange={(e) => setBunnyUrl(e.target.value)}
              placeholder="https://iframe.mediadelivery.net/embed/..."
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-gray-400">
              Paste the stream URL, direct video URL, or the full embed code.
            </p>
          </div>
          <div>
            <label htmlFor="topic-vimeo" className={labelClass}>
              Vimeo Video URL
            </label>
            <input
              id="topic-vimeo"
              type="url"
              value={vimeoUrl}
              onChange={(e) => setVimeoUrl(e.target.value)}
              placeholder="https://vimeo.com/..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="topic-youtube" className={labelClass}>
              YouTube Video URL
            </label>
            <input
              id="topic-youtube"
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtu.be/..."
              className={inputClass}
            />
          </div>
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

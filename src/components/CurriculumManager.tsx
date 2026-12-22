import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/Modal';
import TopicFormModal, { type TopicFormValues } from '@/components/TopicFormModal';
import {
  fetchModules,
  fetchTopics,
  createModule,
  updateModule,
  deleteModule,
  createTopic,
  updateTopic,
  deleteTopic,
} from '@/lib/courses';
import type { Course, CourseModule, Topic } from '@/lib/types';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

interface CurriculumManagerProps {
  course: Course;
  onBack: () => void;
}

export default function CurriculumManager({ course, onBack }: CurriculumManagerProps) {
  const toast = useToast();
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);

  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [savingModule, setSavingModule] = useState(false);

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);

  const load = useCallback(async () => {
    try {
      const [mods, tps] = await Promise.all([
        fetchModules(course.id),
        fetchTopics(course.id),
      ]);
      setModules(mods);
      setTopics(tps);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [course.id, toast]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const standalone = useMemo(
    () => topics.filter((t) => t.module_id === null),
    [topics],
  );

  const takenDays = useMemo(() => topics.map((t) => t.day_number), [topics]);

  function openModuleCreate() {
    setEditingModule(null);
    setModuleTitle('');
    setModuleModalOpen(true);
  }

  function openModuleEdit(mod: CourseModule) {
    setEditingModule(mod);
    setModuleTitle(mod.title);
    setModuleModalOpen(true);
  }

  async function handleModuleSubmit() {
    const title = moduleTitle.trim();
    if (!title) return;
    setSavingModule(true);
    try {
      if (editingModule) {
        await updateModule(editingModule.id, title);
        toast.success('Phase updated.');
      } else {
        await createModule(course.id, title, modules.length);
        toast.success('Phase added.');
      }
      setModuleModalOpen(false);
      setEditingModule(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingModule(false);
    }
  }

  async function handleModuleDelete(mod: CourseModule) {
    const topicCount = topics.filter((t) => t.module_id === mod.id).length;
    const message =
      topicCount > 0
        ? `Delete "${mod.title}"? Its ${topicCount} topic${
            topicCount === 1 ? '' : 's'
          } will remain in the course without a phase.`
        : `Delete "${mod.title}"?`;
    if (!window.confirm(message)) return;
    try {
      await deleteModule(mod.id);
      toast.success('Phase deleted.');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  function openTopicCreate() {
    setEditingTopic(null);
    setTopicModalOpen(true);
  }

  function openTopicEdit(topic: Topic) {
    setEditingTopic(topic);
    setTopicModalOpen(true);
  }

  async function handleTopicSubmit(values: TopicFormValues) {
    setSavingTopic(true);
    try {
      if (editingTopic) {
        await updateTopic(editingTopic.id, values);
        toast.success('Topic updated.');
      } else {
        await createTopic(course.id, values);
        toast.success('Topic added.');
      }
      setTopicModalOpen(false);
      setEditingTopic(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingTopic(false);
    }
  }

  async function handleTopicDelete(topic: Topic) {
    if (!window.confirm(`Delete "Day ${topic.day_number}: ${topic.title}"?`))
      return;
    try {
      await deleteTopic(topic.id);
      toast.success('Topic deleted.');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {course.title}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
                {course.total_days} days
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-brand-600" />
                {modules.length} phases
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-brand-600" />
                {topics.length} topics
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={openModuleCreate}
              className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              <Plus className="h-4 w-4" />
              Add Phase
            </button>
            <button
              onClick={openTopicCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Add Topic
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
            />
          ))}
        </div>
      ) : topics.length === 0 && modules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-500">
            No curriculum yet. Add phases and topics to build this course.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {modules.map((mod) => {
            const modTopics = topics.filter((t) => t.module_id === mod.id);
            return (
              <section
                key={mod.id}
                className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
              >
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/60 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-gray-800">{mod.title}</h2>
                  <div className="flex items-center gap-1">
                    <span className="mr-2 text-xs font-medium text-gray-400">
                      {modTopics.length} topic{modTopics.length === 1 ? '' : 's'}
                    </span>
                    <button
                      onClick={() => openModuleEdit(mod)}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-600"
                      aria-label={`Edit phase ${mod.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleModuleDelete(mod)}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-brand-700"
                      aria-label={`Delete phase ${mod.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <TopicList
                  topics={modTopics}
                  onEdit={openTopicEdit}
                  onDelete={handleTopicDelete}
                />
              </section>
            );
          })}

          {standalone.length > 0 && (
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
              <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/60 px-5 py-3.5">
                <h2 className="text-sm font-bold text-gray-500">
                  Standalone topics
                </h2>
                <span className="text-xs font-medium text-gray-400">
                  {standalone.length} topic{standalone.length === 1 ? '' : 's'}
                </span>
              </div>
              <TopicList
                topics={standalone}
                onEdit={openTopicEdit}
                onDelete={handleTopicDelete}
              />
            </section>
          )}
        </div>
      )}

      <Modal
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        title={editingModule ? 'Edit Phase' : 'Add Phase'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleModuleSubmit();
          }}
          className="space-y-5"
        >
          <div>
            <label htmlFor="module-title" className="block text-sm font-medium text-gray-700">
              Phase title
            </label>
            <input
              id="module-title"
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder="e.g. Phase 1: Basics"
              className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setModuleModalOpen(false)}
              className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingModule}
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingModule
                ? 'Saving…'
                : editingModule
                  ? 'Save changes'
                  : 'Add phase'}
            </button>
          </div>
        </form>
      </Modal>

      <TopicFormModal
        open={topicModalOpen}
        editing={editingTopic}
        modules={modules}
        totalDays={course.total_days}
        takenDays={takenDays}
        saving={savingTopic}
        onClose={() => {
          setTopicModalOpen(false);
          setEditingTopic(null);
        }}
        onSubmit={handleTopicSubmit}
      />
    </div>
  );
}

function TopicList({
  topics,
  onEdit,
  onDelete,
}: {
  topics: Topic[];
  onEdit: (t: Topic) => void;
  onDelete: (t: Topic) => void;
}) {
  if (topics.length === 0) {
    return (
      <p className="px-5 py-4 text-sm text-gray-400">No topics in this phase yet.</p>
    );
  }
  return (
    <ul className="divide-y divide-gray-100">
      {topics.map((topic) => (
        <li
          key={topic.id}
          className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-gray-50/60"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
            {topic.day_number}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-800">
              {topic.title}
            </p>
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-gray-400">
              {topic.video_url && <span>Video attached</span>}
              {topic.resource_url && <span>Resource attached</span>}
              {topic.notes && <span>Notes</span>}
              {!topic.video_url && !topic.resource_url && !topic.notes && (
                <span>No materials yet</span>
              )}
            </p>
          </div>
          <button
            onClick={() => onEdit(topic)}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            aria-label={`Edit topic ${topic.title}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(topic)}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-brand-700"
            aria-label={`Delete topic ${topic.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

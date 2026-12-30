import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  GripVertical,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import Modal from '@/components/Modal';
import VideoPlayer from '@/components/VideoPlayer';
import { getTopicVideos } from '@/lib/videoEmbed';
import TopicFormModal, { type TopicFormValues } from '@/components/TopicFormModal';
import TopicAccessModal from '@/components/TopicAccessModal';
import {
  fetchModules,
  fetchTopics,
  createModule,
  updateModule,
  deleteModule,
  createTopic,
  updateTopic,
  deleteTopic,
  reorderModules,
  updateTopicOrdering,
  type TopicOrderEntry,
} from '@/lib/courses';
import type { Course, CourseModule, Topic } from '@/lib/types';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

interface CurriculumManagerProps {
  course: Course;
  onBack: () => void;
}

/**
 * Sequentially renumber topics across the whole course, phase by phase.
 * Topics sharing a day number stay grouped on that day (keeping their
 * within-day order), and day numbers follow the new phase order with no gaps.
 */
function buildRenumberEntries(modules: CourseModule[], topics: Topic[]): TopicOrderEntry[] {
  const entries: TopicOrderEntry[] = [];
  let nextDay = 1;

  const emit = (group: Topic[]) => {
    if (group.length === 0) return;
    const day = nextDay++;
    group.forEach((t, i) => entries.push({ id: t.id, day_number: day, sort_order: i }));
  };

  for (const mod of modules) {
    const modTopics = topics
      .filter((t) => t.module_id === mod.id)
      .sort((a, b) => a.day_number - b.day_number || a.sort_order - b.sort_order);
    let group: Topic[] = [];
    for (const t of modTopics) {
      if (group.length > 0 && t.day_number !== group[0].day_number) {
        emit(group);
        group = [];
      }
      group.push(t);
    }
    emit(group);
  }

  // Standalone topics keep their relative position at the end.
  const standalone = topics
    .filter((t) => t.module_id === null)
    .sort((a, b) => a.day_number - b.day_number || a.sort_order - b.sort_order);
  let group: Topic[] = [];
  for (const t of standalone) {
    if (group.length > 0 && t.day_number !== group[0].day_number) {
      emit(group);
      group = [];
    }
    group.push(t);
  }
  emit(group);

  return entries;
}

export default function CurriculumManager({ course, onBack }: CurriculumManagerProps) {
  const toast = useToast();
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);

  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [savingModule, setSavingModule] = useState(false);

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);

  const dragModuleId = useRef<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [accessTopic, setAccessTopic] = useState<Topic | null>(null);
  const [previewTopic, setPreviewTopic] = useState<Topic | null>(null);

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
        // Place a new topic after the existing topics of the same day.
        const sameDayCount = topics.filter(
          (t) => t.module_id === values.module_id && t.day_number === values.day_number,
        ).length;
        await createTopic(course.id, values, sameDayCount);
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

  async function handleDrop(targetId: string) {
    const draggedId = dragModuleId.current;
    dragModuleId.current = null;
    setDragOverId(null);
    if (!draggedId || draggedId === targetId) return;

    const ordered = modules.map((m) => m.id);
    const fromIndex = ordered.indexOf(draggedId);
    const targetIndex = ordered.indexOf(targetId);
    if (fromIndex === -1 || targetIndex === -1) return;

    ordered.splice(fromIndex, 1);
    ordered.splice(targetIndex, 0, draggedId);
    if (ordered.join() === modules.map((m) => m.id).join()) return;

    // Optimistically apply the new phase order.
    const prevModules = modules;
    const idToModule = new Map(modules.map((m) => [m.id, m]));
    setModules(ordered.map((id, i) => ({ ...idToModule.get(id)!, order_index: i })));
    setReordering(true);
    try {
      await reorderModules(course.id, ordered);

      // Renumber topics so day numbers follow the new phase order without gaps.
      const reorderedModules = ordered.map((id, i) => ({
        ...idToModule.get(id)!,
        order_index: i,
      }));
      const entries = buildRenumberEntries(reorderedModules, topics);
      if (entries.length > 0) {
        await updateTopicOrdering(course.id, entries);
        setTopics(
          topics.map((t) => {
            const e = entries.find((x) => x.id === t.id);
            return e ? { ...t, day_number: e.day_number, sort_order: e.sort_order } : t;
          }),
        );
      }
      toast.success('Phase order saved.');
    } catch (err) {
      setModules(prevModules);
      toast.error(errorMessage(err));
      await load();
    } finally {
      setReordering(false);
    }
  }

  const topicsByModule = useMemo(() => {
    const map = new Map<string, Topic[]>();
    for (const t of topics) {
      if (t.module_id === null) continue;
      const list = map.get(t.module_id) ?? [];
      list.push(t);
      map.set(t.module_id, list);
    }
    return map;
  }, [topics]);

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
        {modules.length > 1 && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
            <GripVertical className="h-3.5 w-3.5" />
            Drag the handle on a phase header to reorder phases. Day numbers update
            automatically.
          </p>
        )}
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
        <div className={`space-y-5 ${reordering ? 'opacity-70' : ''}`}>
          {modules.map((mod, index) => {
            const modTopics = topicsByModule.get(mod.id) ?? [];
            const isDragOver = dragOverId === mod.id && dragModuleId.current !== mod.id;
            return (
              <section
                key={mod.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverId(mod.id);
                }}
                onDragLeave={() => setDragOverId((cur) => (cur === mod.id ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDrop(mod.id);
                }}
                className={`overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition ${
                  isDragOver
                    ? 'ring-2 ring-brand-600'
                    : 'ring-gray-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/60 px-3 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      draggable
                      onDragStart={(e) => {
                        dragModuleId.current = mod.id;
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', mod.id);
                      }}
                      onDragEnd={() => {
                        dragModuleId.current = null;
                        setDragOverId(null);
                      }}
                      className="flex h-8 w-8 shrink-0 cursor-grab items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-200 hover:text-gray-600 active:cursor-grabbing"
                      aria-label={`Reorder phase ${mod.title}`}
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-50 text-xs font-bold text-brand-700 sm:flex">
                      {index + 1}
                    </span>
                    <h2 className="truncate text-sm font-bold text-gray-800">
                      {mod.title}
                    </h2>
                  </div>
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
                  onAccess={setAccessTopic}
                  onPreview={setPreviewTopic}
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
                onAccess={setAccessTopic}
                onPreview={setPreviewTopic}
              />
            </section>
          )}

          {reordering && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs font-medium text-gray-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving new order…
            </div>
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

      <TopicAccessModal
        open={accessTopic !== null}
        topic={accessTopic}
        courseId={course.id}
        onClose={() => setAccessTopic(null)}
      />

      <Modal
        open={previewTopic !== null}
        onClose={() => setPreviewTopic(null)}
        title={previewTopic ? `Preview: ${previewTopic.title}` : 'Video Preview'}
      >
        {previewTopic && (
          <VideoPreviewBody topic={previewTopic} />
        )}
      </Modal>

      <TopicFormModal
        open={topicModalOpen}
        editing={editingTopic}
        modules={modules}
        totalDays={course.total_days}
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

function SourceBadge({
  children,
  colorClass,
}: {
  children: ReactNode;
  colorClass: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${colorClass}`}
    >
      {children}
    </span>
  );
}

function TopicList({
  topics,
  onEdit,
  onDelete,
  onAccess,
  onPreview,
}: {
  topics: Topic[];
  onEdit: (t: Topic) => void;
  onDelete: (t: Topic) => void;
  onAccess: (t: Topic) => void;
  onPreview: (t: Topic) => void;
}) {
  if (topics.length === 0) {
    return (
      <p className="px-5 py-4 text-sm text-gray-400">No topics in this phase yet.</p>
    );
  }

  // Group topics that share a day so same-day topics render under one badge.
  const groups: { day: number; items: Topic[] }[] = [];
  for (const t of topics) {
    const last = groups[groups.length - 1];
    if (last && last.day === t.day_number) {
      last.items.push(t);
    } else {
      groups.push({ day: t.day_number, items: [t] });
    }
  }

  return (
    <ul className="divide-y divide-gray-100">
      {groups.map((group) =>
        group.items.map((topic, i) => (
          <li
            key={topic.id}
            className={`flex items-center gap-4 px-5 py-3.5 transition hover:bg-gray-50/60 ${
              i > 0 ? 'bg-gray-50/40' : ''
            }`}
          >
            {i === 0 ? (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                {group.day}
              </span>
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-300">
                  Day {group.day}
                </span>
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-800">
                {topic.title}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
                {topic.bunny_url && (
                  <SourceBadge colorClass="bg-orange-50 text-orange-700 ring-orange-100">
                    Bunny
                  </SourceBadge>
                )}
                {topic.vimeo_url && (
                  <SourceBadge colorClass="bg-sky-50 text-sky-700 ring-sky-100">
                    Vimeo
                  </SourceBadge>
                )}
                {topic.youtube_url && (
                  <SourceBadge colorClass="bg-red-50 text-red-700 ring-red-100">
                    YouTube
                  </SourceBadge>
                )}
                {!topic.bunny_url && !topic.vimeo_url && !topic.youtube_url && topic.video_url && (
                  <SourceBadge colorClass="bg-brand-50 text-brand-700 ring-brand-100">
                    Video
                  </SourceBadge>
                )}
                {topic.resource_url && <span>Resource attached</span>}
                {topic.notes && <span>Notes</span>}
                {!topic.bunny_url && !topic.vimeo_url && !topic.youtube_url &&
                  !topic.video_url && !topic.resource_url && !topic.notes && (
                    <span>No materials yet</span>
                  )}
              </p>
            </div>
            <button
              onClick={() => {
                if (getTopicVideos(topic).length > 0) onPreview(topic);
              }}
              disabled={getTopicVideos(topic).length === 0}
              className={`rounded-lg p-1.5 transition ${
                getTopicVideos(topic).length > 0
                  ? 'text-brand-600 hover:bg-brand-50'
                  : 'cursor-not-allowed text-gray-300'
              }`}
              aria-label={
                getTopicVideos(topic).length > 0
                  ? `Preview video for ${topic.title}`
                  : `No video for ${topic.title}`
              }
              title={
                getTopicVideos(topic).length > 0
                  ? 'Preview video'
                  : 'No video attached'
              }
            >
              <Play className="h-4 w-4" />
            </button>
            <button
              onClick={() => onEdit(topic)}
              className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              aria-label={`Edit topic ${topic.title}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => onAccess(topic)}
              className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-brand-700"
              aria-label={`Student access for ${topic.title}`}
              title="Student access"
            >
              <Lock className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(topic)}
              className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-brand-700"
              aria-label={`Delete topic ${topic.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        )),
      )}
    </ul>
  );
}

function VideoPreviewBody({ topic }: { topic: Topic }) {
  const videos = getTopicVideos(topic);
  if (videos.length === 0) {
    return (
      <p className="text-sm text-gray-500">No video is attached to this topic.</p>
    );
  }
  return <VideoPlayer videos={videos} />;
}

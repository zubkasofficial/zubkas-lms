import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, ChevronDown, ChevronUp, ExternalLink, FileText, Lock, CirclePlay as PlayCircle, RefreshCw, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  fetchMyEnrollments,
  fetchMyCourseDetail,
  fetchEnabledTopicIds,
  setTopicProgress,
  type MyCourseDetail,
} from '@/lib/studentPortal';
import {
  fetchHolidays,
  fetchExcludeSundays,
  type TopicProgress,
} from '@/lib/progress';
import { buildSchedule, type ScheduleSlot } from '@/lib/schedule';
import { getTopicVideos, type VideoEntry } from '@/lib/videoEmbed';
import { formatDate } from '@/lib/delay';
import CompletionDonut from '@/components/charts/CompletionDonut';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export default function StudentCourse() {
  const { user } = useAuth();
  const toast = useToast();
  const [detail, setDetail] = useState<MyCourseDetail | null>(null);
  const [joinDate, setJoinDate] = useState('');
  const [excludeSundays, setExcludeSundays] = useState(true);
  const [holidayDates, setHolidayDates] = useState<Map<string, string>>(new Map());
  const [enabledTopicIds, setEnabledTopicIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [togglingTopic, setTogglingTopic] = useState<string | null>(null);
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const enrollments = await fetchMyEnrollments(user.id);
      const active = enrollments.find((e) => e.status === 'active') ?? enrollments[0];
      if (!active) {
        setDetail(null);
        setEnabledTopicIds(new Set());
        return;
      }
      const [courseDetail, enabled, holidays, sundays] = await Promise.all([
        fetchMyCourseDetail(active.course_id, active.enrollment_id),
        fetchEnabledTopicIds(user.id),
        fetchHolidays(),
        fetchExcludeSundays(),
      ]);
      setDetail(courseDetail);
      setEnabledTopicIds(enabled);
      setJoinDate(active.join_date);
      setExcludeSundays(sundays);
      setHolidayDates(new Map(holidays.map((h) => [h.holiday_date, h.reason])));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleTopic(topic: TopicProgress) {
    if (!detail) return;
    const next: 'pending' | 'completed' =
      topic.status === 'completed' ? 'pending' : 'completed';
    setTogglingTopic(topic.topic_id);
    try {
      await setTopicProgress(detail.enrollmentId, topic.topic_id, next);
      setDetail((current) =>
        current
          ? {
              ...current,
              topics: current.topics.map((t) =>
                t.topic_id === topic.topic_id ? { ...t, status: next } : t,
              ),
            }
          : current,
      );
      toast.success(
        next === 'completed' ? 'Topic marked completed.' : 'Topic marked pending.',
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTogglingTopic(null);
    }
  }

  const isTopicEnabled = useCallback(
    (topicId: string) => enabledTopicIds.has(topicId),
    [enabledTopicIds],
  );

  const schedule = useMemo(() => {
    const maxDay = Math.max(0, ...(detail?.topics ?? []).map((t) => t.day_number));
    return buildSchedule(joinDate, maxDay, excludeSundays, holidayDates);
  }, [detail, joinDate, excludeSundays, holidayDates]);

  const completedCount = (detail?.topics ?? []).filter(
    (t) => t.status === 'completed',
  ).length;

  const grouped = useMemo(() => {
    if (!detail) return { phased: [], unphased: [] as TopicProgress[] };
    const byModule = new Map<string, TopicProgress[]>();
    const unphased: TopicProgress[] = [];
    for (const t of detail.topics) {
      if (t.module_id && detail.modules.some((m) => m.id === t.module_id)) {
        const list = byModule.get(t.module_id) ?? [];
        list.push(t);
        byModule.set(t.module_id, list);
      } else {
        unphased.push(t);
      }
    }
    const phased = detail.modules
      .map((m) => ({ module: m, topics: byModule.get(m.id) ?? [] }))
      .filter((g) => g.topics.length > 0 || true);
    return { phased, unphased };
  }, [detail]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">My Course</h1>
          <p className="mt-1 text-sm text-gray-500">
            Work through your lessons and mark each topic as you complete it.
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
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
      ) : !detail ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-500">
            You are not enrolled in a course yet. Ask your instructor to enroll you.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-col items-center gap-5 rounded-2xl bg-white px-5 py-5 shadow-sm ring-1 ring-gray-200 sm:flex-row">
            <CompletionDonut completed={completedCount} total={detail.topics.length} />
            <div className="flex-1 self-stretch">
              <p className="text-sm font-semibold text-gray-800">
                {completedCount} of {detail.topics.length} topics completed
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {detail.topics.length - completedCount > 0
                  ? `${detail.topics.length - completedCount} topic${detail.topics.length - completedCount === 1 ? '' : 's'} left to finish the course.`
                  : 'All topics completed. Great work!'}
              </p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200/60">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completedCount === detail.topics.length && detail.topics.length > 0
                      ? 'bg-green-500'
                      : 'bg-brand-600'
                  }`}
                  style={{
                    width: `${
                      detail.topics.length > 0
                        ? Math.round((completedCount / detail.topics.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {detail.topics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
              <p className="text-sm font-medium text-gray-500">
                This course has no topics yet. Check back soon.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {grouped.phased.map(({ module, topics }) => (
                <section
                  key={module.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
                >
                  <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/60 px-5 py-3.5">
                    <h2 className="text-sm font-bold text-gray-800">{module.title}</h2>
                    <span className="text-xs font-medium text-gray-400">
                      {topics.filter((t) => t.status === 'completed').length} of{' '}
                      {topics.length} done
                    </span>
                  </div>
                  <TopicList
                    topics={topics}
                    schedule={schedule}
                    togglingTopic={togglingTopic}
                    expandedTopicId={expandedTopicId}
                    onExpand={(topicId) =>
                      setExpandedTopicId((cur) => (cur === topicId ? null : topicId))
                    }
                    isTopicEnabled={isTopicEnabled}
                    onToggle={toggleTopic}
                  />
                </section>
              ))}

              {grouped.unphased.length > 0 && (
                <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                  <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/60 px-5 py-3.5">
                    <h2 className="text-sm font-bold text-gray-500">Other topics</h2>
                    <span className="text-xs font-medium text-gray-400">
                      {grouped.unphased.filter((t) => t.status === 'completed').length} of{' '}
                      {grouped.unphased.length} done
                    </span>
                  </div>
                  <TopicList
                    topics={grouped.unphased}
                    schedule={schedule}
                    togglingTopic={togglingTopic}
                    expandedTopicId={expandedTopicId}
                    onExpand={(topicId) =>
                      setExpandedTopicId((cur) => (cur === topicId ? null : topicId))
                    }
                    isTopicEnabled={isTopicEnabled}
                    onToggle={toggleTopic}
                  />
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SkipRow({ skip }: { skip: { kind: 'holiday' | 'sunday'; iso: string; reason?: string } }) {
  return (
    <li className="flex items-center gap-3 bg-amber-50/70 px-5 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
        {skip.kind === 'holiday' ? (
          <CalendarDays className="h-4 w-4" />
        ) : (
          <Sun className="h-4 w-4" />
        )}
      </span>
      <p className="min-w-0 flex-1 truncate text-xs font-semibold text-amber-800">
        {formatDate(skip.iso)}
        {skip.kind === 'holiday'
          ? ` — Holiday: ${skip.reason}`
          : ' — Sunday Off'}
      </p>
      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
        {skip.kind === 'holiday' ? 'Holiday' : 'Sunday Off'}
      </span>
    </li>
  );
}

function TopicList({
  topics,
  schedule,
  togglingTopic,
  expandedTopicId,
  onExpand,
  isTopicEnabled,
  onToggle,
}: {
  topics: TopicProgress[];
  schedule: Map<number, ScheduleSlot>;
  togglingTopic: string | null;
  expandedTopicId: string | null;
  onExpand: (topicId: string) => void;
  isTopicEnabled: (topicId: string) => boolean;
  onToggle: (t: TopicProgress) => void;
}) {
  const renderedSkips = new Set<string>();
  return (
    <ul className="divide-y divide-gray-100">
      {topics.map((t) => {
        const slot = schedule.get(t.day_number);
        const pendingSkips = (slot?.preSkips ?? []).filter(
          (s) => !renderedSkips.has(s.iso),
        );
        for (const s of pendingSkips) renderedSkips.add(s.iso);
        return (
          <SkipBlock
            key={t.topic_id}
            skips={pendingSkips}
            t={t}
            slot={slot}
            togglingTopic={togglingTopic}
            expandedTopicId={expandedTopicId}
            onExpand={onExpand}
            isTopicEnabled={isTopicEnabled}
            onToggle={onToggle}
          />
        );
      })}
    </ul>
  );
}

function SkipBlock({
  skips,
  t,
  slot,
  togglingTopic,
  expandedTopicId,
  onExpand,
  isTopicEnabled,
  onToggle,
}: {
  skips: { kind: 'holiday' | 'sunday'; iso: string; reason?: string }[];
  t: TopicProgress;
  slot: ScheduleSlot | undefined;
  togglingTopic: string | null;
  expandedTopicId: string | null;
  onExpand: (topicId: string) => void;
  isTopicEnabled: (topicId: string) => boolean;
  onToggle: (t: TopicProgress) => void;
}) {
  return (
    <>
      {skips.map((s) => (
        <SkipRow key={s.iso} skip={s} />
      ))}
      <TopicRow
        t={t}
        slot={slot}
        togglingTopic={togglingTopic}
        expandedTopicId={expandedTopicId}
        onExpand={onExpand}
        isTopicEnabled={isTopicEnabled}
        onToggle={onToggle}
      />
    </>
  );
}

function TopicRow({
  t,
  slot,
  togglingTopic,
  expandedTopicId,
  onExpand,
  isTopicEnabled,
  onToggle,
}: {
  t: TopicProgress;
  slot: ScheduleSlot | undefined;
  togglingTopic: string | null;
  expandedTopicId: string | null;
  onExpand: (topicId: string) => void;
  isTopicEnabled: (topicId: string) => boolean;
  onToggle: (t: TopicProgress) => void;
}) {
        const enabled = isTopicEnabled(t.topic_id);
        const expanded = expandedTopicId === t.topic_id && enabled;
        const videos = useMemo(() => getTopicVideos(t), [t]);
        const hasMaterials = Boolean(
          videos.length > 0 || t.resource_url || t.notes,
        );
        return (
          <li
            key={t.topic_id}
            className={`px-5 py-3.5 transition ${
              !enabled
                ? 'cursor-not-allowed bg-gray-100/70 opacity-60'
                : t.status === 'completed'
                  ? 'bg-green-50/40'
                  : 'hover:bg-gray-50/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  !enabled
                    ? 'bg-gray-200 text-gray-400'
                    : t.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-brand-50 text-brand-700'
                }`}
              >
                {!enabled ? <Lock className="h-4 w-4" /> : t.status === 'completed' ? '✓' : t.day_number}
              </span>
              {enabled ? (
                <button
                  type="button"
                  onClick={() => onExpand(t.topic_id)}
                  className="min-w-0 flex-1 text-left"
                  aria-expanded={expanded}
                >
                  <p className="truncate text-sm font-semibold text-gray-800">{t.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    {slot?.iso && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 ring-1 ring-blue-100">
                        <CalendarDays className="h-3 w-3" />
                        {formatDate(slot.iso)}
                      </span>
                    )}
                    <span
                      className={
                        t.status === 'completed'
                          ? 'text-green-600'
                          : t.status === 'pending'
                            ? 'text-amber-600'
                            : 'text-gray-400'
                      }
                    >
                      {t.status === 'completed'
                        ? 'Completed'
                        : t.status === 'pending'
                          ? 'Pending'
                          : 'Not started'}
                    </span>
                  </p>
                </button>
              ) : (
                <div className="min-w-0 flex-1" title="Locked by admin">
                  <p className="truncate text-sm font-semibold text-gray-500">{t.title}</p>
                  <p className="flex items-center gap-1 text-xs text-gray-400">
                    <Lock className="h-3 w-3" />
                    Locked by admin
                  </p>
                </div>
              )}
              {enabled && hasMaterials && (
                <span className="hidden shrink-0 items-center gap-2 text-gray-400 sm:flex">
                  {videos.length > 0 && (
                    <PlayCircle className="h-4 w-4 text-brand-600" aria-label="Video available" />
                  )}
                  {t.resource_url && (
                    <FileText className="h-4 w-4 text-brand-600" aria-label="Reference available" />
                  )}
                </span>
              )}
              {enabled ? (
                <>
                  <button
                    type="button"
                    onClick={() => onExpand(t.topic_id)}
                    className="shrink-0 rounded-lg border border-gray-200 bg-white p-2 text-gray-500 transition hover:bg-gray-50"
                    aria-expanded={expanded}
                    aria-label={expanded ? 'Hide lesson' : 'View lesson'}
                  >
                    {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => onToggle(t)}
                    disabled={togglingTopic === t.topic_id}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      t.status === 'completed'
                        ? 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                        : 'bg-green-600 text-white hover:bg-green-700 hover:shadow-md'
                    }`}
                  >
                    {togglingTopic === t.topic_id
                      ? 'Saving…'
                      : t.status === 'completed'
                        ? '✓ Completed'
                        : 'Mark as Completed'}
                  </button>
                </>
              ) : (
                <span className="shrink-0 rounded-lg border border-gray-200 bg-gray-100 px-3.5 py-2 text-xs font-semibold text-gray-400">
                  Locked
                </span>
              )}
            </div>

            {enabled && expanded && (
              <div className="ml-12 mt-3 space-y-3 rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200">
                <div className="flex flex-wrap gap-2">
                  {videos.length > 0 && <TopicVideoPlayer key={t.topic_id} videos={videos} />}
                  {videos.length === 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-gray-400 ring-1 ring-gray-200">
                      <PlayCircle className="h-3.5 w-3.5" />
                      No video yet
                    </span>
                  )}
                  {t.resource_url ? (
                    <a
                      href={t.resource_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Reference Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-gray-400 ring-1 ring-gray-200">
                      <FileText className="h-3.5 w-3.5" />
                      No reference yet
                    </span>
                  )}
                </div>
                {t.notes && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-gray-600">
                    {t.notes}
                  </p>
                )}
              </div>
            )}
          </li>
        );
}

function TopicVideoPlayer({ videos }: { videos: VideoEntry[] }) {
  const [activeKey, setActiveKey] = useState<VideoEntry['key']>(videos[0].key);
  const active = videos.find((v) => v.key === activeKey) ?? videos[0];

  return (
    <div className="w-full">
      <div className="relative w-full overflow-hidden rounded-xl bg-black shadow-md" style={{ aspectRatio: '16 / 9' }}>
        <iframe
          src={active.embedUrl}
          title={active.label}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen;"
          allowFullScreen
          loading="lazy"
        />
      </div>
      {videos.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Video source">
          {videos.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={v.key === active.key}
              onClick={() => setActiveKey(v.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                v.key === active.key
                  ? 'bg-brand-600 text-white shadow-sm hover:bg-brand-700'
                  : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      {active.watchUrl && (
        <a
          href={active.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-gray-500 transition hover:text-brand-700"
        >
          Open in new tab
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import {
  fetchStudentProgressRows,
  fetchHolidays,
  fetchExcludeSundays,
  fetchCourseTopicProgress,
  setTopicProgress,
  type StudentProgressRow,
  type TopicProgress,
} from '@/lib/progress';
import { calcDelayInfo, formatDate, toIso, type DelayStatus } from '@/lib/delay';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

const badgeRingClasses: Record<DelayStatus, string> = {
  ahead: 'ring-blue-200',
  'on-track': 'ring-green-200',
  'slightly-delayed': 'ring-amber-200',
  'critically-delayed': 'ring-brand-200',
};

const dotClasses: Record<DelayStatus, string> = {
  ahead: 'bg-blue-500',
  'on-track': 'bg-green-500',
  'slightly-delayed': 'bg-amber-500',
  'critically-delayed': 'bg-brand-600',
};

const delayFilterOptions: { value: 'all' | DelayStatus; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'on-track', label: 'On Track' },
  { value: 'ahead', label: 'Ahead' },
  { value: 'slightly-delayed', label: 'Slightly Delayed' },
  { value: 'critically-delayed', label: 'Critically Delayed' },
];

export default function ProgressTrackerPage() {
  const toast = useToast();
  const [rows, setRows] = useState<StudentProgressRow[]>([]);
  const [excludeSundays, setExcludeSundays] = useState(true);
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [delayFilter, setDelayFilter] = useState<'all' | DelayStatus>('all');

  const [drawerRow, setDrawerRow] = useState<StudentProgressRow | null>(null);
  const [drawerTopics, setDrawerTopics] = useState<TopicProgress[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [togglingTopic, setTogglingTopic] = useState<string | null>(null);

  const today = toIso(new Date());

  const load = useCallback(async () => {
    try {
      const [progressRows, holidays, sundays] = await Promise.all([
        fetchStudentProgressRows(),
        fetchHolidays(),
        fetchExcludeSundays(),
      ]);
      setRows(progressRows);
      setHolidayDates(new Set(holidays.map((h) => h.holiday_date)));
      setExcludeSundays(sundays);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const courses = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (r.course_id && !map.has(r.course_id)) map.set(r.course_id, r.course_title ?? 'Untitled course');
    }
    return Array.from(map, ([id, title]) => ({ id, title }));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .map((r) => ({
        row: r,
        info: calcDelayInfo(r.join_date, today, r.total_topics, r.completed_topics, excludeSundays, holidayDates),
      }))
      .filter(({ row, info }) => {
        if (courseFilter !== 'all' && row.course_id !== courseFilter) return false;
        if (delayFilter !== 'all' && info.delayStatus !== delayFilter) return false;
        if (!q) return true;
        const name = (row.student_name ?? '').toLowerCase();
        const email = (row.student_email ?? '').toLowerCase();
        return name.includes(q) || email.includes(q);
      });
  }, [rows, search, courseFilter, delayFilter, excludeSundays, holidayDates, today]);

  async function openDrawer(row: StudentProgressRow) {
    setDrawerRow(row);
    setDrawerTopics([]);
    setDrawerLoading(true);
    try {
      const topics = await fetchCourseTopicProgress(row.course_id, row.enrollment_id);
      setDrawerTopics(topics);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDrawerLoading(false);
    }
  }

  async function toggleTopic(topic: TopicProgress, next: 'pending' | 'completed') {
    if (!drawerRow) return;
    setTogglingTopic(topic.topic_id);
    try {
      await setTopicProgress(drawerRow.enrollment_id, topic.topic_id, next);
      setDrawerTopics((current) =>
        current.map((t) =>
          t.topic_id === topic.topic_id ? { ...t, status: next } : t,
        ),
      );
      setRows((current) =>
        current.map((r) =>
          r.enrollment_id === drawerRow.enrollment_id
            ? {
                ...r,
                completed_topics:
                  next === 'completed'
                    ? Math.min(r.completed_topics + 1, r.total_topics)
                    : Math.max(r.completed_topics - 1, 0),
              }
            : r,
        ),
      );
      toast.success(next === 'completed' ? 'Topic marked completed.' : 'Topic marked pending.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTogglingTopic(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Progress Tracker</h1>
        <p className="mt-1 text-sm text-gray-500">
          Compare each student&apos;s expected pace against what they&apos;ve completed.
        </p>
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-xs">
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
          className="block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 lg:w-52"
        >
          <option value="all">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          value={delayFilter}
          onChange={(e) => setDelayFilter(e.target.value as 'all' | DelayStatus)}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 lg:w-52"
        >
          {delayFilterOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white shadow-sm ring-1 ring-gray-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-gray-500">
            {rows.length === 0
              ? 'No students enrolled yet. Enroll students from the Students page to track their progress here.'
              : 'No students match your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50/60">
                <tr>
                  {['Student', 'Course', 'Join Date', 'Expected Day', 'Completed', 'Remaining', 'Progress', 'Delay', ''].map((h) => (
                    <th key={h} scope="col" className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(({ row, info }) => {
                  const pct = row.total_topics > 0 ? Math.round((row.completed_topics / row.total_topics) * 100) : 0;
                  return (
                    <tr
                      key={row.enrollment_id}
                      onClick={() => openDrawer(row)}
                      className="cursor-pointer transition hover:bg-gray-50/60"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-gray-800">{row.student_name?.trim() || 'Unnamed student'}</p>
                        <p className="text-xs text-gray-400">{row.student_email || 'No email on file'}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-700">{row.course_title ?? '—'}</td>
                      <td className="px-5 py-4 text-sm text-gray-700">{formatDate(row.join_date)}</td>
                      <td className="px-5 py-4 text-sm font-semibold text-gray-800">Day {info.expectedDay}</td>
                      <td className="px-5 py-4 text-sm text-gray-700">{row.completed_topics}</td>
                      <td className="px-5 py-4 text-sm text-gray-700">{Math.max(row.total_topics - row.completed_topics, 0)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2.5 w-24 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200/60">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${pct >= 100 ? 'bg-green-500' : 'bg-brand-600'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold tabular-nums text-gray-700">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${info.badgeClasses} ${badgeRingClasses[info.delayStatus] ?? 'ring-transparent'}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[info.delayStatus] ?? 'bg-current'}`} />
                          {info.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="text-xs font-medium text-brand-700">View topics</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {drawerRow && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={() => setDrawerRow(null)} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {drawerRow.student_name?.trim() || 'Unnamed student'}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {drawerRow.course_title ?? '—'} · Completed {drawerRow.completed_topics} of {drawerRow.total_topics} topics
                </p>
              </div>
              <button
                onClick={() => setDrawerRow(null)}
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {drawerLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />
                  ))}
                </div>
              ) : drawerTopics.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  This course has no topics yet.
                </p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {drawerTopics.map((t) => (
                    <li key={t.topic_id} className="flex items-center gap-3 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                        {t.day_number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-800">{t.title}</p>
                        <p className={`text-xs ${t.status === 'completed' ? 'text-green-600' : 'text-gray-400'}`}>
                          {t.status === 'completed' ? 'Completed' : t.status === 'pending' ? 'Pending' : 'Not started'}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleTopic(t, t.status === 'completed' ? 'pending' : 'completed')}
                        disabled={togglingTopic === t.topic_id}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          t.status === 'completed'
                            ? 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                            : 'bg-green-600 text-white hover:bg-green-700'
                        }`}
                      >
                        {togglingTopic === t.topic_id
                          ? 'Saving…'
                          : t.status === 'completed'
                            ? 'Mark Pending'
                            : 'Mark Completed'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, CirclePlay as PlayCircle, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  fetchMyEnrollments,
  fetchMyCompletedCounts,
  type MyEnrollment,
} from '@/lib/studentPortal';
import { calcDelayInfo, formatDate, toIso } from '@/lib/delay';
import CompletionDonut from '@/components/charts/CompletionDonut';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export default function StudentDashboard({
  onGoToMyCourse,
}: {
  onGoToMyCourse: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [enrollments, setEnrollments] = useState<MyEnrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const today = toIso(new Date());

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const rows = await fetchMyEnrollments(user.id);
      const counts = await fetchMyCompletedCounts(rows.map((r) => r.enrollment_id));
      setEnrollments(
        rows.map((r) => ({
          ...r,
          completed_topics: counts.get(r.enrollment_id) ?? 0,
        })),
      );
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

  const summary = useMemo(() => {
    let totalTopics = 0;
    let completedTopics = 0;
    let delayed = 0;
    let delayLabel = 'On Track';
    let delayClasses = 'bg-green-50 text-green-700';

    for (const r of enrollments) {
      totalTopics += r.total_topics;
      completedTopics += r.completed_topics;
      const info = calcDelayInfo(
        r.join_date,
        today,
        r.total_topics,
        r.completed_topics,
        true,
        new Set(),
      );
      if (info.delayDays > 0 && r.status === 'active') {
        delayed += 1;
        if (delayed === 1) {
          delayLabel = info.label;
          delayClasses = info.badgeClasses;
        }
      }
    }
    const pct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    return { totalTopics, completedTopics, pct, delayed, delayLabel, delayClasses };
  }, [enrollments, today]);

  const currentTopic = useMemo(() => {
    for (const r of enrollments) {
      if (r.completed_topics < r.total_topics) {
        return { courseTitle: r.course_title, day: r.completed_topics + 1, total: r.total_topics };
      }
    }
    if (enrollments.length > 0 && enrollments[0].total_topics > 0) {
      const r = enrollments[0];
      return { courseTitle: r.course_title, day: r.total_topics, total: r.total_topics };
    }
    return null;
  }, [enrollments]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">My Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Your progress at a glance across all your enrolled courses.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
            />
          ))}
        </div>
      ) : enrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-500">
            You are not enrolled in any courses yet. Ask your instructor to enroll you.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                {summary.pct}%
              </p>
              <p className="mt-0.5 text-sm font-medium text-gray-500">Overall Completion</p>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <PlayCircle className="h-5 w-5" />
              </span>
              <p className="mt-4 text-lg font-bold leading-snug tracking-tight text-gray-900">
                {currentTopic ? `Day ${currentTopic.day} of ${currentTopic.total}` : '—'}
              </p>
              <p className="mt-0.5 text-sm font-medium text-gray-500">
                {currentTopic
                  ? `Current topic · ${currentTopic.courseTitle}`
                  : 'Current topic'}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <TrendingUp className="h-5 w-5" />
              </span>
              <p className="mt-4 text-lg font-bold leading-snug tracking-tight text-gray-900">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${summary.delayClasses}`}>
                  {summary.delayLabel}
                </span>
              </p>
              <p className="mt-1 text-sm font-medium text-gray-500">Delay Status</p>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700">
                <BookOpen className="h-5 w-5" />
              </span>
              <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                {enrollments.length}
              </p>
              <p className="mt-0.5 text-sm font-medium text-gray-500">Enrolled Courses</p>
            </div>
          </div>

          {summary.delayed > 0 && (
            <div className="mt-6 flex items-start gap-2 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-gray-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <p className="text-sm text-gray-600">
                You are behind your expected pace in {summary.delayed} course
                {summary.delayed === 1 ? '' : 's'}. Open{' '}
                <span className="font-semibold text-gray-800">My Course</span> to catch up.
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-5">
            <section className="flex flex-col items-center justify-center rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 xl:col-span-2">
              <h2 className="self-start text-sm font-bold text-gray-900">Overall Completion</h2>
              <p className="self-start text-xs text-gray-400">Completed vs. remaining topics.</p>
              <div className="mt-3 flex items-center justify-center gap-6 sm:gap-8">
                <CompletionDonut completed={summary.completedTopics} total={summary.totalTopics} />
                <ul className="space-y-2.5 text-sm">
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                    <span className="font-semibold text-gray-800">{summary.completedTopics}</span>
                    <span className="text-gray-500">completed</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
                    <span className="font-semibold text-gray-800">
                      {Math.max(summary.totalTopics - summary.completedTopics, 0)}
                    </span>
                    <span className="text-gray-500">remaining</span>
                  </li>
                </ul>
              </div>
            </section>

            <div className="space-y-4 xl:col-span-3">
              {enrollments.map((r) => {
              const pct =
                r.total_topics > 0
                  ? Math.round((r.completed_topics / r.total_topics) * 100)
                  : 0;
              const info = calcDelayInfo(
                r.join_date,
                today,
                r.total_topics,
                r.completed_topics,
                true,
                new Set(),
              );
              return (
                <div
                  key={r.enrollment_id}
                  className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">{r.course_title}</h2>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-400">
                        <CalendarDays className="h-3.5 w-3.5" />
                        Joined {formatDate(r.join_date)} · {r.completed_topics} of{' '}
                        {r.total_topics} topics completed
                      </p>
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${info.badgeClasses}`}
                    >
                      {info.label}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200/60">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${pct >= 100 ? 'bg-green-500' : 'bg-brand-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold tabular-nums text-gray-700">{pct}%</span>
                  </div>
                  <button
                    onClick={onGoToMyCourse}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                  >
                    Open My Course
                  </button>
                </div>
              );
            })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

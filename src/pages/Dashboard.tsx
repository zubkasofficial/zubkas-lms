import { useCallback, useEffect, useMemo, useState } from 'react';
import { TriangleAlert as AlertTriangle, ArrowRight, BookOpen, CircleCheck as CheckCircle2, RefreshCw, UserCheck, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  fetchStudentProgressRows,
  fetchHolidays,
  fetchExcludeSundays,
  type StudentProgressRow,
} from '@/lib/progress';
import { calcDelayInfo, toIso } from '@/lib/delay';
import ProgressOverviewBar, {
  type ProgressOverviewDatum,
} from '@/components/charts/ProgressOverviewBar';
import StatusDonut, { type StatusDonutDatum } from '@/components/charts/StatusDonut';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

interface DashboardProps {
  onGoToProgressTracker: () => void;
}

interface CardSpec {
  label: string;
  value: string;
  icon: typeof Users;
  iconClasses: string;
}

export default function Dashboard({ onGoToProgressTracker }: DashboardProps) {
  const { profile } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState<StudentProgressRow[]>([]);
  const [excludeSundays, setExcludeSundays] = useState(true);
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const today = toIso(new Date());

  const load = useCallback(async () => {
    setLoading(true);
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

  const { stats, delayed, completedCount } = useMemo(() => {
    let active = 0;
    let completedCount = 0;
    let delayedCount = 0;
    let pctSum = 0;
    const delayedRows: {
      row: StudentProgressRow;
      delayDays: number;
      label: string;
      badgeClasses: string;
      expectedDay: number;
    }[] = [];

    for (const r of rows) {
      const info = calcDelayInfo(
        r.join_date,
        today,
        r.total_topics,
        r.completed_topics,
        excludeSundays,
        holidayDates,
      );
      if (r.status === 'active') active += 1;
      if (r.status === 'completed') completedCount += 1;
      if (info.delayDays > 0 && r.status === 'active') {
        delayedCount += 1;
        delayedRows.push({
          row: r,
          delayDays: info.delayDays,
          label: info.label,
          badgeClasses: info.badgeClasses,
          expectedDay: info.expectedDay,
        });
      }
      pctSum += r.total_topics > 0 ? (r.completed_topics / r.total_topics) * 100 : 0;
    }

    delayedRows.sort((a, b) => b.delayDays - a.delayDays);

    return {
      stats: {
        active,
        courses: new Set(rows.map((r) => r.course_id)).size,
        avgCompletion: rows.length > 0 ? Math.round(pctSum / rows.length) : 0,
        delayed: delayedCount,
      },
      delayed: delayedRows,
      completedCount,
    };
  }, [rows, today, excludeSundays, holidayDates]);

  const barData = useMemo<ProgressOverviewDatum[]>(() => {
    return [...rows]
      .sort((a, b) => {
        const pctA = a.total_topics > 0 ? a.completed_topics / a.total_topics : 0;
        const pctB = b.total_topics > 0 ? b.completed_topics / b.total_topics : 0;
        return pctB - pctA;
      })
      .slice(0, 10)
      .map((r) => ({
        name:
          r.student_name?.trim() || r.student_email || 'Student',
        completed: r.completed_topics,
        remaining: Math.max(r.total_topics - r.completed_topics, 0),
      }));
  }, [rows]);

  const donutData = useMemo<StatusDonutDatum[]>(() => {
    const onTrack = rows.filter((r) => r.status === 'active').length - stats.delayed;
    return [
      { name: 'On Track', value: Math.max(onTrack, 0), color: '#9f0f0f' },
      { name: 'Delayed', value: stats.delayed, color: '#f59e0b' },
      { name: 'Completed', value: completedCount, color: '#16a34a' },
    ];
  }, [rows, stats.delayed, completedCount]);

  const cards: CardSpec[] = [
    {
      label: 'Total Active Students',
      value: String(stats.active),
      icon: UserCheck,
      iconClasses: 'bg-green-50 text-green-700',
    },
    {
      label: 'Total Courses',
      value: String(stats.courses),
      icon: BookOpen,
      iconClasses: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Average Completion',
      value: `${stats.avgCompletion}%`,
      icon: CheckCircle2,
      iconClasses: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Delayed Students',
      value: String(stats.delayed),
      icon: AlertTriangle,
      iconClasses: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          {profile?.full_name
            ? `Welcome back, ${profile.full_name}. Here's how your LMS is doing.`
            : "Here's how your LMS is doing."}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-gray-200" />
          ))}
          <div className="h-64 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 sm:col-span-2 xl:col-span-4" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((c) => (
              <div
                key={c.label}
                className="group rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-gray-300"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-sm ring-1 ring-gray-100 transition group-hover:scale-105 ${c.iconClasses}`}
                  >
                    <c.icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-5 text-3xl font-bold tracking-tight text-gray-900">{c.value}</p>
                <p className="mt-1 text-sm font-medium text-gray-500">{c.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-5">
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 xl:col-span-3">
              <div className="mb-2 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-600" />
                <h2 className="text-sm font-bold text-gray-900">Progress Overview</h2>
              </div>
              <p className="mb-2 text-xs text-gray-400">
                Completed vs. remaining topics per student (up to 10 shown).
              </p>
              <ProgressOverviewBar data={barData} />
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 xl:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <Users className="h-4 w-4 text-brand-600" />
                <h2 className="text-sm font-bold text-gray-900">Student Status</h2>
              </div>
              <p className="mb-2 text-xs text-gray-400">Where everyone stands right now.</p>
              <StatusDonut data={donutData} />
            </section>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-gray-900">Needs Attention</h2>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">
                  {delayed.length} delayed
                </span>
              </div>
              <button
                onClick={onGoToProgressTracker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
              >
                Open Progress Tracker
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {delayed.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Users className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-3 text-sm font-medium text-gray-500">
                  No students are behind right now. Everyone is on track or ahead.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50/60">
                    <tr>
                      {['Student', 'Course', 'Expected Day', 'Completed', 'Delay'].map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {delayed.map(({ row, label, badgeClasses, expectedDay }) => {
                      return (
                        <tr key={row.enrollment_id} className="transition hover:bg-gray-50/60">
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-gray-800">
                              {row.student_name?.trim() || 'Unnamed student'}
                            </p>
                            <p className="text-xs text-gray-400">{row.student_email || 'No email on file'}</p>
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-700">{row.course_title ?? '—'}</td>
                          <td className="px-5 py-4 text-sm font-semibold text-gray-800">Day {expectedDay}</td>
                          <td className="px-5 py-4 text-sm text-gray-700">
                            {row.completed_topics} / {row.total_topics}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClasses}`}>
                              {label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <button
        onClick={() => void load()}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Refresh data
      </button>
    </div>
  );
}

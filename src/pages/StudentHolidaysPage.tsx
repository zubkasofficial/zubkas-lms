import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, RefreshCw, Sun } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import {
  fetchHolidays,
  fetchExcludeSundays,
  type Holiday,
} from '@/lib/progress';
import { formatDate } from '@/lib/delay';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export default function StudentHolidaysPage() {
  const toast = useToast();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [excludeSundays, setExcludeSundays] = useState(true);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [list, sundays] = await Promise.all([
        fetchHolidays(),
        fetchExcludeSundays(),
      ]);
      setHolidays(list);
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

  const sorted = [...holidays].sort((a, b) =>
    a.holiday_date.localeCompare(b.holiday_date),
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Holidays</h1>
        <p className="mt-1 text-sm text-gray-500">
          Days that don&apos;t count toward your course schedule. Topics shift to
          the next working day automatically.
        </p>
      </div>

      <div
        className={`flex items-start gap-2.5 rounded-2xl px-5 py-4 shadow-sm ring-1 ${
          excludeSundays
            ? 'bg-blue-50 ring-blue-200'
            : 'bg-gray-50 ring-gray-200'
        }`}
      >
        {excludeSundays ? (
          <Sun className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        ) : (
          <Sun className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
        )}
        <p
          className={`text-sm ${
            excludeSundays ? 'text-blue-800' : 'text-gray-600'
          }`}
        >
          {excludeSundays
            ? 'Sundays are non-working days for your course. They are skipped, just like the holidays listed below.'
            : 'Sundays count as regular working days. Only the holidays listed below pause your schedule.'}
        </p>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
        {loading ? (
          <div className="space-y-2 px-5 py-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-500">
              No holidays have been marked. Your schedule runs every day
              {excludeSundays ? ' except Sundays' : ''}.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sorted.map((h) => (
              <li
                key={h.id}
                className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-gray-50/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-800">
                    {formatDate(h.holiday_date)}
                  </p>
                  <p className="truncate text-xs text-gray-400">{h.reason}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        onClick={() => void load()}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Refresh
      </button>
    </div>
  );
}

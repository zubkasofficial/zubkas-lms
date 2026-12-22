import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import {
  fetchHolidays,
  createHoliday,
  deleteHoliday,
  fetchExcludeSundays,
  setExcludeSundays,
  type Holiday,
} from '@/lib/progress';
import { formatDate } from '@/lib/delay';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function HolidaysPage() {
  const toast = useToast();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [excludeSundays, setExcludeSundays] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newReason, setNewReason] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, toggle] = await Promise.all([
        fetchHolidays(),
        fetchExcludeSundays(),
      ]);
      setHolidays(list);
      setExcludeSundays(toggle);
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

  async function handleToggle() {
    const next = !excludeSundays;
    setExcludeSundays(next);
    setSaving(true);
    try {
      await setExcludeSundays(next);
      toast.success(next ? 'Sundays will be excluded.' : 'Sundays will be counted.');
    } catch (err) {
      setExcludeSundays(!next);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd() {
    if (!newDate || !newReason.trim()) {
      toast.error('Pick a date and enter a reason.');
      return;
    }
    setAdding(true);
    try {
      await createHoliday(newDate, newReason.trim());
      toast.success('Holiday added.');
      setNewDate('');
      setNewReason('');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(h: Holiday) {
    if (!window.confirm(`Remove the holiday on ${formatDate(h.holiday_date)}?`)) return;
    try {
      await deleteHoliday(h.id);
      toast.success('Holiday removed.');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Holidays</h1>
        <p className="mt-1 text-sm text-gray-500">
          Days that don&apos;t count toward a student&apos;s expected progress.
        </p>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-gray-200">
        <span>
          <span className="block text-sm font-semibold text-gray-800">
            Exclude Sundays from Expected Day calculation
          </span>
          <span className="mt-0.5 block text-xs text-gray-500">
            When on, Sundays are skipped when computing how far along a student should be.
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={excludeSundays}
          disabled={saving}
          onClick={handleToggle}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            excludeSundays ? 'bg-brand-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              excludeSundays ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </label>

      <div className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
        <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="holiday-date" className="block text-xs font-semibold text-gray-600">
              Date
            </label>
            <input
              id="holiday-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
          <div className="flex-[2]">
            <label htmlFor="holiday-reason" className="block text-xs font-semibold text-gray-600">
              Reason
            </label>
            <input
              id="holiday-reason"
              type="text"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              placeholder="e.g. Independence Day"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
          <button
            onClick={handleAdd}
            disabled={adding}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {adding ? 'Adding…' : 'Add Holiday'}
          </button>
        </div>

        {loading ? (
          <div className="space-y-2 px-5 py-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : holidays.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-500">
              No holidays marked yet. Add dates students shouldn&apos;t be counted against.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {holidays.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-gray-50/60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-800">
                    {formatDate(h.holiday_date)}
                  </p>
                  <p className="truncate text-xs text-gray-400">{h.reason}</p>
                </div>
                <button
                  onClick={() => handleDelete(h)}
                  className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-brand-700"
                  aria-label={`Delete holiday on ${h.holiday_date}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

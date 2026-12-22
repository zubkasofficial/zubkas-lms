export type DelayStatus = 'ahead' | 'on-track' | 'slightly-delayed' | 'critically-delayed';

export interface DelayInfo {
  expectedDay: number;
  delayDays: number;
  delayStatus: DelayStatus;
  label: string;
  badgeClasses: string;
}

const badgeStyles: Record<DelayStatus, string> = {
  ahead: 'bg-blue-50 text-blue-700',
  'on-track': 'bg-green-50 text-green-700',
  'slightly-delayed': 'bg-amber-50 text-amber-700',
  'critically-delayed': 'bg-brand-50 text-brand-700',
};

/**
 * Counts how many "working days" fall in (joinDate, today] — i.e. days the
 * student was expected to work. Excludes Sundays when `excludeSundays` is on
 * and any dates in the `holidayDates` set (yyyy-mm-dd strings).
 */
export function calcExpectedDay(
  joinDate: string,
  todayIso: string,
  excludeSundays: boolean,
  holidayDates: Set<string>,
): number {
  const start = new Date(`${joinDate}T00:00:00`);
  const end = new Date(`${todayIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return 0;

  let count = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    cursor.setDate(cursor.getDate() + 1);
    const iso = toIso(cursor);
    const isSunday = cursor.getDay() === 0;
    if ((!excludeSundays || !isSunday) && !holidayDates.has(iso)) {
      count++;
    }
  }
  return count;
}

export function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calcDelayInfo(
  joinDate: string,
  todayIso: string,
  totalTopics: number,
  completedTopics: number,
  excludeSundays: boolean,
  holidayDates: Set<string>,
): DelayInfo {
  const expected = calcExpectedDay(joinDate, todayIso, excludeSundays, holidayDates);
  const expectedDay = Math.min(expected, totalTopics || expected);
  const delayDays = expectedDay - completedTopics;

  let delayStatus: DelayStatus;
  let label: string;
  if (delayDays < 0) {
    delayStatus = 'ahead';
    label = 'Ahead';
  } else if (delayDays === 0) {
    delayStatus = 'on-track';
    label = 'On Track';
  } else if (delayDays <= 3) {
    delayStatus = 'slightly-delayed';
    label = `Slightly Delayed (${delayDays}d)`;
  } else {
    delayStatus = 'critically-delayed';
    label = 'Critically Delayed';
  }

  return { expectedDay, delayDays, delayStatus, label, badgeClasses: badgeStyles[delayStatus] };
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

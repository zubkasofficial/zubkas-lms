import { toIso } from '@/lib/delay';

export type ScheduleSkip =
  | { kind: 'holiday'; iso: string; reason: string }
  | { kind: 'sunday'; iso: string };

export interface ScheduleSlot {
  iso: string;
  preSkips: ScheduleSkip[];
}

/**
 * Maps each topic day number (1..maxDay) to its scheduled calendar date,
 * starting from the enrollment join date. Non-working days (marked holidays,
 * and Sundays when `excludeSundays` is on) are skipped and returned as
 * `preSkips` on the slot they precede, so the UI can render them inline.
 */
export function buildSchedule(
  joinDate: string,
  maxDay: number,
  excludeSundays: boolean,
  holidays: Map<string, string>,
): Map<number, ScheduleSlot> {
  const schedule = new Map<number, ScheduleSlot>();
  if (!joinDate || maxDay <= 0) return schedule;

  const cursor = new Date(`${joinDate}T00:00:00`);
  if (Number.isNaN(cursor.getTime())) return schedule;

  const nonWorking = (d: Date): ScheduleSkip | null => {
    const iso = toIso(d);
    const reason = holidays.get(iso);
    if (reason) return { kind: 'holiday', iso, reason };
    if (excludeSundays && d.getDay() === 0) return { kind: 'sunday', iso };
    return null;
  };

  let dayNumber = 1;
  while (dayNumber <= maxDay) {
    const preSkips: ScheduleSkip[] = [];
    let skip = nonWorking(cursor);
    while (skip) {
      preSkips.push(skip);
      cursor.setDate(cursor.getDate() + 1);
      skip = nonWorking(cursor);
    }
    schedule.set(dayNumber, { iso: toIso(cursor), preSkips });
    cursor.setDate(cursor.getDate() + 1);
    dayNumber += 1;
  }
  return schedule;
}

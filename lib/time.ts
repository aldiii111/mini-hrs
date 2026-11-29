export const WIB_TIMEZONE = 'Asia/Jakarta' as const;

export interface WibParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
  dateStr: string; // "YYYY-MM-DD"
  timeStr: string; // "HH:mm"
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
}

export interface MonthWorkingDaysRange {
  month: string; // "YYYY-MM"
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  workingDayDates: string[]; // sorted "YYYY-MM-DD"
  workingDays: number;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_ONLY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;
const ONE_DAY_MS = 86_400_000;

const wibFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: WIB_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  hourCycle: 'h23',
});

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toHolidaySet(
  holidays?: ReadonlySet<string> | readonly string[]
): ReadonlySet<string> | undefined {
  if (!holidays) return undefined;
  return holidays instanceof Set ? holidays : new Set(holidays);
}

/**
 * Extracts calendar and clock components in Asia/Jakarta (WIB) timezone.
 */
export function getWibParts(date: Date): WibParts {
  const parts = wibFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const rawHour = Number(map.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute);
  const second = Number(map.second);

  const dateStr = `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
  const timeStr = `${pad2(hour)}:${pad2(minute)}`;
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateStr,
    timeStr,
    dayOfWeek,
  };
}

/**
 * Formats a Date into "YYYY-MM-DD" in WIB timezone.
 */
export function formatWibDate(date: Date): string {
  return getWibParts(date).dateStr;
}

/**
 * Formats a Date into "HH:mm" in WIB timezone.
 */
export function formatWibTime(date: Date): string {
  return getWibParts(date).timeStr;
}

/**
 * Returns today's date string ("YYYY-MM-DD") in WIB timezone.
 */
export function getTodayWibString(now: Date = new Date()): string {
  return formatWibDate(now);
}

/**
 * Parses a strict "YYYY-MM-DD" calendar string into a UTC midnight Date.
 */
export function parseDateOnlyToUtc(dateStr: string): Date {
  const match = DATE_ONLY_REGEX.exec(dateStr);
  if (!match) {
    throw new Error('Format tanggal harus YYYY-MM-DD.');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));

  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new Error('Format tanggal harus YYYY-MM-DD.');
  }

  return utc;
}

/**
 * Formats a UTC Date's calendar date into "YYYY-MM-DD".
 */
export function formatDateOnlyFromUtc(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = pad2(date.getUTCMonth() + 1);
  const day = pad2(date.getUTCDate());
  return `${year}-${month}-${day}`;
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls on Saturday or Sunday.
 */
export function isWeekendDateString(dateStr: string): boolean {
  const utc = parseDateOnlyToUtc(dateStr);
  const dayOfWeek = utc.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

/**
 * Counts inclusive weekday working days between startStr and endStr, excluding holidays.
 */
export function countWorkingDays(
  startStr: string,
  endStr: string,
  holidays?: ReadonlySet<string> | readonly string[]
): number {
  const startUtc = parseDateOnlyToUtc(startStr);
  const endUtc = parseDateOnlyToUtc(endStr);

  if (endUtc.getTime() < startUtc.getTime()) {
    return 0;
  }

  const holidaySet = toHolidaySet(holidays);
  let count = 0;

  for (let ms = startUtc.getTime(); ms <= endUtc.getTime(); ms += ONE_DAY_MS) {
    const current = new Date(ms);
    const dayOfWeek = current.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      continue;
    }
    if (holidaySet && holidaySet.has(formatDateOnlyFromUtc(current))) {
      continue;
    }
    count += 1;
  }

  return count;
}

/**
 * Computes working day dates for a "YYYY-MM" month bounded by todayWibStr for the current month.
 */
export function getMonthWorkingDaysRange(
  monthStr: string,
  todayWibStr: string,
  holidays?: ReadonlySet<string> | readonly string[]
): MonthWorkingDaysRange {
  const match = MONTH_ONLY_REGEX.exec(monthStr);
  if (!match) {
    throw new Error('Format bulan harus YYYY-MM.');
  }

  // Validate todayWibStr format
  parseDateOnlyToUtc(todayWibStr);

  const year = Number(match[1]);
  const month = Number(match[2]);
  const startDate = `${monthStr}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthEnd = `${monthStr}-${pad2(lastDay)}`;
  const todayMonth = todayWibStr.slice(0, 7);

  if (monthStr > todayMonth) {
    return {
      month: monthStr,
      startDate,
      endDate: monthEnd,
      workingDayDates: [],
      workingDays: 0,
    };
  }

  const endDate = monthStr === todayMonth ? todayWibStr : monthEnd;
  const startMs = parseDateOnlyToUtc(startDate).getTime();
  const endMs = parseDateOnlyToUtc(endDate).getTime();
  const holidaySet = toHolidaySet(holidays);
  const workingDayDates: string[] = [];

  for (let ms = startMs; ms <= endMs; ms += ONE_DAY_MS) {
    const current = new Date(ms);
    const dayOfWeek = current.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      continue;
    }
    const dateStr = formatDateOnlyFromUtc(current);
    if (holidaySet && holidaySet.has(dateStr)) {
      continue;
    }
    workingDayDates.push(dateStr);
  }

  return {
    month: monthStr,
    startDate,
    endDate,
    workingDayDates,
    workingDays: workingDayDates.length,
  };
}

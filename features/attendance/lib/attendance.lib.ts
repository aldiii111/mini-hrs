export {
  evaluateClockIn,
  evaluateClockOut,
  WORK_START_HOUR_WIB,
  WORK_START_MINUTE_WIB,
  LATE_THRESHOLD_SECONDS_WIB,
} from '@/lib/attendance';
export { getWibParts, WIB_TIMEZONE } from '@/lib/time';
import { getWibParts, WIB_TIMEZONE } from '@/lib/time';
import type { AttendanceStatus } from '../type';

export const wibDateDisplayFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatAttendanceDate(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return dateStr;

  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return wibDateDisplayFormatter.format(utcDate);
}

export function formatWorkDuration(minutes: number | null): string {
  if (minutes === null) return '-';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}j`;
  return `${hours}j ${mins}m`;
}

export function formatWibClockWithSeconds(date: Date): string {
  const parts = getWibParts(date);
  const hh = String(parts.hour).padStart(2, '0');
  const mm = String(parts.minute).padStart(2, '0');
  const ss = String(parts.second).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function getAttendanceStatusMeta(
  status: AttendanceStatus,
  lateMinutes: number
): { variant: 'success' | 'warning'; label: string; shortLabel: string } {
  if (status === 'ON_TIME') {
    return {
      variant: 'success',
      label: 'Tepat Waktu',
      shortLabel: 'Tepat Waktu',
    };
  }
  return {
    variant: 'warning',
    label: `Terlambat ${lateMinutes} menit`,
    shortLabel: `Terlambat ${lateMinutes}m`,
  };
}

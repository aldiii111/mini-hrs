export {
  calculateMonthlyRecap,
  validateLeaveReviewTransition,
  validateApprovalBalance,
} from '@/lib/recap';
import { getTodayWibString, parseDateOnlyToUtc } from '@/lib/time';
import type { AdminLeaveRequestDTO } from '../type';

export const MONTH_FORMAT_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const idDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const idMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

export function getCurrentWibMonth(): string {
  return getTodayWibString().slice(0, 7);
}

export function formatDateId(dateStr: string): string {
  try {
    return idDateFormatter.format(parseDateOnlyToUtc(dateStr));
  } catch {
    return dateStr;
  }
}

export function formatDateRangeId(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatDateId(startDate);
  }
  return `${formatDateId(startDate)} s.d. ${formatDateId(endDate)}`;
}

export function formatMonthDisplay(monthStr: string): string {
  if (!MONTH_FORMAT_REGEX.test(monthStr)) {
    return monthStr;
  }
  try {
    return idMonthFormatter.format(parseDateOnlyToUtc(`${monthStr}-01`));
  } catch {
    return monthStr;
  }
}

export function getLeaveStatusMeta(status: AdminLeaveRequestDTO['status']): {
  variant: 'warning' | 'success' | 'danger';
  label: string;
} {
  switch (status) {
    case 'APPROVED':
      return { variant: 'success', label: 'Disetujui' };
    case 'REJECTED':
      return { variant: 'danger', label: 'Ditolak' };
    case 'PENDING':
    default:
      return { variant: 'warning', label: 'Menunggu' };
  }
}

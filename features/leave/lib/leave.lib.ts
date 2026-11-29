export {
  calculateLeaveBalance,
  hasDateOverlap,
  formatRequestNumber,
  validateLeaveRequest,
} from '@/lib/leave';
import { countWorkingDays } from '@/lib/time';
import type {
  HolidayDTO,
  LeaveBalanceDTO,
  LeavePreviewInfo,
  LeaveStatus,
  LeaveTypeDTO,
} from '../type';

export const LEAVE_STATUS_META: Record<
  LeaveStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' }
> = {
  PENDING: { label: 'Menunggu', variant: 'warning' },
  APPROVED: { label: 'Disetujui', variant: 'success' },
  REJECTED: { label: 'Ditolak', variant: 'danger' },
};

export function getLeaveStatusMeta(status: LeaveStatus) {
  return LEAVE_STATUS_META[status];
}

export function formatIndonesianDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return dateStr;
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(utc);
}

export function formatLeaveDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatIndonesianDate(startDate);
  }
  return `${formatIndonesianDate(startDate)} s.d. ${formatIndonesianDate(endDate)}`;
}

export function computeLeavePreview(params: {
  startDate: string;
  endDate: string;
  todayWib: string;
  holidays: readonly HolidayDTO[];
  selectedLeaveType: LeaveTypeDTO | null;
  balance: LeaveBalanceDTO | null;
}): LeavePreviewInfo {
  const { startDate, endDate, todayWib, holidays, selectedLeaveType, balance } =
    params;

  if (!startDate || !endDate) {
    return {
      valid: false,
      workingDays: 0,
      tone: 'neutral',
      message:
        'Pilih tanggal mulai dan tanggal selesai untuk menghitung hari kerja.',
    };
  }

  if (endDate < startDate) {
    return {
      valid: false,
      workingDays: 0,
      tone: 'warning',
      message: 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
    };
  }

  if (todayWib && startDate < todayWib) {
    return {
      valid: false,
      workingDays: 0,
      tone: 'warning',
      message: 'Tanggal mulai tidak boleh di masa lalu.',
    };
  }

  if (startDate.slice(0, 4) !== endDate.slice(0, 4)) {
    return {
      valid: false,
      workingDays: 0,
      tone: 'warning',
      message: 'Pengajuan cuti tidak boleh lintas tahun.',
    };
  }

  const holidayDates = holidays.map((h) => h.date);
  let workingDays = 0;
  try {
    workingDays = countWorkingDays(startDate, endDate, holidayDates);
  } catch {
    return {
      valid: false,
      workingDays: 0,
      tone: 'warning',
      message: 'Format tanggal harus YYYY-MM-DD.',
    };
  }

  const includedHolidays = holidays.filter(
    (h) => h.date >= startDate && h.date <= endDate
  );

  if (workingDays === 0) {
    return {
      valid: false,
      workingDays: 0,
      tone: 'warning',
      message:
        includedHolidays.length > 0
          ? `Rentang tanggal tidak memiliki hari kerja (mengecualikan ${includedHolidays.map((h) => h.name).join(', ')} dan akhir pekan).`
          : 'Rentang tanggal tidak memiliki hari kerja (akhir pekan tidak dihitung).',
    };
  }

  if (
    selectedLeaveType?.deductsBalance &&
    balance !== null &&
    workingDays > balance.available
  ) {
    return {
      valid: false,
      workingDays,
      tone: 'warning',
      message: `Saldo cuti tidak cukup: tersisa ${balance.available} hari, diajukan ${workingDays} hari.`,
    };
  }

  const holidaySuffix =
    includedHolidays.length > 0
      ? ` Hari libur dikecualikan: ${includedHolidays.map((h) => h.name).join(', ')}.`
      : '';

  return {
    valid: true,
    workingDays,
    tone: 'info',
    message:
      (selectedLeaveType?.deductsBalance
        ? `Menggunakan ${workingDays} hari dari sisa saldo tersedia.`
        : 'Tidak memotong saldo cuti tahunan.') + holidaySuffix,
  };
}

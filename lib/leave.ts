import { countWorkingDays, parseDateOnlyToUtc } from './time';

export type LeaveCode = 'ANNUAL' | 'SICK';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveBalanceInputRecord {
  status: LeaveStatus;
  workingDays: number;
  deductsBalance: boolean;
  year: number;
}

export interface LeaveBalanceSummary {
  year: number;
  quota: number;
  used: number;
  pending: number;
  remaining: number; // quota - used
  available: number; // quota - used - pending
}

export interface LeaveDateInterval {
  id?: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  status: LeaveStatus;
}

export interface ValidateLeaveRequestInput {
  startDate: string;
  endDate: string;
  todayWib: string; // "YYYY-MM-DD"
  reason: string;
  deductsBalance: boolean;
  annualQuota: number;
  existingRequests: readonly LeaveBalanceInputRecord[];
  existingIntervals: readonly LeaveDateInterval[];
  holidays?: ReadonlySet<string> | readonly string[];
}

export type ValidateLeaveRequestResult =
  | {
      ok: true;
      workingDays: number;
      year: number;
      projectedBalance: LeaveBalanceSummary;
    }
  | {
      ok: false;
      code:
        | 'INVALID_DATE_FORMAT'
        | 'END_BEFORE_START'
        | 'START_IN_PAST'
        | 'CROSS_YEAR'
        | 'ZERO_WORKING_DAYS'
        | 'EMPTY_REASON'
        | 'DATE_OVERLAP'
        | 'INSUFFICIENT_BALANCE';
      statusCode: 400 | 409;
      error: string;
    };

/**
 * Calculates annual leave balance summary for a given year from leave records.
 * Only records with deductsBalance === true in the target year affect used/pending totals.
 */
export function calculateLeaveBalance(
  quota: number,
  year: number,
  records: readonly LeaveBalanceInputRecord[]
): LeaveBalanceSummary {
  let used = 0;
  let pending = 0;

  for (const record of records) {
    if (record.year !== year || !record.deductsBalance) {
      continue;
    }
    if (record.status === 'APPROVED') {
      used += record.workingDays;
    } else if (record.status === 'PENDING') {
      pending += record.workingDays;
    }
  }

  return {
    year,
    quota,
    used,
    pending,
    remaining: quota - used,
    available: quota - used - pending,
  };
}

/**
 * Checks whether [startDate, endDate] overlaps inclusively with any PENDING or APPROVED interval.
 * REJECTED intervals do not block new requests.
 */
export function hasDateOverlap(
  startDate: string,
  endDate: string,
  existingIntervals: readonly LeaveDateInterval[]
): boolean {
  return existingIntervals.some((interval) => {
    if (interval.status !== 'PENDING' && interval.status !== 'APPROVED') {
      return false;
    }
    return interval.startDate <= endDate && interval.endDate >= startDate;
  });
}

/**
 * Formats a sequential leave request number, e.g. formatRequestNumber(2026, 1) -> "LV-2026-001".
 */
export function formatRequestNumber(year: number, seq: number): string {
  return `LV-${year}-${String(seq).padStart(3, '0')}`;
}

function isValidDateString(dateStr: string): boolean {
  if (typeof dateStr !== 'string') {
    return false;
  }
  try {
    parseDateOnlyToUtc(dateStr);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates a new leave request against date, working-day, overlap, and balance rules.
 */
export function validateLeaveRequest(
  input: ValidateLeaveRequestInput
): ValidateLeaveRequestResult {
  const { startDate, endDate, todayWib } = input;

  if (
    !isValidDateString(startDate) ||
    !isValidDateString(endDate) ||
    !isValidDateString(todayWib)
  ) {
    return {
      ok: false,
      code: 'INVALID_DATE_FORMAT',
      statusCode: 400,
      error: 'Format tanggal harus YYYY-MM-DD.',
    };
  }

  if (endDate < startDate) {
    return {
      ok: false,
      code: 'END_BEFORE_START',
      statusCode: 400,
      error: 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
    };
  }

  if (startDate < todayWib) {
    return {
      ok: false,
      code: 'START_IN_PAST',
      statusCode: 400,
      error: 'Tanggal mulai tidak boleh di masa lalu.',
    };
  }

  if (startDate.slice(0, 4) !== endDate.slice(0, 4)) {
    return {
      ok: false,
      code: 'CROSS_YEAR',
      statusCode: 400,
      error: 'Pengajuan cuti tidak boleh lintas tahun.',
    };
  }

  const workingDays = countWorkingDays(startDate, endDate, input.holidays);
  if (workingDays === 0) {
    return {
      ok: false,
      code: 'ZERO_WORKING_DAYS',
      statusCode: 400,
      error: 'Rentang tanggal tidak memiliki hari kerja.',
    };
  }

  if (typeof input.reason !== 'string' || input.reason.trim().length === 0) {
    return {
      ok: false,
      code: 'EMPTY_REASON',
      statusCode: 400,
      error: 'Alasan pengajuan cuti wajib diisi.',
    };
  }

  if (hasDateOverlap(startDate, endDate, input.existingIntervals)) {
    return {
      ok: false,
      code: 'DATE_OVERLAP',
      statusCode: 409,
      error: 'Tanggal cuti bertumpuk dengan pengajuan yang sudah ada.',
    };
  }

  const year = Number(startDate.slice(0, 4));
  const currentBalance = calculateLeaveBalance(
    input.annualQuota,
    year,
    input.existingRequests
  );

  if (input.deductsBalance && workingDays > currentBalance.available) {
    return {
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      statusCode: 400,
      error: `Saldo cuti tidak cukup: tersisa ${currentBalance.available} hari, diajukan ${workingDays} hari.`,
    };
  }

  const projectedBalance = calculateLeaveBalance(input.annualQuota, year, [
    ...input.existingRequests,
    {
      status: 'PENDING',
      workingDays,
      deductsBalance: input.deductsBalance,
      year,
    },
  ]);

  return {
    ok: true,
    workingDays,
    year,
    projectedBalance,
  };
}

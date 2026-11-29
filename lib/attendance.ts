import {
  formatDateOnlyFromUtc,
  formatWibTime,
  getWibParts,
  isWeekendDateString,
  parseDateOnlyToUtc,
} from './time';

export const WORK_START_HOUR_WIB = 8;
export const WORK_START_MINUTE_WIB = 0;
export const LATE_THRESHOLD_SECONDS_WIB = 8 * 3600 + 16 * 60; // 08:16:00 WIB

export type AttendanceStatus = 'ON_TIME' | 'LATE';

export interface AttendanceDTO {
  id: string;
  employeeId: string;
  workDate: string; // YYYY-MM-DD
  clockIn: string; // ISO 8601
  clockOut: string | null; // ISO 8601 | null
  clockInWib: string; // "HH:mm"
  clockOutWib: string | null; // "HH:mm" | null
  status: AttendanceStatus;
  lateMinutes: number;
  workMinutes: number | null;
}

export interface AttendanceRecordShape {
  id: string;
  employeeId: string;
  workDate: Date;
  clockIn: Date;
  clockOut: Date | null;
  status: AttendanceStatus;
  lateMinutes: number;
  workMinutes: number | null;
}

/**
 * Maps a persisted attendance record to the API AttendanceDTO format.
 */
export function toAttendanceDTO(record: AttendanceRecordShape): AttendanceDTO {
  return {
    id: record.id,
    employeeId: record.employeeId,
    workDate: formatDateOnlyFromUtc(record.workDate),
    clockIn: record.clockIn.toISOString(),
    clockOut: record.clockOut ? record.clockOut.toISOString() : null,
    clockInWib: formatWibTime(record.clockIn),
    clockOutWib: record.clockOut ? formatWibTime(record.clockOut) : null,
    status: record.status,
    lateMinutes: record.lateMinutes,
    workMinutes: record.workMinutes,
  };
}

export interface ExistingAttendanceForDay {
  id: string;
  workDate: string; // "YYYY-MM-DD"
  clockIn: Date;
  clockOut: Date | null;
}

export interface ApprovedLeaveInterval {
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
}

export interface EvaluateClockInInput {
  now: Date;
  existingTodayAttendance: ExistingAttendanceForDay | null;
  approvedLeaves?: readonly ApprovedLeaveInterval[];
}

export type EvaluateClockInResult =
  | {
      ok: true;
      workDate: string; // "YYYY-MM-DD" in WIB
      workDateUtc: Date;
      clockIn: Date;
      status: AttendanceStatus;
      lateMinutes: number;
    }
  | {
      ok: false;
      code: 'WEEKEND_REJECTED' | 'ON_APPROVED_LEAVE' | 'ALREADY_CLOCKED_IN';
      statusCode: 400 | 409;
      error: string;
    };

export interface EvaluateClockOutInput {
  now: Date;
  existingTodayAttendance: ExistingAttendanceForDay | null;
}

export type EvaluateClockOutResult =
  | {
      ok: true;
      clockOut: Date;
      workMinutes: number;
    }
  | {
      ok: false;
      code: 'NOT_CLOCKED_IN' | 'ALREADY_CLOCKED_OUT';
      statusCode: 400 | 409;
      error: string;
    };

/**
 * Evaluates a Clock In attempt against WIB workday rules, approved leaves, and duplicate entries.
 */
export function evaluateClockIn(
  input: EvaluateClockInInput
): EvaluateClockInResult {
  const parts = getWibParts(input.now);
  const workDate = parts.dateStr;

  if (isWeekendDateString(workDate)) {
    return {
      ok: false,
      code: 'WEEKEND_REJECTED',
      statusCode: 400,
      error: 'Clock in tidak dapat dilakukan pada hari libur akhir pekan.',
    };
  }

  const onApprovedLeave = input.approvedLeaves?.some(
    (leave) => leave.startDate <= workDate && workDate <= leave.endDate
  );
  if (onApprovedLeave) {
    return {
      ok: false,
      code: 'ON_APPROVED_LEAVE',
      statusCode: 409,
      error: 'Anda sedang dalam masa cuti yang disetujui hari ini.',
    };
  }

  if (input.existingTodayAttendance !== null) {
    return {
      ok: false,
      code: 'ALREADY_CLOCKED_IN',
      statusCode: 409,
      error: 'Anda sudah melakukan clock in hari ini.',
    };
  }

  const secondsSinceMidnightWib =
    parts.hour * 3600 + parts.minute * 60 + parts.second;
  const isLate = secondsSinceMidnightWib >= LATE_THRESHOLD_SECONDS_WIB;
  const status: AttendanceStatus = isLate ? 'LATE' : 'ON_TIME';
  const lateMinutes = isLate
    ? Math.floor(
        (secondsSinceMidnightWib -
          (WORK_START_HOUR_WIB * 3600 + WORK_START_MINUTE_WIB * 60)) /
          60
      )
    : 0;

  return {
    ok: true,
    workDate,
    workDateUtc: parseDateOnlyToUtc(workDate),
    clockIn: input.now,
    status,
    lateMinutes,
  };
}

/**
 * Evaluates a Clock Out attempt and calculates work duration in minutes.
 */
export function evaluateClockOut(
  input: EvaluateClockOutInput
): EvaluateClockOutResult {
  const existing = input.existingTodayAttendance;

  if (existing === null) {
    return {
      ok: false,
      code: 'NOT_CLOCKED_IN',
      statusCode: 400,
      error: 'Anda belum melakukan clock in hari ini.',
    };
  }

  if (existing.clockOut !== null) {
    return {
      ok: false,
      code: 'ALREADY_CLOCKED_OUT',
      statusCode: 409,
      error: 'Anda sudah melakukan clock out hari ini.',
    };
  }

  const workMinutes = Math.max(
    0,
    Math.floor((input.now.getTime() - existing.clockIn.getTime()) / 60000)
  );

  return {
    ok: true,
    clockOut: input.now,
    workMinutes,
  };
}

import type { LeaveStatus } from './leave';
import { getMonthWorkingDaysRange } from './time';

export interface RecapEmployeeInput {
  employeeId: string;
  employeeCode: string;
  name: string;
  departmentName: string;
  joinDate: string; // "YYYY-MM-DD"
}

export interface RecapAttendanceInput {
  employeeId: string;
  workDate: string; // "YYYY-MM-DD"
  status: 'ON_TIME' | 'LATE';
  lateMinutes: number;
}

export interface RecapApprovedLeaveInput {
  employeeId: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
}

export interface MonthlyRecapRow {
  employeeId: string;
  employeeCode: string;
  name: string;
  departmentName: string;
  workingDays: number;
  hadir: number;
  terlambat: number;
  totalLateMinutes: number;
  cuti: number;
  tanpaKeterangan: number;
}

export interface MonthlyRecapResult {
  month: string; // "YYYY-MM"
  workingDays: number;
  rows: MonthlyRecapRow[];
}

export interface CalculateMonthlyRecapInput {
  month: string;
  todayWibStr: string;
  employees: readonly RecapEmployeeInput[];
  attendances: readonly RecapAttendanceInput[];
  approvedLeaves: readonly RecapApprovedLeaveInput[];
  holidays?: ReadonlySet<string> | readonly string[];
}

export type LeaveReviewTransitionResult =
  | { ok: true }
  | { ok: false; code: 'INVALID_STATUS_TRANSITION'; error: string };

export interface ValidateApprovalBalanceInput {
  quota: number;
  usedInYear: number;
  requestWorkingDays: number;
  deductsBalance: boolean;
}

export type ApprovalBalanceResult =
  | { ok: true }
  | { ok: false; code: 'INSUFFICIENT_BALANCE'; error: string };

/**
 * Calculates monthly attendance and leave recap per employee within working days of a YYYY-MM month.
 */
export function calculateMonthlyRecap(
  input: CalculateMonthlyRecapInput
): MonthlyRecapResult {
  const range = getMonthWorkingDaysRange(
    input.month,
    input.todayWibStr,
    input.holidays
  );

  const attendanceByEmployee = new Map<
    string,
    Map<string, RecapAttendanceInput>
  >();
  for (const att of input.attendances) {
    let empMap = attendanceByEmployee.get(att.employeeId);
    if (!empMap) {
      empMap = new Map<string, RecapAttendanceInput>();
      attendanceByEmployee.set(att.employeeId, empMap);
    }
    if (!empMap.has(att.workDate)) {
      empMap.set(att.workDate, att);
    }
  }

  const leavesByEmployee = new Map<string, RecapApprovedLeaveInput[]>();
  for (const leave of input.approvedLeaves) {
    let empLeaves = leavesByEmployee.get(leave.employeeId);
    if (!empLeaves) {
      empLeaves = [];
      leavesByEmployee.set(leave.employeeId, empLeaves);
    }
    empLeaves.push(leave);
  }

  const rows: MonthlyRecapRow[] = input.employees.map((employee) => {
    const effectiveDates = range.workingDayDates.filter(
      (date) => date >= employee.joinDate
    );
    const workingDays = effectiveDates.length;
    const empAttendances = attendanceByEmployee.get(employee.employeeId);
    const empLeaves = leavesByEmployee.get(employee.employeeId) ?? [];

    let hadir = 0;
    let terlambat = 0;
    let totalLateMinutes = 0;
    let cuti = 0;

    for (const date of effectiveDates) {
      const att = empAttendances?.get(date);
      if (att) {
        hadir += 1;
        if (att.status === 'LATE') {
          terlambat += 1;
        }
        totalLateMinutes += Math.max(0, att.lateMinutes);
        continue;
      }

      if (empLeaves.some((l) => l.startDate <= date && date <= l.endDate)) {
        cuti += 1;
      }
    }

    const tanpaKeterangan = Math.max(0, workingDays - hadir - cuti);

    return {
      employeeId: employee.employeeId,
      employeeCode: employee.employeeCode,
      name: employee.name,
      departmentName: employee.departmentName,
      workingDays,
      hadir,
      terlambat,
      totalLateMinutes,
      cuti,
      tanpaKeterangan,
    };
  });

  return {
    month: range.month,
    workingDays: range.workingDays,
    rows,
  };
}

/**
 * Validates that a leave request can only transition from PENDING to APPROVED or REJECTED.
 */
export function validateLeaveReviewTransition(
  currentStatus: LeaveStatus,
  targetStatus: 'APPROVED' | 'REJECTED'
): LeaveReviewTransitionResult {
  void targetStatus;
  if (currentStatus !== 'PENDING') {
    return {
      ok: false,
      code: 'INVALID_STATUS_TRANSITION',
      error: 'Pengajuan cuti sudah diproses sebelumnya.',
    };
  }
  return { ok: true };
}

/**
 * Validates that approving a balance-deducting leave request does not exceed the employee's remaining annual quota.
 */
export function validateApprovalBalance(
  input: ValidateApprovalBalanceInput
): ApprovalBalanceResult {
  if (!input.deductsBalance) {
    return { ok: true };
  }

  const remaining = input.quota - input.usedInYear;
  if (input.requestWorkingDays > remaining) {
    return {
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      error: `Saldo cuti karyawan tidak mencukupi: tersisa ${Math.max(0, remaining)} hari, diajukan ${input.requestWorkingDays} hari.`,
    };
  }

  return { ok: true };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Formats a monthly recap result as an RFC 4180 CSV string with Indonesian headers.
 */
export function formatMonthlyRecapCsv(recap: MonthlyRecapResult): string {
  const headers = [
    'Kode',
    'Nama',
    'Departemen',
    'Hari Kerja',
    'Hadir',
    'Terlambat',
    'Total Menit Telat',
    'Cuti',
    'Tanpa Keterangan',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...recap.rows.map((row) =>
      [
        row.employeeCode,
        row.name,
        row.departmentName,
        row.workingDays,
        row.hadir,
        row.terlambat,
        row.totalLateMinutes,
        row.cuti,
        row.tanpaKeterangan,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return lines.join('\r\n');
}

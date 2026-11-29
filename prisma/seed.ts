import { AttendanceStatus, LeaveCode, LeaveStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEV_EMPLOYEE_PASSWORD = 'Karyawan#2026';
const DEV_ADMIN_PASSWORD = 'AdminHR#2026';

const WIB_TIMEZONE = 'Asia/Jakarta';

function getTodayWibDateStr(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

function parseDateOnlyUtc(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function formatDateOnlyUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateStr(dateStr: string, days: number): string {
  const date = parseDateOnlyUtc(dateStr);
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateOnlyUtc(date);
}

function isWeekendDateStr(dateStr: string): boolean {
  const day = parseDateOnlyUtc(dateStr).getUTCDay();
  return day === 0 || day === 6;
}

function getLastNWorkingDaysBefore(todayWib: string, count: number): string[] {
  const result: string[] = [];
  let cursor = addDaysToDateStr(todayWib, -1);
  while (result.length < count) {
    if (!isWeekendDateStr(cursor)) {
      result.push(cursor);
    }
    cursor = addDaysToDateStr(cursor, -1);
  }
  return result.reverse();
}

function countWorkingDays(startStr: string, endStr: string): number {
  let count = 0;
  let cursor = startStr;
  while (cursor <= endStr) {
    if (!isWeekendDateStr(cursor)) {
      count += 1;
    }
    cursor = addDaysToDateStr(cursor, 1);
  }
  return count;
}

function getFutureLeaveRangeIn2026(todayWib: string): {
  startDate: string;
  endDate: string;
  workingDays: number;
} {
  if (todayWib >= '2026-12-30') {
    return {
      startDate: '2026-12-30',
      endDate: '2026-12-31',
      workingDays: countWorkingDays('2026-12-30', '2026-12-31'),
    };
  }

  let candidate = addDaysToDateStr(todayWib, 7);
  if (candidate > '2026-12-30') {
    candidate = addDaysToDateStr(todayWib, 1);
  }

  while (isWeekendDateStr(candidate) && candidate < '2026-12-31') {
    candidate = addDaysToDateStr(candidate, 1);
  }

  const startDate = candidate;
  let endDate = addDaysToDateStr(startDate, 1);
  if (endDate > '2026-12-31' || isWeekendDateStr(endDate)) {
    endDate = startDate;
  }

  return {
    startDate,
    endDate,
    workingDays: countWorkingDays(startDate, endDate),
  };
}

function createWibTimestamp(dateStr: string, timeStr: string): Date {
  return new Date(`${dateStr}T${timeStr}+07:00`);
}

function computeAttendanceMetrics(dateStr: string, clockInTime: string, clockOutTime: string) {
  const clockIn = createWibTimestamp(dateStr, clockInTime);
  const clockOut = createWibTimestamp(dateStr, clockOutTime);
  const [hourStr, minuteStr, secondStr] = clockInTime.split(':');
  const secondsSinceMidnight =
    Number(hourStr) * 3600 + Number(minuteStr) * 60 + Number(secondStr);

  const lateThresholdSeconds = 8 * 3600 + 16 * 60; // 08:16:00 WIB
  const workStartSeconds = 8 * 3600; // 08:00:00 WIB

  const isLate = secondsSinceMidnight >= lateThresholdSeconds;
  const status: AttendanceStatus = isLate ? AttendanceStatus.LATE : AttendanceStatus.ON_TIME;
  const lateMinutes = isLate ? Math.floor((secondsSinceMidnight - workStartSeconds) / 60) : 0;
  const workMinutes = Math.max(0, Math.floor((clockOut.getTime() - clockIn.getTime()) / 60000));

  return {
    workDate: parseDateOnlyUtc(dateStr),
    clockIn,
    clockOut,
    status,
    lateMinutes,
    workMinutes,
  };
}

async function main() {
  const departmentNames = [
    'Engineering',
    'Product & Design',
    'Human Resources',
    'Finance & Operations',
  ] as const;

  const departments = new Map<string, string>();
  for (const name of departmentNames) {
    const dept = await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    departments.set(name, dept.id);
  }

  const leaveTypeSeeds = [
    { code: LeaveCode.ANNUAL, name: 'Cuti Tahunan', deductsBalance: true },
    { code: LeaveCode.SICK, name: 'Cuti Sakit', deductsBalance: false },
  ] as const;

  const leaveTypes = new Map<LeaveCode, string>();
  for (const lt of leaveTypeSeeds) {
    const record = await prisma.leaveType.upsert({
      where: { code: lt.code },
      update: {
        name: lt.name,
        deductsBalance: lt.deductsBalance,
      },
      create: {
        code: lt.code,
        name: lt.name,
        deductsBalance: lt.deductsBalance,
      },
    });
    leaveTypes.set(lt.code, record.id);
  }

  const employeeSeeds = [
    {
      employeeCode: 'EMP-001',
      name: 'Budi Santoso',
      email: 'budi.santoso@digidreams.id',
      departmentName: 'Engineering',
      role: Role.EMPLOYEE,
      annualLeaveQuota: 12,
      joinDate: '2024-03-01',
    },
    {
      employeeCode: 'EMP-002',
      name: 'Siti Rahayu',
      email: 'siti.rahayu@digidreams.id',
      departmentName: 'Product & Design',
      role: Role.EMPLOYEE,
      annualLeaveQuota: 12,
      joinDate: '2024-06-15',
    },
    {
      employeeCode: 'EMP-003',
      name: 'Andi Wijaya',
      email: 'andi.wijaya@digidreams.id',
      departmentName: 'Engineering',
      role: Role.EMPLOYEE,
      annualLeaveQuota: 12,
      joinDate: '2025-01-10',
    },
    {
      employeeCode: 'EMP-004',
      name: 'Dewi Lestari',
      email: 'dewi.lestari@digidreams.id',
      departmentName: 'Finance & Operations',
      role: Role.EMPLOYEE,
      annualLeaveQuota: 12,
      joinDate: '2025-04-01',
    },
    {
      employeeCode: 'EMP-005',
      name: 'Fajar Pratama',
      email: 'fajar.pratama@digidreams.id',
      departmentName: 'Product & Design',
      role: Role.EMPLOYEE,
      annualLeaveQuota: 12,
      joinDate: '2025-07-01',
    },
    {
      employeeCode: 'EMP-006',
      name: 'Rina Kusuma',
      email: 'rina.kusuma@digidreams.id',
      departmentName: 'Human Resources',
      role: Role.ADMIN,
      annualLeaveQuota: 12,
      joinDate: '2023-08-01',
    },
  ] as const;

  const employeePasswordHash = await bcrypt.hash(DEV_EMPLOYEE_PASSWORD, 10);
  const adminPasswordHash = await bcrypt.hash(DEV_ADMIN_PASSWORD, 10);

  const employees = new Map<string, string>();
  for (const emp of employeeSeeds) {
    const departmentId = departments.get(emp.departmentName);
    if (!departmentId) {
      throw new Error(`Department not found: ${emp.departmentName}`);
    }

    const passwordHash =
      emp.role === Role.ADMIN ? adminPasswordHash : employeePasswordHash;

    const record = await prisma.employee.upsert({
      where: { employeeCode: emp.employeeCode },
      update: {
        name: emp.name,
        email: emp.email,
        passwordHash,
        departmentId,
        role: emp.role,
        annualLeaveQuota: emp.annualLeaveQuota,
        joinDate: parseDateOnlyUtc(emp.joinDate),
      },
      create: {
        employeeCode: emp.employeeCode,
        name: emp.name,
        email: emp.email,
        passwordHash,
        departmentId,
        role: emp.role,
        annualLeaveQuota: emp.annualLeaveQuota,
        joinDate: parseDateOnlyUtc(emp.joinDate),
      },
    });
    employees.set(emp.employeeCode, record.id);
  }

  const todayWib = getTodayWibDateStr();
  const lastFiveWorkingDays = getLastNWorkingDaysBefore(todayWib, 5);

  const emp1Schedule = [
    { clockIn: '07:55:00', clockOut: '17:05:00' },
    { clockIn: '08:22:00', clockOut: '17:20:00' },
    { clockIn: '08:05:00', clockOut: '17:10:00' },
    { clockIn: '08:16:00', clockOut: '17:16:00' },
    { clockIn: '07:58:00', clockOut: '17:03:00' },
  ] as const;

  const emp2Schedule = [
    { clockIn: '08:00:00', clockOut: '17:00:00' },
    { clockIn: '08:10:00', clockOut: '17:12:00' },
    { clockIn: '08:30:00', clockOut: '17:35:00' },
    { clockIn: '07:52:00', clockOut: '17:02:00' },
    { clockIn: '08:18:00', clockOut: '17:18:00' },
  ] as const;

  const emp1Id = employees.get('EMP-001')!;
  const emp2Id = employees.get('EMP-002')!;

  for (let i = 0; i < lastFiveWorkingDays.length; i++) {
    const dateStr = lastFiveWorkingDays[i];

    const emp1Metrics = computeAttendanceMetrics(
      dateStr,
      emp1Schedule[i].clockIn,
      emp1Schedule[i].clockOut
    );
    await prisma.attendance.upsert({
      where: {
        employeeId_workDate: {
          employeeId: emp1Id,
          workDate: emp1Metrics.workDate,
        },
      },
      update: {
        clockIn: emp1Metrics.clockIn,
        clockOut: emp1Metrics.clockOut,
        status: emp1Metrics.status,
        lateMinutes: emp1Metrics.lateMinutes,
        workMinutes: emp1Metrics.workMinutes,
      },
      create: {
        employeeId: emp1Id,
        ...emp1Metrics,
      },
    });

    const emp2Metrics = computeAttendanceMetrics(
      dateStr,
      emp2Schedule[i].clockIn,
      emp2Schedule[i].clockOut
    );
    await prisma.attendance.upsert({
      where: {
        employeeId_workDate: {
          employeeId: emp2Id,
          workDate: emp2Metrics.workDate,
        },
      },
      update: {
        clockIn: emp2Metrics.clockIn,
        clockOut: emp2Metrics.clockOut,
        status: emp2Metrics.status,
        lateMinutes: emp2Metrics.lateMinutes,
        workMinutes: emp2Metrics.workMinutes,
      },
      create: {
        employeeId: emp2Id,
        ...emp2Metrics,
      },
    });
  }

  const annualLeaveTypeId = leaveTypes.get(LeaveCode.ANNUAL)!;
  const futureLeave = getFutureLeaveRangeIn2026(todayWib);

  await prisma.leaveRequest.upsert({
    where: { requestNumber: 'LV-2026-001' },
    update: {
      employeeId: emp2Id,
      leaveTypeId: annualLeaveTypeId,
      startDate: parseDateOnlyUtc(futureLeave.startDate),
      endDate: parseDateOnlyUtc(futureLeave.endDate),
      workingDays: futureLeave.workingDays,
      reason: 'Keperluan keluarga di luar kota',
      status: LeaveStatus.PENDING,
      reviewedById: null,
      reviewedAt: null,
    },
    create: {
      requestNumber: 'LV-2026-001',
      employeeId: emp2Id,
      leaveTypeId: annualLeaveTypeId,
      startDate: parseDateOnlyUtc(futureLeave.startDate),
      endDate: parseDateOnlyUtc(futureLeave.endDate),
      workingDays: futureLeave.workingDays,
      reason: 'Keperluan keluarga di luar kota',
      status: LeaveStatus.PENDING,
    },
  });

  const holidaySeeds = [
    { date: '2026-12-25', name: 'Hari Raya Natal' },
  ] as const;

  for (const holiday of holidaySeeds) {
    const holidayDate = parseDateOnlyUtc(holiday.date);
    await prisma.holiday.upsert({
      where: { date: holidayDate },
      update: { name: holiday.name },
      create: {
        date: holidayDate,
        name: holiday.name,
      },
    });
  }

  console.log('Seed completed:', {
    todayWib,
    attendanceDates: lastFiveWorkingDays,
    holidays: holidaySeeds,
    pendingLeave: {
      requestNumber: 'LV-2026-001',
      ...futureLeave,
    },
  });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

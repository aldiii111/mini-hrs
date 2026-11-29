import { describe, expect, it } from 'vitest';
import { evaluateClockIn, evaluateClockOut } from '../attendance';
import {
  calculateLeaveBalance,
  formatRequestNumber,
  hasDateOverlap,
  validateLeaveRequest,
} from '../leave';
import {
  calculateMonthlyRecap,
  formatMonthlyRecapCsv,
  validateApprovalBalance,
  validateLeaveReviewTransition,
} from '../recap';
import {
  countWorkingDays,
  formatDateOnlyFromUtc,
  formatWibDate,
  formatWibTime,
  getMonthWorkingDaysRange,
  getWibParts,
  isWeekendDateString,
  parseDateOnlyToUtc,
} from '../time';

describe('PLAN.md Section 5 - 19 Mandatory HRIS Scenarios', () => {
  it('1. Clock In 07:55:00 WIB -> ON_TIME, lateMinutes: 0', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T00:55:00.000Z'),
      existingTodayAttendance: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.workDate).toBe('2026-11-30');
      expect(result.status).toBe('ON_TIME');
      expect(result.lateMinutes).toBe(0);
    }
  });

  it('2. Clock In 08:15:59 WIB -> ON_TIME, lateMinutes: 0', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T01:15:59.000Z'),
      existingTodayAttendance: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.status).toBe('ON_TIME');
      expect(result.lateMinutes).toBe(0);
    }
  });

  it('3. Clock In 08:16:00 WIB -> LATE, lateMinutes: 16', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T01:16:00.000Z'),
      existingTodayAttendance: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.status).toBe('LATE');
      expect(result.lateMinutes).toBe(16);
    }
  });

  it('4. Clock In 09:05:30 WIB -> LATE, lateMinutes: 65', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T02:05:30.000Z'),
      existingTodayAttendance: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.status).toBe('LATE');
      expect(result.lateMinutes).toBe(65);
    }
  });

  it('5. Double Clock In di Hari yang Sama -> Reject', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T02:00:00.000Z'),
      existingTodayAttendance: {
        id: 'att-1',
        workDate: '2026-11-30',
        clockIn: new Date('2026-11-30T00:55:00.000Z'),
        clockOut: null,
      },
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'ALREADY_CLOCKED_IN',
      statusCode: 409,
    });
  });

  it('6. Clock In Hari Sabtu -> Reject', () => {
    const result = evaluateClockIn({
      now: new Date('2026-12-05T01:00:00.000Z'),
      existingTodayAttendance: null,
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'WEEKEND_REJECTED',
      statusCode: 400,
    });
  });

  it('7. Clock In Saat Sedang APPROVED Leave pada Tanggal Tersebut -> Reject', () => {
    const result = evaluateClockIn({
      now: new Date('2026-11-30T01:00:00.000Z'),
      existingTodayAttendance: null,
      approvedLeaves: [{ startDate: '2026-11-30', endDate: '2026-12-01' }],
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'ON_APPROVED_LEAVE',
      statusCode: 409,
    });
  });

  it('8. Clock Out Tanpa Clock In -> Reject', () => {
    const result = evaluateClockOut({
      now: new Date('2026-11-30T10:00:00.000Z'),
      existingTodayAttendance: null,
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'NOT_CLOCKED_IN',
      statusCode: 400,
    });
  });

  it('9. Clock In 08:02, Clock Out 17:10 -> workMinutes: 548', () => {
    const result = evaluateClockOut({
      now: new Date('2026-11-30T10:10:00.000Z'),
      existingTodayAttendance: {
        id: 'att-1',
        workDate: '2026-11-30',
        clockIn: new Date('2026-11-30T01:02:00.000Z'),
        clockOut: null,
      },
    });

    expect(result).toMatchObject({
      ok: true,
      workMinutes: 548,
    });
  });

  it('10. Hitung Hari Kerja Jum 4 Des s.d. Sel 8 Des 2026 -> workingDays: 3', () => {
    expect(countWorkingDays('2026-12-04', '2026-12-08')).toBe(3);
  });

  it('11. Pengajuan Sab 5 Des s.d. Min 6 Des 2026 -> Reject (workingDays: 0)', () => {
    expect(countWorkingDays('2026-12-05', '2026-12-06')).toBe(0);

    const result = validateLeaveRequest({
      startDate: '2026-12-05',
      endDate: '2026-12-06',
      todayWib: '2026-12-01',
      reason: 'Acara keluarga',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [],
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'ZERO_WORKING_DAYS',
      statusCode: 400,
    });
  });

  it('12. APPROVED 9 Hari + Ajukan 4 Hari -> Reject, remaining: 3', () => {
    const existingRequests = [
      {
        status: 'APPROVED' as const,
        workingDays: 9,
        deductsBalance: true,
        year: 2026,
      },
    ];

    const balance = calculateLeaveBalance(12, 2026, existingRequests);
    expect(balance).toEqual({
      year: 2026,
      quota: 12,
      used: 9,
      pending: 0,
      remaining: 3,
      available: 3,
    });

    const result = validateLeaveRequest({
      startDate: '2026-12-07',
      endDate: '2026-12-10',
      todayWib: '2026-12-01',
      reason: 'Liburan akhir tahun',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests,
      existingIntervals: [],
    });

    expect(result).toEqual({
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      statusCode: 400,
      error: 'Saldo cuti tidak cukup: tersisa 3 hari, diajukan 4 hari.',
    });
  });

  it('13. APPROVED 9 Hari + Ajukan 3 Hari -> Terima PENDING, available: 0, remaining: 3', () => {
    const result = validateLeaveRequest({
      startDate: '2026-12-07',
      endDate: '2026-12-09',
      todayWib: '2026-12-01',
      reason: 'Cuti tahunan 3 hari',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [
        {
          status: 'APPROVED',
          workingDays: 9,
          deductsBalance: true,
          year: 2026,
        },
      ],
      existingIntervals: [],
    });

    expect(result).toEqual({
      ok: true,
      workingDays: 3,
      year: 2026,
      projectedBalance: {
        year: 2026,
        quota: 12,
        used: 9,
        pending: 3,
        remaining: 3,
        available: 0,
      },
    });
  });

  it('14. APPROVED 7-9 Des + Ajukan 9-11 Des -> Reject Overlap', () => {
    const result = validateLeaveRequest({
      startDate: '2026-12-09',
      endDate: '2026-12-11',
      todayWib: '2026-12-01',
      reason: 'Overlap test',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [
        {
          startDate: '2026-12-07',
          endDate: '2026-12-09',
          status: 'APPROVED',
        },
      ],
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'DATE_OVERLAP',
      statusCode: 409,
    });
  });

  it('15. REJECTED 7-9 Des + Ajukan 9-11 Des -> Terima', () => {
    const result = validateLeaveRequest({
      startDate: '2026-12-09',
      endDate: '2026-12-11',
      todayWib: '2026-12-01',
      reason: 'Pengajuan ulang',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [
        {
          startDate: '2026-12-07',
          endDate: '2026-12-09',
          status: 'REJECTED',
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.workingDays).toBe(3);
    }
  });

  it('16. Cuti Sakit (SICK) 2 Hari Saat Saldo Tahunan 0 -> Terima', () => {
    const result = validateLeaveRequest({
      startDate: '2026-12-07',
      endDate: '2026-12-08',
      todayWib: '2026-12-01',
      reason: 'Demam tinggi',
      deductsBalance: false,
      annualQuota: 12,
      existingRequests: [
        {
          status: 'APPROVED',
          workingDays: 12,
          deductsBalance: true,
          year: 2026,
        },
      ],
      existingIntervals: [],
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.workingDays).toBe(2);
    }
  });

  it('17. Pengajuan 2026-12-28 s.d. 2027-01-02 -> Reject Lintas Tahun', () => {
    const result = validateLeaveRequest({
      startDate: '2026-12-28',
      endDate: '2027-01-02',
      todayWib: '2026-12-01',
      reason: 'Libur tahun baru',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [],
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'CROSS_YEAR',
      statusCode: 400,
    });
  });

  it('18. Approve Pengajuan yang Sudah APPROVED atau REJECTED -> Reject', () => {
    expect(validateLeaveReviewTransition('APPROVED', 'APPROVED')).toMatchObject({
      ok: false,
      code: 'INVALID_STATUS_TRANSITION',
    });

    expect(validateLeaveReviewTransition('REJECTED', 'APPROVED')).toMatchObject({
      ok: false,
      code: 'INVALID_STATUS_TRANSITION',
    });
  });

  it('19. Rekap Des 2026 (tanpa parameter holidays): 23 Hari Kerja, 19 Hadir, 3 Cuti -> tanpaKeterangan: 1', () => {
    const decWeekdays = getMonthWorkingDaysRange('2026-12', '2026-12-31').workingDayDates;
    expect(decWeekdays).toHaveLength(23);

    const attendances = decWeekdays.slice(0, 19).map((workDate) => ({
      employeeId: 'emp-1',
      workDate,
      status: 'ON_TIME' as const,
      lateMinutes: 0,
    }));

    // 3 working days covered by approved leave (indices 19, 20, 21)
    const approvedLeaves = [
      {
        employeeId: 'emp-1',
        startDate: decWeekdays[19],
        endDate: decWeekdays[21],
      },
    ];

    const result = calculateMonthlyRecap({
      month: '2026-12',
      todayWibStr: '2026-12-31',
      employees: [
        {
          employeeId: 'emp-1',
          employeeCode: 'EMP-001',
          name: 'Budi Santoso',
          departmentName: 'Engineering',
          joinDate: '2024-01-01',
        },
      ],
      attendances,
      approvedLeaves,
    });

    expect(result.workingDays).toBe(23);
    expect(result.rows[0]).toEqual({
      employeeId: 'emp-1',
      employeeCode: 'EMP-001',
      name: 'Budi Santoso',
      departmentName: 'Engineering',
      workingDays: 23,
      hadir: 19,
      terlambat: 0,
      totalLateMinutes: 0,
      cuti: 3,
      tanpaKeterangan: 1,
    });
  });
});

describe('National Holiday Exclusion (2026-12-25) & Supporting Logic', () => {
  const holidays2026 = ['2026-12-25'];

  it('countWorkingDays mengecualikan 2026-12-25 (Hari Raya Natal)', () => {
    // 2026-12-24 (Kam), 2026-12-25 (Jum, Libur), 2026-12-26 (Sab), 2026-12-27 (Min), 2026-12-28 (Sen)
    expect(countWorkingDays('2026-12-24', '2026-12-28')).toBe(3);
    expect(countWorkingDays('2026-12-24', '2026-12-28', holidays2026)).toBe(2);
    expect(countWorkingDays('2026-12-25', '2026-12-25', holidays2026)).toBe(0);
  });

  it('validateLeaveRequest mengecualikan 2026-12-25 dari workingDays dan menolak pengajuan tepat di hari libur nasional', () => {
    const holidayOnly = validateLeaveRequest({
      startDate: '2026-12-25',
      endDate: '2026-12-25',
      todayWib: '2026-12-01',
      reason: 'Libur Natal',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [],
      holidays: holidays2026,
    });

    expect(holidayOnly).toMatchObject({
      ok: false,
      code: 'ZERO_WORKING_DAYS',
      statusCode: 400,
    });

    const spanningHoliday = validateLeaveRequest({
      startDate: '2026-12-24',
      endDate: '2026-12-28',
      todayWib: '2026-12-01',
      reason: 'Cuti Natal',
      deductsBalance: true,
      annualQuota: 12,
      existingRequests: [],
      existingIntervals: [],
      holidays: holidays2026,
    });

    expect(spanningHoliday.ok).toBe(true);
    if (spanningHoliday.ok) {
      expect(spanningHoliday.workingDays).toBe(2);
    }
  });

  it('calculateMonthlyRecap Des 2026 dengan holidays=["2026-12-25"] memiliki 22 hari kerja', () => {
    const result = calculateMonthlyRecap({
      month: '2026-12',
      todayWibStr: '2026-12-31',
      employees: [
        {
          employeeId: 'emp-1',
          employeeCode: 'EMP-001',
          name: 'Budi Santoso',
          departmentName: 'Engineering',
          joinDate: '2024-01-01',
        },
      ],
      attendances: [],
      approvedLeaves: [],
      holidays: holidays2026,
    });

    expect(result.workingDays).toBe(22);
    expect(result.rows[0].workingDays).toBe(22);
    expect(result.rows[0].tanpaKeterangan).toBe(22);
  });

  it('lib/time.ts helpers & lib/leave.ts & lib/recap.ts edge cases', () => {
    const sample = new Date('2026-11-30T01:05:09.000Z');
    expect(getWibParts(sample)).toEqual({
      year: 2026,
      month: 11,
      day: 30,
      hour: 8,
      minute: 5,
      second: 9,
      dateStr: '2026-11-30',
      timeStr: '08:05',
      dayOfWeek: 1,
    });
    expect(formatWibDate(sample)).toBe('2026-11-30');
    expect(formatWibTime(sample)).toBe('08:05');
    expect(isWeekendDateString('2026-12-05')).toBe(true);
    expect(isWeekendDateString('2026-12-07')).toBe(false);
    expect(formatDateOnlyFromUtc(parseDateOnlyToUtc('2026-12-25'))).toBe('2026-12-25');
    expect(() => parseDateOnlyToUtc('2026-02-30')).toThrow();

    expect(getMonthWorkingDaysRange('2027-01', '2026-12-31').workingDays).toBe(0);
    expect(formatRequestNumber(2026, 7)).toBe('LV-2026-007');
    expect(
      hasDateOverlap('2026-12-10', '2026-12-12', [
        { startDate: '2026-12-12', endDate: '2026-12-14', status: 'PENDING' },
      ])
    ).toBe(true);

    expect(
      evaluateClockOut({
        now: new Date('2026-11-30T10:30:00.000Z'),
        existingTodayAttendance: {
          id: 'att-1',
          workDate: '2026-11-30',
          clockIn: new Date('2026-11-30T01:00:00.000Z'),
          clockOut: new Date('2026-11-30T10:00:00.000Z'),
        },
      })
    ).toMatchObject({
      ok: false,
      code: 'ALREADY_CLOCKED_OUT',
      statusCode: 409,
    });

    expect(
      validateApprovalBalance({
        quota: 12,
        usedInYear: 10,
        requestWorkingDays: 3,
        deductsBalance: true,
      })
    ).toEqual({
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      error: 'Saldo cuti karyawan tidak mencukupi: tersisa 2 hari, diajukan 3 hari.',
    });

    const csv = formatMonthlyRecapCsv({
      month: '2026-12',
      workingDays: 22,
      rows: [
        {
          employeeId: 'emp-1',
          employeeCode: 'EMP-001',
          name: 'Budi, Santoso',
          departmentName: 'Product & Design',
          workingDays: 22,
          hadir: 18,
          terlambat: 2,
          totalLateMinutes: 30,
          cuti: 3,
          tanpaKeterangan: 1,
        },
      ],
    });
    expect(csv).toBe(
      'Kode,Nama,Departemen,Hari Kerja,Hadir,Terlambat,Total Menit Telat,Cuti,Tanpa Keterangan\r\n' +
        'EMP-001,"Budi, Santoso",Product & Design,22,18,2,30,3,1'
    );
  });
});

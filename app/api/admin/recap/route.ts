import { NextRequest, NextResponse, connection } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { findHolidays, prisma } from '@/lib/prisma';
import {
  formatDateOnlyFromUtc,
  getTodayWibString,
  parseDateOnlyToUtc,
} from '@/lib/time';
import {
  calculateMonthlyRecap,
  formatMonthlyRecapCsv,
  type MonthlyRecapResult,
} from '@/lib/recap';

const MONTH_FORMAT_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function buildRecapResponse(
  recap: MonthlyRecapResult,
  format: 'json' | 'csv',
  month: string
) {
  if (format === 'csv') {
    const csv = formatMonthlyRecapCsv(recap);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="rekap-absensi-${month}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  return NextResponse.json(recap);
}

export async function GET(request: NextRequest) {
  await connection();

  const auth = await requireAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = request.nextUrl;
  const todayWibStr = getTodayWibString();
  const monthParam = searchParams.get('month');
  const month =
    monthParam !== null ? monthParam.trim() : todayWibStr.slice(0, 7);

  if (!MONTH_FORMAT_REGEX.test(month)) {
    return NextResponse.json(
      { error: 'Format bulan harus YYYY-MM.' },
      { status: 400 }
    );
  }

  const formatParam = searchParams.get('format')?.trim().toLowerCase() ?? 'json';
  if (formatParam !== 'json' && formatParam !== 'csv') {
    return NextResponse.json(
      { error: 'Format ekspor tidak valid.' },
      { status: 400 }
    );
  }

  const departmentIdParam = searchParams.get('departmentId');
  const departmentId =
    departmentIdParam && departmentIdParam.trim().length > 0
      ? departmentIdParam.trim()
      : undefined;

  const [yearNum, monthNum] = month.split('-').map(Number);
  const lastDayOfMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
  const monthStartUtc = parseDateOnlyToUtc(`${month}-01`);
  const monthEndUtc = parseDateOnlyToUtc(
    `${month}-${String(lastDayOfMonth).padStart(2, '0')}`
  );

  try {
    const [employees, holidayRows] = await Promise.all([
      prisma.employee.findMany({
        where: departmentId ? { departmentId } : undefined,
        include: { department: true },
        orderBy: { employeeCode: 'asc' },
      }),
      findHolidays({
        startDate: monthStartUtc,
        endDate: monthEndUtc,
      }),
    ]);

    const holidays = holidayRows.map((row) => formatDateOnlyFromUtc(row.date));

    if (employees.length === 0) {
      const emptyRecap = calculateMonthlyRecap({
        month,
        todayWibStr,
        employees: [],
        attendances: [],
        approvedLeaves: [],
        holidays,
      });
      return buildRecapResponse(emptyRecap, formatParam, month);
    }

    const employeeIds = employees.map((emp) => emp.id);

    const [attendances, approvedLeaves] = await Promise.all([
      prisma.attendance.findMany({
        where: {
          employeeId: { in: employeeIds },
          workDate: {
            gte: monthStartUtc,
            lte: monthEndUtc,
          },
        },
        select: {
          employeeId: true,
          workDate: true,
          status: true,
          lateMinutes: true,
        },
      }),
      prisma.leaveRequest.findMany({
        where: {
          employeeId: { in: employeeIds },
          status: 'APPROVED',
          startDate: { lte: monthEndUtc },
          endDate: { gte: monthStartUtc },
        },
        select: {
          employeeId: true,
          startDate: true,
          endDate: true,
        },
      }),
    ]);

    const recap = calculateMonthlyRecap({
      month,
      todayWibStr,
      employees: employees.map((emp) => ({
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        name: emp.name,
        departmentName: emp.department.name,
        joinDate: formatDateOnlyFromUtc(emp.joinDate),
      })),
      attendances: attendances.map((att) => ({
        employeeId: att.employeeId,
        workDate: formatDateOnlyFromUtc(att.workDate),
        status: att.status,
        lateMinutes: att.lateMinutes,
      })),
      approvedLeaves: approvedLeaves.map((leave) => ({
        employeeId: leave.employeeId,
        startDate: formatDateOnlyFromUtc(leave.startDate),
        endDate: formatDateOnlyFromUtc(leave.endDate),
      })),
      holidays,
    });

    return buildRecapResponse(recap, formatParam, month);
  } catch (error) {
    console.error('GET /api/admin/recap error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat rekap absensi bulanan.' },
      { status: 500 }
    );
  }
}

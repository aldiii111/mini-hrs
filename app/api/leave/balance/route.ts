import { connection, NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateLeaveBalance, type LeaveBalanceInputRecord } from '@/lib/leave';
import { getWibParts, parseDateOnlyToUtc } from '@/lib/time';

export async function GET(request: NextRequest) {
  await connection();

  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = request.nextUrl;
    const requestedEmployeeId = searchParams.get('employeeId')?.trim() ?? '';
    const employeeId = requestedEmployeeId || auth.user.id;
    const yearParam = searchParams.get('year')?.trim() ?? '';

    if (auth.user.role !== 'ADMIN' && employeeId !== auth.user.id) {
      return NextResponse.json(
        {
          error:
            'Anda tidak memiliki izin untuk mengakses data karyawan lain.',
        },
        { status: 403 }
      );
    }

    let targetYear = getWibParts(new Date()).year;
    if (yearParam.length > 0) {
      if (!/^\d{4}$/.test(yearParam)) {
        return NextResponse.json(
          { error: 'Parameter year tidak valid.' },
          { status: 400 }
        );
      }
      targetYear = Number(yearParam);
      if (!Number.isInteger(targetYear) || targetYear < 2000 || targetYear > 2100) {
        return NextResponse.json(
          { error: 'Parameter year tidak valid.' },
          { status: 400 }
        );
      }
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, annualLeaveQuota: true },
    });

    if (!employee) {
      return NextResponse.json(
        { error: 'Karyawan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const yearStart = parseDateOnlyToUtc(`${targetYear}-01-01`);
    const yearEnd = parseDateOnlyToUtc(`${targetYear}-12-31`);

    const requests = await prisma.leaveRequest.findMany({
      where: {
        employeeId: employee.id,
        startDate: {
          gte: yearStart,
          lte: yearEnd,
        },
      },
      select: {
        status: true,
        workingDays: true,
        startDate: true,
        leaveType: {
          select: { deductsBalance: true },
        },
      },
    });

    const records: LeaveBalanceInputRecord[] = requests.map((req) => ({
      status: req.status,
      workingDays: req.workingDays,
      deductsBalance: req.leaveType.deductsBalance,
      year: req.startDate.getUTCFullYear(),
    }));

    const balance = calculateLeaveBalance(
      employee.annualLeaveQuota,
      targetYear,
      records
    );

    return NextResponse.json(balance);
  } catch (error) {
    console.error('GET /api/leave/balance error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat saldo cuti.' },
      { status: 500 }
    );
  }
}

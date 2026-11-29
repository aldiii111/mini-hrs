import { LeaveStatus, Prisma } from '@prisma/client';
import { connection, NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { findHolidays, prisma } from '@/lib/prisma';
import {
  formatRequestNumber,
  validateLeaveRequest,
  type LeaveBalanceInputRecord,
  type LeaveDateInterval,
} from '@/lib/leave';
import {
  formatDateOnlyFromUtc,
  getTodayWibString,
  parseDateOnlyToUtc,
} from '@/lib/time';

const VALID_LEAVE_STATUSES = new Set<LeaveStatus>([
  LeaveStatus.PENDING,
  LeaveStatus.APPROVED,
  LeaveStatus.REJECTED,
]);

type LeaveRequestWithRelations = Prisma.LeaveRequestGetPayload<{
  include: {
    employee: { include: { department: true } };
    leaveType: true;
    reviewedBy: true;
  };
}>;

function mapLeaveRequestToDto(row: LeaveRequestWithRelations) {
  return {
    id: row.id,
    requestNumber: row.requestNumber,
    employeeId: row.employeeId,
    employeeCode: row.employee.employeeCode,
    employeeName: row.employee.name,
    departmentName: row.employee.department.name,
    leaveTypeId: row.leaveTypeId,
    leaveTypeCode: row.leaveType.code,
    leaveTypeName: row.leaveType.name,
    deductsBalance: row.leaveType.deductsBalance,
    startDate: formatDateOnlyFromUtc(row.startDate),
    endDate: formatDateOnlyFromUtc(row.endDate),
    workingDays: row.workingDays,
    reason: row.reason,
    status: row.status,
    reviewedById: row.reviewedById,
    reviewedByName: row.reviewedBy ? row.reviewedBy.name : null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  await connection();

  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = request.nextUrl;
    const requestedEmployeeId = searchParams.get('employeeId')?.trim() ?? '';
    const statusParam = searchParams.get('status')?.trim() ?? '';

    const where: Prisma.LeaveRequestWhereInput = {};
    if (auth.user.role !== 'ADMIN') {
      if (
        requestedEmployeeId.length > 0 &&
        requestedEmployeeId !== auth.user.id
      ) {
        return NextResponse.json(
          {
            error:
              'Anda tidak memiliki izin untuk mengakses data karyawan lain.',
          },
          { status: 403 }
        );
      }
      where.employeeId = auth.user.id;
    } else if (requestedEmployeeId.length > 0) {
      where.employeeId = requestedEmployeeId;
    }

    if (statusParam.length > 0) {
      if (!VALID_LEAVE_STATUSES.has(statusParam as LeaveStatus)) {
        return NextResponse.json(
          { error: 'Status pengajuan cuti tidak valid.' },
          { status: 400 }
        );
      }
      where.status = statusParam as LeaveStatus;
    }

    const rows = await prisma.leaveRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: { include: { department: true } },
        leaveType: true,
        reviewedBy: true,
      },
    });

    return NextResponse.json({
      requests: rows.map(mapLeaveRequestToDto),
    });
  } catch (error) {
    console.error('GET /api/leave error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat daftar pengajuan cuti.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Format body JSON tidak valid.' },
      { status: 400 }
    );
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: 'Data pengajuan cuti tidak lengkap.' },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const requestedEmployeeId =
    typeof payload.employeeId === 'string' ? payload.employeeId.trim() : '';
  const employeeId = requestedEmployeeId || auth.user.id;
  const leaveTypeId =
    typeof payload.leaveTypeId === 'string' ? payload.leaveTypeId.trim() : '';
  const startDate =
    typeof payload.startDate === 'string' ? payload.startDate.trim() : '';
  const endDate =
    typeof payload.endDate === 'string' ? payload.endDate.trim() : '';
  const hasReasonField = typeof payload.reason === 'string';

  if (auth.user.role !== 'ADMIN' && employeeId !== auth.user.id) {
    return NextResponse.json(
      {
        error: 'Anda tidak memiliki izin untuk mengakses data karyawan lain.',
      },
      { status: 403 }
    );
  }

  if (!leaveTypeId || !startDate || !endDate || !hasReasonField) {
    return NextResponse.json(
      { error: 'Data pengajuan cuti tidak lengkap.' },
      { status: 400 }
    );
  }

  const reason = payload.reason as string;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId },
        include: { department: true },
      });

      if (!employee) {
        return {
          ok: false as const,
          statusCode: 404,
          error: 'Karyawan tidak ditemukan.',
        };
      }

      const leaveType = await tx.leaveType.findUnique({
        where: { id: leaveTypeId },
      });

      if (!leaveType) {
        return {
          ok: false as const,
          statusCode: 404,
          error: 'Jenis cuti tidak ditemukan.',
        };
      }

      const existingRows = await tx.leaveRequest.findMany({
        where: { employeeId: employee.id },
        select: {
          id: true,
          status: true,
          workingDays: true,
          startDate: true,
          endDate: true,
          leaveType: {
            select: { deductsBalance: true },
          },
        },
      });

      const existingRequests: LeaveBalanceInputRecord[] = existingRows.map((row) => ({
        status: row.status,
        workingDays: row.workingDays,
        deductsBalance: row.leaveType.deductsBalance,
        year: row.startDate.getUTCFullYear(),
      }));

      const existingIntervals: LeaveDateInterval[] = existingRows.map((row) => ({
        id: row.id,
        startDate: formatDateOnlyFromUtc(row.startDate),
        endDate: formatDateOnlyFromUtc(row.endDate),
        status: row.status,
      }));

      const holidayRows = await findHolidays(undefined, tx);
      const holidays = holidayRows.map((row) => formatDateOnlyFromUtc(row.date));

      const validation = validateLeaveRequest({
        startDate,
        endDate,
        todayWib: getTodayWibString(),
        reason,
        deductsBalance: leaveType.deductsBalance,
        annualQuota: employee.annualLeaveQuota,
        existingRequests,
        existingIntervals,
        holidays,
      });

      if (!validation.ok) {
        return {
          ok: false as const,
          statusCode: validation.statusCode,
          error: validation.error,
        };
      }

      const prefix = `LV-${validation.year}-`;
      const existingNumbers = await tx.leaveRequest.findMany({
        where: {
          requestNumber: {
            startsWith: prefix,
          },
        },
        select: { requestNumber: true },
      });

      let maxSeq = 0;
      for (const item of existingNumbers) {
        const suffix = item.requestNumber.slice(prefix.length);
        const parsedSeq = Number.parseInt(suffix, 10);
        if (Number.isFinite(parsedSeq) && parsedSeq > maxSeq) {
          maxSeq = parsedSeq;
        }
      }

      const requestNumber = formatRequestNumber(validation.year, maxSeq + 1);

      const created = await tx.leaveRequest.create({
        data: {
          requestNumber,
          employeeId: employee.id,
          leaveTypeId: leaveType.id,
          startDate: parseDateOnlyToUtc(startDate),
          endDate: parseDateOnlyToUtc(endDate),
          workingDays: validation.workingDays,
          reason: reason.trim(),
          status: LeaveStatus.PENDING,
        },
        include: {
          employee: { include: { department: true } },
          leaveType: true,
          reviewedBy: true,
        },
      });

      return {
        ok: true as const,
        request: mapLeaveRequestToDto(created),
        balance: validation.projectedBalance,
      };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(
      {
        request: result.request,
        balance: result.balance,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/leave error:', error);
    return NextResponse.json(
      { error: 'Gagal menyimpan pengajuan cuti.' },
      { status: 500 }
    );
  }
}

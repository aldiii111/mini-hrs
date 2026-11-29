import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateOnlyFromUtc, parseDateOnlyToUtc } from '@/lib/time';
import {
  validateApprovalBalance,
  validateLeaveReviewTransition,
} from '@/lib/recap';
import type { AdminLeaveRequestDTO } from '../type';

export type LeaveRequestDTO = AdminLeaveRequestDTO;

class HttpRouteError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type LeaveRequestWithRelations = {
  id: string;
  requestNumber: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: Date;
  endDate: Date;
  workingDays: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedById: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  employee: {
    employeeCode: string;
    name: string;
    annualLeaveQuota: number;
    department: {
      name: string;
    };
  };
  leaveType: {
    code: 'ANNUAL' | 'SICK';
    name: string;
    deductsBalance: boolean;
  };
  reviewedBy: {
    name: string;
  } | null;
};

function mapLeaveRequestToDto(row: LeaveRequestWithRelations): AdminLeaveRequestDTO {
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
    reviewedByName: row.reviewedBy?.name ?? null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Shared server handler for POST /api/leave/[id]/approve and POST /api/leave/[id]/reject. */
export async function handleLeaveReview(
  request: NextRequest,
  leaveId: string,
  targetStatus: 'APPROVED' | 'REJECTED'
): Promise<NextResponse> {
  let body: { reviewedById?: unknown };
  try {
    body = (await request.json()) as { reviewedById?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Format body JSON tidak valid.' },
      { status: 400 }
    );
  }

  const reviewedById =
    typeof body?.reviewedById === 'string' ? body.reviewedById.trim() : '';

  if (!reviewedById) {
    return NextResponse.json(
      { error: 'reviewedById wajib diisi.' },
      { status: 400 }
    );
  }

  const reviewer = await prisma.employee.findUnique({
    where: { id: reviewedById },
    select: { id: true, role: true },
  });

  if (!reviewer) {
    return NextResponse.json(
      { error: 'Reviewer tidak ditemukan.' },
      { status: 404 }
    );
  }

  if (reviewer.role !== 'ADMIN') {
    const errorMessage =
      targetStatus === 'APPROVED'
        ? 'Hanya Admin HR yang dapat menyetujui pengajuan cuti.'
        : 'Hanya Admin HR yang dapat menolak pengajuan cuti.';
    return NextResponse.json({ error: errorMessage }, { status: 403 });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.leaveRequest.findUnique({
        where: { id: leaveId },
        include: {
          employee: {
            include: { department: true },
          },
          leaveType: true,
          reviewedBy: true,
        },
      });

      if (!existing) {
        throw new HttpRouteError(404, 'Pengajuan cuti tidak ditemukan.');
      }

      const transition = validateLeaveReviewTransition(
        existing.status,
        targetStatus
      );
      if (!transition.ok) {
        throw new HttpRouteError(409, transition.error);
      }

      if (targetStatus === 'APPROVED' && existing.leaveType.deductsBalance) {
        const requestYear = existing.startDate.getUTCFullYear();
        const yearStart = parseDateOnlyToUtc(`${requestYear}-01-01`);
        const yearEnd = parseDateOnlyToUtc(`${requestYear}-12-31`);

        const approvedInYear = await tx.leaveRequest.findMany({
          where: {
            employeeId: existing.employeeId,
            status: 'APPROVED',
            startDate: { gte: yearStart, lte: yearEnd },
            leaveType: { deductsBalance: true },
          },
          select: { workingDays: true },
        });

        const usedInYear = approvedInYear.reduce(
          (sum, item) => sum + item.workingDays,
          0
        );

        const balanceResult = validateApprovalBalance({
          quota: existing.employee.annualLeaveQuota,
          usedInYear,
          requestWorkingDays: existing.workingDays,
          deductsBalance: existing.leaveType.deductsBalance,
        });

        if (!balanceResult.ok) {
          throw new HttpRouteError(400, balanceResult.error);
        }
      }

      const updateResult = await tx.leaveRequest.updateMany({
        where: {
          id: leaveId,
          status: 'PENDING',
        },
        data: {
          status: targetStatus,
          reviewedById: reviewer.id,
          reviewedAt: new Date(),
        },
      });

      if (updateResult.count === 0) {
        throw new HttpRouteError(
          409,
          'Pengajuan cuti sudah diproses sebelumnya.'
        );
      }

      const refreshed = await tx.leaveRequest.findUnique({
        where: { id: leaveId },
        include: {
          employee: {
            include: { department: true },
          },
          leaveType: true,
          reviewedBy: true,
        },
      });

      if (!refreshed) {
        throw new HttpRouteError(404, 'Pengajuan cuti tidak ditemukan.');
      }

      return refreshed;
    });

    return NextResponse.json({
      request: mapLeaveRequestToDto(updated),
    });
  } catch (error) {
    if (error instanceof HttpRouteError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses pengajuan cuti.' },
      { status: 500 }
    );
  }
}

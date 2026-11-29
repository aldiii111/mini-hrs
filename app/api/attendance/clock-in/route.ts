import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { evaluateClockIn, toAttendanceDTO } from '@/lib/attendance';
import {
  formatDateOnlyFromUtc,
  getTodayWibString,
  parseDateOnlyToUtc,
} from '@/lib/time';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Format body JSON tidak valid.' },
      { status: 400 }
    );
  }

  const employeeId =
    typeof body === 'object' &&
    body !== null &&
    'employeeId' in body &&
    typeof (body as { employeeId: unknown }).employeeId === 'string'
      ? (body as { employeeId: string }).employeeId.trim()
      : '';

  if (!employeeId) {
    return NextResponse.json(
      { error: 'employeeId wajib diisi.' },
      { status: 400 }
    );
  }

  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true },
  });
  if (!employee) {
    return NextResponse.json(
      { error: 'Karyawan tidak ditemukan.' },
      { status: 404 }
    );
  }

  const now = new Date();
  const todayWib = getTodayWibString(now);
  const todayUtc = parseDateOnlyToUtc(todayWib);

  const [existing, approvedLeaves] = await Promise.all([
    prisma.attendance.findUnique({
      where: {
        employeeId_workDate: {
          employeeId,
          workDate: todayUtc,
        },
      },
    }),
    prisma.leaveRequest.findMany({
      where: {
        employeeId,
        status: 'APPROVED',
        startDate: { lte: todayUtc },
        endDate: { gte: todayUtc },
      },
      select: {
        startDate: true,
        endDate: true,
      },
    }),
  ]);

  const evaluation = evaluateClockIn({
    now,
    existingTodayAttendance: existing
      ? {
          id: existing.id,
          workDate: formatDateOnlyFromUtc(existing.workDate),
          clockIn: existing.clockIn,
          clockOut: existing.clockOut,
        }
      : null,
    approvedLeaves: approvedLeaves.map((leave) => ({
      startDate: formatDateOnlyFromUtc(leave.startDate),
      endDate: formatDateOnlyFromUtc(leave.endDate),
    })),
  });

  if (!evaluation.ok) {
    return NextResponse.json(
      { error: evaluation.error },
      { status: evaluation.statusCode }
    );
  }

  try {
    const created = await prisma.attendance.create({
      data: {
        employeeId,
        workDate: evaluation.workDateUtc,
        clockIn: evaluation.clockIn,
        status: evaluation.status,
        lateMinutes: evaluation.lateMinutes,
      },
    });

    return NextResponse.json(
      { attendance: toAttendanceDTO(created) },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { error: 'Anda sudah melakukan clock in hari ini.' },
        { status: 409 }
      );
    }
    throw error;
  }
}

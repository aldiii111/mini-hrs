import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { evaluateClockIn, toAttendanceDTO } from '@/lib/attendance';
import {
  formatDateOnlyFromUtc,
  getTodayWibString,
  parseDateOnlyToUtc,
} from '@/lib/time';

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown = {};
  const rawBody = await request.text();
  if (rawBody.trim().length > 0) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: 'Format body JSON tidak valid.' },
        { status: 400 }
      );
    }
  }

  const requestedEmployeeId =
    typeof body === 'object' &&
    body !== null &&
    'employeeId' in body &&
    typeof (body as { employeeId: unknown }).employeeId === 'string'
      ? (body as { employeeId: string }).employeeId.trim()
      : '';

  const employeeId = requestedEmployeeId || auth.user.id;

  if (auth.user.role !== 'ADMIN' && employeeId !== auth.user.id) {
    return NextResponse.json(
      {
        error: 'Anda tidak memiliki izin untuk mengakses data karyawan lain.',
      },
      { status: 403 }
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

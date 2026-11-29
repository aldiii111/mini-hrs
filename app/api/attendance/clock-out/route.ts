import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { evaluateClockOut, toAttendanceDTO } from '@/lib/attendance';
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

  const existing = await prisma.attendance.findUnique({
    where: {
      employeeId_workDate: {
        employeeId,
        workDate: todayUtc,
      },
    },
  });

  const evaluation = evaluateClockOut({
    now,
    existingTodayAttendance: existing
      ? {
          id: existing.id,
          workDate: formatDateOnlyFromUtc(existing.workDate),
          clockIn: existing.clockIn,
          clockOut: existing.clockOut,
        }
      : null,
  });

  if (!evaluation.ok) {
    return NextResponse.json(
      { error: evaluation.error },
      { status: evaluation.statusCode }
    );
  }

  const updated = await prisma.attendance.update({
    where: { id: existing!.id },
    data: {
      clockOut: evaluation.clockOut,
      workMinutes: evaluation.workMinutes,
    },
  });

  return NextResponse.json(
    { attendance: toAttendanceDTO(updated) },
    { status: 200 }
  );
}

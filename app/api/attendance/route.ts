import { connection, NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { toAttendanceDTO } from '@/lib/attendance';
import { getTodayWibString, parseDateOnlyToUtc } from '@/lib/time';

const ONE_DAY_MS = 86_400_000;

export async function GET(request: NextRequest) {
  await connection();

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get('employeeId')?.trim() ?? '';
  if (!employeeId) {
    return NextResponse.json(
      { error: 'employeeId wajib diisi.' },
      { status: 400 }
    );
  }

  const daysParam = searchParams.get('days');
  let days = 14;
  if (daysParam !== null && daysParam !== '') {
    if (!/^\d+$/.test(daysParam)) {
      return NextResponse.json(
        { error: 'Parameter days harus berupa angka antara 1 sampai 60.' },
        { status: 400 }
      );
    }
    days = Number(daysParam);
    if (!Number.isInteger(days) || days < 1 || days > 60) {
      return NextResponse.json(
        { error: 'Parameter days harus berupa angka antara 1 sampai 60.' },
        { status: 400 }
      );
    }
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

  const todayWib = getTodayWibString();
  const todayUtc = parseDateOnlyToUtc(todayWib);
  const startUtc = new Date(todayUtc.getTime() - (days - 1) * ONE_DAY_MS);

  const records = await prisma.attendance.findMany({
    where: {
      employeeId,
      workDate: {
        gte: startUtc,
        lte: todayUtc,
      },
    },
    orderBy: { workDate: 'desc' },
  });

  const history = records.map(toAttendanceDTO);
  const today = history.find((item) => item.workDate === todayWib) ?? null;

  return NextResponse.json({ today, history }, { status: 200 });
}

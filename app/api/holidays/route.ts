import { NextResponse, connection } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { findHolidays } from '@/lib/prisma';
import { formatDateOnlyFromUtc } from '@/lib/time';

export async function GET() {
  await connection();

  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const rows = await findHolidays();

    const holidays = rows.map((row) => ({
      id: row.id,
      date: formatDateOnlyFromUtc(row.date),
      name: row.name,
    }));

    return NextResponse.json({ holidays });
  } catch (error) {
    console.error('GET /api/holidays error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat daftar hari libur nasional.' },
      { status: 500 }
    );
  }
}

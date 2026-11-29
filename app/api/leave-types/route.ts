import { connection, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  await connection();

  try {
    const rows = await prisma.leaveType.findMany({
      orderBy: { code: 'asc' },
    });

    const leaveTypes = rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      deductsBalance: row.deductsBalance,
    }));

    return NextResponse.json({ leaveTypes });
  } catch (error) {
    console.error('GET /api/leave-types error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat daftar jenis cuti.' },
      { status: 500 }
    );
  }
}

import { NextResponse, connection } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  await connection();

  try {
    const departments = await prisma.department.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    return NextResponse.json({ departments });
  } catch (error) {
    console.error('GET /api/departments error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat daftar departemen.' },
      { status: 500 }
    );
  }
}

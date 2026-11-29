import { NextResponse, connection } from 'next/server';
import { Prisma } from '@prisma/client';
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
    // SignupForm men-disable tombol Daftar kalau departments kosong,
    // jadi error di sini harus menjelaskan penyebabnya, bukan cuma
    // "Gagal memuat daftar departemen."
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2022'
    ) {
      return NextResponse.json(
        {
          error:
            'Database belum dimigrasi. Jalankan: docker compose up -d, lalu npx prisma migrate dev, npx prisma db seed, lalu restart pnpm dev.',
          code: 'DB_NOT_MIGRATED',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          'Gagal memuat daftar departemen. Pastikan Docker Postgres jalan (docker compose ps harus healthy) dan migrasi sudah dijalankan (npx prisma migrate dev).',
      },
      { status: 500 }
    );
  }
}

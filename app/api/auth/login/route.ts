import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import {
  setSessionCookie,
  toAuthUserDTO,
  verifyPassword,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { signSessionToken } from '@/lib/session-token';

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

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: 'Email dan password wajib diisi.' },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const email =
    typeof payload.email === 'string'
      ? payload.email.trim().toLowerCase()
      : '';
  const password =
    typeof payload.password === 'string' ? payload.password : '';

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email dan password wajib diisi.' },
      { status: 400 }
    );
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { email },
      include: {
        department: {
          select: { name: true },
        },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: 'Email atau password salah.' },
        { status: 401 }
      );
    }

    // Akun seed lama (EMP-001..EMP-006) punya passwordHash "" sampai
    // `npx prisma db seed` dijalankan ulang setelah migrasi
    // add_password_hash. Jangan samarkan sebagai 401 "password salah",
    // karena itu membuat user mengira password demo di README salah.
    if (!employee.passwordHash) {
      return NextResponse.json(
        {
          error:
            'Akun ini belum punya password di database. Jalankan: docker compose up -d, lalu npx prisma migrate dev, npx prisma db seed, lalu restart pnpm dev.',
          code: 'PASSWORD_NOT_SET',
        },
        { status: 503 }
      );
    }

    const valid = await verifyPassword(password, employee.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Email atau password salah.' },
        { status: 401 }
      );
    }

    const user = toAuthUserDTO(employee);
    const token = await signSessionToken({
      sub: user.id,
      employeeCode: user.employeeCode,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json({ user }, { status: 200 });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    // Kolom passwordHash belum ada di DB = migrasi add_password_hash
    // belum dijalankan. Prisma melempar P2022 untuk kolom yang hilang.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2022'
    ) {
      return NextResponse.json(
        {
          error:
            'Database belum dimigrasi (kolom passwordHash belum ada). Jalankan: npx prisma migrate dev, lalu npx prisma db seed, lalu restart pnpm dev.',
          code: 'DB_NOT_MIGRATED',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: 'Gagal memproses login.' },
      { status: 500 }
    );
  }
}

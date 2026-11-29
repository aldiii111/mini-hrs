import { Prisma, Role } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import {
  hashPassword,
  setSessionCookie,
  toAuthUserDTO,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { signSessionToken } from '@/lib/session-token';
import { getTodayWibString, parseDateOnlyToUtc } from '@/lib/time';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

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
      { error: 'Data pendaftaran tidak lengkap.' },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email =
    typeof payload.email === 'string'
      ? payload.email.trim().toLowerCase()
      : '';
  const departmentId =
    typeof payload.departmentId === 'string'
      ? payload.departmentId.trim()
      : '';
  const password =
    typeof payload.password === 'string' ? payload.password : '';
  const confirmPassword =
    typeof payload.confirmPassword === 'string' ? payload.confirmPassword : '';

  if (name.length < 2) {
    return NextResponse.json(
      { error: 'Nama lengkap minimal 2 karakter.' },
      { status: 400 }
    );
  }

  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: 'Format email tidak valid.' },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password minimal 8 karakter.' },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: 'Konfirmasi password tidak cocok.' },
      { status: 400 }
    );
  }

  if (!departmentId) {
    return NextResponse.json(
      { error: 'Departemen tidak valid.' },
      { status: 400 }
    );
  }

  try {
    const [department, existingEmail] = await Promise.all([
      prisma.department.findUnique({
        where: { id: departmentId },
        select: { id: true },
      }),
      prisma.employee.findUnique({
        where: { email },
        select: { id: true },
      }),
    ]);

    if (!department) {
      return NextResponse.json(
        { error: 'Departemen tidak valid.' },
        { status: 400 }
      );
    }

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email sudah terdaftar.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const joinDate = parseDateOnlyToUtc(getTodayWibString());

    const created = await prisma.$transaction(async (tx) => {
      const existingCodes = await tx.employee.findMany({
        where: {
          employeeCode: {
            startsWith: 'EMP-',
          },
        },
        select: { employeeCode: true },
      });

      let maxSeq = 0;
      for (const item of existingCodes) {
        const suffix = item.employeeCode.slice('EMP-'.length);
        const parsed = Number.parseInt(suffix, 10);
        if (Number.isFinite(parsed) && parsed > maxSeq) {
          maxSeq = parsed;
        }
      }

      const employeeCode = `EMP-${String(Math.max(maxSeq, 6) + 1).padStart(3, '0')}`;

      return tx.employee.create({
        data: {
          employeeCode,
          name,
          email,
          passwordHash,
          departmentId,
          role: Role.EMPLOYEE,
          annualLeaveQuota: 12,
          joinDate,
        },
        include: {
          department: {
            select: { name: true },
          },
        },
      });
    });

    const user = toAuthUserDTO(created);
    const token = await signSessionToken({
      sub: user.id,
      employeeCode: user.employeeCode,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { error: 'Email sudah terdaftar.' },
        { status: 409 }
      );
    }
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
    console.error('POST /api/auth/signup error:', error);
    return NextResponse.json(
      { error: 'Gagal memproses pendaftaran akun.' },
      { status: 500 }
    );
  }
}

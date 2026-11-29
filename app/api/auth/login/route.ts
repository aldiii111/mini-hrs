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

    if (!employee || !employee.passwordHash) {
      return NextResponse.json(
        { error: 'Email atau password salah.' },
        { status: 401 }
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
    return NextResponse.json(
      { error: 'Gagal memproses login.' },
      { status: 500 }
    );
  }
}

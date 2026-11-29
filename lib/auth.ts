import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateOnlyFromUtc } from '@/lib/time';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from '@/lib/session-token';

const SALT_ROUNDS = 10;

export interface AuthUserDTO {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  departmentId: string;
  departmentName: string;
  role: 'EMPLOYEE' | 'ADMIN';
  annualLeaveQuota: number;
  joinDate: string; // YYYY-MM-DD
}

export type AuthGuardResult =
  | { ok: true; user: AuthUserDTO }
  | { ok: false; response: NextResponse };

export function toAuthUserDTO(employee: {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  departmentId: string;
  department: { name: string };
  role: 'EMPLOYEE' | 'ADMIN';
  annualLeaveQuota: number;
  joinDate: Date;
}): AuthUserDTO {
  return {
    id: employee.id,
    employeeCode: employee.employeeCode,
    name: employee.name,
    email: employee.email,
    departmentId: employee.departmentId,
    departmentName: employee.department.name,
    role: employee.role,
    annualLeaveQuota: employee.annualLeaveQuota,
    joinDate: formatDateOnlyFromUtc(employee.joinDate),
  };
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  if (!plain || !hash) {
    return false;
  }
  return bcrypt.compare(plain, hash);
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<AuthUserDTO | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const payload = await verifySessionToken(token);
  if (!payload) {
    return null;
  }

  const employee = await prisma.employee.findUnique({
    where: { id: payload.sub },
    include: {
      department: {
        select: { name: true },
      },
    },
  });

  if (!employee) {
    return null;
  }

  return toAuthUserDTO(employee);
}

export async function requireAuth(): Promise<AuthGuardResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Silakan login terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }
  return { ok: true, user };
}

export async function requireAdmin(): Promise<AuthGuardResult> {
  const auth = await requireAuth();
  if (!auth.ok) {
    return auth;
  }
  if (auth.user.role !== 'ADMIN') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Akses ditolak: hanya Admin HR yang diizinkan.' },
        { status: 403 }
      ),
    };
  }
  return auth;
}

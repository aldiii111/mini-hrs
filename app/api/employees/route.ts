import { NextRequest, NextResponse, connection } from 'next/server';
import { Role } from '@prisma/client';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateOnlyFromUtc } from '@/lib/time';

export async function GET(request: NextRequest) {
  await connection();

  const auth = await requireAuth();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get('departmentId')?.trim() || undefined;
    const roleParam = searchParams.get('role')?.trim() || undefined;

    if (roleParam && roleParam !== Role.EMPLOYEE && roleParam !== Role.ADMIN) {
      return NextResponse.json(
        { error: 'Filter role tidak valid.' },
        { status: 400 }
      );
    }

    if (auth.user.role !== Role.ADMIN) {
      if (
        (departmentId && departmentId !== auth.user.departmentId) ||
        (roleParam && roleParam !== auth.user.role)
      ) {
        return NextResponse.json(
          {
            error:
              'Anda tidak memiliki izin untuk mengakses data karyawan lain.',
          },
          { status: 403 }
        );
      }

      return NextResponse.json({ employees: [auth.user] });
    }

    const employees = await prisma.employee.findMany({
      where: {
        ...(departmentId ? { departmentId } : {}),
        ...(roleParam ? { role: roleParam as Role } : {}),
      },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        departmentId: true,
        role: true,
        annualLeaveQuota: true,
        joinDate: true,
        department: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        employeeCode: 'asc',
      },
    });

    return NextResponse.json({
      employees: employees.map((emp) => ({
        id: emp.id,
        employeeCode: emp.employeeCode,
        name: emp.name,
        email: emp.email,
        departmentId: emp.departmentId,
        departmentName: emp.department.name,
        role: emp.role,
        annualLeaveQuota: emp.annualLeaveQuota,
        joinDate: formatDateOnlyFromUtc(emp.joinDate),
      })),
    });
  } catch (error) {
    console.error('GET /api/employees error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat daftar karyawan.' },
      { status: 500 }
    );
  }
}

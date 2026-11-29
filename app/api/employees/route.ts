import { NextRequest, NextResponse, connection } from 'next/server';
import { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { formatDateOnlyFromUtc } from '@/lib/time';

export async function GET(request: NextRequest) {
  await connection();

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

    const employees = await prisma.employee.findMany({
      where: {
        ...(departmentId ? { departmentId } : {}),
        ...(roleParam ? { role: roleParam as Role } : {}),
      },
      include: {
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

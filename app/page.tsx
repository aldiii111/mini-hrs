'use client';

import * as React from 'react';
import { AlertCircle, Building2, Calendar, Mail, RefreshCw, Users } from 'lucide-react';
import { useActiveEmployee } from '@/components/user-context';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { AttendanceSection } from '@/features/attendance';
import { LeaveSection } from '@/features/leave';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function DashboardSkeleton() {
  return (
    <div
      className="space-y-6"
      role="status"
      aria-busy="true"
      aria-label="Memuat dasbor karyawan"
    >
      <span className="sr-only">Memuat dasbor karyawan...</span>
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </Card>
      </div>
    </div>
  );
}

function EmployeeDashboardContent() {
  const { activeEmployee, isLoading, error, refreshEmployees } =
    useActiveEmployee();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <Card>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div
            className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEECEC] text-[#C62828]"
            aria-hidden="true"
          >
            <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h1 className="text-lg font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F]">
            Gagal memuat dasbor karyawan
          </h1>
          <p className="mt-1 max-w-md text-sm text-[#6E6E73]">{error}</p>
          <Button
            variant="secondary"
            onClick={() => void refreshEmployees()}
            className="mt-4"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Coba Lagi</span>
          </Button>
        </div>
      </Card>
    );
  }

  if (!activeEmployee) {
    return (
      <EmptyState
        headingAs="h1"
        icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
        title="Data karyawan belum tersedia"
        description="Belum ada karyawan yang terdaftar di sistem. Silakan jalankan seed database atau muat ulang halaman."
        action={
          <Button
            variant="secondary"
            onClick={() => void refreshEmployees()}
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#0C47BD] text-lg font-semibold tracking-tight border border-[#C7DBFF]"
              aria-hidden="true"
            >
              {getInitials(activeEmployee.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] leading-[1.15] text-[#1D1D1F] truncate">
                  {activeEmployee.name}
                </h1>
                <Badge
                  variant={
                    activeEmployee.role === 'ADMIN' ? 'accent' : 'neutral'
                  }
                >
                  {activeEmployee.role === 'ADMIN' ? 'HR Admin' : 'Karyawan'}
                </Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#6E6E73]">
                <span className="font-medium text-[#1D1D1F] tabular-nums">
                  {activeEmployee.employeeCode}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2
                    className="h-4 w-4 text-[#6E6E73] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{activeEmployee.departmentName}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Mail
                    className="h-4 w-4 text-[#6E6E73] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{activeEmployee.email}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-3 shrink-0">
            <Calendar
              className="h-4 w-4 text-[#0F56E5] shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="text-[#6E6E73]">Bergabung Sejak</p>
              <p className="font-semibold text-[#1D1D1F] tabular-nums">
                {activeEmployee.joinDate}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <React.Suspense fallback={<DashboardSkeleton />}>
        <div className="space-y-6">
          <AttendanceSection
            employeeId={activeEmployee.id}
            employeeName={activeEmployee.name}
          />
          <LeaveSection employeeId={activeEmployee.id} />
        </div>
      </React.Suspense>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <React.Suspense fallback={<DashboardSkeleton />}>
        <EmployeeDashboardContent />
      </React.Suspense>
    </div>
  );
}

'use client';

import { AlertCircle, ShieldAlert, UserCheck } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  EmptyState,
  Skeleton,
} from '@/components/ui';
import { useActiveEmployee } from '@/components/user-context';
import { AdminDashboard } from './AdminDashboard';

export function AdminView() {
  const {
    activeEmployee,
    adminEmployee,
    setActiveEmployeeId,
    isLoading,
    error,
    refreshEmployees,
  } = useActiveEmployee();

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-busy="true" aria-label="Memuat panel admin">
        <span className="sr-only">Memuat panel admin...</span>
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        variant="destructive"
        className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div>
            <AlertTitle>Gagal memuat data pengguna</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void refreshEmployees()}
          className="min-h-11 shrink-0"
        >
          Coba Lagi
        </Button>
      </Alert>
    );
  }

  if (!activeEmployee) {
    return (
      <Card>
        <CardContent>
          <EmptyState
            headingAs="h2"
            icon={
              <ShieldAlert className="h-6 w-6 text-[#6E6E73]" strokeWidth={1.75} />
            }
            title="Data karyawan tidak tersedia"
            description="Pastikan seed database sudah dijalankan sebelum mengakses Panel Admin HR."
          />
        </CardContent>
      </Card>
    );
  }

  if (activeEmployee.role !== 'ADMIN') {
    return (
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF5E5] text-[#9A5B00]">
              <ShieldAlert className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold tracking-[-0.015em] leading-snug text-[#1D1D1F]">
                Beralih ke Akun HR Admin untuk Mengelola Panel Ini
              </h2>
              <p className="text-sm text-[#6E6E73]">
                Anda sedang melihat aplikasi sebagai{' '}
                <span className="font-medium text-[#1D1D1F]">
                  {activeEmployee.name}
                </span>{' '}
                (<span className="tabular-nums">{activeEmployee.employeeCode}</span>,{' '}
                peran Karyawan). Persetujuan cuti dan rekap kehadiran hanya dapat diproses oleh akun Admin HR.
              </p>
            </div>
          </div>

          {adminEmployee ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => setActiveEmployeeId(adminEmployee.id)}
              className="min-h-11 shrink-0"
            >
              <UserCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>
                Beralih ke {adminEmployee.name} ({adminEmployee.employeeCode})
              </span>
            </Button>
          ) : (
            <span className="text-sm font-medium text-[#C62828]">
              Akun HR Admin tidak ditemukan di database.
            </span>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <AdminDashboard
      reviewerId={activeEmployee.id}
      reviewerName={`${activeEmployee.name} (${activeEmployee.employeeCode})`}
    />
  );
}

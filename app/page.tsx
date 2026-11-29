'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  Calendar,
  Hash,
  Mail,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useToast } from '@/components/toast-provider';
import { useAuth, type AuthUserDTO } from '@/components/user-context';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { AttendanceSection } from '@/features/attendance';
import {
  LeaveBalanceCard,
  LeaveRequestModal,
  MyLeaveCard,
  useLeave,
} from '@/features/leave';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function DashboardNoticeHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const handledNoticeRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const notice = searchParams.get('notice');
    if (notice !== 'admin_only') {
      handledNoticeRef.current = null;
      return;
    }
    if (handledNoticeRef.current === 'admin_only') {
      return;
    }

    handledNoticeRef.current = 'admin_only';
    showToast({
      type: 'info',
      title: 'Halaman Admin HR hanya dapat diakses oleh akun Admin HR.',
    });
    router.replace('/');
  }, [searchParams, router, showToast]);

  return null;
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
      <div className="space-y-2">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="min-w-0 space-y-6 lg:col-span-8">
        <Card>
          <div className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            <Skeleton className="h-6 w-36" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="space-y-3">
            <Skeleton className="h-6 w-52" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </Card>
      </div>

      <div className="min-w-0 space-y-6 lg:col-span-4">
        <Card>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-2xl shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </Card>
      </div>
      </div>
    </div>
  );
}

function EmployeeProfileCard({ user }: { user: AuthUserDTO }) {
  return (
    <Card aria-labelledby="employee-profile-name">
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C7DBFF] bg-[#EEF4FF] text-base font-semibold tracking-tight text-[#0C47BD]"
          aria-hidden="true"
        >
          {getInitials(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h2
            id="employee-profile-name"
            className="text-lg font-semibold tracking-[-0.015em] leading-tight text-[#1D1D1F] break-words"
          >
            {user.name}
          </h2>
          <div className="mt-2">
            <Badge variant={user.role === 'ADMIN' ? 'accent' : 'neutral'}>
              {user.role === 'ADMIN' ? 'HR Admin' : 'Karyawan'}
            </Badge>
          </div>
        </div>
      </div>

      <dl className="mt-4 space-y-3 border-t border-[#E5E5EA] pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="inline-flex items-center gap-2 text-[#6E6E73]">
            <Hash className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Kode</span>
          </dt>
          <dd className="font-medium text-[#1D1D1F] tabular-nums">
            {user.employeeCode}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="inline-flex items-center gap-2 text-[#6E6E73]">
            <Building2
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Departemen</span>
          </dt>
          <dd className="text-right font-medium text-[#1D1D1F]">
            {user.departmentName}
          </dd>
        </div>

        <div className="flex items-start justify-between gap-3">
          <dt className="inline-flex shrink-0 items-center gap-2 text-[#6E6E73]">
            <Mail className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Email</span>
          </dt>
          <dd className="min-w-0 text-right font-medium text-[#1D1D1F] break-all">
            {user.email}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="inline-flex items-center gap-2 text-[#6E6E73]">
            <Calendar
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Bergabung</span>
          </dt>
          <dd className="font-medium text-[#1D1D1F] tabular-nums">
            {user.joinDate}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function AuthenticatedDashboard({ user }: { user: AuthUserDTO }) {
  const leave = useLeave(user.id);

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.15] text-[#1D1D1F]">
            Dasbor Karyawan
          </h1>
          <p className="text-sm text-[#6E6E73]">
            Catat kehadiran harian, pantau jam kerja, dan kelola pengajuan cuti Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-8">
            <AttendanceSection employeeId={user.id} employeeName={user.name} />
            <MyLeaveCard
              requests={leave.requests}
              isLoading={leave.isLoading}
              error={leave.error}
              hasLeaveTypes={leave.leaveTypes.length > 0}
              onRetry={leave.retryLoad}
              onRequestLeave={leave.openModal}
            />
          </div>

          <aside
            aria-label="Profil dan saldo cuti karyawan"
            className="min-w-0 space-y-6 lg:col-span-4"
          >
            <EmployeeProfileCard user={user} />
            <LeaveBalanceCard
              balance={leave.balance}
              isLoading={leave.isLoading}
              error={leave.error}
              hasLeaveTypes={leave.leaveTypes.length > 0}
              onRetry={leave.retryLoad}
              onRequestLeave={leave.openModal}
            />
          </aside>
        </div>
      </div>

      <LeaveRequestModal
        open={leave.isModalOpen}
        onClose={leave.closeModal}
        employeeId={user.id}
        leaveTypes={leave.leaveTypes}
        balance={leave.balance}
        holidays={leave.holidays}
        onSuccess={leave.handleRequestCreated}
      />
    </>
  );
}

function EmployeeDashboardContent() {
  const router = useRouter();
  const { user, isLoading, error, refreshSession } = useAuth();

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
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="secondary"
              onClick={() => void refreshSession()}
              className="min-h-11"
            >
              <RefreshCw
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Coba Lagi</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => router.replace('/login')}
              className="min-h-11"
            >
              Ke Halaman Login
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!user) {
    return (
      <EmptyState
        headingAs="h1"
        icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
        title="Sesi login tidak ditemukan"
        description="Silakan login terlebih dahulu untuk mengakses absensi harian dan pengajuan cuti Anda."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="secondary"
              onClick={() => void refreshSession()}
              className="min-h-11"
            >
              <RefreshCw
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Muat Ulang</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => router.replace('/login')}
              className="min-h-11"
            >
              Masuk Akun
            </Button>
          </div>
        }
      />
    );
  }

  return <AuthenticatedDashboard user={user} />;
}

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 sm:py-8">
      <React.Suspense fallback={null}>
        <DashboardNoticeHandler />
      </React.Suspense>
      <React.Suspense fallback={<DashboardSkeleton />}>
        <EmployeeDashboardContent />
      </React.Suspense>
    </div>
  );
}

'use client';

import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import { useLeave } from '../hooks/use-leave';
import type { LeaveSectionProps } from '../type';
import { LeaveBalanceGrid } from './LeaveBalanceGrid';
import { LeaveRequestModal } from './LeaveRequestModal';
import { MyLeaveList } from './MyLeaveList';

export function LeaveSection({ employeeId, onBalanceChanged }: LeaveSectionProps) {
  const {
    balance,
    requests,
    leaveTypes,
    holidays,
    error,
    isLoading,
    isModalOpen,
    openModal,
    closeModal,
    retryLoad,
    handleRequestCreated,
  } = useLeave(employeeId, onBalanceChanged);

  return (
    <section aria-labelledby="leave-section-heading" className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle id="leave-section-heading">Cuti & Saldo Tahunan</CardTitle>
            <CardDescription>
              {balance
                ? `Ringkasan hak cuti tahun ${balance.year} dan riwayat pengajuan Anda.`
                : 'Ringkasan kuota cuti dan daftar pengajuan karyawan.'}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={openModal}
            disabled={isLoading || Boolean(error) || leaveTypes.length === 0}
            className="min-h-11 w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Ajukan Cuti</span>
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {isLoading ? (
            <div
              className="space-y-6"
              role="status"
              aria-busy="true"
              aria-label="Memuat data cuti"
            >
              <span className="sr-only">Memuat data cuti...</span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            </div>
          ) : error ? (
            <Alert
              variant="destructive"
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <AlertTitle>Gagal memuat data cuti</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={retryLoad}
                className="min-h-11 shrink-0"
              >
                <RefreshCw
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Coba Lagi</span>
              </Button>
            </Alert>
          ) : (
            <>
              {balance ? <LeaveBalanceGrid balance={balance} /> : null}
              <MyLeaveList
                requests={requests}
                hasLeaveTypes={leaveTypes.length > 0}
                onRequestLeave={openModal}
              />
            </>
          )}
        </CardContent>
      </Card>

      <LeaveRequestModal
        open={isModalOpen}
        onClose={closeModal}
        employeeId={employeeId}
        leaveTypes={leaveTypes}
        balance={balance}
        holidays={holidays}
        onSuccess={handleRequestCreated}
      />
    </section>
  );
}

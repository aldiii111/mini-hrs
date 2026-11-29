'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import {
  formatWorkDuration,
  getAttendanceStatusMeta,
} from '../lib/attendance.lib';
import type { AttendanceDTO } from '../type';

interface TodayStatusCardProps {
  employeeName: string;
  today: AttendanceDTO | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function TodayStatusCard({
  employeeName,
  today,
  isLoading,
  error,
  onRetry,
}: TodayStatusCardProps) {
  const statusMeta = today
    ? getAttendanceStatusMeta(today.status, today.lateMinutes)
    : null;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Status Hari Ini</CardTitle>
            <CardDescription>
              Ringkasan kehadiran {employeeName} pada tanggal kerja WIB.
            </CardDescription>
          </div>
          {!isLoading && !error ? (
            <div>
              {statusMeta ? (
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              ) : (
                <Badge variant="neutral">Belum Absen</Badge>
              )}
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            role="status"
            aria-busy="true"
            aria-label="Memuat status hari ini"
          >
            <span className="sr-only">Memuat status hari ini...</span>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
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
                <AlertTitle>Gagal memuat status hari ini</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={onRetry}
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Coba Lagi
            </Button>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4">
              <p className="text-xs font-medium text-[#6E6E73]">Jam Masuk</p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F] tabular-nums">
                {today ? `${today.clockInWib} WIB` : '-'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4">
              <p className="text-xs font-medium text-[#6E6E73]">Jam Keluar</p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F] tabular-nums">
                {today?.clockOutWib ? `${today.clockOutWib} WIB` : '-'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 sm:col-span-2 lg:col-span-1">
              <p className="text-xs font-medium text-[#6E6E73]">Durasi Kerja</p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F] tabular-nums">
                {formatWorkDuration(today?.workMinutes ?? null)}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import { AlertCircle, Calendar, RefreshCw } from 'lucide-react';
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
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import {
  formatAttendanceDate,
  formatWorkDuration,
  getAttendanceStatusMeta,
} from '../lib/attendance.lib';
import type { AttendanceDTO } from '../type';

interface AttendanceHistoryCardProps {
  history: AttendanceDTO[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function AttendanceHistoryCard({
  history,
  isLoading,
  error,
  onRetry,
}: AttendanceHistoryCardProps) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Riwayat Absensi (14 Hari Terakhir)</CardTitle>
            <CardDescription>
              Catatan waktu masuk, waktu keluar, keterlambatan, dan durasi kerja.
            </CardDescription>
          </div>
          {!isLoading && !error && history.length > 0 ? (
            <span className="text-xs font-medium text-[#6E6E73] tabular-nums">
              {history.length} catatan
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="space-y-3"
            role="status"
            aria-busy="true"
            aria-label="Memuat riwayat absensi"
          >
            <span className="sr-only">Memuat riwayat absensi...</span>
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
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
                <AlertTitle>Riwayat absensi tidak dapat dimuat</AlertTitle>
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
        ) : history.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />}
            title="Belum ada riwayat absensi"
            description="Catatan absensi 14 hari terakhir akan muncul di sini setelah melakukan Clock In."
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {history.map((item) => {
                const statusMeta = getAttendanceStatusMeta(
                  item.status,
                  item.lateMinutes
                );
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1D1D1F] tabular-nums">
                        {formatAttendanceDate(item.workDate)}
                      </p>
                      <Badge variant={statusMeta.variant}>
                        {statusMeta.shortLabel}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="block text-[#6E6E73]">Masuk</span>
                        <span className="mt-0.5 block font-medium text-[#1D1D1F] tabular-nums">
                          {item.clockInWib}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[#6E6E73]">Keluar</span>
                        <span className="mt-0.5 block font-medium text-[#1D1D1F] tabular-nums">
                          {item.clockOutWib ?? '-'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[#6E6E73]">Durasi</span>
                        <span className="mt-0.5 block font-medium text-[#1D1D1F] tabular-nums">
                          {formatWorkDuration(item.workMinutes)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden rounded-xl border border-[#E5E5EA] md:block [&_[data-slot=table-container]]:max-h-[420px] [&_[data-slot=table-container]]:overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-[#F5F5F7]">
                  <TableRow className="bg-[#F5F5F7] hover:bg-[#F5F5F7]">
                    <TableHead className="min-w-[165px] first:pl-4">
                      Tanggal
                    </TableHead>
                    <TableHead className="min-w-[110px]">Jam Masuk</TableHead>
                    <TableHead className="min-w-[110px]">Jam Keluar</TableHead>
                    <TableHead className="min-w-[110px]">Durasi Kerja</TableHead>
                    <TableHead className="min-w-[135px] text-right last:pr-4">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="bg-[#FFFFFF]">
                  {history.map((item) => {
                    const statusMeta = getAttendanceStatusMeta(
                      item.status,
                      item.lateMinutes
                    );
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="whitespace-nowrap font-medium tabular-nums first:pl-4">
                          {formatAttendanceDate(item.workDate)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {item.clockInWib} WIB
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {item.clockOutWib ? `${item.clockOutWib} WIB` : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {formatWorkDuration(item.workMinutes)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right last:pr-4">
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import { AlertCircle, CalendarDays, Download, RefreshCw } from 'lucide-react';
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
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type SelectOption,
} from '@/components/ui';
import { formatMonthDisplay } from '../lib/admin.lib';
import type { MonthlyRecapResponse } from '../type';

interface MonthlyRecapTabProps {
  selectedMonth: string;
  monthInputError: string | null;
  selectedDepartmentId: string;
  departmentOptions: SelectOption[];
  recap: MonthlyRecapResponse | null;
  recapLoading: boolean;
  recapError: string | null;
  exportingCsv: boolean;
  onMonthChange: (nextMonth: string) => void;
  onDepartmentChange: (nextDepartmentId: string) => void;
  onRefresh: () => void;
  onExportCsv: () => void;
}

export function MonthlyRecapTab({
  selectedMonth,
  monthInputError,
  selectedDepartmentId,
  departmentOptions,
  recap,
  recapLoading,
  recapError,
  exportingCsv,
  onMonthChange,
  onDepartmentChange,
  onRefresh,
  onExportCsv,
}: MonthlyRecapTabProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Rekapitulasi Kehadiran & Cuti Bulanan</CardTitle>
          <CardDescription>
            Ringkasan hari kerja efektif (Senin-Jumat, di luar hari libur nasional), keterlambatan, cuti disetujui, dan tanpa keterangan.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={exportingCsv}
            onClick={onExportCsv}
            disabled={
              recapLoading ||
              exportingCsv ||
              Boolean(monthInputError) ||
              !recap ||
              recap.rows.length === 0
            }
            className="min-h-11"
          >
            {!exportingCsv ? (
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : null}
            <span>Ekspor CSV</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={recapLoading || Boolean(monthInputError)}
            className="min-h-11"
          >
            <RefreshCw
              className={`h-4 w-4 ${recapLoading ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Perbarui Rekap</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            type="month"
            label="Bulan Rekap"
            value={selectedMonth}
            onChange={(event) => onMonthChange(event.target.value)}
            error={monthInputError ?? undefined}
            className="tabular-nums"
          />

          <Select
            label="Filter Departemen"
            value={selectedDepartmentId}
            onChange={(event) => onDepartmentChange(event.target.value)}
            options={departmentOptions}
          />

          <div className="flex flex-col justify-end">
            <div className="flex min-h-11 items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-2 text-sm">
              <span className="text-[#6E6E73]">
                Hari Kerja ({formatMonthDisplay(selectedMonth)})
              </span>
              <span className="font-semibold tabular-nums text-[#1D1D1F]">
                {recap ? `${recap.workingDays} hari` : '-'}
              </span>
            </div>
          </div>
        </div>

        {recapLoading ? (
          <div
            className="space-y-3"
            role="status"
            aria-busy="true"
            aria-label="Memuat rekap bulanan"
          >
            <span className="sr-only">Memuat rekap bulanan...</span>
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : recapError ? (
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
                <AlertTitle>Gagal memuat rekap bulanan</AlertTitle>
                <AlertDescription>{recapError}</AlertDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={onRefresh}
              className="min-h-11 shrink-0"
            >
              Coba Lagi
            </Button>
          </Alert>
        ) : !recap || recap.rows.length === 0 ? (
          <EmptyState
            icon={
              <CalendarDays
                className="h-6 w-6 text-[#6E6E73]"
                strokeWidth={1.75}
              />
            }
            title="Belum ada data rekap"
            description="Tidak ada data karyawan yang sesuai dengan filter departemen atau bulan yang dipilih."
          />
        ) : (
          <div className="rounded-xl border border-[#E5E5EA] [&_[data-slot=table-container]]:max-h-[34rem] [&_[data-slot=table-container]]:overflow-y-auto">
            <Table className="min-w-[62.5rem]">
              <TableHeader className="sticky top-0 z-10 bg-[#F5F5F7]">
                <TableRow className="bg-[#F5F5F7] hover:bg-[#F5F5F7]">
                  <TableHead className="min-w-[5.5rem] pl-4 first:pl-4">
                    Kode
                  </TableHead>
                  <TableHead className="min-w-[10rem]">Nama</TableHead>
                  <TableHead className="min-w-[8.25rem]">Departemen</TableHead>
                  <TableHead className="min-w-[6.25rem] text-right">
                    Hari Kerja
                  </TableHead>
                  <TableHead className="min-w-[4.5rem] text-right">
                    Hadir
                  </TableHead>
                  <TableHead className="min-w-[6rem] text-right">
                    Terlambat
                  </TableHead>
                  <TableHead className="min-w-[9rem] text-right">
                    Total Menit Telat
                  </TableHead>
                  <TableHead className="min-w-[4rem] text-right">Cuti</TableHead>
                  <TableHead className="min-w-[9rem] pr-4 last:pr-4 text-right">
                    Tanpa Keterangan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="bg-[#FFFFFF]">
                {recap.rows.map((row) => (
                  <TableRow key={row.employeeId}>
                    <TableCell className="min-w-[5.5rem] whitespace-nowrap pl-4 first:pl-4 font-medium tabular-nums">
                      {row.employeeCode}
                    </TableCell>
                    <TableCell className="min-w-[10rem] whitespace-nowrap font-medium">
                      {row.name}
                    </TableCell>
                    <TableCell className="min-w-[8.25rem] whitespace-nowrap text-[#6E6E73]">
                      {row.departmentName}
                    </TableCell>
                    <TableCell className="min-w-[6.25rem] whitespace-nowrap text-right tabular-nums">
                      {row.workingDays}
                    </TableCell>
                    <TableCell className="min-w-[4.5rem] whitespace-nowrap text-right font-medium tabular-nums text-[#1D7A34]">
                      {row.hadir}
                    </TableCell>
                    <TableCell className="min-w-[6rem] whitespace-nowrap text-right tabular-nums">
                      {row.terlambat > 0 ? (
                        <span className="font-medium text-[#9A5B00]">
                          {row.terlambat}
                        </span>
                      ) : (
                        <span className="text-[#6E6E73]">0</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[9rem] whitespace-nowrap text-right tabular-nums">
                      {row.totalLateMinutes > 0 ? (
                        <span className="font-medium text-[#9A5B00]">
                          {row.totalLateMinutes} menit
                        </span>
                      ) : (
                        <span className="text-[#6E6E73]">0 menit</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[4rem] whitespace-nowrap text-right tabular-nums">
                      {row.cuti}
                    </TableCell>
                    <TableCell className="min-w-[9rem] whitespace-nowrap pr-4 last:pr-4 text-right tabular-nums">
                      {row.tanpaKeterangan > 0 ? (
                        <span className="font-semibold text-[#C62828]">
                          {row.tanpaKeterangan}
                        </span>
                      ) : (
                        <span className="text-[#6E6E73]">0</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

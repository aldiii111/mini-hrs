'use client';

import { CalendarOff } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import {
  formatLeaveDateRange,
  getLeaveStatusMeta,
} from '../lib/leave.lib';
import type { LeaveRequestDTO } from '../type';

interface MyLeaveListProps {
  requests: LeaveRequestDTO[];
  hasLeaveTypes: boolean;
  onRequestLeave: () => void;
}

export function MyLeaveList({
  requests,
  hasLeaveTypes,
  onRequestLeave,
}: MyLeaveListProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-[-0.01em] leading-snug text-[#1D1D1F]">
          Riwayat Pengajuan Cuti
        </h3>
        <span className="text-xs text-[#6E6E73] tabular-nums">
          {requests.length} pengajuan
        </span>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={
            <CalendarOff
              className="h-6 w-6 text-[#6E6E73]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          }
          title="Belum ada pengajuan cuti"
          description="Anda belum pernah mengajukan cuti. Gunakan tombol Ajukan Cuti untuk membuat pengajuan baru."
          action={
            <Button
              type="button"
              variant="secondary"
              onClick={onRequestLeave}
              disabled={!hasLeaveTypes}
              className="min-h-11"
            >
              Ajukan Cuti Sekarang
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {requests.map((item) => {
              const meta = getLeaveStatusMeta(item.status);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#6E6E73] tabular-nums">
                        {item.requestNumber}
                      </p>
                      <p className="text-sm font-semibold text-[#1D1D1F]">
                        {item.leaveTypeName}
                      </p>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6E73] tabular-nums">
                    <span>{formatLeaveDateRange(item.startDate, item.endDate)}</span>
                    <span className="font-medium text-[#1D1D1F]">
                      {item.workingDays} hari kerja
                    </span>
                  </div>

                  <p className="text-sm text-[#1D1D1F] leading-relaxed">
                    {item.reason}
                  </p>

                  {item.reviewedByName ? (
                    <p className="text-xs text-[#6E6E73]">
                      Ditinjau oleh {item.reviewedByName}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="hidden rounded-xl border border-[#E5E5EA] md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F5F5F7] hover:bg-[#F5F5F7]">
                  <TableHead className="pl-4">Nomor</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead className="text-right">Durasi</TableHead>
                  <TableHead>Alasan</TableHead>
                  <TableHead className="pr-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="bg-[#FFFFFF]">
                {requests.map((item) => {
                  const meta = getLeaveStatusMeta(item.status);
                  return (
                    <TableRow key={item.id} className="align-top">
                      <TableCell className="whitespace-nowrap pl-4 font-medium tabular-nums">
                        {item.requestNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="font-medium text-[#1D1D1F]">
                          {item.leaveTypeName}
                        </span>
                        {!item.deductsBalance ? (
                          <span className="block text-xs text-[#6E6E73]">
                            Tidak potong kuota
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatLeaveDateRange(item.startDate, item.endDate)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                        {item.workingDays} hari
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="line-clamp-2">{item.reason}</p>
                        {item.reviewedByName ? (
                          <p className="mt-1 text-xs text-[#6E6E73]">
                            Peninjau: {item.reviewedByName}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap pr-4">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import { AlertCircle, CalendarCheck, Check, RefreshCw, X } from 'lucide-react';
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
  Modal,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatDateRangeId, getLeaveStatusMeta } from '../lib/admin.lib';
import type {
  AdminLeaveRequestDTO,
  LeaveStatusFilter,
  ReviewModalState,
} from '../type';

interface LeaveApprovalTabProps {
  filteredLeaveRequests: AdminLeaveRequestDTO[];
  leaveCounts: Record<LeaveStatusFilter, number>;
  leaveLoading: boolean;
  leaveError: string | null;
  statusFilter: LeaveStatusFilter;
  onStatusFilterChange: (next: LeaveStatusFilter) => void;
  onReload: () => void;
  confirmAction: ReviewModalState | null;
  submittingReview: boolean;
  modalError: string | null;
  onOpenConfirmModal: (
    type: 'approve' | 'reject',
    request: AdminLeaveRequestDTO
  ) => void;
  onCloseConfirmModal: () => void;
  onConfirmReview: () => void;
}

export function LeaveApprovalTab({
  filteredLeaveRequests,
  leaveCounts,
  leaveLoading,
  leaveError,
  statusFilter,
  onStatusFilterChange,
  onReload,
  confirmAction,
  submittingReview,
  modalError,
  onOpenConfirmModal,
  onCloseConfirmModal,
  onConfirmReview,
}: LeaveApprovalTabProps) {
  const filterButtons: Array<{
    key: LeaveStatusFilter;
    label: string;
    count: number;
  }> = [
    { key: 'ALL', label: 'Semua', count: leaveCounts.ALL },
    { key: 'PENDING', label: 'Menunggu', count: leaveCounts.PENDING },
    { key: 'APPROVED', label: 'Disetujui', count: leaveCounts.APPROVED },
    { key: 'REJECTED', label: 'Ditolak', count: leaveCounts.REJECTED },
  ];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Pengajuan Cuti Karyawan</CardTitle>
            <CardDescription>
              Tinjau dan proses permohonan cuti tahunan maupun cuti sakit seluruh karyawan.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onReload}
            disabled={leaveLoading}
            className="min-h-11 self-start sm:self-auto"
          >
            <RefreshCw
              className={`h-4 w-4 ${leaveLoading ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Muat Ulang</span>
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter status pengajuan cuti"
          >
            {filterButtons.map((filter) => {
              const isActive = statusFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onStatusFilterChange(filter.key)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium select-none touch-manipulation transition-[background-color,border-color,color,transform] duration-100 ease-out active:scale-[0.97] ${
                    isActive
                      ? 'border-[#1664FE] bg-[#1664FE] text-white'
                      : 'border-[#86868B] bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]'
                  }`}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#0C47BD]'
                        : 'bg-[#F5F5F7] text-[#6E6E73]'
                    }`}
                  >
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>

          {leaveLoading ? (
            <div
              className="space-y-3"
              role="status"
              aria-busy="true"
              aria-label="Memuat pengajuan cuti"
            >
              <span className="sr-only">Memuat pengajuan cuti...</span>
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          ) : leaveError ? (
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
                  <AlertTitle>Gagal memuat data pengajuan cuti</AlertTitle>
                  <AlertDescription>{leaveError}</AlertDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={onReload}
                className="min-h-11 shrink-0"
              >
                Coba Lagi
              </Button>
            </Alert>
          ) : filteredLeaveRequests.length === 0 ? (
            <EmptyState
              icon={
                <CalendarCheck
                  className="h-6 w-6 text-[#6E6E73]"
                  strokeWidth={1.75}
                />
              }
              title="Belum ada pengajuan cuti"
              description={
                statusFilter === 'ALL'
                  ? 'Belum ada karyawan yang mengajukan cuti saat ini.'
                  : 'Tidak ada pengajuan cuti pada kategori status ini.'
              }
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {filteredLeaveRequests.map((req) => {
                  const badge = getLeaveStatusMeta(req.status);
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium tabular-nums text-[#6E6E73]">
                            {req.requestNumber}
                          </p>
                          <p className="text-sm font-semibold text-[#1D1D1F]">
                            {req.employeeName}
                          </p>
                          <p className="text-xs text-[#6E6E73]">
                            <span className="tabular-nums">{req.employeeCode}</span>
                            {' - '}
                            {req.departmentName}
                          </p>
                        </div>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F5F7] p-3 text-xs">
                        <div>
                          <span className="block text-[#6E6E73]">Jenis Cuti</span>
                          <span className="font-medium text-[#1D1D1F]">
                            {req.leaveTypeName}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#6E6E73]">Durasi</span>
                          <span className="font-medium tabular-nums text-[#1D1D1F]">
                            {req.workingDays} hari kerja
                          </span>
                        </div>
                        <div className="col-span-2">
                          <span className="block text-[#6E6E73]">Periode</span>
                          <span className="font-medium tabular-nums text-[#1D1D1F]">
                            {formatDateRangeId(req.startDate, req.endDate)}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm text-[#1D1D1F]">{req.reason}</p>

                      {req.status === 'PENDING' ? (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <Button
                            type="button"
                            variant="primary"
                            onClick={() => onOpenConfirmModal('approve', req)}
                            className="min-h-11 w-full"
                          >
                            <Check
                              className="h-4 w-4"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>Setujui</span>
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            onClick={() => onOpenConfirmModal('reject', req)}
                            className="min-h-11 w-full"
                          >
                            <X
                              className="h-4 w-4"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>Tolak</span>
                          </Button>
                        </div>
                      ) : req.reviewedByName ? (
                        <p className="text-xs text-[#6E6E73]">
                          Diproses oleh {req.reviewedByName}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="hidden rounded-xl border border-[#E5E5EA] md:block [&_[data-slot=table-container]]:max-h-[34rem] [&_[data-slot=table-container]]:overflow-y-auto">
                <Table className="min-w-[61rem]">
                  <TableHeader className="sticky top-0 z-10 bg-[#F5F5F7]">
                    <TableRow className="bg-[#F5F5F7] hover:bg-[#F5F5F7]">
                      <TableHead className="min-w-[7.5rem] pl-4 first:pl-4">
                        No. Pengajuan
                      </TableHead>
                      <TableHead className="min-w-[11rem]">Karyawan</TableHead>
                      <TableHead className="min-w-[12rem]">
                        Jenis & Periode
                      </TableHead>
                      <TableHead className="min-w-[12rem]">Alasan</TableHead>
                      <TableHead className="min-w-[6.5rem]">Status</TableHead>
                      <TableHead className="min-w-[12rem] pr-4 last:pr-4 text-right">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="bg-[#FFFFFF]">
                    {filteredLeaveRequests.map((req) => {
                      const badge = getLeaveStatusMeta(req.status);
                      return (
                        <TableRow key={req.id} className="align-top">
                          <TableCell className="min-w-[7.5rem] whitespace-nowrap pl-4 first:pl-4 font-medium tabular-nums">
                            {req.requestNumber}
                          </TableCell>
                          <TableCell className="min-w-[11rem]">
                            <p className="font-medium text-[#1D1D1F]">
                              {req.employeeName}
                            </p>
                            <p className="text-xs text-[#6E6E73]">
                              <span className="tabular-nums">
                                {req.employeeCode}
                              </span>
                              {' - '}
                              {req.departmentName}
                            </p>
                          </TableCell>
                          <TableCell className="min-w-[12rem]">
                            <p className="font-medium text-[#1D1D1F]">
                              {req.leaveTypeName}{' '}
                              <span className="font-normal tabular-nums text-[#6E6E73]">
                                ({req.workingDays} hari)
                              </span>
                            </p>
                            <p className="text-xs tabular-nums text-[#6E6E73]">
                              {formatDateRangeId(req.startDate, req.endDate)}
                            </p>
                          </TableCell>
                          <TableCell className="min-w-[12rem] max-w-[18rem]">
                            {req.reason}
                          </TableCell>
                          <TableCell className="min-w-[6.5rem] whitespace-nowrap">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                          </TableCell>
                          <TableCell className="min-w-[12rem] whitespace-nowrap pr-4 last:pr-4 text-right">
                            {req.status === 'PENDING' ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  onClick={() =>
                                    onOpenConfirmModal('approve', req)
                                  }
                                  className="min-h-11 px-3.5"
                                >
                                  <Check
                                    className="h-4 w-4"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>Setujui</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="danger"
                                  size="sm"
                                  onClick={() =>
                                    onOpenConfirmModal('reject', req)
                                  }
                                  className="min-h-11 px-3.5"
                                >
                                  <X
                                    className="h-4 w-4"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>Tolak</span>
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#6E6E73]">
                                {req.reviewedByName
                                  ? `Oleh ${req.reviewedByName}`
                                  : 'Sudah diproses'}
                              </span>
                            )}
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

      <Modal
        open={confirmAction !== null}
        onClose={onCloseConfirmModal}
        title={
          confirmAction?.type === 'approve'
            ? 'Setujui Pengajuan Cuti'
            : 'Tolak Pengajuan Cuti'
        }
        description={
          confirmAction?.type === 'approve'
            ? 'Pastikan periode dan kuota cuti karyawan sudah sesuai sebelum menyetujui.'
            : 'Pengajuan yang ditolak tidak memotong kuota cuti tahunan karyawan.'
        }
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onCloseConfirmModal}
              disabled={submittingReview}
              autoFocus
              className="min-h-11"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={confirmAction?.type === 'approve' ? 'primary' : 'danger'}
              loading={submittingReview}
              onClick={onConfirmReview}
              className="min-h-11"
            >
              {confirmAction?.type === 'approve'
                ? 'Konfirmasi Setujui'
                : 'Konfirmasi Tolak'}
            </Button>
          </div>
        }
      >
        {confirmAction ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4 text-sm space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[#6E6E73]">Nomor Pengajuan</span>
                <span className="text-right font-semibold tabular-nums text-[#1D1D1F]">
                  {confirmAction.request.requestNumber}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[#6E6E73]">Karyawan</span>
                <span className="text-right font-medium text-[#1D1D1F]">
                  {confirmAction.request.employeeName} (
                  <span className="tabular-nums">
                    {confirmAction.request.employeeCode}
                  </span>
                  )
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[#6E6E73]">Jenis Cuti</span>
                <span className="text-right font-medium text-[#1D1D1F]">
                  {confirmAction.request.leaveTypeName}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[#6E6E73]">Tanggal</span>
                <span className="text-right font-medium tabular-nums text-[#1D1D1F]">
                  {formatDateRangeId(
                    confirmAction.request.startDate,
                    confirmAction.request.endDate
                  )}{' '}
                  ({confirmAction.request.workingDays} hari kerja)
                </span>
              </div>
              <div className="pt-1 border-t border-[#E5E5EA]">
                <span className="block text-[#6E6E73]">Alasan</span>
                <p className="mt-0.5 text-[#1D1D1F]">
                  {confirmAction.request.reason}
                </p>
              </div>
            </div>

            {confirmAction.type === 'approve' &&
            confirmAction.request.deductsBalance ? (
              <p className="text-xs text-[#6E6E73]">
                Persetujuan ini akan memotong saldo cuti tahunan karyawan sebanyak{' '}
                <span className="font-semibold tabular-nums text-[#1D1D1F]">
                  {confirmAction.request.workingDays} hari kerja
                </span>
                .
              </p>
            ) : null}

            {modalError ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <AlertDescription>{modalError}</AlertDescription>
              </Alert>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

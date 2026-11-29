'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CalendarDays } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  Button,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui';
import { useToast } from '@/components/toast-provider';
import { getTodayWibString } from '@/lib/time';
import { createLeaveRequest } from '../action/leave.action';
import { computeLeavePreview } from '../lib/leave.lib';
import type { LeaveRequestModalProps } from '../type';

function LeaveRequestForm({
  onClose,
  employeeId,
  leaveTypes,
  balance,
  holidays = [],
  onSuccess,
}: Omit<LeaveRequestModalProps, 'open'>) {
  const router = useRouter();
  const { showToast } = useToast();
  const [todayWib] = useState(() => getTodayWibString());

  const defaultLeaveTypeId = useMemo(() => {
    const annual = leaveTypes.find((lt) => lt.code === 'ANNUAL');
    return annual?.id ?? leaveTypes[0]?.id ?? '';
  }, [leaveTypes]);

  const [selectedLeaveTypeId, setSelectedLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState(() => todayWib);
  const [endDate, setEndDate] = useState(() => todayWib);
  const [reason, setReason] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const leaveTypeId = leaveTypes.some((lt) => lt.id === selectedLeaveTypeId)
    ? selectedLeaveTypeId
    : defaultLeaveTypeId;

  const selectedLeaveType = useMemo(
    () => leaveTypes.find((lt) => lt.id === leaveTypeId) ?? null,
    [leaveTypes, leaveTypeId]
  );

  const preview = useMemo(
    () =>
      computeLeavePreview({
        startDate,
        endDate,
        todayWib,
        holidays,
        selectedLeaveType,
        balance,
      }),
    [startDate, endDate, todayWib, holidays, selectedLeaveType, balance]
  );

  const leaveTypeOptions = useMemo(
    () =>
      leaveTypes.map((lt) => ({
        value: lt.id,
        label: lt.deductsBalance
          ? `${lt.name} (Potong Kuota)`
          : `${lt.name} (Tidak Potong Kuota)`,
      })),
    [leaveTypes]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    if (!leaveTypeId) {
      setServerError('Jenis cuti wajib dipilih.');
      return;
    }

    if (reason.trim().length === 0) {
      setServerError('Alasan pengajuan cuti wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createLeaveRequest({
        employeeId,
        leaveTypeId,
        startDate,
        endDate,
        reason: reason.trim(),
      });

      if (!result.ok) {
        setServerError(result.error);
        if (result.unauthorized) {
          showToast({
            type: 'error',
            title: 'Sesi Berakhir',
            description: result.error,
          });
          onClose();
          router.replace('/login');
          router.refresh();
          return;
        }
        showToast({
          type: 'error',
          title: 'Pengajuan cuti ditolak',
          description: result.error,
        });
        return;
      }

      showToast({
        type: 'success',
        title: 'Pengajuan cuti berhasil dikirim',
        description: `Nomor ${result.request.requestNumber} (${result.request.workingDays} hari kerja) menunggu tinjauan HR.`,
      });

      onSuccess(result.request, result.balance);
      onClose();
    } catch {
      const message = 'Terjadi gangguan jaringan saat mengirim pengajuan cuti.';
      setServerError(message);
      showToast({
        type: 'error',
        title: 'Koneksi bermasalah',
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form id="leave-request-form" onSubmit={handleSubmit} className="space-y-4">
      {serverError ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <Select
        label="Jenis Cuti"
        value={leaveTypeId}
        onChange={(e) => {
          setSelectedLeaveTypeId(e.target.value);
          setServerError(null);
        }}
        options={leaveTypeOptions}
        disabled={isSubmitting || leaveTypes.length === 0}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Tanggal Mulai"
          type="date"
          min={todayWib || undefined}
          value={startDate}
          onChange={(e) => {
            const nextStart = e.target.value;
            setStartDate(nextStart);
            if (endDate && nextStart > endDate) {
              setEndDate(nextStart);
            }
            setServerError(null);
          }}
          required
          disabled={isSubmitting}
          className="tabular-nums"
        />

        <Input
          label="Tanggal Selesai"
          type="date"
          min={startDate || todayWib || undefined}
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setServerError(null);
          }}
          required
          disabled={isSubmitting}
          className="tabular-nums"
        />
      </div>

      <div
        className={`rounded-xl border px-3.5 py-3 text-sm ${
          preview.tone === 'warning'
            ? 'border-[#F3D49E] bg-[#FFF5E5] text-[#9A5B00]'
            : preview.tone === 'info'
              ? 'border-[#C7DBFF] bg-[#EEF4FF] text-[#1D1D1F]'
              : 'border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <CalendarDays
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Pratinjau Hari Kerja</span>
          </div>
          <span className="tabular-nums font-semibold">
            {preview.workingDays} hari
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed">
          {preview.message}
        </p>
      </div>

      <Textarea
        label="Alasan Pengajuan"
        placeholder="Contoh: Keperluan keluarga di luar kota"
        rows={3}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
          setServerError(null);
        }}
        required
        disabled={isSubmitting}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isSubmitting}
          className="min-h-11 w-full sm:w-auto"
        >
          Batal
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          disabled={isSubmitting || leaveTypes.length === 0}
          className="min-h-11 w-full sm:w-auto"
        >
          Kirim Pengajuan
        </Button>
      </div>
    </form>
  );
}

export function LeaveRequestModal({
  open,
  onClose,
  employeeId,
  leaveTypes,
  balance,
  holidays,
  onSuccess,
}: LeaveRequestModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajukan Cuti"
      description="Isi jenis cuti, rentang tanggal kerja (Senin-Jumat, di luar hari libur nasional), dan alasan pengajuan."
    >
      {open ? (
        <LeaveRequestForm
          key={employeeId}
          onClose={onClose}
          employeeId={employeeId}
          leaveTypes={leaveTypes}
          balance={balance}
          holidays={holidays}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}
